import { create } from 'zustand'

export type ThemeMode = 'light' | 'dark' | 'system'
export type BackgroundType = 'color' | 'gradient' | 'image' | 'video'

interface Settings {
  theme: ThemeMode
  fontSize: number
  fontFamily: string
  lineHeight: number
  editorFontFamily: string
  editorFontSize: number
  editorLetterSpacing: number
  editorParagraphSpacing: number
  tabSize: number
  wordWrap: 'on' | 'off' | 'wordWrapColumn'
  showLineNumbers: boolean
  autoSave: boolean
  autoSaveDelay: number
  backgroundType: BackgroundType
  backgroundColor: string
  backgroundImage: string
  backgroundVideo: string
  backgroundOpacity: number
  backgroundFit: 'cover' | 'contain' | 'fill' | 'repeat'
  codeBlockFontFamily: string
  codeBlockBackgroundColor: string
  codeBlockBorderColor: string
  codeBlockBorderRadius: number
  codeBlockFontSize: number
  // Distraction-free & typewriter
  distractionFree: boolean
  typewriterMode: boolean
}

interface SettingsStore extends Settings {
  setTheme: (theme: ThemeMode) => void
  setFontSize: (size: number) => void
  setFontFamily: (family: string) => void
  setLineHeight: (height: number) => void
  setEditorFontFamily: (family: string) => void
  setEditorFontSize: (size: number) => void
  setEditorLetterSpacing: (spacing: number) => void
  setEditorParagraphSpacing: (spacing: number) => void
  setTabSize: (size: number) => void
  setWordWrap: (wrap: 'on' | 'off' | 'wordWrapColumn') => void
  setShowLineNumbers: (show: boolean) => void
  setAutoSave: (auto: boolean) => void
  setAutoSaveDelay: (delay: number) => void
  setBackgroundType: (type: BackgroundType) => void
  setBackgroundColor: (color: string) => void
  setBackgroundImage: (image: string) => void
  setBackgroundVideo: (video: string) => void
  setBackgroundOpacity: (opacity: number) => void
  setBackgroundFit: (fit: 'cover' | 'contain' | 'fill' | 'repeat') => void
  setCodeBlockFontFamily: (family: string) => void
  setCodeBlockBackgroundColor: (color: string) => void
  setCodeBlockBorderColor: (color: string) => void
  setCodeBlockBorderRadius: (radius: number) => void
  setCodeBlockFontSize: (size: number) => void
  setDistractionFree: (on: boolean) => void
  setTypewriterMode: (on: boolean) => void
  loadSettings: () => void
  saveSettings: () => void
  exportSettings: () => string
  importSettings: (json: string) => boolean
  restoreDefaults: () => void
}

