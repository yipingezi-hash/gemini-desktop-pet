/**
 * Dev Launcher (`npm run dev:pet`):
 * Simultaneously ensures the frontend/API server is running (preferring localhost:3300,
 * or automatically falling back to an available local port if 3300 is occupied) AND
 * launches the Electron native transparent desktop pet window.
 */
const path = require("node:path");
const http = require("node:http");
const { spawn } = require("node:child_process");
const { startServer, DEFAULT_PORT } = require("../server.js");

function checkUpToDatePetServer(port) {
  return new Promise((resolve) => {
    const req = http.get(
      { hostname: "127.0.0.1", port, path: "/api/health", timeout: 800 },
      (res) => {
        let raw = "";
        res.on("data", (c) => (raw += c));
        res.on("end", () => {
          try {
            const data = JSON.parse(raw);
            resolve(
              Boolean(
                data &&
                  data.app === "gemini-desktop-pet" &&
                  data.version === "1.1.0"
              )
            );
          } catch {
            resolve(false);
          }
        });
      }
    );
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function run() {
  const preferredPort = Number(process.env.PORT || DEFAULT_PORT);
  let localServer = null;
  let activePort = preferredPort;

  const upToDate = await checkUpToDatePetServer(preferredPort);
  if (upToDate) {
    console.log(`  ✦ 检测到 http://localhost:${preferredPort} 已在运行最新服务，直接连接启动桌宠窗口...`);
  } else {
    const started = await startServer(preferredPort, {
      fallbackToFreePort: true,
      silent: true,
    });
    localServer = started.server;
    activePort = started.port;
    console.log(`\n  ✦ Gemini 星灵桌宠前端服务已就绪: http://localhost:${activePort}`);
  }

  const electronBin = require("electron");
  const projectRoot = path.resolve(__dirname, "..");

  console.log("  ✦ 正在启动 Electron 原生透明桌面宠物窗口 (右下角系统托盘可控制)...\n");

  const env = { ...process.env, PET_SERVER_PORT: String(activePort) };
  delete env.ELECTRON_RUN_AS_NODE;

  const child = spawn(electronBin, [projectRoot], {
    stdio: "inherit",
    env,
  });

  const cleanup = () => {
    if (localServer) {
      try {
        localServer.close();
      } catch {
        // ignore
      }
      localServer = null;
    }
  };

  child.on("exit", (code) => {
    cleanup();
    process.exit(code ?? 0);
  });

  process.on("SIGINT", () => {
    if (!child.killed) child.kill();
    cleanup();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    if (!child.killed) child.kill();
    cleanup();
    process.exit(0);
  });
}

run().catch((err) => {
  console.error("Failed to launch dev:pet:", err);
  process.exit(1);
});
