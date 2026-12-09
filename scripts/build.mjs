#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const env = {
  ...process.env,
  SOURCE_DATE_EPOCH: process.env.SOURCE_DATE_EPOCH ?? "0",
};

const steps = [
  "scripts/build-bip39-libs.mjs",
  "scripts/build-bip39-mnemonic.mjs",
  "scripts/build-bip32-scure.mjs",
  "scripts/build-bip38-bip85-scure.mjs",
  "scripts/build-entropy-crack-time.mjs",
  "scripts/inline-standalone.mjs",
];

for (const script of steps) {
  const result = spawnSync(process.execPath, [path.join(repoRoot, script)], {
    cwd: repoRoot,
    env,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}