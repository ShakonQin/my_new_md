import { useMemo, useState, useEffect, useCallback } from 'react'
import { extractToc, type TocItem } from '../../utils/markdown'

interface TocPanelProps {
  content: string
}

export function TocPanel({ content }: TocPanelProps) {
  const toc = useMemo(() => extractToc(content), [content])
  const [activeId, setActiveId] = useState<string>('')

  // Track active heading based on scroll position
  const handleScroll = useCallback(() => {
    const previewPane = document.querySelector('.preview-pane')
    if (!previewPane) return

    const headings = previewPane.querySelectorAll('h1, h2, h3, h4, h5, h6')
    let current = ''

    for (const heading of headings) {
      const rect = heading.getBoundingClientRect()
      const previewRect = previewPane.getBoundingClientRect()
      if (rect.top <= previewRect.top + 100) {
        current = heading.id
      }
    }

    setActiveId(current)
  }, [])

  useEffect(() => {
    const previewPane = document.querySelector('.preview-pane')
    if (!previewPane) return

    previewPane.addEventListener('scroll', handleScroll)
    return () => previewPane.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  const handleTocClick = (item: TocItem) => {
    const previewPane = document.querySelector('.preview-pane')
    if (!previewPane) return

    // Find the heading in the preview by matching text content
    const headings = previewPane.querySelectorAll('h1, h2, h3, h4, h5, h6')
    for (const heading of headings) {
      const text = heading.textContent?.replace(/[*_`~\[\]]/g, '').trim()
      if (text === item.text) {
        heading.scrollIntoView({ behavior: 'smooth', block: 'start' })
        setActiveId(item.id)
        break
      }
    }
  }

  if (toc.length === 0) {
    return (
      <div className="toc-panel">
        <div className="toc-title">目录</div>
        <div style={{ padding: '8px 16px', color: 'var(--text-tertiary)', fontSize: 13 }}>
          暂无目录
        </div>
      </div>
    )
  }

  return (
    <div className="toc-panel">
      <div className="toc-title">目录</div>
      {toc.map((item) => (
        <div
          key={item.id}
          className={`toc-item ${activeId === item.id ? 'active' : ''}`}
          data-level={item.level}
          onClick={() => handleTocClick(item)}
          title={item.text}
        >
          {item.text}
        </div>
      ))}
    </div>
  )
}
