const { app, BrowserWindow } = require('electron');
const path = require('path');

const USE_LOCAL_BUNDLE = true;

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'icon.png');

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
