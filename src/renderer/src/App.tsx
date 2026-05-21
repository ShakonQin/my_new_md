import { useEffect, useMemo } from 'react'
import { ConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { useSettingsStore } from './stores/settingsStore'
import { useEditorStore } from './stores/editorStore'
import { useFileStore } from './stores/fileStore'
import { TitleBar } from './components/TitleBar/TitleBar'
import { Sidebar } from './components/Sidebar/Sidebar'
import { EditorArea } from './components/Editor/EditorArea'
import { StatusBar } from './components/StatusBar/StatusBar'

export default function App() {
  const currentTheme = useSettingsStore((s) => s.theme)
  const backgroundType = useSettingsStore((s) => s.backgroundType)
  const backgroundColor = useSettingsStore((s) => s.backgroundColor)
  const backgroundImage = useSettingsStore((s) => s.backgroundImage)
  const backgroundOpacity = useSettingsStore((s) => s.backgroundOpacity)
  const loadSettings = useSettingsStore((s) => s.loadSettings)
  const restoreSession = useEditorStore((s) => s.restoreSession)
  const restoreRootPath = useFileStore((s) => s.restoreRootPath)

  useEffect(() => {
    loadSettings()
    restoreRootPath()
    restoreSession()
  }, [loadSettings, restoreRootPath, restoreSession])

  const isDark =
    currentTheme === 'dark' ||
    (currentTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const backgroundStyle = useMemo(() => {
    const style: React.CSSProperties = {}

    switch (backgroundType) {
      case 'color':
        style.backgroundColor = backgroundColor
        break
      case 'gradient':
        style.background = backgroundColor // gradient string stored in backgroundColor
        break
      case 'image':
        if (backgroundImage) {
          style.backgroundImage = `url(${backgroundImage})`
          style.backgroundSize = 'cover'
          style.backgroundPosition = 'center'
          style.backgroundRepeat = 'no-repeat'
        } else {
          style.backgroundColor = isDark ? '#1e1e1e' : '#ffffff'
        }
        break
    }

    return style
  }, [backgroundType, backgroundColor, backgroundImage, isDark])

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 4
        }
      }}
    >
      <div
        className="app-layout"
        data-theme={isDark ? 'dark' : 'light'}
        style={backgroundStyle}
      >
        {/* Background overlay for opacity control */}
        {backgroundType !== 'color' && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: isDark
                ? `rgba(30, 30, 30, ${1 - backgroundOpacity})`
                : `rgba(255, 255, 255, ${1 - backgroundOpacity})`,
              pointerEvents: 'none',
              zIndex: 0
            }}
          />
        )}
        <TitleBar />
        <div className="app-main" style={{ position: 'relative', zIndex: 1 }}>
          <Sidebar />
          <EditorArea />
        </div>
        <StatusBar />
      </div>
    </ConfigProvider>
  )
}
