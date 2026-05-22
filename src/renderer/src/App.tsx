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
  const backgroundVideo = useSettingsStore((s) => s.backgroundVideo)
  const backgroundOpacity = useSettingsStore((s) => s.backgroundOpacity)
  const backgroundFit = useSettingsStore((s) => s.backgroundFit)
  const distractionFree = useSettingsStore((s) => s.distractionFree)
  const codeBlockBackgroundColor = useSettingsStore((s) => s.codeBlockBackgroundColor)
  const codeBlockBorderColor = useSettingsStore((s) => s.codeBlockBorderColor)
  const codeBlockBorderRadius = useSettingsStore((s) => s.codeBlockBorderRadius)
  const codeBlockFontFamily = useSettingsStore((s) => s.codeBlockFontFamily)
  const codeBlockFontSize = useSettingsStore((s) => s.codeBlockFontSize)
  const loadSettings = useSettingsStore((s) => s.loadSettings)
  const restoreSession = useEditorStore((s) => s.restoreSession)
  const restoreRootPath = useFileStore((s) => s.restoreRootPath)

  useEffect(() => {
    loadSettings()
    restoreRootPath()
    restoreSession()
  }, [loadSettings, restoreRootPath, restoreSession])

  // Apply code block CSS variables
  useEffect(() => {
    const root = document.documentElement
    if (codeBlockBackgroundColor) root.style.setProperty('--code-block-bg', codeBlockBackgroundColor)
    if (codeBlockBorderColor) root.style.setProperty('--code-block-border', codeBlockBorderColor)
    root.style.setProperty('--code-block-radius', `${codeBlockBorderRadius}px`)
    root.style.setProperty('--code-block-font', codeBlockFontFamily)
    root.style.setProperty('--code-block-font-size', `${codeBlockFontSize}px`)
  }, [codeBlockBackgroundColor, codeBlockBorderColor, codeBlockBorderRadius, codeBlockFontFamily, codeBlockFontSize])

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
        style.background = backgroundColor
        break
      case 'image':
        if (backgroundImage) {
          style.backgroundImage = `url(${backgroundImage})`
          style.backgroundSize = backgroundFit === 'repeat' ? 'auto' : backgroundFit
          style.backgroundPosition = 'center'
          style.backgroundRepeat = backgroundFit === 'repeat' ? 'repeat' : 'no-repeat'
        } else {
          style.backgroundColor = isDark ? '#1e1e1e' : '#ffffff'
        }
        break
      case 'video':
        style.backgroundColor = isDark ? '#1e1e1e' : '#ffffff'
        break
    }

    return style
  }, [backgroundType, backgroundColor, backgroundImage, backgroundFit, isDark])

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
        className={`app-layout ${distractionFree ? 'distraction-free' : ''}`}
        data-theme={isDark ? 'dark' : 'light'}
        style={backgroundStyle}
      >
        {/* Video background */}
        {backgroundType === 'video' && backgroundVideo && (
          <video
            autoPlay
            loop
            muted
            playsInline
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: backgroundFit === 'repeat' ? 'none' : backgroundFit,
              zIndex: 0,
              pointerEvents: 'none'
            }}
          >
            <source src={backgroundVideo} />
          </video>
        )}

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

        {!distractionFree && <TitleBar />}
        <div className="app-main" style={{ position: 'relative', zIndex: 1 }}>
          {!distractionFree && <Sidebar />}
          <EditorArea />
        </div>
        {!distractionFree && <StatusBar />}
      </div>
    </ConfigProvider>
  )
}
