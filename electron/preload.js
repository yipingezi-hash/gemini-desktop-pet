const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronPet", {
  isElectron: true,

  /**
   * Dynamically toggle OS-level mouse event click-through on the transparent fullscreen window.
   * When ignore === true, mouse events pass straight through to Windows desktop/apps while still
   * forwarding mousemove events (`forward: true`) so renderer can detect hovering over the pet.
   */
  setIgnoreMouseEvents(ignore, forward = true) {
    ipcRenderer.send("pet:set-ignore-mouse", Boolean(ignore), Boolean(forward));
  },

  /**
   * Read persisted desktop pet config ({ x, y, alwaysOnTop, autoStart, scale })
   */
  getConfig() {
    return ipcRenderer.invoke("pet:get-config");
  },

  /**
   * Persist partial config changes (e.g., { x, y } after dragging the pet)
   */
  saveConfig(partial) {
    ipcRenderer.send("pet:save-config", partial || {});
  },

  /**
   * Toggle window always-on-top state and return the updated boolean
   */
  toggleAlwaysOnTop() {
    return ipcRenderer.invoke("pet:toggle-always-on-top");
  },

  /**
   * Clear persisted custom position and notify tray/main state
   */
  resetSavedPosition() {
    ipcRenderer.send("pet:reset-saved-position");
  },

  /**
   * Quit the desktop pet application cleanly
   */
  quitApp() {
    ipcRenderer.send("pet:quit");
  },

  /**
   * Subscribe to commands dispatched from the Windows System Tray or main process
   */
  onCommand(callback) {
    if (typeof callback !== "function") return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("pet:command", listener);
    return () => ipcRenderer.removeListener("pet:command", listener);
  },
});
