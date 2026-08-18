import { spawn } from "node:child_process";
import readline from "node:readline";

const SERVICES = [
  {
    id: "backend",
    name: "BACKEND [FastAPI Sidecar - http://127.0.0.1:8000]",
    command: "python",
    args: ["-m", "uvicorn", "sidecar.app.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"],
  },
  {
    id: "frontend",
    name: "FRONTEND [Next.js App - http://localhost:3000]",
    command: "pnpm",
    args: ["run", "dev"],
  },
];

const MAX_LOGS = 500;
const logs = {
  backend: [],
  frontend: [],
};

const scrollOffsets = {
  backend: 0,
  frontend: 0,
};

let activeIndex = 0; // 0 = backend, 1 = frontend
let isExiting = false;
const processes = [];

// Enter alternate screen buffer & hide cursor
process.stdout.write("\x1b[?1049h\x1b[?25l");

function cleanup() {
  if (isExiting) return;
  isExiting = true;

  for (const proc of processes) {
    try {
      if (process.platform === "win32" && proc.pid) {
        spawn("taskkill", ["/pid", proc.pid.toString(), "/f", "/t"], { shell: true });
      } else if (proc) {
        proc.kill("SIGINT");
      }
    } catch {
      // Ignore cleanup error
    }
  }

  process.stdout.write("\x1b[?25h\x1b[?1049l");
  process.exit(0);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
process.on("exit", () => {
  process.stdout.write("\x1b[?25h\x1b[?1049l");
});

function appendLog(serviceId, text) {
  if (!text) return;
  const lines = text.toString().split(/\r?\n/);
  for (const line of lines) {
    if (!line && line.length === 0) continue;
    logs[serviceId].push(line);
    if (logs[serviceId].length > MAX_LOGS) {
      logs[serviceId].shift();
    }
  }
  render();
}

function startServices() {
  SERVICES.forEach((srv) => {
    appendLog(srv.id, `\x1b[36m[System] Đang khởi động ${srv.name}...\x1b[0m`);
    try {
      const proc = spawn(srv.command, srv.args, {
        stdio: ["pipe", "pipe", "pipe"],
        shell: true,
        env: { ...process.env, PYTHONUNBUFFERED: "1", FORCE_COLOR: "1" },
      });

      proc.stdout.on("data", (d) => appendLog(srv.id, d));
      proc.stderr.on("data", (d) => appendLog(srv.id, d));

      proc.on("error", (err) => {
        appendLog(srv.id, `\x1b[31m[LỖI KHỞI ĐỘNG]: ${err.message}\x1b[0m`);
      });

      proc.on("close", (code) => {
        appendLog(srv.id, `\x1b[33m[Tiến trình đã dừng với mã: ${code}]\x1b[0m`);
      });

      processes.push(proc);
    } catch (err) {
      appendLog(srv.id, `\x1b[31m[SPAWN ERROR]: ${err.message}\x1b[0m`);
    }
  });
}

function render() {
  if (isExiting) return;

  const cols = Math.max(60, process.stdout.columns || 100);
  const rows = Math.max(16, process.stdout.rows || 30);

  const availableRows = rows - 3;
  const panelHeight = Math.floor(availableRows / 2);

  let output = "\x1b[H"; // Move cursor to (0,0)

  // Header
  const title = " ⚡ VidTranslate Dev Runner ";
  const help = " [↑/↓] Chọn cửa sổ | [PgUp/PgDn] Cuộn log | [Ctrl+C] Thoát ";
  output += `\x1b[44m\x1b[37m\x1b[1m${title.padEnd(Math.max(0, cols - help.length))}${help}\x1b[0m\n`;

  SERVICES.forEach((srv, idx) => {
    const isActive = activeIndex === idx;
    const srvLogs = logs[srv.id];
    const borderCol = isActive ? "\x1b[1m\x1b[33m" : "\x1b[90m";
    const statusText = isActive ? " \x1b[30m\x1b[43m ● ĐANG THEO DÕI \x1b[0m" : "";

    const header = ` ${srv.name}${statusText}`;
    output += `${borderCol}┌─${header} ${"─".repeat(Math.max(0, cols - 30))}\x1b[0m\n`;

    const contentRows = Math.max(2, panelHeight - 2);
    const offset = scrollOffsets[srv.id];
    const totalLines = srvLogs.length;

    const startIdx = Math.max(0, totalLines - contentRows - offset);
    const endIdx = Math.max(0, totalLines - offset);
    const visibleLines = srvLogs.slice(startIdx, endIdx);

    for (let r = 0; r < contentRows; r++) {
      const rawLine = visibleLines[r] || "";
      // Strip ANSI escape codes to measure visible text width accurately
      const cleanLine = rawLine.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "");
      const pad = Math.max(0, cols - 4 - cleanLine.length);
      output += `${borderCol}│\x1b[0m ${rawLine}${" ".repeat(pad)} ${borderCol}│\x1b[0m\n`;
    }

    output += `${borderCol}└${"─".repeat(Math.max(0, cols - 2))}┘\x1b[0m\n`;
  });

  process.stdout.write(output);
}

// Enable raw mode for keyboard navigation
if (process.stdin.isTTY) {
  process.stdin.setRawMode(true);
  readline.emitKeypressEvents(process.stdin);

  process.stdin.on("keypress", (str, key) => {
    if (!key) return;

    if (key.ctrl && key.name === "c") {
      cleanup();
      return;
    }

    if (key.name === "up") {
      activeIndex = 0; // Select backend
      render();
    } else if (key.name === "down") {
      activeIndex = 1; // Select frontend
      render();
    } else if (key.name === "tab") {
      activeIndex = activeIndex === 0 ? 1 : 0;
      render();
    } else if (key.name === "pageup") {
      const srvId = SERVICES[activeIndex].id;
      scrollOffsets[srvId] = Math.min(logs[srvId].length - 5, scrollOffsets[srvId] + 5);
      render();
    } else if (key.name === "pagedown") {
      const srvId = SERVICES[activeIndex].id;
      scrollOffsets[srvId] = Math.max(0, scrollOffsets[srvId] - 5);
      render();
    } else if (key.name === "home") {
      const srvId = SERVICES[activeIndex].id;
      scrollOffsets[srvId] = Math.max(0, logs[srvId].length - 10);
      render();
    } else if (key.name === "end") {
      const srvId = SERVICES[activeIndex].id;
      scrollOffsets[srvId] = 0;
      render();
    }
  });
}

process.stdout.on("resize", render);

startServices();
render();
