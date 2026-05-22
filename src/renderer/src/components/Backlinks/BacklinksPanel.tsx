import { useEffect, useMemo } from 'react'
import { useKnowledgeStore } from '../../stores/knowledgeStore'
import { useEditorStore } from '../../stores/editorStore'
import { useFileStore } from '../../stores/fileStore'

export function BacklinksPanel() {
  const activeTab = useEditorStore((s) => s.tabs.find((t) => t.id === s.activeTabId))
  const { backlinks, findBacklinks, openOrCreateNote } = useKnowledgeStore()
  const rootPath = useFileStore((s) => s.rootPath)

  const noteName = useMemo(() => {
    if (!activeTab) return null
    return activeTab.fileName.replace(/\.(md|markdown)$/i, '')
  }, [activeTab])

  useEffect(() => {
    if (noteName) {
      findBacklinks(noteName)
    }
  }, [noteName, findBacklinks, rootPath])

  if (!noteName) return null

  return (
    <div className="backlinks-panel">
      <div className="backlinks-title">反向链接</div>
      {backlinks.length === 0 ? (
        <div className="backlinks-empty">没有引用此笔记的文件</div>
      ) : (
        <div className="backlinks-list">
          {backlinks.map((link, idx) => (
            <div
              key={idx}
              className="backlink-item"
              onClick={() => openOrCreateNote(link.fileName.replace(/\.(md|markdown)$/i, ''))}
            >
              <div className="backlink-file">{link.fileName}</div>
              <div className="backlink-snippet" dangerouslySetInnerHTML={{ __html: link.snippet }} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
