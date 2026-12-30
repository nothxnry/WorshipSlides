const { app, BrowserWindow, screen } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const fs = require('fs');

const USE_LOCAL_BUNDLE = true;

function getIconPath() {
  const unpacked = path.join(process.resourcesPath || '', 'app.asar.unpacked', 'icon.png');
  if (fs.existsSync(unpacked)) return unpacked;
  return path.join(__dirname, '..', 'icon.png');
}

function createWindow() {
  const iconPath = getIconPath();

  const win = new BrowserWindow({
    width: 1366,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    title: 'WorshipSlides',
    icon: iconPath,
    autoHideMenuBar: true,
    backgroundColor: '#020617',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ frameName }) => {
    if (frameName === 'WorshipSlidesProjector') {
      const displays = screen.getAllDisplays();
      const primaryDisplay = screen.getPrimaryDisplay();
      const externalDisplay = displays.find((d) => d.id !== primaryDisplay.id);

      const bounds = externalDisplay
        ? externalDisplay.bounds
        : { x: 80, y: 80, width: 1280, height: 720 };

      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
          frame: !externalDisplay, // Borderless when on 2nd monitor, windowed if testing on 1 monitor
          fullscreen: Boolean(externalDisplay),
          alwaysOnTop: Boolean(externalDisplay),
          title: 'WorshipSlides Projector',
          icon: iconPath,
          autoHideMenuBar: true,
          backgroundColor: '#020617',
        },
      };
    }
    return { action: 'allow' };
  });

  if (USE_LOCAL_BUNDLE) {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