const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  fontSize: 14,
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  lineHeight: 1.6,
  editorFontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", Consolas, monospace',
  editorFontSize: 14,
  editorLetterSpacing: 0,
  editorParagraphSpacing: 0,
  tabSize: 2,
  wordWrap: 'on',
  showLineNumbers: true,
  autoSave: true,
  autoSaveDelay: 1000,
  backgroundType: 'color',
  backgroundColor: '#ffffff',
  backgroundImage: '',
  backgroundVideo: '',
  backgroundOpacity: 1,
  backgroundFit: 'cover',
  codeBlockFontFamily: '"JetBrains Mono", "Fira Code", Consolas, monospace',
  codeBlockBackgroundColor: '',
  codeBlockBorderColor: '',
  codeBlockBorderRadius: 6,
  codeBlockFontSize: 13,
  distractionFree: false,
  typewriterMode: false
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
  setEditorLetterSpacing: (editorLetterSpacing) => { set({ editorLetterSpacing }); get().saveSettings() },
  setEditorParagraphSpacing: (editorParagraphSpacing) => { set({ editorParagraphSpacing }); get().saveSettings() },
  setTabSize: (tabSize) => { set({ tabSize }); get().saveSettings() },
  setWordWrap: (wordWrap) => { set({ wordWrap }); get().saveSettings() },
  setShowLineNumbers: (showLineNumbers) => { set({ showLineNumbers }); get().saveSettings() },
  setAutoSave: (autoSave) => { set({ autoSave }); get().saveSettings() },
  setAutoSaveDelay: (autoSaveDelay) => { set({ autoSaveDelay }); get().saveSettings() },
  setBackgroundType: (backgroundType) => { set({ backgroundType }); get().saveSettings() },
  setBackgroundColor: (backgroundColor) => { set({ backgroundColor }); get().saveSettings() },
  setBackgroundImage: (backgroundImage) => { set({ backgroundImage }); get().saveSettings() },
  setBackgroundVideo: (backgroundVideo) => { set({ backgroundVideo }); get().saveSettings() },
  setBackgroundOpacity: (backgroundOpacity) => { set({ backgroundOpacity }); get().saveSettings() },
  setBackgroundFit: (backgroundFit) => { set({ backgroundFit }); get().saveSettings() },
  setCodeBlockFontFamily: (codeBlockFontFamily) => { set({ codeBlockFontFamily }); get().saveSettings() },
  setCodeBlockBackgroundColor: (codeBlockBackgroundColor) => { set({ codeBlockBackgroundColor }); get().saveSettings() },
  setCodeBlockBorderColor: (codeBlockBorderColor) => { set({ codeBlockBorderColor }); get().saveSettings() },
  setCodeBlockBorderRadius: (codeBlockBorderRadius) => { set({ codeBlockBorderRadius }); get().saveSettings() },
  setCodeBlockFontSize: (codeBlockFontSize) => { set({ codeBlockFontSize }); get().saveSettings() },
  setDistractionFree: (distractionFree) => { set({ distractionFree }); get().saveSettings() },
  setTypewriterMode: (typewriterMode) => { set({ typewriterMode }); get().saveSettings() },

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
      editorLetterSpacing: state.editorLetterSpacing,
      editorParagraphSpacing: state.editorParagraphSpacing,
      tabSize: state.tabSize,
      wordWrap: state.wordWrap,
      showLineNumbers: state.showLineNumbers,
      autoSave: state.autoSave,
      autoSaveDelay: state.autoSaveDelay,
      backgroundType: state.backgroundType,
      backgroundColor: state.backgroundColor,
      backgroundImage: state.backgroundImage,
      backgroundVideo: state.backgroundVideo,
      backgroundOpacity: state.backgroundOpacity,
      backgroundFit: state.backgroundFit,
      codeBlockFontFamily: state.codeBlockFontFamily,
      codeBlockBackgroundColor: state.codeBlockBackgroundColor,
      codeBlockBorderColor: state.codeBlockBorderColor,
      codeBlockBorderRadius: state.codeBlockBorderRadius,
      codeBlockFontSize: state.codeBlockFontSize,
      distractionFree: state.distractionFree,
      typewriterMode: state.typewriterMode
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  },

  exportSettings: () => {
    const state = get()
    const toExport: Settings = {
      theme: state.theme,
      fontSize: state.fontSize,
      fontFamily: state.fontFamily,
      lineHeight: state.lineHeight,
      editorFontFamily: state.editorFontFamily,
      editorFontSize: state.editorFontSize,
      editorLetterSpacing: state.editorLetterSpacing,
      editorParagraphSpacing: state.editorParagraphSpacing,
      tabSize: state.tabSize,
      wordWrap: state.wordWrap,
      showLineNumbers: state.showLineNumbers,
      autoSave: state.autoSave,
      autoSaveDelay: state.autoSaveDelay,
      backgroundType: state.backgroundType,
      backgroundColor: state.backgroundColor,
      backgroundImage: '',
      backgroundVideo: '',
      backgroundOpacity: state.backgroundOpacity,
      backgroundFit: state.backgroundFit,
      codeBlockFontFamily: state.codeBlockFontFamily,
      codeBlockBackgroundColor: state.codeBlockBackgroundColor,
      codeBlockBorderColor: state.codeBlockBorderColor,
      codeBlockBorderRadius: state.codeBlockBorderRadius,
      codeBlockFontSize: state.codeBlockFontSize,
      distractionFree: state.distractionFree,
      typewriterMode: state.typewriterMode
    }
    return JSON.stringify(toExport, null, 2)
  },

  importSettings: (json: string) => {
    try {
      const parsed = JSON.parse(json)
      set({ ...DEFAULT_SETTINGS, ...parsed })
      applyTheme(parsed.theme || DEFAULT_SETTINGS.theme)
      get().saveSettings()
      return true
    } catch {
      return false
    }
  },

  restoreDefaults: () => {
    set({ ...DEFAULT_SETTINGS })
    applyTheme(DEFAULT_SETTINGS.theme)
    get().saveSettings()
  }
}))

function applyTheme(theme: ThemeMode) {
  let resolved = theme
  if (theme === 'system') {
    resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  document.documentElement.setAttribute('data-theme', resolved)
}
