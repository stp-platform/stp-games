import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const signing = ['ANDROID_KEYSTORE', 'ANDROID_STORE_PASSWORD', 'ANDROID_KEY_ALIAS', 'ANDROID_KEY_PASSWORD'];
const gh = String.raw`
const fs = require('node:fs');
const [, , ...args] = process.argv;
const state = JSON.parse(fs.readFileSync(process.env.FAKE_GH_STATE, 'utf8'));
const get = flag => args[args.indexOf(flag) + 1];
const has = flag => args.includes(flag);
const save = () => fs.writeFileSync(process.env.FAKE_GH_STATE, JSON.stringify(state));
const print = (...rows) => { if (rows.length) console.log(rows.join('\n')); };
const name = args[2];
const stream = () => fs.readFileSync(0, 'utf8');
const date = '2027-01-02T12:00:00Z';
if (args[0] === 'secret' && args[1] === 'set') {
  const value = stream();
  if (process.env.FAKE_GH_FAIL === name || args.includes(value) || Object.values(process.env).includes(value)) process.exit(1);
  if (name === 'ANDROID_KEYSTORE' ? !/^MII[A-Za-z0-9+/]+=*$/.test(value) :
      name === 'ANDROID_KEY_ALIAS' ? value !== 'upload' : !/^[a-f0-9]{64}$/.test(value)) process.exit(1);
  if (!state.secrets.includes(name)) state.secrets.push(name);
  save();
} else if (args[0] === 'variable' && args[1] === 'set') {
  if (name !== 'ANDROID_SIGNING' || stream() !== 'enabled' || state.secrets.length !== 4) process.exit(1);
  state.enabled = true;
  save();
} else if (args[0] === 'api') {
  const path = args.find(arg => arg.startsWith('repos/') || arg.startsWith('orgs/'));
  const method = has('--method') ? get('--method') : 'GET';
  const dated = has('--jq') && get('--jq').includes('created_at');
  if (path === 'repos/stp-platform/stp-games') print('Organization\tstp-platform\t11');
  else if (path.startsWith('orgs/')) print('test-owner\t22');
  else if (path.endsWith('/environments')) { if (state.environment) print('games-android'); }
  else if (path.endsWith('/deployment-branch-policies')) {
    if (method === 'POST') {
      const branch = JSON.parse(stream());
      if (branch.name !== 'main' || branch.type !== 'branch') process.exit(1);
      state.branches = ['main\tbranch']; save();
    } else print(...state.branches);
  } else if (path.endsWith('/environments/games-android')) {
    if (method === 'PUT') {
      const conf = JSON.parse(stream());
      if (!conf.deployment_branch_policy.custom_branch_policies || conf.deployment_branch_policy.protected_branches ||
          conf.reviewers[0].type !== 'User' || conf.reviewers[0].id !== 22) process.exit(1);
      state.environment = true; save();
    } else if (method === 'DELETE') {
      if (state.enabled || state.secrets.length) process.exit(1);
      state.environment = false; state.branches = []; save();
    } else if (dated) print('games-android\t' + date + '\t' + date);
    else if (get('--jq').includes('required_reviewers')) print('User\t22');
    else print('true');
  } else if (path.endsWith('/secrets')) print(...state.secrets.map(item => dated ? item + '\t' + date + '\t' + date : item));
  else if (path.includes('/secrets/') && method === 'DELETE') {
    if (state.enabled) process.exit(1);
    state.secrets = state.secrets.filter(secret => secret !== path.split('/').at(-1)); save();
  } else if (path.endsWith('/actions/variables/ANDROID_SIGNING') && method === 'DELETE') {
    state.enabled = false; save();
  } else if (path.endsWith('/actions/variables')) {
    if (state.enabled) print(dated ? 'ANDROID_SIGNING\t' + date + '\t' + date : 'ANDROID_SIGNING');
  } else if (!path.endsWith('/games-android/variables')) process.exit(1);
} else process.exit(1);
`;

