import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GAMES_FILE, readGames } from './android-games.mjs';
import { billingProofs } from './android-play-billing.mjs';
import { loadAll } from './deploy/vendor/js-yaml.mjs';

const setting = 'VITE_PLAY_BILLING';
const manual = "github.event_name == 'workflow_dispatch' && inputs.play_billing";
const optIn = `\${{ ${manual} && '1' || '0' }}`;
type Step = { name?: string; run?: string; if?: string; env?: Record<string, string> };
type Workflow = {
  on: { workflow_dispatch: { inputs: Record<string, unknown> } };
  jobs: { build: { env?: Record<string, string>; steps: Step[] }; sign?: { if: string; needs: string; environment: string; steps: Step[] } };
};

for (const name of ['release', 'android']) {
  it(`${name} enables Play billing only on explicit manual dispatch`, () => {
    const source = readFileSync(`.github/workflows/${name}.yml`, 'utf8');
    const [workflow] = loadAll(source) as Workflow[];
    expect(source).not.toMatch(/\b(?:vars|env)\.VITE_(?:FLIPPER_)?PLAY_BILLING/);
    expect(workflow.on.workflow_dispatch.inputs.play_billing).toMatchObject({ type: 'boolean', default: false });
    const build = workflow.jobs.build;
    if (name === 'android') expect(build.env?.[setting]).toBe(optIn);
    else {
      expect(build.steps.find(step => step.run === 'npm run build')?.env?.[setting]).toBe(optIn);
      expect(build.steps.find(step => step.name === 'Check the hosted Play billing mode')).toMatchObject({
        run: 'node scripts/android-play-billing.mjs assets "$PLAY_BILLING_MODE"',
        env: { PLAY_BILLING_MODE: `\${{ ${manual} && 'on' || 'off' }}` },
      });
      expect(build.steps.find(step => step.name === 'Verify explicit hosted billing release in Chromium')).toMatchObject({
        if: manual, run: expect.stringContaining('node scripts/android-play-billing.mjs browser on'),
      });
    }
  });
}

it('signs only an explicitly selected and audited app on main through the protected environment', () => {
  const [workflow] = loadAll(readFileSync('.github/workflows/android.yml', 'utf8')) as Workflow[];
  expect(workflow.on.workflow_dispatch.inputs.game).toMatchObject({ type: 'string', default: '' });
  expect(workflow.jobs.build.env?.ANDROID_GAME).toBe("${{ inputs.game || '' }}");
  const sign = workflow.jobs.sign;
  expect(Object.entries(workflow.jobs).filter(([, job]) => job && 'environment' in job).map(([name]) => name)).toEqual(['sign']);
  expect(workflow.jobs.build).not.toHaveProperty('environment');
  expect(JSON.stringify(workflow.jobs.build)).not.toContain('secrets.');
  expect(sign).toMatchObject({
    if: "${{ github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main' && inputs.game != '' && vars.ANDROID_SIGNING == 'enabled' }}",
    needs: 'build', environment: 'games-android',
  });
  const signing = sign?.steps.find(step => step.name === 'Sign the selected bundle with the upload key');
  expect(signing?.run).toContain('[[ ${#bundles[@]} -ne 1 ]]');
  expect(signing?.run).toContain('export -n KEYSTORE STORE_PASS KEY_PASS KEY_ALIAS');
  expect(signing?.run).toContain('-storetype PKCS12');
  expect(signing?.run).toContain('-storepass:file /dev/fd/3 -keypass:file /dev/fd/4');
  expect(signing?.run).toMatch(/jarsigner -storetype PKCS12[\s\S]*?\nrm -f -- "\$store"\nunset STORE_PASS KEY_PASS\njarsigner -verify/);
  expect(signing?.run).toContain('keytool -J-Duser.language=en -printcert -jarfile');
  expect(signing?.run).toContain('[[ "$signer" == "$UPLOAD_CERT_SHA256" ]]');
  expect(signing?.env).toEqual({
    KEYSTORE: '${{ secrets.ANDROID_KEYSTORE }}',
    STORE_PASS: '${{ secrets.ANDROID_STORE_PASSWORD }}',
    KEY_PASS: '${{ secrets.ANDROID_KEY_PASSWORD }}',
    KEY_ALIAS: '${{ secrets.ANDROID_KEY_ALIAS }}',
    UPLOAD_CERT_SHA256: '${{ vars.ANDROID_UPLOAD_CERT_SHA256 }}',
  });
});

it('renders the bilingual approval summary in the unsigned build before the protected job', () => {
  const [workflow] = loadAll(readFileSync('.github/workflows/android.yml', 'utf8')) as Workflow[];
  const step = workflow.jobs.build.steps.find(step => step.name === 'Describe the signature awaiting owner approval');
  expect(step?.if).toBe(workflow.jobs.sign?.if);
  const app = readGames(readFileSync(GAMES_FILE, 'utf8')).games[0];
  const commit = '0123456789012345678901234567890123456789';
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  const directory = mkdtempSync(join(tmpdir(), 'games-android-approval-'));
  const summary = join(directory, 'summary.md');
  try {
    const result = spawnSync('bash', ['-c', step!.run!], {
      env: { ...process.env, ANDROID_GAME: app.id, GITHUB_SHA: commit, GITHUB_STEP_SUMMARY: summary },
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    const text = readFileSync(summary, 'utf8');
    expect(text).toContain('Signature Android à approuver / Android signing approval');
    expect(text).toContain(`${app.titles.fr} / ${app.titles.en} (${app.package})`);
    expect(text).toContain(`| Nom de version | Version name | ${version} |`);
    expect(text).toContain(`| Code de version | Version code | ${app.code} |`);
    expect(text).toContain(`| Commit | Commit | ${commit} |`);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

it('discovers both proofs from the Android app list and refuses missing coverage', () => {
  const { games } = readGames(readFileSync(GAMES_FILE, 'utf8'));
  expect(billingProofs(games)).toContainEqual({
    assets: 'scripts/android-flipper-assets.mjs', browser: 'scripts/android-flipper-browser.mjs',
  });
  expect(billingProofs([{ id: 'plain' }, { id: 'example' }], file => file.startsWith('scripts/android-example-')))
    .toEqual([{ assets: 'scripts/android-example-assets.mjs', browser: 'scripts/android-example-browser.mjs' }]);
  expect(() => billingProofs([{ id: 'example' }], file => file.endsWith('-browser.mjs'))).toThrow('needs both');
  expect(() => billingProofs([{ id: 'example' }], () => false)).toThrow('No Play billing proofs');
});

it('keeps the native acknowledgement error on the Digital Goods error path', () => {
  const service = readFileSync('android/app/src/playBilling/java/ca/senttech/games/FlipperBillingService.java', 'utf8');
  expect(service).toContain('billing.queryPurchases(BillingClient.ProductType.INAPP,');
  expect(service).not.toContain('ListPurchasesCall.create');
  expect(service).toContain('respond(callback, acknowledged.getResponseCode() == OK, purchase)');
  expect(service).toContain('DigitalGoodsConverter.CHROMIUM_RESULT_OK : DigitalGoodsConverter.CHROMIUM_RESULT_ERROR');
});
