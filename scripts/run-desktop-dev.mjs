import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const DESKTOP_DEV_PORT = 1420;
const desktopArgs = ["--filter", "@trixty/desktop", "tauri", "dev"];
const scriptDir = dirname(fileURLToPath(import.meta.url));
const workspacePattern = new RegExp(
  process
    .cwd()
    .split(/[\\/]+/)
    .map((segment) => segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("[\\\\/]"),
  "i",
);

function appendNodeOption(existing, flag) {
  const current = existing ?? "";
  if (current.includes(flag)) {
    return current.trim();
  }
  return `${current} ${flag}`.trim();
}

function runCommand(command, args, { allowFailure = false } = {}) {
  const child = spawn(command, args, {
    stdio: ["ignore", "pipe", "pipe"],
    shell: false,
  });

  return new Promise((resolve, reject) => {
    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0 || allowFailure) {
        resolve({ code: code ?? 0, stdout, stderr });
        return;
      }

      reject(new Error(stderr || stdout || `Command failed: ${command}`));
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function getWindowsListeningPids(port) {
  const { stdout } = await runCommand("netstat", ["-ano", "-p", "tcp"], {
    allowFailure: true,
  });

  const pids = new Set();

  for (const line of stdout.split(/\r?\n/)) {
    if (!line.includes("LISTENING") || !line.includes(`:${port}`)) {
      continue;
    }

    const parts = line.trim().split(/\s+/);
    const pid = Number.parseInt(parts.at(-1) ?? "", 10);

    if (Number.isInteger(pid) && pid > 0 && pid !== process.pid) {
      pids.add(pid);
    }
  }

  return [...pids];
}

async function getWindowsProcessInfo(pid) {
  const command = [
    `$process = Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}"`,
    "if ($null -eq $process) { exit 0 }",
    "@{ Name = $process.Name; CommandLine = $process.CommandLine } | ConvertTo-Json -Compress",
  ].join("; ");

  const { stdout } = await runCommand("powershell", ["-NoProfile", "-Command", command], {
    allowFailure: true,
  });

  const json = stdout.trim();

  if (!json) {
    return null;
  }

  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isTrixtyDevProcess(processInfo) {
  const details = `${processInfo?.Name ?? ""} ${processInfo?.CommandLine ?? ""}`;

  return (
    /trixtyide(?:\.exe)?/i.test(details) ||
    /vinext(?:\.cmd)?\s+dev/i.test(details) ||
    /vite(?:\.cmd)?/i.test(details) ||
    /next(?:\.cmd)?\s+dev/i.test(details) ||
    /@trixty\/desktop/i.test(details) ||
    workspacePattern.test(details)
  );
}

async function killWindowsProcess(pid) {
  await runCommand("taskkill", ["/PID", String(pid), "/T", "/F"], {
    allowFailure: true,
  });
}

async function ensureDesktopPortAvailable(port) {
  if (process.platform !== "win32") {
    return;
  }

  const pids = await getWindowsListeningPids(port);

  if (pids.length === 0) {
    return;
  }

  for (const pid of pids) {
    const processInfo = await getWindowsProcessInfo(pid);

    if (processInfo && isTrixtyDevProcess(processInfo)) {
      console.log(
        `[desktop] Liberando el puerto ${port} de un proceso previo: ${processInfo.Name} (${pid})`,
      );
      await killWindowsProcess(pid);
      continue;
    }

    const description = processInfo?.CommandLine ?? processInfo?.Name ?? `PID ${pid}`;
    throw new Error(
      `[desktop] El puerto ${port} ya esta en uso por otro proceso y Tauri necesita ese puerto fijo.\n` +
        `Cierra ese proceso y vuelve a ejecutar el comando.\n` +
        `Proceso detectado: ${description}`,
    );
  }

  await sleep(750);

  const remainingPids = await getWindowsListeningPids(port);

  if (remainingPids.length > 0) {
    throw new Error(
      `[desktop] No pude liberar el puerto ${port}. Cierra cualquier servidor previo y vuelve a intentar.`,
    );
  }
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

async function main() {
  await ensureDesktopPortAvailable(DESKTOP_DEV_PORT);

  if (process.platform !== "win32") {
    run("pnpm", desktopArgs);
    return;
  }

  const wrapper = join(scriptDir, "run-desktop-dev.cmd");

  if (!existsSync(wrapper)) {
    throw new Error(`No se encontro el wrapper de Windows: ${wrapper}`);
  }

  run(process.env.ComSpec ?? "cmd.exe", ["/d", "/c", wrapper]);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
