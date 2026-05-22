import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Window controls
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  closeWindow: () => ipcRenderer.send('window-close'),
  isMaximized: (): Promise<boolean> => ipcRenderer.invoke('window-is-maximized'),
  onWindowStateChanged: (callback: (state: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: string) => callback(state)
    ipcRenderer.on('window-state-changed', handler)
    return () => ipcRenderer.removeListener('window-state-changed', handler)
  },

  // File system
  readFile: (filePath: string): Promise<string> => ipcRenderer.invoke('fs:read-file', filePath),
  writeFile: (filePath: string, content: string): Promise<void> =>
    ipcRenderer.invoke('fs:write-file', filePath, content),
  readDir: (dirPath: string): Promise<any[]> => ipcRenderer.invoke('fs:read-dir', dirPath),
  createDir: (dirPath: string): Promise<void> => ipcRenderer.invoke('fs:create-dir', dirPath),
  deletePath: (targetPath: string): Promise<void> => ipcRenderer.invoke('fs:delete-path', targetPath),
  renamePath: (oldPath: string, newPath: string): Promise<void> =>
    ipcRenderer.invoke('fs:rename-path', oldPath, newPath),
  statPath: (targetPath: string): Promise<any> => ipcRenderer.invoke('fs:stat', targetPath),
  watchDir: (dirPath: string): Promise<void> => ipcRenderer.invoke('fs:watch', dirPath),
  onFsChanged: (callback: (data: { eventType: string; filename: string | null; dirPath: string }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: any) => callback(data)
    ipcRenderer.on('fs:changed', handler)
    return () => ipcRenderer.removeListener('fs:changed', handler)
  },

  // Dialogs
  openDirectory: (): Promise<string | null> => ipcRenderer.invoke('dialog:open-directory'),
  openFile: (filters?: Electron.FileFilter[]): Promise<string | null> =>
    ipcRenderer.invoke('dialog:open-file', filters),
  saveFile: (defaultName?: string): Promise<string | null> =>
    ipcRenderer.invoke('dialog:save-file', defaultName),

  // Shell operations
  showInExplorer: (filePath: string) => ipcRenderer.send('shell:show-in-explorer', filePath),
  openExternal: (url: string) => ipcRenderer.send('shell:open-external', url)
}

contextBridge.exposeInMainWorld('api', api)

export type ElectronAPI = typeof api
