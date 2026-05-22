import { useMemo, useEffect, useRef, useState } from 'react'
import { renderMarkdown } from '../../utils/markdown'
import { useKnowledgeStore } from '../../stores/knowledgeStore'
import { useFileStore } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'
import 'highlight.js/styles/github.css'
import 'katex/dist/katex.min.css'

interface PreviewProps {
  content: string
}

// Debounce helper for large files
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export function Preview({ content }: PreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { openOrCreateNote } = useKnowledgeStore()
  const rootPath = useFileStore((s) => s.rootPath)
  const tabs = useEditorStore((s) => s.tabs)

  // Debounce rendering for large files (>5000 chars)
  const shouldDebounce = content.length > 5000
  const debouncedContent = useDebouncedValue(content, shouldDebounce ? 300 : 0)

  const html = useMemo(() => renderMarkdown(debouncedContent), [debouncedContent])

  // Handle click on wiki links and images
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement

      // Wiki link click
      const wikiLink = target.closest('.wiki-link') as HTMLElement
      if (wikiLink) {
        e.preventDefault()
        const noteName = wikiLink.dataset.note
        if (noteName) {
          openOrCreateNote(noteName)
        }
        return
      }

      // Tag click
      const tagEl = target.closest('.tag') as HTMLElement
      if (tagEl) {
        e.preventDefault()
        const tagName = tagEl.dataset.tag
        if (tagName) {
          console.log('Tag clicked:', tagName)
        }
        return
      }

      // Image click to zoom
      if (target.tagName === 'IMG' && target.classList.contains('preview-image')) {
        e.preventDefault()
        const src = (target as HTMLImageElement).src
        const overlay = document.createElement('div')
        overlay.className = 'image-zoom-overlay'
        overlay.innerHTML = `
          <div class="image-zoom-backdrop"></div>
          <img src="${src}" class="image-zoom-img" />
        `
        overlay.addEventListener('click', () => {
          overlay.remove()
        })
        document.body.appendChild(overlay)
        return
      }
    }

    container.addEventListener('click', handleClick)
    return () => container.removeEventListener('click', handleClick)
  }, [html, openOrCreateNote])

  // Resolve embeds
  useEffect(() => {
    const container = containerRef.current
    if (!container || !rootPath) return

    const embedBlocks = container.querySelectorAll('.embed-block[data-note]')
    if (embedBlocks.length === 0) return

    embedBlocks.forEach(async (block) => {
      const noteName = block.getAttribute('data-note')
      const heading = block.getAttribute('data-heading')
      if (!noteName) return

      // Search for the note file
      async function findNote(dirPath: string): Promise<string | null> {
        try {
          const files = await window.api.readDir(dirPath)
          for (const file of files) {
            if (file.isDirectory && !file.name.startsWith('.')) {
              const found = await findNote(file.path)
              if (found) return found
            } else {
              const nameWithoutExt = file.name.replace(/\.(md|markdown)$/i, '')
              if (nameWithoutExt === noteName) {
                return file.path
              }
            }
          }
        } catch {
          // Skip
        }
        return null
      }

      const notePath = await findNote(rootPath)
      if (!notePath) {
        block.innerHTML = `<div class="embed-error">笔记不存在: ${noteName}</div>`
        return
      }

      try {
        const noteContent = await window.api.readFile(notePath)
        let embedContent = noteContent

        // If heading specified, extract that section
        if (heading) {
          const lines = noteContent.split('\n')
          let startIdx = -1
          let endIdx = lines.length
          let headingLevel = 0

          for (let i = 0; i < lines.length; i++) {
            const match = lines[i].match(/^(#{1,6})\s+(.+)$/)
            if (match) {
              const text = match[2].replace(/[*_`~\[\]]/g, '').trim()
              if (startIdx === -1 && text === heading) {
                startIdx = i
                headingLevel = match[1].length
              } else if (startIdx !== -1 && match[1].length <= headingLevel) {
                endIdx = i
                break
              }
            }
          }

          if (startIdx !== -1) {
            embedContent = lines.slice(startIdx, endIdx).join('\n')
          } else {
            block.innerHTML = `<div class="embed-error">未找到章节: ${heading}</div>`
            return
          }
        }

        const { renderMarkdown: render } = await import('../../utils/markdown')
        const embedHtml = render(embedContent)
        const sourceLabel = heading ? `${noteName}#${heading}` : noteName
        block.innerHTML = `
          <div class="embed-content">${embedHtml}</div>
          <div class="embed-source" onclick="window.api && window.api.openExternal && window.api.openExternal('${notePath}')">
            来源: ${sourceLabel}
          </div>
        `
      } catch {
        block.innerHTML = `<div class="embed-error">无法加载: ${noteName}</div>`
      }
    })
  }, [html, rootPath, tabs])

  // Handle mermaid diagrams
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const mermaidDivs = container.querySelectorAll('code.language-mermaid')
    if (mermaidDivs.length === 0) return

    import('mermaid').then((mermaid) => {
      mermaid.default.initialize({
        startOnLoad: false,
        theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'default'
      })

      mermaidDivs.forEach(async (div, idx) => {
        const code = div.textContent || ''
        const pre = div.parentElement
        if (!pre) return

        try {
          const { svg } = await mermaid.default.render(`mermaid-${idx}-${Date.now()}`, code)
          const wrapper = document.createElement('div')
          wrapper.className = 'mermaid-diagram'
          wrapper.innerHTML = svg
          pre.replaceWith(wrapper)
        } catch {
          // Leave as code block if mermaid fails
        }
      })
    })
  }, [html])

  return (
    <div
      ref={containerRef}
      className="preview-pane"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
