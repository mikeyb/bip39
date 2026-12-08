Once all code changes for this version have been committed, a release can be
created with the following steps.

## Releaser steps

1. Run the full test suite and ensure it passes:

   ```bash
   npm ci
   npx playwright install chromium
   npm run test:ci
   ```

2. Set the version in `src/index.html`.
3. Update `changelog.md`.
4. Build the standalone artifact reproducibly from a clean tree:

   ```bash
   python3 compile.py
   ```

5. Record and sign the artifact bytes (not only release notes):

   ```bash
   sha256sum bip39-standalone.html > bip39-standalone.html.sha256
   gpg --armor --detach-sign bip39-standalone.html
   ```

   This produces `bip39-standalone.html.asc`. Signing key: Mikey's release key
   (**REPLACE_WITH_MIKEY_RELEASE_KEY_FINGERPRINT** — full fingerprint here).

6. Optional but recommended: write release notes that include the same
   SHA-256 line from `bip39-standalone.html.sha256`, then clearsign that text
   for human-readable provenance on GitHub:

   ```bash
   gpg --clearsign /tmp/release-notes.txt
   ```

7. Commit with message `Release vX.Y.Z` (do not commit `bip39-standalone.html`;
   it is gitignored).
8. Tag the commit: `git tag X.Y.Z`
9. Push commits and tag: `git push && git push --tags`
10. Create a GitHub release from the tag. Attach:

    - `bip39-standalone.html`
    - `bip39-standalone.html.sha256`
    - `bip39-standalone.html.asc`
    - Clearsigned release notes (if used)
    - Changelog excerpt for this version

11. Before mirroring or announcing, download the **release assets** (not a
    local copy) and verify:

    ```bash
    sha256sum -c bip39-standalone.html.sha256
    gpg --verify bip39-standalone.html.asc bip39-standalone.html
    ```

12. Publish to any hosted locations (e.g. iancoleman.github.io/bip39) only
    after verification succeeds.
13. Announce (e.g. from @bip39tool) with version, download link, and SHA-256.

## Consumer verification

After downloading `bip39-standalone.html`, `bip39-standalone.html.sha256`, and
`bip39-standalone.html.asc` from the release:

```bash
sha256sum -c bip39-standalone.html.sha256
gpg --verify bip39-standalone.html.asc bip39-standalone.html
```

Import the maintainer's public key first if needed:

```bash
gpg --recv-keys REPLACE_WITH_MIKEY_RELEASE_KEY_FINGERPRINT
```

Both commands must succeed before opening the HTML file offline. The detached
signature binds the file you open; a checksum file alone does not prove who
published the artifact.