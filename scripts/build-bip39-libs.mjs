#!/usr/bin/env node
/**
 * Browserify + uglify bundle for legacy `libs` global (deterministic post-patch).
 * Depends on `libs/combined/node_modules` populated by root `postinstall` (`npm ci --prefix libs/combined`).
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertPathExists,
  chainSpawnStages,
  waitSpawnStages,
  writeAtomicStream,
} from "./build-utils.mjs";

const MIN_BYTES = 450_000;

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const combinedDir = path.join(repoRoot, "libs", "combined");
const outfile = path.join(repoRoot, "src", "js", "bip39-libs.js");
const patchScript = path.join(repoRoot, "scripts", "patch-bip39-libs.mjs");
const combinedBin = path.join(combinedDir, "node_modules", ".bin");
const browserifyBin = path.join(combinedBin, "browserify");
const uglifyBin = path.join(combinedBin, "uglifyjs");

const env = {
  ...process.env,
  SOURCE_DATE_EPOCH: process.env.SOURCE_DATE_EPOCH ?? "0",
  PATH: `${combinedBin}${path.delimiter}${process.env.PATH ?? ""}`,
};

await assertPathExists(
  path.join(combinedDir, "node_modules"),
  "libs/combined/node_modules (run npm ci at repo root)",
);
await assertPathExists(browserifyBin, `browserify (${browserifyBin})`);
await assertPathExists(uglifyBin, `uglifyjs (${uglifyBin})`);

await writeAtomicStream(
  outfile,
  { minBytes: MIN_BYTES, label: "bip39-libs.js" },
  async (dest) => {
    const stages = chainSpawnStages(
      [
        {
          name: "browserify",
          command: browserifyBin,
          args: ["index.js", "--standalone", "libs"],
          cwd: combinedDir,
          env,
        },
        {
          name: "uglifyjs",
          command: uglifyBin,
          args: ["-c"],
          env,
        },
        {
          name: "patch-bip39-libs",
          command: process.execPath,
          args: [patchScript],
          env,
        },
      ],
      dest,
    );

    if (process.env.BIP39_TEST_INJECT_FAIL === "browserify") {
      stages[0].child.kill("SIGKILL");
    }

    await waitSpawnStages(stages);
  },
);