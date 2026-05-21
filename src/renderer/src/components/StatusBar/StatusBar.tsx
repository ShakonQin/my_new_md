import { useMemo } from 'react'
import { useEditorStore } from '../../stores/editorStore'
import { useSettingsStore, type ThemeMode } from '../../stores/settingsStore'
import { getTextStats } from '../../utils/markdown'

export function StatusBar() {
  const activeTab = useEditorStore((s) => s.tabs.find((t) => t.id === s.activeTabId))
  const { isPreviewVisible, isTocVisible, togglePreview, toggleToc } = useEditorStore()
  const { theme, setTheme } = useSettingsStore()

  const stats = useMemo(() => {
    if (!activeTab) return null
    return getTextStats(activeTab.content)
  }, [activeTab?.content])

  const cursorInfo = activeTab?.cursorPosition
    ? `行 ${activeTab.cursorPosition.line}, 列 ${activeTab.cursorPosition.column}`
    : ''

  const cycleTheme = () => {
    const themes: ThemeMode[] = ['light', 'dark', 'system']
    const idx = themes.indexOf(theme)
    setTheme(themes[(idx + 1) % themes.length])
  }

  const themeLabel = theme === 'light' ? '浅色' : theme === 'dark' ? '深色' : '跟随系统'

  return (
    <div className="statusbar">
      <div className="statusbar-left">
        {activeTab && (
          <>
            <span className="statusbar-item">{cursorInfo}</span>
            <span className="statusbar-item">
              {stats?.words || 0} 词 / {stats?.characters || 0} 字符
            </span>
            <span className="statusbar-item">{stats?.lines || 0} 行</span>
            <span className="statusbar-item">约 {stats?.readingTime || 0} 分钟阅读</span>
          </>
        )}
      </div>
      <div className="statusbar-right">
        <span
          className="statusbar-item"
          style={{ cursor: 'pointer' }}
          onClick={togglePreview}
          title="切换预览"
        >
          {isPreviewVisible ? '👁 预览' : '👁‍🗨 预览'}
        </span>
        <span
          className="statusbar-item"
          style={{ cursor: 'pointer' }}
          onClick={toggleToc}
          title="切换目录"
        >
          {isTocVisible ? '📑 目录' : '📄 目录'}
        </span>
        <span
          className="statusbar-item"
          style={{ cursor: 'pointer' }}
          onClick={cycleTheme}
          title="切换主题"
        >
          {themeLabel}
        </span>
        <span className="statusbar-item">Markdown</span>
      </div>
    </div>
  )
}
