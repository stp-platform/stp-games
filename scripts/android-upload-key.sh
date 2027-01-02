#!/usr/bin/env bash
# Owner-run setup for the shared Android upload key. GitHub operations require an explicit command.
set +x
set -euo pipefail
umask 077
ulimit -c 0
unset GH_DEBUG password keystore private_key plain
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
private_file() {
  local mode
  [[ -f $1 && ! -L $1 && -O $1 && -s $1 ]] || fail 'A required private file is missing or unsafe.'
  mode=$(stat -c '%a' -- "$1" 2>/dev/null || stat -f '%Lp' "$1") || fail 'Cannot inspect private file permissions.'
  [[ $mode == 600 || $mode == 400 ]] || fail 'Private input files must have mode 0600 or 0400.'
}

encrypt() {
  if [[ $protection == --recipient ]]; then
    gpg --no-options --batch --no-tty --trust-model always --recipient "$credential" --encrypt 2>/dev/null
  else
    gpg --no-options --batch --no-tty --no-symkey-cache --pinentry-mode loopback --passphrase-fd 3 \
      --cipher-algo AES256 --symmetric 3< "$credential" 2>/dev/null
  fi
}
decrypt() {
  if [[ $protection == --recipient ]]; then
    gpg --no-options --batch --no-tty --decrypt "$1" 2>/dev/null
  else
    gpg --no-options --batch --no-tty --no-symkey-cache --pinentry-mode loopback --passphrase-fd 3 \
      --decrypt "$1" 3< "$credential" 2>/dev/null
  fi
}

# Secret variables below are local to Bash. Builtin printf writes them to pipes, never an external argv.
payload() { builtin printf '%s\n' stp-android-upload-v1 "$password" "$keystore"; }
digest() { openssl dgst -sha256 -r; }

make_backup() {
  local private_key expected actual
  private_key=$(openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 2>/dev/null) || fail 'OpenSSL could not generate the upload key.'
  certificate=$(openssl req -new -x509 -config /dev/null -sha256 -days 10000 -subj '/CN=16987231 Canada Inc.' \
    -addext 'basicConstraints=critical,CA:FALSE' -addext 'keyUsage=critical,digitalSignature' -addext 'extendedKeyUsage=codeSigning' \
    -key /dev/fd/3 3< <(builtin printf '%s\n' "$private_key") 2>/dev/null) || fail 'OpenSSL could not create the upload certificate.'
  password=$(openssl rand -hex 32) || fail 'OpenSSL could not generate the store password.'
  keystore=$(openssl pkcs12 -export -name "$alias" -inkey /dev/fd/3 -in /dev/fd/4 -passout fd:5 \
    3< <(builtin printf '%s\n' "$private_key") 4< <(printf '%s\n' "$certificate") \
    5< <(builtin printf '%s\n' "$password") 2>/dev/null | openssl base64 -A) || fail 'OpenSSL could not create the PKCS12 store.'
  unset private_key
  partial=$(mktemp "$directory/.upload-backup.XXXXXXXX") || fail 'Cannot create the encrypted backup file.'
  expected=$(payload | digest) || fail 'Cannot digest the signing material.'
  payload | encrypt > "$partial" || fail 'Backup encryption failed.'
  actual=$(decrypt "$partial" | digest) || fail 'Backup did not decrypt. No secrets were sent.'
  [[ $expected == "$actual" ]] || fail 'The decrypted backup digest did not match. No secrets were sent.'
  chmod 600 -- "$partial"
  mv -- "$partial" "$backup"
  partial=''
  verified=true
}

load_backup() {
  local plain version
  private_file "$backup"
  plain=$(decrypt "$backup") || fail 'Cannot decrypt the encrypted backup.'
  IFS=$'\n' read -r -d '' version password keystore < <(builtin printf '%s\0' "$plain") || fail 'Cannot parse the encrypted backup.'
  unset plain
  [[ $version == stp-android-upload-v1 && $password =~ ^[0-9a-f]{64}$ && $keystore =~ ^[A-Za-z0-9+/]+={0,2}$ ]] ||
    fail 'The decrypted backup has an invalid format.'
  certificate=$(builtin printf '%s' "$keystore" | openssl base64 -d -A |
    openssl pkcs12 -passin fd:3 -clcerts -nokeys 3< <(builtin printf '%s\n' "$password") 2>/dev/null |
    openssl x509 -outform PEM 2>/dev/null) || fail 'Cannot open the backed-up PKCS12 store.'
  verified=true
}

