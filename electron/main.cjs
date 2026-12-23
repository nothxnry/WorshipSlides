const { app, BrowserWindow, session } = require('electron');
const path = require('path');

// Replace this with your live Vercel URL if you prefer loading the live cloud build,
// or leave it as-is to load the offline bundled dist/ folder directly inside the .exe!
const USE_LOCAL_BUNDLE = true;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    title: 'WorshipSlides',
    autoHideMenuBar: true,
    backgroundColor: '#020617',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Allow the "2nd Screen" projector popup window to open cleanly
  win.webContents.setWindowOpenHandler(({ frameName }) => {
    if (frameName === 'WorshipSlidesProjector') {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1280,
          height: 720,
          title: 'WorshipSlides Projector',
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
