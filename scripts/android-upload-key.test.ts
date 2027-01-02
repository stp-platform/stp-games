import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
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
  if (process.env.FAKE_GH_CHANGE === 'secrets' && name === 'ANDROID_KEY_PASSWORD') state.branches = [];
  save();
} else if (args[0] === 'variable' && args[1] === 'set') {
  const value = stream();
  if (name === 'ANDROID_UPLOAD_CERT_SHA256' && /^[a-f0-9]{64}$/.test(value)) state.fingerprint = value;
  else if (name === 'ANDROID_SIGNING' && value === 'enabled' && state.secrets.length === 4 && state.fingerprint) {
    state.enabled = true;
    if (process.env.FAKE_GH_CHANGE === 'enable') state.branches = [];
  } else process.exit(1);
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
      if (!conf.deployment_branch_policy.custom_branch_policies || conf.deployment_branch_policy.protected_branches) process.exit(1);
      if (conf.prevent_self_review !== false || conf.reviewers?.length !== 1 ||
          conf.reviewers[0].type !== 'User' || conf.reviewers[0].id !== 22 ||
          process.env.FAKE_GH_REVIEWER_REFUSAL) process.exit(1);
      state.reviewer = 'test-owner';
      state.environment = true; save();
    } else if (method === 'DELETE') {
      if (state.enabled || state.secrets.length) process.exit(1);
      state.environment = false; state.branches = []; delete state.reviewer; save();
    } else if (dated) print('games-android\t' + date + '\t' + date);
    else if (get('--jq').includes('required_reviewers')) {
      if (state.reviewer) {
        if (get('--jq').includes('.prevent_self_review')) print(process.env.FAKE_SELF_REVIEW_BLOCKED ? 'true' : 'false');
        else print(get('--jq').includes('.login') ? state.reviewer : 'User\t22');
      }
    }
    else print('true');
  } else if (path.endsWith('/secrets')) print(...state.secrets.map(item => dated ? item + '\t' + date + '\t' + date : item));
  else if (path.includes('/secrets/') && method === 'DELETE') {
    if (state.enabled) process.exit(1);
    state.secrets = state.secrets.filter(secret => secret !== path.split('/').at(-1)); save();
  } else if (path.endsWith('/actions/variables/ANDROID_SIGNING') && method === 'DELETE') {
    state.enabled = false; save();
  } else if (path.endsWith('/actions/variables/ANDROID_SIGNING')) {
    if (state.enabled) print('enabled'); else process.exit(1);
  } else if (path.endsWith('/actions/variables/ANDROID_UPLOAD_CERT_SHA256') && method === 'DELETE') {
    delete state.fingerprint; save();
  } else if (path.endsWith('/actions/variables/ANDROID_UPLOAD_CERT_SHA256')) {
    if (state.fingerprint) print(state.fingerprint); else process.exit(1);
  } else if (path.endsWith('/actions/variables')) {
    if (state.enabled) print(dated ? 'ANDROID_SIGNING\t' + date + '\t' + date : 'ANDROID_SIGNING');
    if (state.fingerprint) print(dated ? 'ANDROID_UPLOAD_CERT_SHA256\t' + date + '\t' + date : 'ANDROID_UPLOAD_CERT_SHA256');
  } else if (!path.endsWith('/games-android/variables')) process.exit(1);
} else process.exit(1);
`;

const callback = String.raw`
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const [command, source, dest, ...extra] = process.argv.slice(2);
const ram = process.env.TMPDIR;
const folder = path.dirname(__dirname);
const options = JSON.parse(fs.readFileSync(path.join(folder, 'callback-options.json'), 'utf8'));
if (extra.length || !/^\/dev\/shm\/stp-android-upload\.[a-zA-Z0-9]+$/.test(ram) ||
    fs.statSync(ram).mode % 512 !== 448 || process.env.HOME !== ram ||
    process.env.PATH.split(':')[0] !== path.dirname(process.execPath) ||
    !dest.startsWith(ram + '/') || Object.keys(process.env).some(name => !['TMPDIR', 'HOME', 'PATH', 'PWD'].includes(name))) process.exit(1);
