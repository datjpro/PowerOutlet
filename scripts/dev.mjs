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

const MAX_LOGS = 600;
const logs = {
  backend: [],
  frontend: [],
};

const scrollOffsets = {
  backend: 0,
  frontend: 0,
};

const serviceState = {
  backend: { proc: null, status: "stopped" },
  frontend: { proc: null, status: "stopped" },
};

let activeIndex = 0; // 0 = backend, 1 = frontend
let isExiting = false;

// Enter alternate screen buffer & hide cursor
process.stdout.write("\x1b[?1049h\x1b[?25l");

function killProcess(proc, callback) {
  if (!proc) {
    if (callback) callback();
    return;
  }
  try {
    if (process.platform === "win32" && proc.pid) {
      const killer = spawn("taskkill", ["/pid", proc.pid.toString(), "/f", "/t"], { shell: true });
      killer.on("close", () => {
        if (callback) callback();
      });
      killer.on("error", () => {
        if (callback) callback();
      });
    } else {
      proc.kill("SIGINT");
      if (callback) callback();
    }
  } catch {
    if (callback) callback();
  }
}

function cleanup() {
  if (isExiting) return;
  isExiting = true;

  SERVICES.forEach((srv) => {
    killProcess(serviceState[srv.id].proc);
  });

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

function startService(serviceId) {
  const srv = SERVICES.find((s) => s.id === serviceId);
  if (!srv) return;

  serviceState[serviceId].status = "running";
  appendLog(serviceId, `\x1b[36m[System] Đang khởi động ${srv.name}...\x1b[0m`);

  try {
    const proc = spawn(srv.command, srv.args, {
      stdio: ["pipe", "pipe", "pipe"],
      shell: true,
      env: { ...process.env, PYTHONUNBUFFERED: "1", FORCE_COLOR: "1" },
    });

    proc.stdout.on("data", (d) => appendLog(srv.id, d));
    proc.stderr.on("data", (d) => appendLog(srv.id, d));

    proc.on("error", (err) => {
      serviceState[srv.id].status = "error";
      appendLog(srv.id, `\x1b[31m[LỖI KHỞI ĐỘNG]: ${err.message}\x1b[0m`);
      render();
    });

    proc.on("close", (code) => {
      if (serviceState[srv.id].status !== "restarting") {
        serviceState[srv.id].status = "stopped";
        appendLog(srv.id, `\x1b[33m[Tiến trình đã dừng với mã: ${code}]\x1b[0m`);
      }
      render();
    });

    serviceState[serviceId].proc = proc;
  } catch (err) {
    serviceState[serviceId].status = "error";
    appendLog(serviceId, `\x1b[31m[SPAWN ERROR]: ${err.message}\x1b[0m`);
  }
  render();
}

function restartService(serviceId) {
  const srv = SERVICES.find((s) => s.id === serviceId);
  if (!srv) return;

  appendLog(serviceId, `\x1b[33m[System] Đang khởi động lại ${srv.name} (phím 'r')...\x1b[0m`);
  serviceState[serviceId].status = "restarting";
  render();

  const currentProc = serviceState[serviceId].proc;
  serviceState[serviceId].proc = null;

  killProcess(currentProc, () => {
    setTimeout(() => {
      startService(serviceId);
    }, 600);
  });
}

function stopService(serviceId) {
  const srv = SERVICES.find((s) => s.id === serviceId);
  if (!srv) return;

  appendLog(serviceId, `\x1b[31m[System] Đang dừng tiến trình ${srv.name} (phím 'x')...\x1b[0m`);
  serviceState[serviceId].status = "stopped";
  const currentProc = serviceState[serviceId].proc;
  serviceState[serviceId].proc = null;
  killProcess(currentProc);
  render();
}

function render() {
  if (isExiting) return;

  const cols = Math.max(70, process.stdout.columns || 100);
  const rows = Math.max(16, process.stdout.rows || 30);

  // Top header: 1 row, Bottom footer: 2 rows
  const availableRows = rows - 4;
  const panelHeight = Math.floor(availableRows / 2);

  let output = "\x1b[H"; // Move cursor to (0,0)

  // Top Header Bar
  const title = " ⚡ VidTranslate Dev Runner (Split Dashboard) ";
  const activeSrvName = SERVICES[activeIndex].name.split("[")[0].trim();
  const topInfo = ` [Đang chọn: ${activeSrvName} - Bấm 1/2 hoặc Tab để đổi] `;
  output += `\x1b[44m\x1b[37m\x1b[1m${title.padEnd(Math.max(0, cols - topInfo.length))}${topInfo}\x1b[0m\n`;

  SERVICES.forEach((srv, idx) => {
    const isActive = activeIndex === idx;
    const srvLogs = logs[srv.id];
    const borderCol = isActive ? "\x1b[1m\x1b[33m" : "\x1b[90m";

    const st = serviceState[srv.id].status;
    const statusBadge =
      st === "running"
        ? "\x1b[32m● RUNNING\x1b[0m"
        : st === "restarting"
        ? "\x1b[33m⟳ RESTARTING...\x1b[0m"
        : "\x1b[31m■ STOPPED\x1b[0m";

    const focusBadge = isActive ? " \x1b[30m\x1b[43m ● ĐANG CHỌN (Cuộn chuột/Lên/Xuống để xem log) \x1b[0m" : "";

    const header = ` [Phím ${idx + 1}] ${srv.name} [${statusBadge}]${focusBadge}`;
    output += `${borderCol}┌─${header} ${"─".repeat(Math.max(0, cols - 50))}\x1b[0m\n`;

    const contentRows = Math.max(2, panelHeight - 2);
    const offset = scrollOffsets[srv.id];
    const totalLines = srvLogs.length;

    const startIdx = Math.max(0, totalLines - contentRows - offset);
    const endIdx = Math.max(0, totalLines - offset);
    const visibleLines = srvLogs.slice(startIdx, endIdx);

    for (let r = 0; r < contentRows; r++) {
      const rawLine = visibleLines[r] || "";
      const cleanLine = rawLine.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "");
      const pad = Math.max(0, cols - 4 - cleanLine.length);
      output += `${borderCol}│\x1b[0m ${rawLine}${" ".repeat(pad)} ${borderCol}│\x1b[0m\n`;
    }

    output += `${borderCol}└${"─".repeat(Math.max(0, cols - 2))}┘\x1b[0m\n`;
  });

  // Bottom Interactive Guide Bar
  const footerTitle = " ⌨ PHÍM TẮT: ";
  const footerHelp =
    "[1 / 2 / Tab]: Đổi ô chọn  |  [Lăn chuột / ↑ / ↓]: Cuộn log  |  [r]: Restart ô này  |  [x]: Dừng  |  [s]: Bật  |  [c]: Xóa log  |  [Ctrl+C]: Thoát";
  const fullFooter = `${footerTitle}${footerHelp}`;
  output += `\x1b[100m\x1b[97m\x1b[1m${fullFooter.padEnd(cols)}\x1b[0m`;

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

    const currentId = SERVICES[activeIndex].id;

    // Switch Active Window: Tab, 1, 2, Left, Right
    if (key.name === "tab") {
      activeIndex = activeIndex === 0 ? 1 : 0;
      render();
    } else if (key.name === "1" || str === "1") {
      activeIndex = 0; // Backend
      render();
    } else if (key.name === "2" || str === "2") {
      activeIndex = 1; // Frontend
      render();
    } else if (key.name === "left" || key.name === "right") {
      activeIndex = activeIndex === 0 ? 1 : 0;
      render();
    }
    // Mouse Scroll & Arrow Up/Down: ONLY scroll logs of current window!
    else if (key.name === "up") {
      scrollOffsets[currentId] = Math.min(logs[currentId].length - 3, scrollOffsets[currentId] + 3);
      render();
    } else if (key.name === "down") {
      scrollOffsets[currentId] = Math.max(0, scrollOffsets[currentId] - 3);
      render();
    } else if (key.name === "pageup") {
      scrollOffsets[currentId] = Math.min(logs[currentId].length - 8, scrollOffsets[currentId] + 8);
      render();
    } else if (key.name === "pagedown") {
      scrollOffsets[currentId] = Math.max(0, scrollOffsets[currentId] - 8);
      render();
    } else if (key.name === "home") {
      scrollOffsets[currentId] = Math.max(0, logs[currentId].length - 10);
      render();
    } else if (key.name === "end") {
      scrollOffsets[currentId] = 0;
      render();
    }
    // Action shortcuts
    else if (key.name === "r") {
      // Restart ONLY the selected process
      restartService(currentId);
    } else if (key.name === "x" || key.name === "k") {
      // Stop ONLY the selected process
      stopService(currentId);
    } else if (key.name === "s") {
      // Start the selected process
      if (serviceState[currentId].status === "stopped") {
        startService(currentId);
      }
    } else if (key.name === "c") {
      // Clear log of the selected process
      logs[currentId] = [];
      scrollOffsets[currentId] = 0;
      render();
    } else if (key.name === "a") {
      // Restart ALL
      SERVICES.forEach((srv) => restartService(srv.id));
    }
  });
}

process.stdout.on("resize", render);

// Start all services on launch
SERVICES.forEach((srv) => startService(srv.id));
render();
