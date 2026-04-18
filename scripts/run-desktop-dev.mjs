import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const desktopArgs = ["--filter", "@trixty/desktop", "tauri", "dev"];
const scriptDir = dirname(fileURLToPath(import.meta.url));

function appendNodeOption(existing, flag) {
  const current = existing ?? "";
  if (current.includes(flag)) {
    return current.trim();
  }
  return `${current} ${flag}`.trim();
}

function run(command, args) {
  const env = {
    ...process.env,
    NODE_OPTIONS: appendNodeOption(process.env.NODE_OPTIONS, "--max-old-space-size=8192"),
    NEXT_DISABLE_TURBOPACK: process.env.NEXT_DISABLE_TURBOPACK ?? "1",
  };

  const child = spawn(command, args, {
    stdio: "inherit",
    shell: false,
    env,
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }

    process.exit(code ?? 1);
  });
}

if (process.platform !== "win32") {
  run("pnpm", desktopArgs);
} else {
  const wrapper = join(scriptDir, "run-desktop-dev.cmd");

  if (!existsSync(wrapper)) {
    throw new Error(`No se encontro el wrapper de Windows: ${wrapper}`);
  }

  run(process.env.ComSpec ?? "cmd.exe", ["/d", "/c", wrapper]);
}