fs.writeFileSync(path.join(folder, 'last-ram-directory'), ram);
const write = bytes => fs.writeFileSync(dest, bytes, { mode: 0o600 });
const read = () => fs.readFileSync(source);
const key = Buffer.alloc(32); // A test key for the fake callback only.
if (command === 'restore') {
  const encrypted = options.alternate ? fs.readFileSync(options.alternate) : read();
  if (options.finalFailure && source.endsWith('/upload-backup.sae1')) process.exit(1);
  const decrypt = crypto.createDecipheriv('aes-256-gcm', key, encrypted.subarray(4, 16));
  decrypt.setAuthTag(encrypted.subarray(16, 32));
  write(Buffer.concat([decrypt.update(encrypted.subarray(32)), decrypt.final()]));
  process.exit(0);
}
if (path.dirname(source) !== ram || !fs.statSync(source).isFile()) process.exit(1);
switch (options.behavior) {
  case 'failure': write('partial'); process.exit(7);
  case 'missing': break;
  case 'empty': write(''); break;
  case 'mode': write('wrong mode'); fs.chmodSync(dest, 0o644); break;
  case 'directory': fs.mkdirSync(dest, { mode: 0o700 }); break;
  case 'symlink': fs.symlinkSync(source, dest); break;
  case 'copy': write(read()); break;
  case 'marker': write('different bytes followed by stp-android-upload-v2'); break;
  case 'password': {
    const password = spawnSync('tar', ['-xOf', source, '--', 'store-password']);
    if (password.status !== 0) process.exit(1);
    write(Buffer.concat([Buffer.from('different bytes '), password.stdout]));
    break;
  }
  case 'changed': fs.appendFileSync(source, 'changed'); write('fake ciphertext'); break;
  case 'random': write(Buffer.concat([Buffer.from('SAE1'), crypto.randomBytes(1024)])); break;
  case 'compressed': write(require('node:zlib').gzipSync(read())); break;
  case 'hang': setInterval(() => {}, 1000); break;
  case 'interrupt': {
    const parent = fs.readFileSync('/proc/' + process.ppid + '/status', 'utf8').match(/^PPid:\s+(\d+)/m);
    process.kill(Number(parent[1]), 'SIGTERM');
    setInterval(() => {}, 1000);
    break;
  }
  default: {
    const proof = spawnSync('bash', ['-eo', 'pipefail', '-c', [
      'tar -xOf "$1" -- upload.p12 > proof.p12',
      'tar -xOf "$1" -- store-password > proof-password',
      'openssl pkcs12 -in proof.p12 -passin file:proof-password -nocerts -noenc | openssl pkey -pubout > proof-key',
      'openssl pkcs12 -in proof.p12 -passin file:proof-password -clcerts -nokeys | openssl x509 -pubkey -noout | cmp - proof-key',
    ].join('\n'), 'proof', source], { cwd: ram, stdio: 'ignore' });
    if (proof.status !== 0) process.exit(1);
    const nonce = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);
    const ciphertext = Buffer.concat([cipher.update(read()), cipher.final()]);
    write(Buffer.concat([Buffer.from('SAE1'), nonce, cipher.getAuthTag(), ciphertext]));
    if (options.behavior === 'child') {
      const child = spawn('/usr/bin/sleep', ['60'], { stdio: 'ignore' });
      fs.writeFileSync(path.join(folder, 'child-pid'), String(child.pid));
      child.unref();
    }
    if (options.behavior === 'policy-changed') {
      const stateFile = path.join(folder, 'state.json');
      const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      state.branches = [];
      fs.writeFileSync(stateFile, JSON.stringify(state));
    }
  }
}
`;

const fixtures: string[] = [];
afterEach(() => {
  for (const directory of fixtures.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function fixture() {
  const folder = join(root, 'tmp');
  mkdirSync(folder, { recursive: true });
  const directory = mkdtempSync(join(folder, 'a-key-'));
  fixtures.push(directory);
  const bin = join(directory, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'gh.cjs'), gh, { mode: 0o600 });
  writeFileSync(join(bin, 'callback.cjs'), callback, { mode: 0o600 });
  const executable = (name: string, body: string) => {
    const file = join(bin, name);
    writeFileSync(file, `#!/bin/sh\n${body}\n`, { mode: 0o700 });
    return file;
  };
  executable('gh', 'exec node "$(dirname "$0")/gh.cjs" "$@"');
  // The fixture stands in for an owner directory outside the checkout. Its fake gh saves metadata only.
  executable('git', 'exit 1');
  // The keys are throw-away. Exercise the handoff on the real tmpfs even on a test host with swap.
  executable('findmnt', 'printf "%s\\n" rw,noswap');
  executable('timeout', 'test "$1" = --signal=KILL && test "$2" = 120s || exit 1\nshift 2\nexec /usr/bin/timeout --signal=KILL 0.8s "$@"');
  const backupCommand = executable('backup mock', 'exec node "$(dirname "$0")/callback.cjs" backup "$@"');
  const restoreCommand = executable('restore mock', 'exec node "$(dirname "$0")/callback.cjs" restore "$@"');
  const signingScript = join(directory, 'upload.sh');
  const sourceScript = join(root, 'scripts/android-upload-key.sh');
  copyFileSync(sourceScript, signingScript);
  const stateFile = join(directory, 'state.json');
  const state = () => JSON.parse(readFileSync(stateFile, 'utf8')) as {
    environment: boolean; branches: string[]; secrets: string[]; enabled: boolean; fingerprint?: string; reviewer?: string;
  };
  const write = (value: ReturnType<typeof state>) => writeFileSync(stateFile, JSON.stringify(value));
  write({ environment: false, branches: [], secrets: [], enabled: false });
  const backupDirectory = join(directory, 'keys');
  const backup = join(backupDirectory, 'upload-backup.sae1');
  const cert = join(backupDirectory, 'upload-certificate.pem');
  const args = [backupDirectory, '--backup-command', backupCommand, '--restore-command', restoreCommand];
  const recovery = [backupDirectory, '--restore-command', restoreCommand];
  const ramLog = join(directory, 'last-ram-directory');
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, FAKE_GH_STATE: stateFile, GH_TOKEN: 'fake-token' };
  const run = (args: string[], more: Record<string, string> = {}) => {
    writeFileSync(join(directory, 'callback-options.json'), JSON.stringify({
      behavior: more.FAKE_BACKUP, alternate: more.FAKE_ALTERNATE, finalFailure: more.FAKE_FINAL_FAILURE,
    }));
    return spawnSync('bash', [signingScript, ...args], { env: { ...env, ...more }, encoding: 'utf8', timeout: 12_000 });
  };
  const pass = (args: string[]) => {
    const result = run(args);
    expect(result.status, result.stderr).toBe(0);
    return result.stdout;
  };
  const setup = () => { pass(['environment', '--reviewer', 'test-owner']); return pass(['setup', ...args]); };
  const cleaned = () => {
    const ram = readFileSync(ramLog, 'utf8');
    expect(basename(ram)).toMatch(/^stp-android-upload\./);
    expect(existsSync(ram)).toBe(false);
  };
  const mockSwap = (ancestor: string, leaf?: string) => {
    executable('findmnt', 'printf "%s\\n" rw');
    executable('awk', 'if [ "$2" = /proc/swaps ]; then exit 1; fi\nexec /usr/bin/awk "$@"');
    const cgroups = join(directory, 'cgroups');
    const membership = join(directory, 'membership');
    mkdirSync(join(cgroups, 'parent', 'child'), { recursive: true });
    writeFileSync(membership, '0::/parent/child\n');
    writeFileSync(join(cgroups, 'parent', 'memory.swap.max'), `${ancestor}\n`);
    if (leaf !== undefined) writeFileSync(join(cgroups, 'parent', 'child', 'memory.swap.max'), `${leaf}\n`);
    writeFileSync(signingScript, readFileSync(sourceScript, 'utf8')
      .replace('/proc/self/cgroup', `"${membership}"`).replace('/sys/fs/cgroup', cgroups));
    // Stop immediately after the RAM gate without creating a directory or key.
    executable('mktemp', 'exit 1');
  };
  return { run, pass, setup, state, write, args, recovery, backup, backupDirectory, cert, cleaned, ramLog, executable, mockSwap, directory };
}

