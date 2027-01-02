#!/usr/bin/env bash
# Owner-run setup for the shared Android upload key. GitHub operations require an explicit command.
set +x
set -euo pipefail
umask 077
ulimit -c 0
unset GH_DEBUG TAR_OPTIONS
export GH_PROMPT_DISABLED=1

repo=stp-platform/stp-games
environment=games-android
repo_api="repos/$repo"
env_api="$repo_api/environments/$environment"
secret_names=(ANDROID_KEYSTORE ANDROID_STORE_PASSWORD ANDROID_KEY_ALIAS ANDROID_KEY_PASSWORD)
alias=upload

fail() { printf '%s\n' "$1" >&2; exit 1; }
api() { gh api --hostname github.com "$@" 2>/dev/null; }
need() { command -v "$1" >/dev/null || fail "Missing $1."; }
contains() { grep -Fxq -- "$1" < <(printf '%s\n' "$2"); }

environment_names() { api --paginate "$repo_api/environments" --jq '.environments[].name'; }
variable_names() { api --paginate "$repo_api/actions/variables" --jq '.variables[].name'; }
secret_names_present() { api --paginate "$env_api/secrets" --jq '.secrets[].name'; }
branch_policies() { api --paginate "$env_api/deployment-branch-policies" --jq '.branch_policies[] | [.name,.type] | @tsv'; }
required_reviewers() { api "$env_api" --jq '.protection_rules[] | select(.type == "required_reviewers") | .reviewers[] | [.type,.reviewer.id] | @tsv'; }
custom_branches() {
  api "$env_api" --jq '.deployment_branch_policy | .protected_branches == false and .custom_branch_policies == true';
}
require_main() {
  local policy branches
  policy=$(custom_branches) && branches=$(branch_policies) || fail 'Cannot read back the deployment protection.'
  [[ $policy == true && $branches == $'main\tbranch' ]] || fail 'The environment must allow exactly the main branch and no tags.'
}