const fixtures: string[] = [];
afterEach(() => {
  for (const directory of fixtures.splice(0)) {
    spawnSync('gpgconf', ['--homedir', join(directory, 'gpg'), '--kill', 'all']);
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture() {
  const folder = join(root, 'tmp');
  mkdirSync(folder, { recursive: true });
  const directory = mkdtempSync(join(folder, 'a-key-'));
  fixtures.push(directory);
  const bin = join(directory, 'bin'), home = join(directory, 'gpg');
  mkdirSync(bin);
  mkdirSync(home, { mode: 0o700 });
  writeFileSync(join(bin, 'gh.cjs'), gh, { mode: 0o600 });
  writeFileSync(join(bin, 'gh'), '#!/bin/sh\nexec node "$(dirname "$0")/gh.cjs" "$@"\n', { mode: 0o700 });
  // The fixture stands in for an owner directory outside the checkout. No real GitHub CLI is on its command path.
  writeFileSync(join(bin, 'git'), '#!/bin/sh\nexit 1\n', { mode: 0o700 });
  const signingScript = join(directory, 'upload.sh');
  copyFileSync(join(root, 'scripts/android-upload-key.sh'), signingScript);
  const stateFile = join(directory, 'state.json');
  const state = () => JSON.parse(readFileSync(stateFile, 'utf8')) as { environment: boolean; branches: string[]; secrets: string[]; enabled: boolean };
  const write = (value: ReturnType<typeof state>) => writeFileSync(stateFile, JSON.stringify(value));
  write({ environment: false, branches: [], secrets: [], enabled: false });
  const passphrase = join(directory, 'test-phrase');
  writeFileSync(passphrase, 'throw-away test passphrase\n', { mode: 0o600 });
  const backupDirectory = join(directory, 'keys');
  const backup = join(backupDirectory, 'upload-backup.gpg');
  const cert = join(backupDirectory, 'upload-certificate.pem');
  const args = [backupDirectory, '--passphrase-file', passphrase];
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, GNUPGHOME: home, FAKE_GH_STATE: stateFile };
  const run = (args: string[], more: Record<string, string> = {}) => spawnSync('bash', [signingScript, ...args], {
    env: { ...env, ...more }, encoding: 'utf8', timeout: 12_000,
  });
  const pass = (args: string[]) => {
    const result = run(args);
    expect(result.status, result.stderr).toBe(0);
    return result.stdout;
  };
  const setup = () => { pass(['environment']); pass(['setup', ...args]); };
  return { run, pass, setup, state, write, args, backup, backupDirectory, cert, env, passphrase, bin };
}

it('backs up one RSA 2048 PKCS12 key, stores four secrets, then enables signing separately', () => {
  const f = fixture();
  f.setup();
  expect(f.state()).toEqual({ environment: true, branches: ['main\tbranch'], secrets: signing, enabled: false });
  expect(readdirSync(f.backupDirectory).sort()).toEqual(['upload-backup.gpg', 'upload-certificate.pem']);
  expect(statSync(f.backup).mode & 0o777).toBe(0o600);
  expect(statSync(f.cert).mode & 0o777).toBe(0o600);
  const verified = spawnSync('bash', ['-eo', 'pipefail', '-c', String.raw`
    gpg --batch --no-tty --pinentry-mode loopback --passphrase-file "$1" --decrypt "$2" 2>/dev/null |
      { read -r version; read -r password; read -r store; [[ $version == stp-android-upload-v1 ]];
        builtin printf '%s' "$store" | openssl base64 -d -A |
          openssl pkcs12 -nocerts -noenc -passin fd:3 3< <(builtin printf '%s\n' "$password") |
          openssl pkey -pubout | openssl pkey -pubin -text_pub -noout; }
  `, 'proof', f.passphrase, f.backup], { env: f.env, encoding: 'utf8' });
  expect(verified.status).toBe(0);
  expect(verified.stdout).toContain('2048 bit');
  const cert = spawnSync('openssl', ['x509', '-in', f.cert, '-noout', '-subject'], { encoding: 'utf8' });
  expect(cert.stdout).toMatch(/CN\s*=\s*16987231 Canada Inc\./);
  f.pass(['enable', ...f.args]);
  expect(f.state().enabled).toBe(true);
  const status = f.pass(['status']);
  expect(status.trim().split('\n').map(row => row.split('\t')[0])).toEqual(['games-android', ...signing, 'ANDROID_SIGNING']);
  expect(status).not.toContain('enabled');
}, 20_000);

it('refuses setup when a signing secret already exists', () => {
  const f = fixture();
  f.pass(['environment']);
  f.write({ ...f.state(), secrets: [signing[0]] });
  const result = f.run(['setup', ...f.args]);
  expect(result.stderr).toContain('already exists');
  expect(result.status).toBe(1);
  expect(existsSync(f.backupDirectory)).toBe(false);
});

it('refuses a deployment rule that allows anything other than main', () => {
  const f = fixture();
  f.write({ ...f.state(), environment: true, branches: ['main\tbranch', '*\ttag'] });
  expect(f.run(['environment']).stderr).toContain('exactly the main branch');
  expect(f.run(['setup', ...f.args]).stderr).toContain('exactly the main branch');
  expect(existsSync(f.backupDirectory)).toBe(false);
});

it('keeps only the encrypted backup and public certificate when a secret upload fails, then resumes', () => {
  const f = fixture();
  f.pass(['environment']);
  const failed = f.run(['setup', ...f.args], { FAKE_GH_FAIL: 'ANDROID_KEY_ALIAS' });
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('Verified encrypted backup remains');
  expect(failed.stderr).toContain('Protected secret present: ANDROID_STORE_PASSWORD');
  expect(failed.stderr).not.toContain('Protected secret present: ANDROID_KEY_ALIAS');
  expect(f.state().secrets).toEqual(signing.slice(0, 2));
  expect(f.state().enabled).toBe(false);
  const backup = readFileSync(f.backup);
  f.pass(['resume', ...f.args]);
  expect(f.state().secrets).toEqual(signing);
  expect(readFileSync(f.backup).equals(backup)).toBe(true);
}, 20_000);

it('refuses a backup that cannot be decrypted and sends no secrets', () => {
  const f = fixture();
  const fakeGpg = join(f.bin, 'gpg');
  writeFileSync(fakeGpg, '#!/bin/sh\ncase " $* " in *" --decrypt "*) exit 1;; esac\nexec /usr/bin/gpg "$@"\n');
  chmodSync(fakeGpg, 0o700);
  f.pass(['environment']);
  const failed = f.run(['setup', ...f.args]);
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('Backup did not decrypt');
  expect(f.state().secrets).toEqual([]);
  expect(readdirSync(f.backupDirectory)).toEqual([]);
}, 15_000);

it('undo disables signing first and removes GitHub settings while preserving the backup', () => {
  const f = fixture();
  f.setup();
  f.pass(['enable', ...f.args]);
  expect(f.pass(['undo'])).toContain('does not cancel runs, recall signed artifacts, unregister a Play key, or erase local backups');
  expect(f.state()).toEqual({ environment: false, branches: [], secrets: [], enabled: false });
  expect(existsSync(f.backup)).toBe(true);
  expect(f.pass(['status'])).toBe('');
}, 20_000);
