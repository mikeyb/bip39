#!/usr/bin/env node
/**
 * Deterministic post-process for browserified bip39-libs.js:
 * protobufjs inquire() uses eval to resolve require; use the in-scope require instead.
 */
import { readFileSync, writeFileSync } from "node:fs";

const target = process.argv[2];
const source = target
  ? readFileSync(target, "utf8")
  : await new Promise((resolve, reject) => {
      const chunks = [];
      process.stdin.on("data", (c) => chunks.push(c));
      process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      process.stdin.on("error", reject);
    });

const INQUIRE_EVAL = 'eval("quire".replace(/^/,"re"))';
const patched = source.split(INQUIRE_EVAL).join("require");
if (patched === source) {
  console.error(
    "patch-bip39-libs: protobufjs inquire eval pattern not found; leaving bundle unchanged",
  );
}

if (target) {
  writeFileSync(target, patched);
} else {
  process.stdout.write(patched);
}