create_environment() {
  local existing owner_type owner_login owner_id owners reviewer config reply rules branches
  existing=$(environment_names) || fail 'Cannot list repository environments.'
  rules=''
  if contains "$environment" "$existing"; then
    [[ $(custom_branches) == true ]] || fail 'The existing environment must limit deployment to exactly the main branch.'
    branches=$(branch_policies) || fail 'Cannot read the existing deployment branch policies.'
    [[ -z $branches || $branches == $'main\tbranch' ]] || fail 'The environment must allow exactly the main branch and no tags.'
    rules=$(required_reviewers) || fail 'Cannot read the existing required reviewers.'
  fi
  IFS=$'\t' read -r owner_type owner_login owner_id < <(api "$repo_api" --jq '[.owner.type,.owner.login,.owner.id] | @tsv') ||
    fail 'Cannot identify the repository owner.'
  reviewer=$owner_id
  if [[ $owner_type == Organization ]]; then
    owners=$(api --paginate "orgs/$owner_login/members?role=admin" --jq '.[] | [.login,.id] | @tsv') ||
      fail 'Cannot verify the organization owners.'
    if [[ $# == 2 ]]; then
      [[ $1 == --reviewer ]] || fail 'Expected --reviewer ORGANIZATION_OWNER_LOGIN.'
      reviewer=$(awk -F '\t' -v login="$2" '$1 == login { print $2 }' < <(printf '%s\n' "$owners"))
    else
      [[ $# == 0 && $owners != *$'\n'* ]] || fail 'Choose an organization owner with --reviewer ORGANIZATION_OWNER_LOGIN.'
      reviewer=${owners#*$'\t'}
    fi
  elif [[ $owner_type != User || $# != 0 ]]; then
    fail 'The reviewer must be the repository owner.'
  fi
  [[ $reviewer =~ ^[0-9]+$ ]] || fail 'Cannot verify the selected reviewer as a repository owner.'
  if ! contains "User"$'\t'"$reviewer" "$rules"; then
    [[ -z $rules ]] || fail 'A different required reviewer is configured. Review the environment in GitHub.'
    config='"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}'
    if ! reply=$(printf '{%s,"reviewers":[{"type":"User","id":%s}]}' "$config" "$reviewer" |
      gh api --hostname github.com --method PUT "$env_api" --input - 2>&1); then
      if ! grep -Eiq '(plan|unsupported|not supported|not available|upgrade)' < <(printf '%s\n' "$reply"); then
        fail 'GitHub refused the environment with its required reviewer. No signing material was sent.'
      fi
      printf '{%s}' "$config" | api --method PUT "$env_api" --input - --silent ||
        fail 'GitHub refused to create the environment. No signing material was sent.'
      printf '%s\n' 'GitHub did not support required reviewers. The workflow still requires main and explicit dispatch.'
    else
      rules=$(required_reviewers) || fail 'Cannot read back the required reviewer. No signing material was sent.'
      contains "User"$'\t'"$reviewer" "$rules" || fail 'The required owner reviewer was missing on read-back.'
    fi
  fi
  [[ $(custom_branches) == true ]] || fail 'GitHub did not record a custom deployment branch policy.'
  branches=$(branch_policies) || fail 'Cannot read the existing deployment branch policies.'
  if [[ -z $branches ]]; then
    printf '%s' '{"name":"main","type":"branch"}' |
      api --method POST "$env_api/deployment-branch-policies" --input - --silent ||
      fail 'The environment exists, but adding its main-only branch rule failed. Fix it before setup.'
  fi
  require_main
  printf '%s\n' 'The games-android deployment branch policy is main only.'
}

private_path() {
  local path=$1 parent name
  [[ $path == /* && $path != */ ]] || fail 'Use an absolute path in private storage outside Git and /tmp.'
  parent=$(cd -P -- "$(dirname -- "$path")" && pwd) || fail 'The parent directory must already exist.'
  name=$(basename -- "$path")
  [[ $name != . && $name != .. && $parent != /tmp && $parent != /tmp/* ]] || fail 'Use private storage outside /tmp.'
  if git -C "$parent" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    fail 'Keep signing material outside Git worktrees.'
  fi
  printf '%s/%s\n' "${parent%/}" "$name"
}
private_directory() {
  [[ -d $directory && ! -L $directory && -O $directory && $(stat -c '%a' -- "$directory") == 700 ]] ||
    fail 'Use the original owner-only directory (mode 0700).'
}

private_file() {
  [[ -f $1 && ! -L $1 && -O $1 && -s $1 && $(stat -c '%a' -- "$1") == 600 ]]
}

ram_dir=''
pending_backup=''
callback_pid=''
backup_saved=false
installing=false
archive_entries=(android-upload-format upload.p12 key-alias store-password key-password)
archive_version=stp-android-upload-v2

cleanup() {
  local result=$? present name
  if [[ -n $callback_pid ]]; then
    kill -KILL "$callback_pid" 2>/dev/null || :
    wait "$callback_pid" 2>/dev/null || :
  fi
  if [[ -n $ram_dir ]]; then rm -rf -- "$ram_dir"; fi
  if [[ -n $pending_backup ]]; then
    if [[ ! -e $pending_backup ]] && private_file "$backup"; then backup_saved=true; fi
    rm -f -- "$pending_backup"
  fi
  if (( result == 0 )) || [[ $installing != true ]]; then return; fi
  if [[ $backup_saved != true ]]; then
    printf '%s\n' 'No credentials were sent. If an empty owner directory remains, remove it before retrying setup.' >&2
    return
  fi
  printf 'Encrypted backup remains at %s.\n' "$backup" >&2
  if [[ -f $certificate_file ]]; then printf 'Public certificate remains at %s.\n' "$certificate_file" >&2; fi
  printf 'To resume with the original key, run:\n  bash %q status\n  bash %q resume %q --restore-command /absolute/path/to/sae1-restore\n' \
    "$0" "$0" "$directory" >&2
  if present=$(secret_names_present); then
    for name in "${secret_names[@]}"; do
      if contains "$name" "$present"; then printf 'Protected secret present: %s\n' "$name" >&2; fi
    done
  fi
}

swap_blocked_by_cgroup() {
  local hierarchy controllers path limit
  while IFS=: read -r hierarchy controllers path; do
    [[ $hierarchy == 0 && -z $controllers ]] || continue
    [[ $path == /* && $path/ != */../* ]] || return 1
    path=${path%/}
    while :; do
      if ! { IFS= read -r limit < "/sys/fs/cgroup$path/memory.swap.max"; } 2>/dev/null; then
        return 1
      fi
      [[ $limit == 0 ]] && return 0
      [[ $limit == max || $limit =~ ^[0-9]+$ ]] || return 1
      [[ -n $path ]] || return 1
      path=${path%/*}
    done
  done < /proc/self/cgroup
  return 1
}

open_ram() {
  local filesystem options script
  filesystem=$(stat -f -c '%T' -- /dev/shm 2>/dev/null) || fail 'A memory-backed /dev/shm is required.'
  [[ -d /dev/shm && ! -L /dev/shm && ( $filesystem == tmpfs || $filesystem == ramfs ) ]] ||
    fail 'A memory-backed /dev/shm is required.'
  if [[ $filesystem == tmpfs ]]; then
    options=$(findmnt -n -o FS-OPTIONS --target /dev/shm 2>/dev/null) ||
      fail 'Cannot read the /dev/shm mount options.'
    if [[ ,$options, != *,noswap,* ]] &&
      ! awk 'NR > 1 { exit 1 } END { if (NR == 0) exit 1 }' /proc/swaps &&
      ! swap_blocked_by_cgroup 2>/dev/null; then
      script=$(realpath -- "${BASH_SOURCE[0]}") || fail 'Cannot resolve the absolute script path.'
      printf '%s\n' 'Active swap could write /dev/shm to disk. Start this command with a zero swap limit:' >&2
      printf '  systemd-run --user --pipe --wait --collect -p MemorySwapMax=0 -p LimitCORE=0 bash %q' "$script" >&2
      printf ' %q' "$@" >&2
      printf '\n' >&2
      exit 1
    fi
  fi
  trap cleanup EXIT
  trap 'exit 129' HUP
  trap 'exit 130' INT
  trap 'exit 143' TERM
  ram_dir=$(mktemp -d /dev/shm/stp-android-upload.XXXXXXXXXX 2>/dev/null) ||
    fail 'Cannot create a private directory in /dev/shm.'
  [[ $(stat -c '%a' -- "$ram_dir") == 700 ]] || fail 'The RAM directory must have mode 0700.'
  export TMPDIR=$ram_dir
  archive=$ram_dir/credentials.tar
}

run_callback() {
  "$callback" "$1" "$2" </dev/null >/dev/null 2>&1 &
  callback_pid=$!
  local result=0
  wait "$callback_pid" || result=$?
  callback_pid=''
  return "$result"
}

make_archive() {
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$ram_dir/key.pem" 2>/dev/null ||
    fail 'OpenSSL could not generate the upload key.'
  openssl req -new -x509 -config /dev/null -sha256 -days 10000 -subj '/CN=16987231 Canada Inc.' \
    -addext 'basicConstraints=critical,CA:FALSE' -addext 'keyUsage=critical,digitalSignature' -addext 'extendedKeyUsage=codeSigning' \
    -key "$ram_dir/key.pem" -out "$ram_dir/certificate.pem" 2>/dev/null ||
    fail 'OpenSSL could not create the upload certificate.'
  openssl rand -hex -out "$ram_dir/random" 32 || fail 'OpenSSL could not generate the store password.'
  tr -d '\n' < "$ram_dir/random" > "$ram_dir/store-password"
  cp -- "$ram_dir/store-password" "$ram_dir/key-password"
  printf '%s' "$alias" > "$ram_dir/key-alias"
  printf '%s\n' "$archive_version" > "$ram_dir/android-upload-format"
  openssl pkcs12 -export -name "$alias" -inkey "$ram_dir/key.pem" -in "$ram_dir/certificate.pem" \
    -passout "file:$ram_dir/store-password" -out "$ram_dir/upload.p12" 2>/dev/null ||
    fail 'OpenSSL could not create the PKCS12 store.'
  rm -- "$ram_dir/key.pem" "$ram_dir/random"
  tar -cf "$archive" -C "$ram_dir" -- "${archive_entries[@]}" || fail 'Cannot assemble the recovery archive.'
  (cd -- "$ram_dir" && rm -- certificate.pem "${archive_entries[@]}")
}

check_ciphertext() {
  local encrypted=$1
  private_file "$encrypted" || fail 'Backup output must be a nonempty, owner-owned regular file with mode 0600.'
  if cmp -s -- "$archive" "$encrypted"; then
    fail 'Backup output is identical to the clear archive.'
  else
    [[ $? == 1 ]] || fail 'Cannot compare the backup with the source archive.'
  fi
  {
    printf '%s\n' "$archive_version" "${archive_entries[@]}" ustar "$alias" 'BEGIN PRIVATE KEY' 'BEGIN RSA PRIVATE KEY'
    cat -- "$ram_dir/store-password"
    printf '\n'
  } > "$ram_dir/clear-markers"
  if LC_ALL=C grep -aFq -f "$ram_dir/clear-markers" -- "$encrypted"; then
    fail 'Backup output contains a clear archive or credential marker.'
  else
    [[ $? == 1 ]] || fail 'Cannot check the backup for clear markers.'
  fi
}

save_backup() {
  local candidate=$ram_dir/upload-backup.sae1 expected actual
  expected=$(openssl dgst -sha256 < "$archive") || fail 'Cannot read the recovery archive.'
  printf '%s\n' 'Waiting for the backup command to encrypt the recovery archive and verify its own copy.'
  run_callback "$archive" "$candidate" || fail 'The backup command failed. No credentials were sent.'
  actual=$(openssl dgst -sha256 < "$archive") || fail 'The backup command removed the recovery archive.'
  [[ $expected == "$actual" ]] || fail 'The backup command changed the recovery archive.'
  load_archive
  check_ciphertext "$candidate"
  pending_backup=$(mktemp "$directory/.upload-backup.XXXXXXXX") || fail 'Cannot stage the encrypted backup.'
  cat -- "$candidate" > "$pending_backup" || fail 'Cannot copy the encrypted backup.'
  cmp -s -- "$candidate" "$pending_backup" || fail 'The saved backup differs from the verified output.'
  mv -T -- "$pending_backup" "$backup" || fail 'Cannot save the encrypted backup.'
  backup_saved=true
  pending_backup=''
}

load_archive() {
  local entry expected actual
  private_file "$archive" || fail 'The recovery archive must be a nonempty regular file with mode 0600.'
  expected=$(printf '%s\n' "${archive_entries[@]}")
  actual=$(tar -tf "$archive" 2>/dev/null) || fail 'The restored archive is unreadable.'
  [[ $actual == "$expected" ]] || fail 'The restored archive has unexpected entries.'
  for entry in "${archive_entries[@]}"; do
    tar -xOf "$archive" -- "$entry" > "$ram_dir/$entry" 2>/dev/null || fail 'Cannot read a recovery archive entry.'
  done
  [[ $(cat -- "$ram_dir/android-upload-format") == "$archive_version" &&
    $(cat -- "$ram_dir/key-alias") == "$alias" &&
    $(stat -c '%s' -- "$ram_dir/store-password") == 64 ]] &&
    LC_ALL=C grep -aExq '[a-f0-9]{64}' "$ram_dir/store-password" &&
    cmp -s -- "$ram_dir/store-password" "$ram_dir/key-password" ||
    fail 'The recovered upload key metadata is invalid.'
  openssl pkcs12 -in "$ram_dir/upload.p12" -passin "file:$ram_dir/store-password" \
    -clcerts -nokeys 2>/dev/null | openssl x509 -out "$ram_dir/certificate.pem" 2>/dev/null ||
    fail 'The recovered PKCS12 store or its password is invalid.'
}

restore_backup() {
  private_file "$backup" || fail 'The original encrypted backup is missing or does not have mode 0600.'
  backup_saved=true
  printf '%s\n' 'Waiting for the restore command to authenticate and recover the archive into RAM.'
  run_callback "$backup" "$archive" || fail 'The restore command failed to authenticate or recover the backup.'
  load_archive
  check_ciphertext "$backup"
}

write_or_check_certificate() {
  if [[ -e $certificate_file || -L $certificate_file || $1 == enable ]]; then
    [[ -f $certificate_file && ! -L $certificate_file ]] && cmp -s -- "$ram_dir/certificate.pem" "$certificate_file" ||
      fail 'The public certificate is missing or does not match this backup. Resume can restore a missing certificate.'
  else
    (set -C; cat -- "$ram_dir/certificate.pem" > "$certificate_file") ||
      fail 'Cannot save the public certificate.'
  fi
}

set_secret() {
  local name=$1
  gh secret set "$name" --repo "github.com/$repo" --env "$environment" >/dev/null 2>&1 ||
    fail "Could not set $name."
}

credentials() {
  local flag=$1
  shift
  [[ $# == 3 && $2 == "$flag" ]] || fail "Expected DIRECTORY $flag /absolute/path/to/executable."
  need openssl; need git; need tar
  [[ $3 == /* && -f $3 && -x $3 ]] || fail 'The callback must be an absolute path to an executable file.'
  callback=$3
  directory=$(private_path "$1") || exit 1
  backup=$directory/upload-backup.sae1
  certificate_file=$directory/upload-certificate.pem
}

require_signing_disabled() {
  local variables
  variables=$(variable_names) || fail 'Cannot check the signing variable.'
  ! contains ANDROID_SIGNING "$variables" || fail 'ANDROID_SIGNING already exists. Resolve it before installing signing material.'
}

install_credentials() {
  local mode=$1 flag=--restore-command existing name
  shift
  if [[ $mode == setup ]]; then flag=--backup-command; fi
  credentials "$flag" "$@"
  require_main
  require_signing_disabled
  if [[ $mode == setup ]]; then
    existing=$(secret_names_present) || fail 'Cannot check existing signing secrets.'
    for name in "${secret_names[@]}"; do
      ! contains "$name" "$existing" || fail "$name already exists. Use resume only with its original backup."
    done
  else
    private_directory
  fi
  open_ram "$mode" "$@"
  installing=true
  if [[ $mode == setup ]]; then
    mkdir -m 700 -- "$directory" || fail 'Setup requires a new private directory.'
    make_archive
    save_backup
  else
    restore_backup
  fi
  write_or_check_certificate "$mode"
  require_main
  require_signing_disabled
  openssl base64 -A -in "$ram_dir/upload.p12" | set_secret ANDROID_KEYSTORE
  set_secret ANDROID_STORE_PASSWORD < "$ram_dir/store-password"
  set_secret ANDROID_KEY_ALIAS < "$ram_dir/key-alias"
  set_secret ANDROID_KEY_PASSWORD < "$ram_dir/key-password"
  printf '%s\n' "Encrypted backup: $backup" "Public certificate: $certificate_file" 'Four protected secrets set. Signing still requires enable.'
}

enable() {
  local existing name
  credentials --restore-command "$@"
  require_main
  private_directory
  open_ram enable "$@"
  restore_backup
  write_or_check_certificate enable
  existing=$(secret_names_present) || fail 'Cannot list the environment secrets.'
  for name in "${secret_names[@]}"; do contains "$name" "$existing" || fail "Missing $name."; done
  require_main
  printf '%s' enabled | gh variable set ANDROID_SIGNING --repo "github.com/$repo" >/dev/null 2>&1 ||
    fail 'Could not enable signing. The encrypted backup and the four secrets remain.'
  printf '%s\n' 'Signing enabled for manual single-app dispatches on main.'
}

status() {
  local existing
  existing=$(environment_names) || fail 'Cannot list repository environments.'
  if contains "$environment" "$existing"; then
    api "$env_api" --jq '[.name,.created_at,.updated_at] | @tsv' || fail 'Cannot read environment metadata.'
    api --paginate "$env_api/secrets" --jq '.secrets[] | select(.name | IN("ANDROID_KEYSTORE","ANDROID_STORE_PASSWORD","ANDROID_KEY_ALIAS","ANDROID_KEY_PASSWORD")) | [.name,.created_at,.updated_at] | @tsv' ||
      fail 'Cannot read secret metadata.'
  fi
  api --paginate "$repo_api/actions/variables" --jq '.variables[] | select(.name == "ANDROID_SIGNING") | [.name,.created_at,.updated_at] | @tsv' ||
    fail 'Cannot read variable metadata.'
}

undo() {
  local environments variables existing other name
  environments=$(environment_names) && variables=$(variable_names) || fail 'Cannot read the current GitHub settings.'
  if contains ANDROID_SIGNING "$variables"; then
    api --method DELETE "$repo_api/actions/variables/ANDROID_SIGNING" --silent || fail 'Could not remove ANDROID_SIGNING.'
  fi
  if contains "$environment" "$environments"; then
    existing=$(secret_names_present) && other=$(api --paginate "$env_api/variables" --jq '.variables[].name') ||
      fail 'Could not inspect the environment before deleting it.'
    for name in "${secret_names[@]}"; do
      if contains "$name" "$existing"; then
        api --method DELETE "$env_api/secrets/$name" --silent || fail "Could not remove $name. Run status and retry undo."
      fi
    done
    existing=$(secret_names_present) || fail 'Could not verify secret removal.'
    [[ -z $existing && -z $other ]] || fail 'Other settings remain in this environment. The signing variable and four signing secrets were removed.'
    api --method DELETE "$env_api" --silent || fail 'Could not remove the environment. Run status and retry undo.'
  fi
  environments=$(environment_names) && variables=$(variable_names) || fail 'Could not verify removal.'
  ! contains "$environment" "$environments" && ! contains ANDROID_SIGNING "$variables" || fail 'Some signing settings still exist.'
  printf '%s\n' 'Signing settings removed. This does not cancel runs, recall signed artifacts, unregister a Play key, or erase local backups.'
}

need gh
case ${1:-} in
  environment) shift; create_environment "$@" ;;
  setup|resume) install_credentials "$@" ;;
  enable) shift; enable "$@" ;;
  status|undo) [[ $# == 1 ]] || fail 'Unexpected argument.'; "$1" ;;
  *) fail 'Usage: android-upload-key.sh environment | setup DIRECTORY --backup-command EXECUTABLE | resume|enable DIRECTORY --restore-command EXECUTABLE | status | undo' ;;
esac
