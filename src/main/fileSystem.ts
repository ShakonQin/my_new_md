import { readFile as fsReadFile, writeFile as fsWriteFile, readdir, stat, mkdir, rm, rename, watch } from 'fs/promises'
import { join, extname, basename } from 'path'

export interface FileInfo {
  name: string
  path: string
  isDirectory: boolean
  size: number
  mtime: number
  extension: string
}

export async function readFile(filePath: string): Promise<string> {
  return fsReadFile(filePath, 'utf-8')
}

export async function writeFile(filePath: string, content: string): Promise<void> {
  await fsWriteFile(filePath, content, 'utf-8')
}

export async function readDir(dirPath: string): Promise<FileInfo[]> {
  const entries = await readdir(dirPath, { withFileTypes: true })
  const files: FileInfo[] = []

  for (const entry of entries) {
    const fullPath = join(dirPath, entry.name)
    try {
      const fileStat = await stat(fullPath)
      files.push({
        name: entry.name,
        path: fullPath,
        isDirectory: entry.isDirectory(),
        size: fileStat.size,
        mtime: fileStat.mtimeMs,
        extension: entry.isDirectory() ? '' : extname(entry.name).toLowerCase()
      })
    } catch {
      // Skip files that can't be accessed
    }
  }

  // Sort: directories first, then by name
  files.sort((a, b) => {
    if (a.isDirectory && !b.isDirectory) return -1
    if (!a.isDirectory && b.isDirectory) return 1
    return a.name.localeCompare(b.name)
  })

  return files
}

export async function createDir(dirPath: string): Promise<void> {
  await mkdir(dirPath, { recursive: true })
}

export async function deletePath(targetPath: string): Promise<void> {
  await rm(targetPath, { recursive: true, force: true })
}

export async function renamePath(oldPath: string, newPath: string): Promise<void> {
  await rename(oldPath, newPath)
}

export async function statPath(targetPath: string): Promise<FileInfo> {
  const fileStat = await stat(targetPath)
  return {
    name: basename(targetPath),
    path: targetPath,
    isDirectory: fileStat.isDirectory(),
    size: fileStat.size,
    mtime: fileStat.mtimeMs,
    extension: fileStat.isDirectory() ? '' : extname(targetPath).toLowerCase()
  }
}

const watchers: Map<string, AbortController> = new Map()

export async function watchDir(
  dirPath: string,
  callback: (eventType: string, filename: string | null) => void
): Promise<void> {
  // Close existing watcher for this path
  const existing = watchers.get(dirPath)
  if (existing) {
    existing.abort()
  }

  const controller = new AbortController()
  watchers.set(dirPath, controller)

  try {
    const watcher = watch(dirPath, { signal: controller.signal })
    for await (const event of watcher) {
      callback(event.eventType, event.filename)
    }
  } catch {
    // Watcher was closed or aborted
  }
}
