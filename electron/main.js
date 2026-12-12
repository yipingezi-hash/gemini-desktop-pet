const path = require("node:path");
const fs = require("node:fs");
const http = require("node:http");
const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  ipcMain,
  screen,
  nativeImage,
} = require("electron");
const { startServer, DEFAULT_PORT } = require("../server.js");

let mainWindow = null;
let tray = null;
let embeddedServer = null;
let activePort = DEFAULT_PORT;
let isQuitting = false;

// Ensure smooth transparent compositing on Windows
app.commandLine.appendSwitch("enable-transparent-visuals");

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

function getConfigPath() {
  return path.join(app.getPath("userData"), "pet-config.json");
}

function loadConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), "utf8");
    const parsed = JSON.parse(raw);
    return {
      alwaysOnTop: parsed.alwaysOnTop !== false,
      x: typeof parsed.x === "number" ? parsed.x : null,
      y: typeof parsed.y === "number" ? parsed.y : null,
    };
  } catch {
    return {
      alwaysOnTop: true,
      x: null,
      y: null,
    };
  }
}

function saveConfig(partial = {}) {
  const current = loadConfig();
  const next = { ...current, ...partial };
  try {
    fs.mkdirSync(path.dirname(getConfigPath()), { recursive: true });
    fs.writeFileSync(getConfigPath(), JSON.stringify(next, null, 2), "utf8");
  } catch (err) {
    console.warn("Failed to save pet-config.json:", err.message);
  }
  return next;
}

let petConfig = { alwaysOnTop: true, x: null, y: null };

