# Testing

This repository uses **Vitest** for official BIP vectors and **Playwright** (headless Chromium) against a locally built `bip39-standalone.html`. Tests are dev-only; they do not change application behavior.

## Requirements

- Node.js 20 or newer
- Chromium (installed via Playwright on first run)

## Install

```bash
npm ci
npx playwright install chromium
```

## Run all tests

```bash
npm run test:ci
```

This builds `bip39-standalone.html` (gitignored), runs Vitest, then Playwright.

Individual targets:

| Command | What it runs |
|---------|----------------|
| `npm test` | Vitest unit and vector tests |
| `npm run test:e2e` | Playwright golden and audit regression suite |
| `npm run build` | Esbuild bundles + deterministic standalone HTML (`postinstall` installs `libs/combined` from its lockfile) |
| `npm run verify:repro` | Two clean installs; same `bip39-standalone.html` sha256 |

## What is covered

- **Official vectors (Vitest):** Trezor `vectors.json` (all shipped languages), BIP32 vectors 1–4 and invalid-key vector 5 from [bip-0032.mediawiki](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki) (`test/fixtures/bip32-vectors.json` is not tool-generated), BIP44 path check, BIP85 examples, BIP38 encrypt/decrypt vectors. The bundled app `Mnemonic` path (`@scure/bip39`) is checked against the English Trezor seed and recorded sjcl parity fixtures.
- **Golden snapshot (Playwright):** First three BIP44 rows (address, pubkey, privkey) for the eleven keep-list coins from issue #20, using the standard abandon mnemonic. Snapshot lives in `test/fixtures/golden-v0.5.6.json`.
- **Audit regressions (Playwright):** Fixed issues #4, #9, #13 in `test/e2e/known-audit-failures.spec.ts`; A2 stale-state suite in `test/e2e/stale-state-a2.spec.ts`.
- **Input validation regressions (Playwright):** PBKDF2 rounds, BIP85 index, derivation path, and entropy edge cases from audit A1 (`test/e2e/input-validation-a1.spec.ts`).

## Refresh golden output

Only after a deliberate behavior change or bug fix:

```bash
npm run build:standalone
npm run capture:golden
git diff test/fixtures/golden-v0.5.6.json
```

If `BCH - Bitcoin Cash` rows are empty in the capture file, capture that coin in a fresh page load (coin switches after Dogecoin can leave stale network state that matches audit issue #9). The committed snapshot was taken from an isolated BCH load.

## Legacy Jasmine/Selenium suite

The older `tests/` tree (Jasmine + Firefox/Chrome WebDriver) is unchanged. New CI uses `npm test` only.