it('saves an RSA 2048 PKCS12 recovery archive, stores four secrets, then enables signing separately', () => {
  const f = fixture();
  const output = f.setup();
  f.cleaned();
  expect(f.state()).toEqual({ environment: true, branches: ['main\tbranch'], secrets: signing, enabled: false, reviewer: 'test-owner' });
  expect(readdirSync(f.backupDirectory).sort()).toEqual(['upload-backup.sae1', 'upload-certificate.pem']);
  expect(statSync(f.backup).mode & 0o777).toBe(0o600);
  expect(statSync(f.cert).mode & 0o777).toBe(0o600);
  const cert = spawnSync('openssl', ['x509', '-in', f.cert, '-noout', '-subject', '-text'], { encoding: 'utf8' });
  expect(cert.status).toBe(0);
  expect(cert.stdout).toMatch(/CN\s*=\s*16987231 Canada Inc\./);
  expect(cert.stdout).toMatch(/Public-Key: \(2048 bit\)/);
  f.pass(['enable', ...f.recovery]);
  f.cleaned();
  expect(f.state().enabled).toBe(true);
  expect(output).toContain(`Upload certificate SHA-256: ${f.state().fingerprint}`);
  const status = f.pass(['status']);
  expect(status.trim().split('\n').map(row => row.split('\t')[0])).toEqual([
    'games-android', 'Required reviewers: test-owner', 'prevent_self_review: false', ...signing, 'ANDROID_SIGNING', 'ANDROID_UPLOAD_CERT_SHA256',
  ]);
  expect(status).not.toContain('enabled');
}, 20_000);

