import { create } from 'zustand'
import type { FileInfo } from '../types/electron'

export interface FileTreeNode {
  name: string
  path: string
  isDirectory: boolean
  children?: FileTreeNode[]
  isExpanded?: boolean
  isLoaded?: boolean
}

export type ViewMode = 'list' | 'card'

interface FileStore {
  rootPath: string | null
  fileTree: FileTreeNode[]
  selectedPath: string | null
  searchQuery: string
  searchResults: FileInfo[]
  dragSourcePath: string | null
  dropTargetPath: string | null
  dropPosition: 'before' | 'inside' | 'after' | null
  viewMode: ViewMode
  folderColors: Record<string, string> // path -> color hex

  setRootPath: (path: string | null) => void
  setFileTree: (tree: FileTreeNode[]) => void
  setSelectedPath: (path: string | null) => void
  setSearchQuery: (query: string) => void
  setSearchResults: (results: FileInfo[]) => void
  setDragSourcePath: (path: string | null) => void
  setDropTarget: (path: string | null, position: 'before' | 'inside' | 'after' | null) => void
  setViewMode: (mode: ViewMode) => void
  setFolderColor: (path: string, color: string | null) => void
  toggleExpanded: (path: string) => void
  updateNodeChildren: (path: string, children: FileTreeNode[]) => void
  moveNode: (sourcePath: string, targetPath: string, position: 'before' | 'inside' | 'after') => Promise<void>
  refreshTree: () => Promise<void>
  loadDirectory: (dirPath: string) => Promise<FileTreeNode[]>
  restoreRootPath: () => Promise<void>
}

const ROOT_PATH_KEY = 'mynewmd-root-path'
const FOLDER_COLORS_KEY = 'mynewmd-folder-colors'
const VIEW_MODE_KEY = 'mynewmd-view-mode'

export const useFileStore = create<FileStore>((set, get) => ({
  rootPath: null,
  fileTree: [],
  selectedPath: null,
  searchQuery: '',
  searchResults: [],
  dragSourcePath: null,
  dropTargetPath: null,
  dropPosition: null,
  viewMode: (localStorage.getItem(VIEW_MODE_KEY) as ViewMode) || 'list',
  folderColors: (() => {
    try {
      const stored = localStorage.getItem(FOLDER_COLORS_KEY)
      return stored ? JSON.parse(stored) : {}
    } catch { return {} }
  })(),

  setRootPath: (path) => {
    set({ rootPath: path })
    if (path) {
      localStorage.setItem(ROOT_PATH_KEY, path)
    } else {
      localStorage.removeItem(ROOT_PATH_KEY)
    }
  },
  setFileTree: (tree) => set({ fileTree: tree }),
  setSelectedPath: (path) => set({ selectedPath: path }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSearchResults: (results) => set({ searchResults: results }),
  setDragSourcePath: (path) => set({ dragSourcePath: path }),
  setDropTarget: (path, position) => set({ dropTargetPath: path, dropPosition: position }),
  setViewMode: (mode) => {
    set({ viewMode: mode })
    localStorage.setItem(VIEW_MODE_KEY, mode)
  },
  setFolderColor: (path, color) => {
    set((state) => {
      const folderColors = { ...state.folderColors }
      if (color) {
        folderColors[path] = color
      } else {
        delete folderColors[path]
      }
      localStorage.setItem(FOLDER_COLORS_KEY, JSON.stringify(folderColors))
      return { folderColors }
    })
  },

  toggleExpanded: (path) => {
    const toggle = (nodes: FileTreeNode[]): FileTreeNode[] =>
      nodes.map((node) => {
        if (node.path === path) {
          return { ...node, isExpanded: !node.isExpanded }
        }
        if (node.children) {
          return { ...node, children: toggle(node.children) }
        }
        return node
      })
    set((state) => ({ fileTree: toggle(state.fileTree) }))
  },

  updateNodeChildren: (path, children) => {
    const update = (nodes: FileTreeNode[]): FileTreeNode[] =>
      nodes.map((node) => {
        if (node.path === path) {
          return { ...node, children, isLoaded: true, isExpanded: true }
        }
        if (node.children) {
          return { ...node, children: update(node.children) }
        }
        return node
      })
    set((state) => ({ fileTree: update(state.fileTree) }))
  },

  moveNode: async (sourcePath, targetPath, position) => {
    if (sourcePath === targetPath) return

    // Prevent moving a folder into its own descendant
    if (targetPath.startsWith(sourcePath + '/') || targetPath.startsWith(sourcePath + '\\')) return

    const sourceName = sourcePath.split(/[/\\]/).pop() || ''
    let destDir: string

    if (position === 'inside') {
      // Target is a directory, move inside it
      const stat = await window.api.statPath(targetPath)
      if (!stat.isDirectory) return
      destDir = targetPath
    } else {
      // before or after: move to same parent directory
      destDir = targetPath.substring(0, targetPath.lastIndexOf('/'))
    }

    const newPath = destDir + '/' + sourceName
    if (sourcePath === newPath) return

    try {
      await window.api.renamePath(sourcePath, newPath)
      await get().refreshTree()
    } catch (e) {
      console.error('Move failed:', e)
    }
  },

  loadDirectory: async (dirPath: string) => {
    const files = await window.api.readDir(dirPath)
    return files.map((f) => ({
      name: f.name,
      path: f.path,
      isDirectory: f.isDirectory,
      children: f.isDirectory ? [] : undefined,
      isExpanded: false,
      isLoaded: false
    }))
  },

  refreshTree: async () => {
    const { rootPath, loadDirectory } = get()
    if (!rootPath) return

    const children = await loadDirectory(rootPath)
    set({
      fileTree: [{
        name: rootPath.split(/[/\\]/).pop() || rootPath,
        path: rootPath,
        isDirectory: true,
        children,
        isExpanded: true,
        isLoaded: true
      }]
    })
  },

  restoreRootPath: async () => {
    try {
      const stored = localStorage.getItem(ROOT_PATH_KEY)
      if (!stored) return

      // Verify the path still exists
      const stat = await window.api.statPath(stored)
      if (stat && stat.isDirectory) {
        set({ rootPath: stored })
        const { loadDirectory } = get()
        const children = await loadDirectory(stored)
        set({
          fileTree: [{
            name: stored.split(/[/\\]/).pop() || stored,
            path: stored,
            isDirectory: true,
            children,
            isExpanded: true,
            isLoaded: true
          }]
        })
      } else {
        localStorage.removeItem(ROOT_PATH_KEY)
      }
    } catch {
      localStorage.removeItem(ROOT_PATH_KEY)
    }
  }
}))
