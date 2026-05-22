import { useEffect, useCallback, useRef, useState } from 'react'
import { useEditorStore } from '../../stores/editorStore'
import { useSettingsStore } from '../../stores/settingsStore'
import { MonacoEditor } from './MonacoEditor'
import { Preview } from '../Preview/Preview'
import { TocPanel } from '../TOC/TocPanel'

export function EditorArea() {
  const {
    tabs, activeTabId, isPreviewVisible, isTocVisible,
    isSplitView, splitRatio, splitTabId, splitMode,
    editorPreviewRatio,
    closeTab, setActiveTab, updateTabContent, markTabSaved,
    toggleSplitView, setSplitRatio, setEditorPreviewRatio, setSplitTab
  } = useEditorStore()
  const { autoSave, autoSaveDelay, distractionFree, setDistractionFree, typewriterMode } = useSettingsStore()
  const activeTab = tabs.find((t) => t.id === activeTabId)
  const splitTab = tabs.find((t) => t.id === splitTabId)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isResizing, setIsResizing] = useState(false)

  // Auto-save with adaptive delay for large files
  useEffect(() => {
    if (!autoSave || !activeTab?.isModified) return

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
    }

    // Increase delay for larger files
    const contentSize = activeTab?.content.length || 0
    const adaptiveDelay = contentSize > 50000 ? Math.max(autoSaveDelay, 3000) : autoSaveDelay

    saveTimerRef.current = setTimeout(async () => {
      if (activeTab && activeTab.isModified) {
        try {
          await window.api.writeFile(activeTab.filePath, activeTab.content)
          markTabSaved(activeTab.id)
        } catch {
          // Save failed, will retry
        }
      }
    }, adaptiveDelay)

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
    }
  }, [autoSave, autoSaveDelay, activeTab, markTabSaved])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey

      // Ctrl+S: Save
      if (ctrl && e.key === 's') {
        e.preventDefault()
        if (activeTab?.isModified) {
          window.api.writeFile(activeTab.filePath, activeTab.content).then(() => {
            if (activeTab) markTabSaved(activeTab.id)
          })
        }
      }

      // Ctrl+W: Close current tab
      if (ctrl && e.key === 'w') {
        e.preventDefault()
        if (activeTabId) {
          closeTab(activeTabId)
        }
      }

      // Ctrl+Tab: Next tab
      if (ctrl && e.key === 'Tab') {
        e.preventDefault()
        if (tabs.length > 1) {
          const currentIdx = tabs.findIndex((t) => t.id === activeTabId)
          const nextIdx = e.shiftKey
            ? (currentIdx - 1 + tabs.length) % tabs.length
            : (currentIdx + 1) % tabs.length
          setActiveTab(tabs[nextIdx].id)
        }
      }

      // Ctrl+1-9: Switch to tab by index
      if (ctrl && e.key >= '1' && e.key <= '9') {
        e.preventDefault()
        const idx = parseInt(e.key) - 1
        if (idx < tabs.length) {
          setActiveTab(tabs[idx].id)
        }
      }

      // Ctrl+\: Toggle split view
      if (ctrl && e.key === '\\') {
        e.preventDefault()
        toggleSplitView()
      }

      // F11: Toggle distraction-free mode
      if (e.key === 'F11') {
        e.preventDefault()
        setDistractionFree(!distractionFree)
      }

      // Escape: Exit distraction-free mode
      if (e.key === 'Escape' && distractionFree) {
        setDistractionFree(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeTab, activeTabId, tabs, markTabSaved, closeTab, setActiveTab, distractionFree, setDistractionFree, toggleSplitView])

  const handleContentChange = useCallback(
    (value: string) => {
      if (activeTabId) {
        updateTabContent(activeTabId, value)
      }
    },
    [activeTabId, updateTabContent]
  )

  const handleSplitContentChange = useCallback(
    (value: string) => {
      if (splitTabId) {
        updateTabContent(splitTabId, value)
      }
    },
    [splitTabId, updateTabContent]
  )

  // Generic resize handler factory
  const createResizeHandler = useCallback((onMove: (ratio: number) => void) => {
    return (e: React.MouseEvent) => {
      e.preventDefault()
      setIsResizing(true)

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const editorContent = document.querySelector('.editor-content')
        if (!editorContent) return
        const rect = editorContent.getBoundingClientRect()
        const ratio = (moveEvent.clientX - rect.left) / rect.width
        onMove(ratio)
      }

      const handleMouseUp = () => {
        setIsResizing(false)
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }

      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }
  }, [])

  const handleSplitResizeStart = createResizeHandler(setSplitRatio)
  const handleEditorPreviewResizeStart = createResizeHandler(setEditorPreviewRatio)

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
    <div className={`editor-area ${typewriterMode ? 'typewriter-active' : ''}`}>
      <div className="tabs-bar">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`tab-item ${tab.id === activeTabId ? 'active' : ''} ${tab.id === splitTabId ? 'split-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            onContextMenu={(e) => {
              e.preventDefault()
              // Right-click to open in split view
              if (!isSplitView) {
                toggleSplitView()
              }
              setSplitTab(tab.id, 'edit')
            }}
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
        {/* Main editor pane */}
        <div className="editor-pane" style={
          isSplitView
            ? { flex: `0 0 ${splitRatio * 100}%` }
            : isPreviewVisible && activeTab
              ? { flex: `0 0 ${editorPreviewRatio * 100}%` }
              : undefined
        }>
          {activeTab && (
            <MonacoEditor
              key={activeTab.id}
              value={activeTab.content}
              onChange={handleContentChange}
              language="markdown"
            />
          )}
        </div>

        {/* Split pane */}
        {isSplitView && (
          <>
            <div
              className={`split-resize-handle ${isResizing ? 'active' : ''}`}
              onMouseDown={handleSplitResizeStart}
            />
            <div className="split-pane" style={{ flex: `0 0 ${(1 - splitRatio) * 100}%` }}>
              {splitMode === 'preview' && splitTab ? (
                <Preview content={splitTab.content} />
              ) : splitMode === 'edit' && splitTab ? (
                <MonacoEditor
                  key={`split-${splitTab.id}`}
                  value={splitTab.content}
                  onChange={handleSplitContentChange}
                  language="markdown"
                />
              ) : (
                <div className="empty-state">
                  <p>拖拽标签到此处或按 Ctrl+\ 开启分屏</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Resize handle + Preview/TOC area (when not in split mode) */}
        {!isSplitView && isPreviewVisible && activeTab && (
          <>
            <div
              className={`editor-preview-resize-handle ${isResizing ? 'active' : ''}`}
              onMouseDown={handleEditorPreviewResizeStart}
            />
            <div className="preview-with-toc" style={{ flex: `0 0 ${(1 - editorPreviewRatio) * 100}%` }}>
              <div className="preview-pane-wrapper">
                <Preview content={activeTab.content} />
              </div>
              {isTocVisible && (
                <TocPanel content={activeTab.content} />
              )}
            </div>
          </>
        )}

        {/* TOC pane (when preview is hidden but TOC is visible) */}
        {!isPreviewVisible && isTocVisible && activeTab && (
          <TocPanel content={activeTab.content} />
        )}
      </div>
    </div>
  )
}