it('refuses setup when a signing secret already exists', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  f.write({ ...f.state(), secrets: [signing[0]] });
  const result = f.run(['setup', ...f.args]);
  expect(result.stderr).toContain('already exists');
  expect(result.status).toBe(1);
  expect(existsSync(f.backupDirectory)).toBe(false);
});

it('refuses setup while the signing variable is already set', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  f.write({ ...f.state(), enabled: true });
  const result = f.run(['setup', ...f.args]);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('ANDROID_SIGNING already exists');
  expect(existsSync(f.backupDirectory)).toBe(false);
});

it('refuses a deployment rule that allows anything other than main', () => {
  const f = fixture();
  f.write({ ...f.state(), environment: true, branches: ['main\tbranch', '*\ttag'] });
  expect(f.run(['environment', '--reviewer', 'test-owner']).stderr).toContain('exactly the main branch');
  expect(f.run(['setup', ...f.args]).stderr).toContain('exactly the main branch');
  expect(existsSync(f.backupDirectory)).toBe(false);
});

it.each([
  ['stat reports a missing mount', 'exit 1'],
  ['stat reports a disk filesystem', 'echo ext2/ext3'],
])('refuses to start when %s', (_, reply) => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  f.executable('stat', `if [ "$1" = -f ]; then ${reply}; fi\nexec /usr/bin/stat "$@"`);
  const failed = f.run(['setup', ...f.args]);
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('memory-backed /dev/shm');
  expect(existsSync(f.backupDirectory)).toBe(false);
  expect(existsSync(f.ramLog)).toBe(false);
  expect(f.state().secrets).toEqual([]);
});

it('refuses a backup command that is not executable', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  const failed = f.run(['setup', ...f.args.slice(0, -1), f.backup]);
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('absolute path to an executable file');
  expect(existsSync(f.backupDirectory)).toBe(false);
});

it('names and preserves a leftover owned RAM directory before creating a key', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  const leftover = mkdtempSync('/dev/shm/stp-android-upload.');
  try {
    const refused = f.run(['setup', ...f.args]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain(`Existing upload-key RAM directory: ${leftover}`);
    expect(existsSync(leftover)).toBe(true);
    expect(existsSync(f.backupDirectory)).toBe(false);
  } finally {
    rmSync(leftover, { recursive: true });
  }
});

