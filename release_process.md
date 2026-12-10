Releases are created automatically when a `v*` tag is pushed. The
[Release workflow](.github/workflows/release.yml) runs `npm run verify:repro`,
builds `bip39-standalone.html`, writes `SHA256SUMS`, creates Sigstore build
provenance attestations (GitHub artifact attestations, keyless via OIDC), and
uploads both files to the GitHub Release.

Use **Actions → Release → Run workflow** for a dry run: same build and
attestations, no release created.

## Signing identity

Release artifacts are bound to the GitHub Actions workflow via
`actions/attest-build-provenance` (Sigstore keyless through GitHub). A
maintainer GPG detached signature may be added in a future release; consumers
should rely on `gh attestation verify` until then.

## Maintainer steps (tagged release)

1. Land changes on `master` and confirm [CI](.github/workflows/ci.yml) is green.
2. Bump version in `src/index.html` and `changelog.md` as needed.
3. Commit, then tag and push only when ready to publish:

   ```bash
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

   Do not commit `bip39-standalone.html` (gitignored).

4. Wait for the Release workflow on the tag. It refuses to overwrite an
   existing release for the same tag.
5. Spot-check by downloading release assets and running
   `scripts/verify-release.sh` from the directory containing the downloads.

## Consumer verification

After downloading `bip39-standalone.html` and `SHA256SUMS` from the release:

```bash
sha256sum -c SHA256SUMS
gh attestation verify bip39-standalone.html --repo BuiltByGoat/bip39
```

Or run `scripts/verify-release.sh` from the download directory ([GitHub CLI](https://cli.github.com/) required).

Both commands must succeed before opening the HTML file offline. The attestation
proves the file was built by the official release workflow in this repository;
the checksum confirms the bytes were not corrupted in transit.

## Manual release (emergency only)

If automation is unavailable, build from a clean tree with `npm ci`,
`npm run verify:repro`, and `npm run build`, attach `bip39-standalone.html` and
a `SHA256SUMS` file, and document the exception in the release notes. Prefer
restoring the automated workflow for routine releases.