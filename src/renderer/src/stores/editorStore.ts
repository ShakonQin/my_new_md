import { create } from 'zustand'

export interface Tab {
  id: string
  filePath: string
  fileName: string
  content: string
  originalContent: string
  isModified: boolean
  scrollTop?: number
  cursorPosition?: { line: number; column: number }
}

interface EditorStore {
  tabs: Tab[]
  activeTabId: string | null
  isPreviewVisible: boolean
  isTocVisible: boolean
  isSplitView: boolean
  splitRatio: number
  splitTabId: string | null
  splitMode: 'edit' | 'preview'
  editorPreviewRatio: number

  openFile: (filePath: string, content: string) => void
  closeTab: (tabId: string) => void
  setActiveTab: (tabId: string) => void
  updateTabContent: (tabId: string, content: string) => void
  markTabSaved: (tabId: string) => void
  getActiveTab: () => Tab | undefined
  togglePreview: () => void
  toggleToc: () => void
  toggleSplitView: () => void
  setSplitRatio: (ratio: number) => void
  setEditorPreviewRatio: (ratio: number) => void
  setSplitTab: (tabId: string | null, mode: 'edit' | 'preview') => void
  setTabScrollTop: (tabId: string, scrollTop: number) => void
  setTabCursorPosition: (tabId: string, line: number, column: number) => void
  saveSession: () => void
  restoreSession: () => Promise<void>
}

const SESSION_KEY = 'mynewmd-session'

export const useEditorStore = create<EditorStore>((set, get) => ({
  tabs: [],
  activeTabId: null,
  isPreviewVisible: true,
  isTocVisible: true,
  isSplitView: false,
  splitRatio: 0.5,
  splitTabId: null,
  splitMode: 'edit',
  editorPreviewRatio: 0.5,

  openFile: (filePath, content) => {
    const { tabs } = get()
    const existing = tabs.find((t) => t.filePath === filePath)
    if (existing) {
      set({ activeTabId: existing.id })
      return
    }

    const fileName = filePath.split(/[/\\]/).pop() || filePath
    const tab: Tab = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      filePath,
      fileName,
      content,
      originalContent: content,
      isModified: false
    }
    set({ tabs: [...tabs, tab], activeTabId: tab.id })
    get().saveSession()
  },

  closeTab: (tabId) => {
    const { tabs, activeTabId } = get()
    const newTabs = tabs.filter((t) => t.id !== tabId)
    let newActiveId = activeTabId

    if (activeTabId === tabId) {
      const idx = tabs.findIndex((t) => t.id === tabId)
      if (newTabs.length > 0) {
        newActiveId = newTabs[Math.min(idx, newTabs.length - 1)]?.id || null
      } else {
        newActiveId = null
      }
    }

    set({ tabs: newTabs, activeTabId: newActiveId })
    get().saveSession()
  },

  setActiveTab: (tabId) => {
    set({ activeTabId: tabId })
    get().saveSession()
  },

  updateTabContent: (tabId, content) => {
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === tabId
          ? { ...t, content, isModified: content !== t.originalContent }
          : t
      )
    }))
  },

  markTabSaved: (tabId) => {
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === tabId
          ? { ...t, originalContent: t.content, isModified: false }
          : t
      )
    }))
  },

  getActiveTab: () => {
    const { tabs, activeTabId } = get()
    return tabs.find((t) => t.id === activeTabId)
  },

  togglePreview: () => {
    set((state) => ({ isPreviewVisible: !state.isPreviewVisible }))
    get().saveSession()
  },

  toggleToc: () => {
    set((state) => ({ isTocVisible: !state.isTocVisible }))
    get().saveSession()
  },

  toggleSplitView: () => {
    set((state) => {
      if (state.isSplitView) {
        return { isSplitView: false, splitTabId: null }
      }
      // Default split: same tab, right side shows preview
      return {
        isSplitView: true,
        splitTabId: state.activeTabId,
        splitMode: 'preview' as const,
        splitRatio: 0.5
      }
    })
  },

  setSplitRatio: (ratio) => set({ splitRatio: Math.max(0.2, Math.min(0.8, ratio)) }),

  setEditorPreviewRatio: (ratio) => set({ editorPreviewRatio: Math.max(0.2, Math.min(0.8, ratio)) }),

  setSplitTab: (tabId, mode) => set({ splitTabId: tabId, splitMode: mode }),

  setTabScrollTop: (tabId, scrollTop) => {
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, scrollTop } : t))
    }))
  },

  setTabCursorPosition: (tabId, line, column) => {
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === tabId ? { ...t, cursorPosition: { line, column } } : t
      )
    }))
  },

  saveSession: () => {
    const { tabs, activeTabId, isPreviewVisible, isTocVisible } = get()
    const session = {
      activeTabFilePath: tabs.find((t) => t.id === activeTabId)?.filePath || null,
      openFilePaths: tabs.map((t) => t.filePath),
      isPreviewVisible,
      isTocVisible
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  },

  restoreSession: async () => {
    try {
      const stored = localStorage.getItem(SESSION_KEY)
      if (!stored) return

      const session = JSON.parse(stored) as {
        activeTabFilePath: string | null
        openFilePaths: string[]
        isPreviewVisible: boolean
        isTocVisible: boolean
      }

      set({
        isPreviewVisible: session.isPreviewVisible ?? true,
        isTocVisible: session.isTocVisible ?? true
      })

      if (!session.openFilePaths || session.openFilePaths.length === 0) return

      const tabs: Tab[] = []
      for (const filePath of session.openFilePaths) {
        try {
          const content = await window.api.readFile(filePath)
          const fileName = filePath.split(/[/\\]/).pop() || filePath
          tabs.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            filePath,
            fileName,
            content,
            originalContent: content,
            isModified: false
          })
        } catch {
          // File no longer exists, skip
        }
      }

      if (tabs.length === 0) return

      const activeTab = session.activeTabFilePath
        ? tabs.find((t) => t.filePath === session.activeTabFilePath)
        : null

      set({
        tabs,
        activeTabId: activeTab?.id || tabs[tabs.length - 1].id
      })
    } catch {
      // Ignore restore errors
    }
  }
}))