it.each([
  { label: 'accepts a local zero limit', ancestor: 'max', leaf: '0', allowed: true },
  { label: 'accepts a zero ancestor limit', ancestor: '0', leaf: 'max', allowed: true },
  { label: 'refuses unlimited swap', ancestor: 'max', leaf: 'max', allowed: false },
  { label: 'refuses a missing limit', ancestor: '0', leaf: undefined, allowed: false },
])('$label with active swap on tmpfs', ({ ancestor, leaf, allowed }) => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  f.mockSwap(ancestor, leaf);
  const failed = f.run(['setup', ...f.args]);
  expect(failed.status).toBe(1);
  if (allowed) {
    expect(failed.stderr).toContain('Cannot create a private directory in /dev/shm');
  } else {
    expect(failed.stderr).toContain('Active swap could write /dev/shm to disk');
    expect(failed.stderr).toContain('systemd-run --user --pipe --wait --collect -p MemorySwapMax=0 -p LimitCORE=0 bash');
    expect(failed.stderr).toContain(`setup ${f.backupDirectory} --backup-command`);
  }
  expect(existsSync(f.backupDirectory)).toBe(false);
  expect(existsSync(f.ramLog)).toBe(false);
  expect(f.state().secrets).toEqual([]);
});

it.each([
  ['failure', 'backup command failed'],
  ['missing', 'nonempty, owner-owned regular file'],
  ['empty', 'nonempty, owner-owned regular file'],
  ['mode', 'mode 0600'],
  ['directory', 'regular file'],
  ['symlink', 'regular file'],
  ['copy', 'identical to the clear archive'],
  ['marker', 'clear archive or credential marker'],
  ['password', 'clear archive or credential marker'],
  ['changed', 'changed the recovery archive'],
  ['compressed', 'missing the SAE1 header'],
  ['random', 'could not authenticate'],
  ['hang', 'failed or timed out'],
])('refuses a bad backup output (%s) before sending secrets', (behavior, message) => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  const failed = f.run(['setup', ...f.args], { FAKE_BACKUP: behavior });
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain(message);
  expect(f.state().secrets).toEqual([]);
  expect(readdirSync(f.backupDirectory)).toEqual([]);
  f.cleaned();
});

it('erases the clear archive when interrupted while waiting for backup', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  const interrupted = f.run(['setup', ...f.args], { FAKE_BACKUP: 'interrupt' });
  expect(interrupted.status).toBe(143);
  expect(f.state().secrets).toEqual([]);
  expect(readdirSync(f.backupDirectory)).toEqual([]);
  f.cleaned();
});

it('rechecks main-only protection after backup and before handing over secrets', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  const failed = f.run(['setup', ...f.args], { FAKE_BACKUP: 'policy-changed' });
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('exactly the main branch');
  expect(failed.stderr).toContain('Encrypted backup remains');
  expect(f.state().secrets).toEqual([]);
  expect(existsSync(f.backup)).toBe(true);
  f.cleaned();
});

it('keeps the backup and public certificate after partial upload and resumes with the same key', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  const failed = f.run(['setup', ...f.args], { FAKE_GH_FAIL: 'ANDROID_KEY_ALIAS' });
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('Encrypted backup remains');
  expect(failed.stderr).toContain(`resume ${f.backupDirectory} --restore-command`);
  expect(failed.stderr).toContain('Protected secret present: ANDROID_STORE_PASSWORD');
  expect(failed.stderr).not.toContain('Protected secret present: ANDROID_KEY_ALIAS');
  expect(f.state().secrets).toEqual(signing.slice(0, 2));
  expect(f.state().enabled).toBe(false);
  f.cleaned();
  const backup = readFileSync(f.backup);
  const cert = readFileSync(f.cert);
  const fingerprint = spawnSync('openssl', ['x509', '-in', f.cert, '-noout', '-sha256', '-fingerprint'], { encoding: 'utf8' })
    .stdout.trim().split('=')[1].replaceAll(':', '').toLowerCase();
  rmSync(f.cert);
  expect(f.run(['resume', ...f.recovery]).stderr).toContain('Resume requires --expected-cert-sha256');
  expect(f.run(['resume', ...f.recovery, '--expected-cert-sha256', '0'.repeat(64)]).stderr).toContain('does not match the expected');
  expect(f.state().secrets).toEqual(signing.slice(0, 2));
  f.pass(['resume', ...f.recovery, '--expected-cert-sha256', fingerprint]);
  f.cleaned();
  expect(f.state().secrets).toEqual(signing);
  expect(readFileSync(f.backup).equals(backup)).toBe(true);
  expect(readFileSync(f.cert).equals(cert)).toBe(true);
}, 20_000);

