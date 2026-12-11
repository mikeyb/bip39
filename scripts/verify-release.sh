#!/usr/bin/env bash
# Verify release assets downloaded from GitHub (same directory as this script's cwd).
set -euo pipefail

if [[ ! -f bip39-standalone.html || ! -f SHA256SUMS ]]; then
  echo "Expected bip39-standalone.html and SHA256SUMS in the current directory." >&2
  exit 1
fi

sha256sum -c SHA256SUMS
gh attestation verify bip39-standalone.html --repo BuiltByGoat/bip39
echo "Checksum and GitHub artifact attestation OK."