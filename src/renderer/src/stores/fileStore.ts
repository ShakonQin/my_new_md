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

interface FileStore {
  rootPath: string | null
  fileTree: FileTreeNode[]
  selectedPath: string | null
  searchQuery: string
  searchResults: FileInfo[]

  setRootPath: (path: string | null) => void
  setFileTree: (tree: FileTreeNode[]) => void
  setSelectedPath: (path: string | null) => void
  setSearchQuery: (query: string) => void
  setSearchResults: (results: FileInfo[]) => void
  toggleExpanded: (path: string) => void
  updateNodeChildren: (path: string, children: FileTreeNode[]) => void
  refreshTree: () => Promise<void>
  loadDirectory: (dirPath: string) => Promise<FileTreeNode[]>
  restoreRootPath: () => Promise<void>
}

const ROOT_PATH_KEY = 'mynewmd-root-path'

export const useFileStore = create<FileStore>((set, get) => ({
  rootPath: null,
  fileTree: [],
  selectedPath: null,
  searchQuery: '',
  searchResults: [],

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
