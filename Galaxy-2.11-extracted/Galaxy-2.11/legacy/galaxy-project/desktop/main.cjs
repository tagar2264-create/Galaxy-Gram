const { app, BrowserWindow } = require("electron");
const path = require("path");
function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 600,
    backgroundColor: "#090b14",
    title: "Galaxy",
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  const dev = process.env.GALAXY_DEV === "1";
  win.loadURL(dev ? "http://localhost:5173" : `file://${path.join(__dirname, "../dist/index.html")}`);
}
app.whenReady().then(() => { createWindow(); app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) createWindow(); }); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });