const { app, BrowserWindow } = require('electron');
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
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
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
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1280,
          height: 720,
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