it('refuses a round-trip to a different valid key and removes a failed final read-back', () => {
  const original = fixture();
  original.setup();
  for (const [options, message] of [
    [{ FAKE_ALTERNATE: original.backup }, 'differs from the original archive'],
    [{ FAKE_FINAL_FAILURE: 'yes' }, 'could not authenticate the backup read-back'],
  ] as const) {
    const f = fixture();
    f.pass(['environment', '--reviewer', 'test-owner']);
    const failed = f.run(['setup', ...f.args], options);
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain(message);
    expect(readdirSync(f.backupDirectory)).toEqual([]);
    expect(f.state().secrets).toEqual([]);
    f.cleaned();
  }
}, 20_000);

it('stops children left behind by an otherwise successful callback', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  const result = f.run(['setup', ...f.args], { FAKE_BACKUP: 'child' });
  expect(result.status, result.stderr).toBe(0);
  const pid = readFileSync(join(f.directory, 'child-pid'), 'utf8');
  const processFile = `/proc/${pid}/status`;
  if (existsSync(processFile)) expect(readFileSync(processFile, 'utf8')).toMatch(/^State:\s+Z/m);
  f.cleaned();
});

it('requires the owner reviewer and verifies GitHub allows the dispatcher to approve', () => {
  const f = fixture();
  expect(f.run(['environment']).stderr).toContain('must specify');
  const refused = f.run(['environment', '--reviewer', 'test-owner'], { FAKE_GH_REVIEWER_REFUSAL: '1' });
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('refused the required reviewer');
  expect(f.state().environment).toBe(false);
  expect(f.run(['environment', '--reviewer', 'test-owner'], { FAKE_SELF_REVIEW_BLOCKED: '1' }).stderr)
    .toContain('did not confirm prevent_self_review=false');
  f.pass(['environment', '--reviewer', 'test-owner']);
  expect(f.pass(['status'])).toContain('Required reviewers: test-owner');
  expect(f.pass(['status'])).toContain('prevent_self_review: false');
});

it('rolls back the secrets when the policy changes after their write', () => {
  const f = fixture();
  f.pass(['environment', '--reviewer', 'test-owner']);
  const result = f.run(['setup', ...f.args], { FAKE_GH_CHANGE: 'secrets' });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('Removed the four secrets just written');
  expect(f.state().secrets).toEqual([]);
  expect(existsSync(f.backup)).toBe(true);
});

it('rolls back both variables when the policy changes after enabling signing', () => {
  const f = fixture();
  f.setup();
  const result = f.run(['enable', ...f.recovery], { FAKE_GH_CHANGE: 'enable' });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('Removed the signing variables just written');
  expect(f.state().enabled).toBe(false);
  expect(f.state().fingerprint).toBeUndefined();
  expect(f.state().secrets).toEqual(signing);
});

it('refuses a backup that fails authentication during recovery or enable', () => {
  const f = fixture();
  f.setup();
  f.write({ ...f.state(), secrets: [] });
  const damaged = readFileSync(f.backup);
  damaged[15] ^= 1;
  writeFileSync(f.backup, damaged);
  for (const step of ['resume', 'enable']) {
    const failed = f.run([step, ...f.recovery]);
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain('failed to authenticate or recover the backup');
    f.cleaned();
  }
  expect(f.state().secrets).toEqual([]);
  expect(f.state().enabled).toBe(false);
});

it('undo disables signing first and removes GitHub settings while preserving the backup', () => {
  const f = fixture();
  f.setup();
  f.pass(['enable', ...f.recovery]);
  expect(f.pass(['undo'])).toContain('does not cancel runs, recall signed artifacts, unregister a Play key, or erase local backups');
  expect(f.state()).toEqual({ environment: false, branches: [], secrets: [], enabled: false });
  expect(existsSync(f.backup)).toBe(true);
  expect(f.pass(['status'])).toBe('');
}, 20_000);
