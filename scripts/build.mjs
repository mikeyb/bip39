#!/usr/bin/env node
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const env = {
  ...process.env,
  SOURCE_DATE_EPOCH: process.env.SOURCE_DATE_EPOCH ?? "0",
};

function run(command) {
  execSync(command, { cwd: repoRoot, stdio: "inherit", env });
}

run("node scripts/build-bip39-libs.mjs");
run("node scripts/build-bip39-mnemonic.mjs");
run("node scripts/build-bip32-scure.mjs");
run("node scripts/build-bip38-bip85-scure.mjs");
run("node scripts/build-entropy-crack-time.mjs");
run("node scripts/inline-standalone.mjs");