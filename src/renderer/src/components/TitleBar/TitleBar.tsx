import { useEffect, useState } from 'react'
import { useEditorStore } from '../../stores/editorStore'

export function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false)
  const activeTab = useEditorStore((s) => s.tabs.find((t) => t.id === s.activeTabId))

  useEffect(() => {
    window.api.isMaximized().then(setIsMaximized)
    const cleanup = window.api.onWindowStateChanged((state) => {
      setIsMaximized(state === 'maximized')
    })
    return cleanup
  }, [])

  const title = activeTab
    ? `${activeTab.isModified ? '● ' : ''}${activeTab.fileName} - MyNewMD`
    : 'MyNewMD'

  return (
    <div className="titlebar">
      <div className="titlebar-left">
        <span style={{ fontSize: 14, fontWeight: 600 }}>MyNewMD</span>
      </div>
      <div className="titlebar-center">{title}</div>
      <div className="titlebar-right">
        <button className="titlebar-btn" onClick={() => window.api.minimizeWindow()} title="最小化">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <line x1="2" y1="6" x2="10" y2="6" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
        <button className="titlebar-btn" onClick={() => window.api.maximizeWindow()} title={isMaximized ? '还原' : '最大化'}>
          {isMaximized ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <rect x="3" y="1" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.2" fill="none" />
              <rect x="1.5" y="3.5" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.2" fill="var(--bg-secondary)" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <rect x="1.5" y="1.5" width="9" height="9" rx="1" stroke="currentColor" strokeWidth="1.2" fill="none" />
            </svg>
          )}
        </button>
        <button className="titlebar-btn close" onClick={() => window.api.closeWindow()} title="关闭">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <line x1="2" y1="2" x2="10" y2="10" stroke="currentColor" strokeWidth="1.5" />
            <line x1="10" y1="2" x2="2" y2="10" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </div>
    </div>
  )
}
