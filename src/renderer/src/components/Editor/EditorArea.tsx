import { useEffect, useCallback, useRef } from 'react'
import { useEditorStore } from '../../stores/editorStore'
import { useSettingsStore } from '../../stores/settingsStore'
import { MonacoEditor } from './MonacoEditor'
import { Preview } from '../Preview/Preview'
import { TocPanel } from '../TOC/TocPanel'

export function EditorArea() {
  const { tabs, activeTabId, isPreviewVisible, isTocVisible, closeTab, setActiveTab, updateTabContent, markTabSaved } =
    useEditorStore()
  const { autoSave, autoSaveDelay } = useSettingsStore()
  const activeTab = tabs.find((t) => t.id === activeTabId)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Auto-save
  useEffect(() => {
    if (!autoSave || !activeTab?.isModified) return

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
    }

    saveTimerRef.current = setTimeout(async () => {
      if (activeTab && activeTab.isModified) {
        try {
          await window.api.writeFile(activeTab.filePath, activeTab.content)
          markTabSaved(activeTab.id)
        } catch {
          // Save failed, will retry
        }
      }
    }, autoSaveDelay)

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
    }
  }, [autoSave, autoSaveDelay, activeTab, markTabSaved])

  // Manual save (Ctrl+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (activeTab?.isModified) {
          window.api.writeFile(activeTab.filePath, activeTab.content).then(() => {
            if (activeTab) markTabSaved(activeTab.id)
          })
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeTab, markTabSaved])

  const handleContentChange = useCallback(
    (value: string) => {
      if (activeTabId) {
        updateTabContent(activeTabId, value)
      }
    },
    [activeTabId, updateTabContent]
  )

  if (tabs.length === 0) {
    return (
      <div className="editor-area">
        <div className="welcome-screen">
          <h1>MyNewMD</h1>
          <p>一个现代化的Markdown笔记应用。打开一个文件或创建新笔记开始使用。</p>
          <div className="welcome-actions">
            <button
              style={{
                padding: '8px 24px',
                background: 'var(--accent-color)',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 14
              }}
              onClick={async () => {
                const path = await window.api.openFile()
                if (path) {
                  const content = await window.api.readFile(path)
                  useEditorStore.getState().openFile(path, content)
                }
              }}
            >
              打开文件
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="editor-area">
      <div className="tabs-bar">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`tab-item ${tab.id === activeTabId ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.isModified && <span className="modified" />}
            <span>{tab.fileName}</span>
            <span
              className="close-btn"
              onClick={(e) => {
                e.stopPropagation()
                closeTab(tab.id)
              }}
            >
              ✕
            </span>
          </div>
        ))}
      </div>

      <div className="editor-content">
        <div className="editor-pane">
          {activeTab && (
            <MonacoEditor
              key={activeTab.id}
              value={activeTab.content}
              onChange={handleContentChange}
              language="markdown"
            />
          )}
        </div>

        {isPreviewVisible && activeTab && (
          <>
            <div className="resize-handle" />
            <Preview content={activeTab.content} />
          </>
        )}

        {isTocVisible && activeTab && (
          <TocPanel content={activeTab.content} />
        )}
      </div>
    </div>
  )
}
