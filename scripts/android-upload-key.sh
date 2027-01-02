#!/usr/bin/env bash
# Owner-run setup for the first Storybook Pinball upload key.
set +x
set -euo pipefail
umask 077
unset GH_DEBUG
export GH_PROMPT_DISABLED=1

repo=stp-platform/stp-games
environment=games-android
alias=upload

fail() { printf '%s\n' "$1" >&2; exit 1; }

mode=${1:-}
requested=${2:-}
[[ $# -eq 2 && ( $mode == setup || $mode == resume ) && $requested == /* && $requested != */ ]] ||
  fail 'Usage: bash scripts/android-upload-key.sh setup|resume /absolute/private/directory'
for tool in keytool openssl gh git; do
  command -v "$tool" >/dev/null || fail "Missing $tool. Install it on the owner’s machine and try again."
done

project=$(cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
parent=$(cd -P -- "$(dirname -- "$requested")" && pwd) || fail 'The parent directory must already exist.'
name=$(basename -- "$requested")
[[ $name != . && $name != .. ]] || fail 'Choose a dedicated private directory.'
directory=${parent%/}/$name
[[ $directory != "$project" && $directory != "$project/"* ]] || fail 'Keep the upload key outside the checkout.'
if git -C "$parent" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  fail 'Keep the upload key outside Git worktrees.'
fi

gh api --hostname github.com --silent "repos/$repo/environments/$environment" >/dev/null 2>&1 ||
  fail "Sign in to GitHub CLI and create the protected $environment environment in $repo first."

files=(upload.jks upload.jks.base64 store-password key-password key-alias upload-certificate.pem)
if [[ $mode == setup ]]; then
  existing=$(gh secret list --repo "github.com/$repo" --env "$environment" --json name --jq \
    'map(select(.name | IN("ANDROID_KEYSTORE", "ANDROID_STORE_PASSWORD", "ANDROID_KEY_ALIAS", "ANDROID_KEY_PASSWORD"))) | length' 2>/dev/null) ||
    fail 'Could not verify the environment secrets. Check GitHub CLI access.'
  [[ $existing == 0 ]] || fail 'An Android signing secret already exists. Check with the owner before using resume.'
  mkdir -m 700 -- "$directory" || fail 'Choose a new directory. Use resume with the original directory after an interrupted secret upload.'
  cleanup() {
    for file in "${files[@]}"; do rm -f -- "$directory/$file"; done
    rmdir -- "$directory"
  }
  trap cleanup EXIT
  openssl rand -hex 32 | tr -d '\n' > "$directory/store-password"
  openssl rand -hex 32 | tr -d '\n' > "$directory/key-password"
  printf '%s' "$alias" > "$directory/key-alias"
  keytool -genkeypair -storetype JKS -keystore "$directory/upload.jks" \
    -storepass:file "$directory/store-password" -keypass:file "$directory/key-password" \
    -alias "$alias" -keyalg RSA -keysize 2048 -sigalg SHA256withRSA -validity 10000 \
    -dname 'CN=Storybook Pinball Upload' >/dev/null 2>&1 || fail 'keytool could not generate the upload key.'
  keytool -exportcert -rfc -storetype JKS -keystore "$directory/upload.jks" \
    -storepass:file "$directory/store-password" -alias "$alias" \
    -file "$directory/upload-certificate.pem" >/dev/null 2>&1 || fail 'keytool could not export the public upload certificate.'
  openssl base64 -A -in "$directory/upload.jks" -out "$directory/upload.jks.base64"
else
  [[ -d $directory && ! -L $directory && -O $directory ]] || fail 'Resume requires your original private directory.'
  chmod 700 -- "$directory"
fi

for file in "${files[@]}"; do
  [[ -f $directory/$file && ! -L $directory/$file && -O $directory/$file && -s $directory/$file ]] ||
    fail "Missing or unsafe file: $file"
  chmod 600 -- "$directory/$file"
done
trap - EXIT

set_secret() {
  gh secret set "$1" --repo "github.com/$repo" --env "$environment" < "$directory/$2" >/dev/null 2>&1 ||
    fail "Could not set $1. Keep the original files and use resume after checking GitHub CLI access."
}
set_secret ANDROID_KEYSTORE upload.jks.base64
set_secret ANDROID_STORE_PASSWORD store-password
set_secret ANDROID_KEY_ALIAS key-alias
set_secret ANDROID_KEY_PASSWORD key-password
printf 'Set four signing secrets in %s. Back up the private directory before enabling signing.\n' "$environment"