function checkExistingPetServer(port) {
  return new Promise((resolve) => {
    const req = http.get(
      {
        hostname: "127.0.0.1",
        port,
        path: "/api/health",
        timeout: 900,
      },
      (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => {
          try {
            const data = JSON.parse(body);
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

async function ensureBackendServer() {
  // In packaged standalone .exe mode, bind an ephemeral local loopback port directly (zero port conflicts, zero firewall prompts)
  if (app.isPackaged && !process.env.PET_SERVER_PORT) {
    const started = await startServer(0, {
      host: "127.0.0.1",
      fallbackToFreePort: true,
      silent: true,
    });
    embeddedServer = started.server;
    activePort = started.port;
    return activePort;
  }

  const externalPort = Number(process.env.PET_SERVER_PORT || DEFAULT_PORT);
  const alreadyRunning = await checkExistingPetServer(externalPort);
  if (alreadyRunning) {
    activePort = externalPort;
    return activePort;
  }

  const started = await startServer(externalPort, {
    host: "127.0.0.1",
    fallbackToFreePort: true,
    silent: true,
  });
  embeddedServer = started.server;
  activePort = started.port;
  return activePort;
}

function getAutoStartEnabled() {
  try {
    if (app.isPackaged) {
      return Boolean(app.getLoginItemSettings().openAtLogin);
    }
    const appRoot = path.resolve(__dirname, "..");
    return Boolean(
      app.getLoginItemSettings({
        path: process.execPath,
        args: [appRoot],
      }).openAtLogin
    );
  } catch {
    return false;
  }
}

function setAutoStartEnabled(enabled) {
  try {
    if (app.isPackaged) {
      app.setLoginItemSettings({
        openAtLogin: Boolean(enabled),
      });
    } else {
      const appRoot = path.resolve(__dirname, "..");
      app.setLoginItemSettings({
        openAtLogin: Boolean(enabled),
        path: process.execPath,
        args: [appRoot],
      });
    }
  } catch (err) {
    console.warn("Failed to update login item settings:", err.message);
  }
}

function applyAlwaysOnTop(flag) {
  petConfig = saveConfig({ alwaysOnTop: Boolean(flag) });
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (petConfig.alwaysOnTop) {
      mainWindow.setAlwaysOnTop(true, "screen-saver");
    } else {
      mainWindow.setAlwaysOnTop(false);
    }
    mainWindow.webContents.send("pet:command", {
      action: "always-on-top-changed",
      alwaysOnTop: petConfig.alwaysOnTop,
    });
  }
  refreshTrayMenu();
  return petConfig.alwaysOnTop;
}

function syncWindowToWorkArea() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const workArea = screen.getPrimaryDisplay().workArea;
  mainWindow.setBounds({
    x: workArea.x,
    y: workArea.y,
    width: workArea.width,
    height: workArea.height,
  });
}

function loadTrayIcon() {
  const unpackedDir = __dirname.replace("app.asar", "app.asar.unpacked");
  const candidates = [
    path.join(unpackedDir, "icon.ico"),
    path.join(unpackedDir, "icon.png"),
    path.join(__dirname, "icon.ico"),
    path.join(__dirname, "icon.png"),
    path.join(__dirname, "..", "public", "assets", "gemini-pet.jpg"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const img = nativeImage.createFromPath(candidate);
      if (!img.isEmpty()) {
        return candidate.endsWith(".ico") ? img : img.resize({ width: 32, height: 32 });
      }
    }
  }
  return nativeImage.createEmpty();
}

function refreshTrayMenu() {
  if (!tray) return;
  const isVisible = Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible());
  const autoStart = getAutoStartEnabled();

  const contextMenu = Menu.buildFromTemplate([
    {
      label: isVisible ? "🙈 隐藏桌宠" : "🐾 显示桌宠",
      click: () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
          if (petConfig.alwaysOnTop) {
            mainWindow.setAlwaysOnTop(true, "screen-saver");
          }
        }
        refreshTrayMenu();
      },
    },
    {
      label: "📌 置顶显示",
      type: "checkbox",
      checked: Boolean(petConfig.alwaysOnTop),
      click: (menuItem) => {
        applyAlwaysOnTop(menuItem.checked);
      },
    },
    { type: "separator" },
    {
      label: "🎛️ 打开控制面板",
      click: () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (!mainWindow.isVisible()) {
          mainWindow.show();
          refreshTrayMenu();
        }
        mainWindow.focus();
        mainWindow.webContents.send("pet:command", {
          action: "toggle-panel",
          forceOpen: true,
        });
      },
    },
    {
      label: "🎯 重置位置",
      click: () => {
        petConfig = saveConfig({ x: null, y: null });
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (!mainWindow.isVisible()) {
          mainWindow.show();
          refreshTrayMenu();
        }
        mainWindow.webContents.send("pet:command", {
          action: "reset-position",
        });
      },
    },
    { type: "separator" },
    {
      label: "🚀 开机自启",
      type: "checkbox",
      checked: autoStart,
      click: (menuItem) => {
        setAutoStartEnabled(menuItem.checked);
        refreshTrayMenu();
      },
    },
    { type: "separator" },
    {
      label: "🚪 退出程序",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function createSystemTray() {
  if (tray) return;
  tray = new Tray(loadTrayIcon());
  tray.setToolTip("Gemini 星灵喵 ✦ 桌面宠物");

  tray.on("click", () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (!mainWindow.isVisible()) {
      mainWindow.show();
      if (petConfig.alwaysOnTop) {
        mainWindow.setAlwaysOnTop(true, "screen-saver");
      }
      refreshTrayMenu();
    } else {
      mainWindow.webContents.send("pet:command", {
        action: "toggle-panel",
      });
    }
  });

  refreshTrayMenu();
}

async function createPetWindow() {
  petConfig = loadConfig();
  const port = await ensureBackendServer();
  const workArea = screen.getPrimaryDisplay().workArea;

  mainWindow = new BrowserWindow({
    x: workArea.x,
    y: workArea.y,
    width: workArea.width,
    height: workArea.height,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    alwaysOnTop: Boolean(petConfig.alwaysOnTop),
    skipTaskbar: true,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    focusable: true,
    icon: path.join(__dirname, "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  // Default: click-through enabled with mousemove forwarding so empty desktop remains 100% clickable
  mainWindow.setIgnoreMouseEvents(true, { forward: true });

  if (petConfig.alwaysOnTop) {
    mainWindow.setAlwaysOnTop(true, "screen-saver");
  }

  mainWindow.on("close", (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
      refreshTrayMenu();
    }
  });

  mainWindow.webContents.on("did-finish-load", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setIgnoreMouseEvents(true, { forward: true });
      mainWindow.webContents.send("pet:command", {
        action: "always-on-top-changed",
        alwaysOnTop: Boolean(petConfig.alwaysOnTop),
      });
      if (process.env.PET_SMOKE_TEST === "1") {
        console.log("ELECTRON_PET_READY");
        setTimeout(() => {
          isQuitting = true;
          app.quit();
        }, 600);
      }
    }
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}/?electron=1`);
  createSystemTray();

  screen.on("display-metrics-changed", syncWindowToWorkArea);
  screen.on("display-added", syncWindowToWorkArea);
  screen.on("display-removed", syncWindowToWorkArea);
}

// IPC Handlers
ipcMain.on("pet:set-ignore-mouse", (_event, ignore, forward = true) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (ignore) {
    mainWindow.setIgnoreMouseEvents(true, { forward: Boolean(forward) });
  } else {
    mainWindow.setIgnoreMouseEvents(false);
  }
});

ipcMain.handle("pet:get-config", () => {
  petConfig = loadConfig();
  return petConfig;
});

ipcMain.on("pet:save-config", (_event, partial) => {
  if (partial && typeof partial === "object") {
    petConfig = saveConfig(partial);
  }
});

ipcMain.on("pet:reset-saved-position", () => {
  petConfig = saveConfig({ x: null, y: null });
});

ipcMain.handle("pet:toggle-always-on-top", () => {
  return applyAlwaysOnTop(!petConfig.alwaysOnTop);
});

ipcMain.on("pet:quit", () => {
  isQuitting = true;
  app.quit();
});

app.on("second-instance", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (!mainWindow.isVisible()) mainWindow.show();
    if (petConfig.alwaysOnTop) mainWindow.setAlwaysOnTop(true, "screen-saver");
    refreshTrayMenu();
  }
});

app.whenReady().then(createPetWindow);

app.on("before-quit", () => {
  isQuitting = true;
  if (tray) {
    tray.destroy();
    tray = null;
  }
  if (embeddedServer) {
    try {
      embeddedServer.close();
    } catch {
      // ignore
    }
    embeddedServer = null;
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
