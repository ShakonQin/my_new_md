import { marked } from 'marked'
import hljs from 'highlight.js'
import katex from 'katex'

// Configure marked
marked.setOptions({
  gfm: true,
  breaks: true
})

// Generate consistent heading slugs (shared between TOC and renderer)
let headingSlugs: Record<string, number> = {}

function generateHeadingSlug(text: string): string {
  const clean = text.replace(/[*_`~\[\]]/g, '').trim()
  let slug = clean
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w一-鿿-]/g, '')

  if (headingSlugs[slug] !== undefined) {
    headingSlugs[slug]++
    slug = `${slug}-${headingSlugs[slug]}`
  } else {
    headingSlugs[slug] = 0
  }

  return slug
}

// Custom renderer for task lists
const renderer = new marked.Renderer()

// Heading rendering with id for TOC navigation
renderer.heading = function (token) {
  const depth = token.depth
  const text = this.parser.parseInline(token.tokens)
  const id = generateHeadingSlug(token.raw.replace(/^#{1,6}\s+/, '').replace(/\n+$/, ''))
  return `<h${depth} id="${id}">${text}</h${depth}>\n`
}

// Image rendering with click-to-zoom class
renderer.image = function (token) {
  const href = typeof token.href === 'string' ? token.href : String(token.href || '')
  const text = typeof token.text === 'string' ? token.text : String(token.text || '')
  const title = token.title ? ` title="${token.title}"` : ''
  // Parse size from alt text: ![alt =widthxheight](url)
  const sizeMatch = text.match(/^(.*?)\s*=\s*(\d+)x(\d+)\s*$/)
  if (sizeMatch) {
    const alt = sizeMatch[1]
    const width = sizeMatch[2]
    const height = sizeMatch[3]
    return `<img class="preview-image" src="${href}" alt="${alt}"${title} width="${width}" height="${height}" style="width:${width}px;height:${height}px" />`
  }
  return `<img class="preview-image" src="${href}" alt="${text}"${title} />`
}

renderer.listitem = function (token) {
  const text = typeof token.text === 'string' ? token.text : String(token.text || '')
  if (token.task) {
    const checkbox = token.checked
      ? '<input type="checkbox" checked disabled />'
      : '<input type="checkbox" disabled />'
    return `<li class="task-list-item">${checkbox} ${text}</li>\n`
  }
  return `<li>${text}</li>\n`
}

// Code highlighting
renderer.code = function (token) {
  const text = typeof token.text === 'string' ? token.text : String(token.text || '')
  const lang = token.lang || ''

  if (lang && hljs.getLanguage(lang)) {
    try {
      const highlighted = hljs.highlight(text, { language: lang }).value
      return `<pre><code class="hljs language-${lang}">${highlighted}</code></pre>`
    } catch {
      // Fall through to default
    }
  }

  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  return `<pre><code>${escaped}</code></pre>`
}

marked.use({ renderer })

// LaTeX math support
function processLatex(text: string): string {
  // Block math: $$...$$
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_match, formula) => {
    try {
      return katex.renderToString(formula.trim(), { displayMode: true, throwOnError: false })
    } catch {
      return `<pre class="math-error">${formula}</pre>`
    }
  })

  // Inline math: $...$
  text = text.replace(/\$([^\$\n]+?)\$/g, (_match, formula) => {
    try {
      return katex.renderToString(formula.trim(), { displayMode: false, throwOnError: false })
    } catch {
      return `<code>${formula}</code>`
    }
  })

  return text
}

// Embed support: ![[note]] and ![[note#heading]]
// Returns placeholders and a list of notes to embed
export interface EmbedInfo {
  noteName: string
  heading?: string
  placeholder: string
}

function extractEmbeds(text: string): { text: string; embeds: EmbedInfo[] } {
  const embeds: EmbedInfo[] = []
  let idx = 0

  text = text.replace(/!\[\[([^\]]+?)\]\]/g, (_match, ref) => {
    const parts = ref.split('#')
    const noteName = parts[0].trim()
    const heading = parts[1]?.trim()
    const placeholder = `__EMBED_${idx++}__`
    embeds.push({ noteName, heading, placeholder })
    return placeholder
  })

  return { text, embeds }
}

// Wiki link support: [[note]] and [[note#heading]]
function processWikiLinks(text: string): string {
  return text.replace(/\[\[([^\]]+?)\]\]/g, (_match, ref) => {
    const parts = ref.split('#')
    const noteName = parts[0].trim()
    const heading = parts[1]?.trim()
    const displayText = heading ? `${noteName} > ${heading}` : noteName
    const dataAttrs = `data-note="${noteName}"${heading ? ` data-heading="${heading}"` : ''}`
    return `<a class="wiki-link" ${dataAttrs} href="#">${displayText}</a>`
  })
}

// Tag support: #tag
function processTags(text: string): string {
  return text.replace(/(^|\s)#([a-zA-Z一-鿿][\w一-鿿]*)/g, (_match, prefix, tag) => {
    return `${prefix}<span class="tag" data-tag="${tag}">#${tag}</span>`
  })
}

export function renderMarkdown(content: string): string {
  headingSlugs = {} // Reset slug dedup state
  let processed = content

  // Extract embeds before processing
  const { text, embeds } = extractEmbeds(processed)
  processed = text

  // Process LaTeX before marked
  processed = processLatex(processed)

  // Process wiki links before marked
  processed = processWikiLinks(processed)

  // Process tags
  processed = processTags(processed)

  // Parse with marked
  const result = marked.parse(processed)
  let html = typeof result === 'string' ? result : ''

  // Store embed info for later resolution
  html = html.replace(/__EMBED_(\d+)__/g, (match, idxStr) => {
    const idx = parseInt(idxStr)
    const embed = embeds[idx]
    if (embed) {
      return `<div class="embed-block" data-note="${embed.noteName}"${embed.heading ? ` data-heading="${embed.heading}"` : ''} data-source="嵌入自: ${embed.noteName}${embed.heading ? '#' + embed.heading : ''}">
        <div class="embed-loading">加载中: ${embed.noteName}...</div>
      </div>`
    }
    return match
  })

  return html
}

// Extract headings for TOC
export interface TocItem {
  id: string
  text: string
  level: number
}

export function extractToc(content: string): TocItem[] {
  const items: TocItem[] = []
  const lines = content.split('\n')
  const localSlugs: Record<string, number> = {}

  for (const line of lines) {
    const match = line.match(/^(#{1,6})\s+(.+)$/)
    if (match) {
      const level = match[1].length
      const text = match[2].replace(/[*_`~\[\]]/g, '').trim()
      const clean = text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w一-鿿-]/g, '')
      let slug = clean

      if (localSlugs[slug] !== undefined) {
        localSlugs[slug]++
        slug = `${slug}-${localSlugs[slug]}`
      } else {
        localSlugs[slug] = 0
      }

      items.push({ id: slug, text, level })
    }
  }

  return items
}

// Word count statistics
export interface TextStats {
  characters: number
  charactersNoSpaces: number
  words: number
  lines: number
  readingTime: number // minutes
}

export function getTextStats(content: string): TextStats {
  const characters = content.length
  const charactersNoSpaces = content.replace(/\s/g, '').length
  const words = content.trim() ? content.trim().split(/\s+/).length : 0
  const lines = content.split('\n').length
  // Average reading speed: 200 words per minute
  const readingTime = Math.max(1, Math.ceil(words / 200))

  return { characters, charactersNoSpaces, words, lines, readingTime }
}