require_certificate() {
  [[ -f $certificate_file && ! -L $certificate_file && $(cat -- "$certificate_file") == "$certificate" ]] ||
    fail 'The public certificate does not match this backup. Use resume to restore a missing certificate.'
}

write_certificate() {
  if [[ -e $certificate_file || -L $certificate_file ]]; then
    require_certificate
  else
    printf '%s\n' "$certificate" > "$certificate_file"
  fi
}

set_secret() {
  local name=$1
  gh secret set "$name" --repo "github.com/$repo" --env "$environment" >/dev/null 2>&1 ||
    fail "Could not set $name. Use status and resume with the same encrypted backup."
}

credentials() {
  [[ $# == 3 ]] || fail 'Expected an absolute directory and --recipient KEY_ID or --passphrase-file PATH.'
  need openssl; need gpg; need git
  directory=$(private_path "$1") || exit 1
  protection=$2
  case $protection in
    --recipient)
      [[ $3 =~ ^(0x)?[0-9A-Fa-f]{16,64}$ ]] || fail 'Use a long GPG key ID or fingerprint.'
      credential=$3 ;;
    --passphrase-file)
      credential=$(private_path "$3") || exit 1
      private_file "$credential" ;;
    *) fail 'Choose --recipient or --passphrase-file.' ;;
  esac
  backup=$directory/upload-backup.gpg
  certificate_file=$directory/upload-certificate.pem
}

report_install_exit() {
  local result=$? present name
  if [[ -n $partial ]]; then rm -f -- "$partial"; fi
  if (( result == 0 )); then return; fi
  if [[ $verified != true ]]; then
    printf '%s\n' 'No credentials were sent by this attempt. Any earlier backup is untouched.' >&2
    return
  fi
  printf '%s\n' "Verified encrypted backup remains at $backup." >&2
  if [[ -f $certificate_file ]]; then printf '%s\n' "Public certificate remains at $certificate_file." >&2; fi
  if present=$(secret_names_present); then
    for name in "${secret_names[@]}"; do
      if contains "$name" "$present"; then printf 'Protected secret present: %s\n' "$name" >&2; fi
    done
  else
    printf '%s\n' 'Cannot confirm which protected secrets were set. Run status before resuming.' >&2
  fi
}

install_credentials() {
  local mode=$1 existing variables name
  partial=''
  verified=false
  shift
  credentials "$@"
  require_main
  existing=$(secret_names_present) && variables=$(variable_names) || fail 'Cannot check existing signing settings.'
  ! contains ANDROID_SIGNING "$variables" || fail 'ANDROID_SIGNING already exists. Resolve it before installing signing material.'
  if [[ $mode == setup ]]; then
    for name in "${secret_names[@]}"; do
      ! contains "$name" "$existing" || fail "$name already exists. Use resume only with its original backup."
    done
    mkdir -m 700 -- "$directory" || fail 'Setup requires a new private directory.'
  else
    [[ -d $directory && ! -L $directory && -O $directory ]] || fail 'Resume requires the original private directory.'
    chmod 700 -- "$directory"
  fi
  trap report_install_exit EXIT
  if [[ $mode == setup ]]; then make_backup; else load_backup; fi
  write_certificate
  require_main
  builtin printf '%s' "$keystore" | set_secret ANDROID_KEYSTORE
  builtin printf '%s' "$password" | set_secret ANDROID_STORE_PASSWORD
  printf '%s' "$alias" | set_secret ANDROID_KEY_ALIAS
  builtin printf '%s' "$password" | set_secret ANDROID_KEY_PASSWORD
  unset keystore password
  trap - EXIT
  printf '%s\n' "Verified backup: $backup" "Public certificate: $certificate_file" 'Four protected secrets set. Signing still requires enable.'
}

enable() {
  local existing name
  credentials "$@"
  require_main
  [[ -d $directory && ! -L $directory && -O $directory ]] || fail 'Use the original private directory.'
  load_backup
  require_certificate
  unset keystore password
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
  *) fail 'Usage: android-upload-key.sh environment | setup|resume|enable DIRECTORY --recipient KEY_ID | --passphrase-file PATH | status | undo' ;;
esac
