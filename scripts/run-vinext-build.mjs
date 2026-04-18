import { spawn } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

const cwd = process.cwd();
const distDir = join(cwd, "dist");
const outDir = join(cwd, "out");

function removeBuildArtifacts() {
  if (!existsSync(distDir)) {
    return;
  }

  rmSync(distDir, {
    recursive: true,
    force: true,
    maxRetries: 10,
    retryDelay: 150,
  });
}

function runVinextBuild() {
  removeBuildArtifacts();

  const isWindows = process.platform === "win32";
  const command = isWindows ? (process.env.ComSpec ?? "cmd.exe") : "pnpm";
  const args = isWindows
    ? ["/d", "/c", "pnpm", "exec", "vinext", "build"]
    : ["exec", "vinext", "build"];
  const child = spawn(command, args, {
    cwd,
    env: process.env,
    shell: false,
    stdio: ["inherit", "pipe", "pipe"],
  });

  let combinedOutput = "";

  child.stdout.on("data", (chunk) => {
    const text = chunk.toString();
    combinedOutput += text;
    process.stdout.write(chunk);
  });

  child.stderr.on("data", (chunk) => {
    const text = chunk.toString();
    combinedOutput += text;
    process.stderr.write(chunk);
  });

  child.on("error", (error) => {
    console.error(`[vinext-build] Failed to start vinext build: ${error.message}`);
    process.exit(1);
  });

  child.on("close", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }

    const buildCompleted =
      combinedOutput.includes("Build complete.") && existsSync(join(outDir, "index.html"));
    const windowsAsyncAssertion =
      process.platform === "win32" &&
      combinedOutput.includes("Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)");

    if (code === 0) {
      process.exit(0);
      return;
    }

    if (windowsAsyncAssertion && buildCompleted) {
      console.warn(
        "[vinext-build] vinext completed the build but exited with the known Windows async assertion. Treating it as success because /out was generated.",
      );
      process.exit(0);
      return;
    }

    process.exit(code ?? 1);
  });
}

runVinextBuild();
