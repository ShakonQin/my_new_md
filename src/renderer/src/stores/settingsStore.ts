import { create } from 'zustand'

export type ThemeMode = 'light' | 'dark' | 'system'

interface Settings {
  theme: ThemeMode
  fontSize: number
  fontFamily: string
  lineHeight: number
  editorFontFamily: string
  editorFontSize: number
  tabSize: number
  wordWrap: 'on' | 'off' | 'wordWrapColumn'
  showLineNumbers: boolean
  autoSave: boolean
  autoSaveDelay: number
  backgroundType: 'color' | 'gradient' | 'image'
  backgroundColor: string
  backgroundImage: string
  backgroundOpacity: number
}

interface SettingsStore extends Settings {
  setTheme: (theme: ThemeMode) => void
  setFontSize: (size: number) => void
  setFontFamily: (family: string) => void
  setLineHeight: (height: number) => void
  setEditorFontFamily: (family: string) => void
  setEditorFontSize: (size: number) => void
  setTabSize: (size: number) => void
  setWordWrap: (wrap: 'on' | 'off' | 'wordWrapColumn') => void
  setShowLineNumbers: (show: boolean) => void
  setAutoSave: (auto: boolean) => void
  setAutoSaveDelay: (delay: number) => void
  setBackgroundType: (type: 'color' | 'gradient' | 'image') => void
  setBackgroundColor: (color: string) => void
  setBackgroundImage: (image: string) => void
  setBackgroundOpacity: (opacity: number) => void
  loadSettings: () => void
  saveSettings: () => void
}

const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  fontSize: 14,
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  lineHeight: 1.6,
  editorFontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", Consolas, monospace',
  editorFontSize: 14,
  tabSize: 2,
  wordWrap: 'on',
  showLineNumbers: true,
  autoSave: true,
  autoSaveDelay: 1000,
  backgroundType: 'color',
  backgroundColor: '#ffffff',
  backgroundImage: '',
  backgroundOpacity: 1
}

const STORAGE_KEY = 'mynewmd-settings'

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...DEFAULT_SETTINGS,

  setTheme: (theme) => {
    set({ theme })
    applyTheme(theme)
    get().saveSettings()
  },
  setFontSize: (fontSize) => { set({ fontSize }); get().saveSettings() },
  setFontFamily: (fontFamily) => { set({ fontFamily }); get().saveSettings() },
  setLineHeight: (lineHeight) => { set({ lineHeight }); get().saveSettings() },
  setEditorFontFamily: (editorFontFamily) => { set({ editorFontFamily }); get().saveSettings() },
  setEditorFontSize: (editorFontSize) => { set({ editorFontSize }); get().saveSettings() },
  setTabSize: (tabSize) => { set({ tabSize }); get().saveSettings() },
  setWordWrap: (wordWrap) => { set({ wordWrap }); get().saveSettings() },
  setShowLineNumbers: (showLineNumbers) => { set({ showLineNumbers }); get().saveSettings() },
  setAutoSave: (autoSave) => { set({ autoSave }); get().saveSettings() },
  setAutoSaveDelay: (autoSaveDelay) => { set({ autoSaveDelay }); get().saveSettings() },
  setBackgroundType: (backgroundType) => { set({ backgroundType }); get().saveSettings() },
  setBackgroundColor: (backgroundColor) => { set({ backgroundColor }); get().saveSettings() },
  setBackgroundImage: (backgroundImage) => { set({ backgroundImage }); get().saveSettings() },
  setBackgroundOpacity: (backgroundOpacity) => { set({ backgroundOpacity }); get().saveSettings() },

  loadSettings: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        set({ ...DEFAULT_SETTINGS, ...parsed })
        applyTheme(parsed.theme || DEFAULT_SETTINGS.theme)
      }
    } catch {
      // Use defaults
    }
  },

  saveSettings: () => {
    const state = get()
    const toSave: Settings = {
      theme: state.theme,
      fontSize: state.fontSize,
      fontFamily: state.fontFamily,
      lineHeight: state.lineHeight,
      editorFontFamily: state.editorFontFamily,
      editorFontSize: state.editorFontSize,
      tabSize: state.tabSize,
      wordWrap: state.wordWrap,
      showLineNumbers: state.showLineNumbers,
      autoSave: state.autoSave,
      autoSaveDelay: state.autoSaveDelay,
      backgroundType: state.backgroundType,
      backgroundColor: state.backgroundColor,
      backgroundImage: state.backgroundImage,
      backgroundOpacity: state.backgroundOpacity
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  }
}))

function applyTheme(theme: ThemeMode) {
  let resolved = theme
  if (theme === 'system') {
    resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  document.documentElement.setAttribute('data-theme', resolved)
}
