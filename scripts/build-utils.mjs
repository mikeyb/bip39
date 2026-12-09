#!/usr/bin/env node
/**
 * Shared build helpers: subprocess exit checks, atomic writes, minimum size guards.
 */
import { spawn } from "node:child_process";
import { constants as fsConstants, createWriteStream } from "node:fs";
import { access, rename, stat, unlink, writeFile } from "node:fs/promises";
import { finished } from "node:stream/promises";
import path from "node:path";

export async function assertPathExists(filePath, hint) {
  try {
    await access(filePath, fsConstants.F_OK);
  } catch {
    throw new Error(`${hint ?? filePath} not found`);
  }
}

export async function assertMinBytes(filePath, minBytes, label) {
  const st = await stat(filePath);
  if (st.size < minBytes) {
    throw new Error(`${label}: output too small (${st.size} < ${minBytes} bytes)`);
  }
}

/**
 * Write to a pid-scoped temp file in the same directory, validate size, then rename.
 * On failure the destination file is left unchanged.
 */
export async function writeAtomic(finalPath, body, { minBytes, label }) {
  const dir = path.dirname(finalPath);
  const tmp = path.join(dir, `.${path.basename(finalPath)}.tmp.${process.pid}`);
  try {
    await writeFile(tmp, body, typeof body === "string" ? "utf8" : undefined);
    await assertMinBytes(tmp, minBytes, label);
    await rename(tmp, finalPath);
  } catch (err) {
    await unlink(tmp).catch(() => {});
    throw err;
  }
}

/**
 * Stream pipeline output to a temp file; rename only after all stages exit 0 and size check passes.
 *
 * @param {(dest: import('node:stream').Writable) => Promise<void>} run
 */
export async function writeAtomicStream(finalPath, { minBytes, label }, run) {
  const dir = path.dirname(finalPath);
  const tmp = path.join(dir, `.${path.basename(finalPath)}.tmp.${process.pid}`);
  const dest = createWriteStream(tmp);
  try {
    await run(dest);
    await finished(dest);
    await assertMinBytes(tmp, minBytes, label);
    await rename(tmp, finalPath);
  } catch (err) {
    dest.destroy();
    await unlink(tmp).catch(() => {});
    throw err;
  }
}

export function waitClose(child, name) {
  return new Promise((resolve, reject) => {
    let stderr = "";
    if (child.stderr) {
      child.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
      });
    }
    child.on("error", (err) => {
      reject(new Error(`${name} failed to start: ${err.message}`));
    });
    child.on("close", (code, signal) => {
      if (code !== 0) {
        const detail = stderr.trim() ? `\n${stderr.trim()}` : "";
        reject(
          new Error(
            `${name} exited with code ${code ?? "null"}${signal ? ` (${signal})` : ""}${detail}`,
          ),
        );
        return;
      }
      resolve();
    });
  });
}

/** @typedef {{ name: string, command: string, args: string[], cwd?: string, env?: NodeJS.ProcessEnv, child?: import('node:child_process').ChildProcess }} SpawnStage */

export function startSpawnStage(name, command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: options.cwd,
    env: options.env,
    stdio: ["pipe", "pipe", "pipe"],
  });
  return { name, command, args, cwd: options.cwd, env: options.env, child };
}

/**
 * Connect stages in order; returns started stages (mutates .child on each).
 */
export function chainSpawnStages(stageDefs, stdoutDest) {
  /** @type {SpawnStage[]} */
  const stages = [];
  /** @type {import('node:child_process').ChildProcessWithoutNullStreams | undefined} */
  let previous;
  for (const def of stageDefs) {
    const stage = startSpawnStage(def.name, def.command, def.args, def);
    stages.push(stage);
    if (previous) {
      previous.stdout.pipe(stage.child.stdin);
      previous.stdout.on("error", () => {});
      stage.child.stdin.on("error", () => {});
    }
    previous = stage.child;
  }
  if (!previous) {
    throw new Error("chainSpawnStages: no stages");
  }
  previous.stdout.pipe(stdoutDest);
  previous.stdout.on("error", () => {});
  return stages;
}

export async function waitSpawnStages(stages) {
  await Promise.all(stages.map((s) => waitClose(s.child, s.name)));
}

export async function esbuildAtomic(outfile, options, { minBytes, label }) {
  const dir = path.dirname(outfile);
  const tmp = path.join(dir, `.${path.basename(outfile)}.tmp.${process.pid}`);
  const esbuild = await import("esbuild");
  try {
    await esbuild.build({ ...options, outfile: tmp });
    await assertMinBytes(tmp, minBytes, label);
    await rename(tmp, outfile);
  } catch (err) {
    await unlink(tmp).catch(() => {});
    throw err;
  }
}