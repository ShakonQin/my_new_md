import { useMemo, useEffect, useRef } from 'react'
import { renderMarkdown } from '../../utils/markdown'
import 'highlight.js/styles/github.css'
import 'katex/dist/katex.min.css'

interface PreviewProps {
  content: string
}

export function Preview({ content }: PreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const html = useMemo(() => renderMarkdown(content), [content])

  // Handle click on wiki links
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const wikiLink = target.closest('.wiki-link') as HTMLElement
      if (wikiLink) {
        e.preventDefault()
        const noteName = wikiLink.dataset.note
        if (noteName) {
          // TODO: Open note by name
          console.log('Navigate to note:', noteName)
        }
      }
    }

    container.addEventListener('click', handleClick)
    return () => container.removeEventListener('click', handleClick)
  }, [html])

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
