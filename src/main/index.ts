import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { readFile, writeFile, readDir, createDir, deletePath, renamePath, statPath, watchDir } from './fileSystem'

// Suppress GPU warnings on Linux
app.disableHardwareAcceleration()

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window-state-changed', 'maximized')
  })

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window-state-changed', 'normal')
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// Window control IPC
ipcMain.on('window-minimize', () => {
  mainWindow?.minimize()
})

ipcMain.on('window-maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})

ipcMain.on('window-close', () => {
  mainWindow?.close()
})

ipcMain.handle('window-is-maximized', () => {
  return mainWindow?.isMaximized() ?? false
})

// File system IPC
ipcMain.handle('fs:read-file', async (_event, filePath: string) => {
  return readFile(filePath)
})

ipcMain.handle('fs:write-file', async (_event, filePath: string, content: string) => {
  return writeFile(filePath, content)
})

ipcMain.handle('fs:read-dir', async (_event, dirPath: string) => {
  return readDir(dirPath)
})

ipcMain.handle('fs:create-dir', async (_event, dirPath: string) => {
  return createDir(dirPath)
})

ipcMain.handle('fs:delete-path', async (_event, targetPath: string) => {
  return deletePath(targetPath)
})

ipcMain.handle('fs:rename-path', async (_event, oldPath: string, newPath: string) => {
  return renamePath(oldPath, newPath)
})

ipcMain.handle('fs:stat', async (_event, targetPath: string) => {
  return statPath(targetPath)
})

ipcMain.handle('fs:watch', async (_event, dirPath: string) => {
  return watchDir(dirPath, (eventType, filename) => {
    mainWindow?.webContents.send('fs:changed', { eventType, filename, dirPath })
  })
})

ipcMain.handle('dialog:open-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory']
  })
  if (result.canceled) return null
  return result.filePaths[0]
})

ipcMain.handle('dialog:open-file', async (_event, filters?: Electron.FileFilter[]) => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile'],
    filters: filters || [{ name: 'Markdown', extensions: ['md', 'markdown'] }]
  })
  if (result.canceled) return null
  return result.filePaths[0]
})

ipcMain.handle('dialog:save-file', async (_event, defaultName?: string) => {
  const result = await dialog.showSaveDialog(mainWindow!, {
    defaultPath: defaultName,
    filters: [{ name: 'Markdown', extensions: ['md'] }]
  })
  if (result.canceled) return null
  return result.filePath
})

// Shell operations
ipcMain.on('shell:show-in-explorer', (_event, filePath: string) => {
  shell.showItemInFolder(filePath)
})

ipcMain.on('shell:open-external', (_event, url: string) => {
  shell.openExternal(url)
})
