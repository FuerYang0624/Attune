#!/bin/bash
# One-time opt-in on a personal Mac. Never used on a release runner.
set -euo pipefail
umask 077
export PATH=/usr/bin:/bin
name="Attune Local Code Signing"
keychain="$HOME/Library/Keychains/login.keychain-db"
config="$HOME/Library/Application Support/Attune/Signing"
pin="$config/local.sha1"
[[ "$(uname -s)" == Darwin && -f "$keychain" && -z "${CI:-}" ]] || exit 1
mkdir -p "$config"
[[ ! -L "$config" && -O "$config" && ! -L "$pin" ]] || exit 1

# Never silently replace a lost key or change a stored identity.
if [[ ! -e "$pin" ]]; then
    if security find-certificate -c "$name" "$keychain" >/dev/null 2>&1; then
        echo "An Attune certificate already exists. Check its fingerprint before restoring local.sha1." >&2
        exit 1
    fi
    tmp="$(mktemp -d)"
    trap 'rm -rf "$tmp"' EXIT
    cat > "$tmp/openssl.cnf" <<EOF
[req]
prompt = no
distinguished_name = dn
x509_extensions = purpose
[dn]
CN = $name
[purpose]
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
subjectKeyIdentifier = hash
EOF
    openssl req -new -newkey rsa:3072 -nodes -x509 -sha256 -days 7300 \
        -config "$tmp/openssl.cnf" -keyout "$tmp/private.pem" -out "$tmp/cert.pem"
    fingerprint="$(openssl x509 -in "$tmp/cert.pem" -noout -fingerprint -sha1 | cut -d= -f2 | tr -d :)"
    [[ "$fingerprint" =~ ^[0-9A-F]{40}$ ]]
    # Non-exportable after import. Only codesign is pre-authorized, no trust overrides.
    security import "$tmp/private.pem" -x -k "$keychain" -T /usr/bin/codesign
    rm -f "$tmp/private.pem"
    security import "$tmp/cert.pem" -k "$keychain"
    (set -o noclobber; printf '%s\n' "$fingerprint" > "$pin")
fi
fingerprint="$(cat "$pin")"
[[ "$fingerprint" =~ ^[0-9A-F]{40}$ ]]
security find-identity -p codesigning "$keychain" | grep -Fq "$fingerprint \"$name\""
echo "Attune local signing identity ready in the login keychain."
