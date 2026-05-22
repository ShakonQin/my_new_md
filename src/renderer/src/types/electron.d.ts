export interface ElectronAPI {
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
  isMaximized: () => Promise<boolean>
  onWindowStateChanged: (callback: (state: string) => void) => () => void
  readFile: (filePath: string) => Promise<string>
  writeFile: (filePath: string, content: string) => Promise<void>
  readDir: (dirPath: string) => Promise<FileInfo[]>
  createDir: (dirPath: string) => Promise<void>
  deletePath: (targetPath: string) => Promise<void>
  renamePath: (oldPath: string, newPath: string) => Promise<void>
  statPath: (targetPath: string) => Promise<FileInfo>
  watchDir: (dirPath: string) => Promise<void>
  onFsChanged: (callback: (data: FsChangeEvent) => void) => () => void
  openDirectory: () => Promise<string | null>
  openFile: (filters?: { name: string; extensions: string[] }[]) => Promise<string | null>
  saveFile: (defaultName?: string) => Promise<string | null>
  showInExplorer: (filePath: string) => void
  openExternal: (url: string) => void
}

export interface FileInfo {
  name: string
  path: string
  isDirectory: boolean
  size: number
  mtime: number
  extension: string
}

export interface FsChangeEvent {
  eventType: string
  filename: string | null
  dirPath: string
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
