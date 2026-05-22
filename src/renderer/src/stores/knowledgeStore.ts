import { create } from 'zustand'
import { useFileStore } from './fileStore'
import { useEditorStore } from './editorStore'

interface Backlink {
  filePath: string
  fileName: string
  snippet: string
  line: number
}

interface TagInfo {
  name: string
  count: number
  files: string[]
}

interface KnowledgeStore {
  backlinks: Backlink[]
  tags: TagInfo[]
  selectedTag: string | null

  setBacklinks: (links: Backlink[]) => void
  setTags: (tags: TagInfo[]) => void
  setSelectedTag: (tag: string | null) => void
  scanAllTags: () => Promise<void>
  findBacklinks: (noteName: string) => Promise<void>
  openOrCreateNote: (noteName: string) => Promise<void>
  deleteTag: (tagName: string) => Promise<void>
  renameTag: (oldName: string, newName: string) => Promise<void>
}

export const useKnowledgeStore = create<KnowledgeStore>((set, get) => ({
  backlinks: [],
  tags: [],
  selectedTag: null,

  setBacklinks: (backlinks) => set({ backlinks }),
  setTags: (tags) => set({ tags }),
  setSelectedTag: (selectedTag) => set({ selectedTag }),

  findBacklinks: async (noteName: string) => {
    const rootPath = useFileStore.getState().rootPath
    if (!rootPath) {
      set({ backlinks: [] })
      return
    }

    const links: Backlink[] = []

    async function scanDir(dirPath: string) {
      try {
        const files = await window.api.readDir(dirPath)
        for (const file of files) {
          if (file.isDirectory && !file.name.startsWith('.')) {
            await scanDir(file.path)
          } else if (file.name.endsWith('.md') || file.name.endsWith('.markdown')) {
            try {
              const content = await window.api.readFile(file.path)
              const lines = content.split('\n')
              for (let i = 0; i < lines.length; i++) {
                const regex = /\[\[([^\]]+?)\]\]/g
                let match
                while ((match = regex.exec(lines[i])) !== null) {
                  const linkedName = match[1].split('#')[0].trim()
                  if (linkedName === noteName) {
                    links.push({
                      filePath: file.path,
                      fileName: file.name,
                      snippet: lines[i].replace(/\[\[[^\]]+?\]\]/g, (m) => `**${m}**`).trim().slice(0, 120),
                      line: i + 1
                    })
                    break
                  }
                }
              }
            } catch {
              // Skip unreadable files
            }
          }
        }
      } catch {
        // Skip inaccessible dirs
      }
    }

    await scanDir(rootPath)
    set({ backlinks: links })
  },

  scanAllTags: async () => {
    const rootPath = useFileStore.getState().rootPath
    if (!rootPath) {
      set({ tags: [] })
      return
    }

    const tagMap = new Map<string, { count: number; files: Set<string> }>()

    async function scanDir(dirPath: string) {
      try {
        const files = await window.api.readDir(dirPath)
        for (const file of files) {
          if (file.isDirectory && !file.name.startsWith('.')) {
            await scanDir(file.path)
          } else if (file.name.endsWith('.md') || file.name.endsWith('.markdown')) {
            try {
              const content = await window.api.readFile(file.path)
              const regex = /(^|\s)#([a-zA-Z一-鿿][\w一-鿿]*)/g
              let match
              while ((match = regex.exec(content)) !== null) {
                const tagName = match[2]
                const existing = tagMap.get(tagName) || { count: 0, files: new Set() }
                existing.count++
                existing.files.add(file.path)
                tagMap.set(tagName, existing)
              }
            } catch {
              // Skip unreadable files
            }
          }
        }
      } catch {
        // Skip inaccessible dirs
      }
    }

    await scanDir(rootPath)

    const tags: TagInfo[] = Array.from(tagMap.entries())
      .map(([name, info]) => ({
        name,
        count: info.count,
        files: Array.from(info.files)
      }))
      .sort((a, b) => b.count - a.count)

    set({ tags })
  },

  openOrCreateNote: async (noteName: string) => {
    const rootPath = useFileStore.getState().rootPath
    if (!rootPath) return

    // Search for existing note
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

    const existingPath = await findNote(rootPath)

    if (existingPath) {
      // Open existing note
      try {
        const content = await window.api.readFile(existingPath)
        useEditorStore.getState().openFile(existingPath, content)
      } catch {
        // Failed to read
      }
    } else {
      // Create new note
      const newPath = rootPath + '/' + noteName + '.md'
      try {
        await window.api.writeFile(newPath, `# ${noteName}\n\n`)
        await useFileStore.getState().refreshTree()
        const content = await window.api.readFile(newPath)
        useEditorStore.getState().openFile(newPath, content)
      } catch {
        // Failed to create
      }
    }
  },

  deleteTag: async (tagName: string) => {
    const rootPath = useFileStore.getState().rootPath
    if (!rootPath) return

    async function processDir(dirPath: string) {
      try {
        const files = await window.api.readDir(dirPath)
        for (const file of files) {
          if (file.isDirectory && !file.name.startsWith('.')) {
            await processDir(file.path)
          } else if (file.name.endsWith('.md') || file.name.endsWith('.markdown')) {
            try {
              const content = await window.api.readFile(file.path)
              const regex = new RegExp(`(^|\\s)#${tagName}(?=[\\s,;.!?\\n]|$)`, 'g')
              if (regex.test(content)) {
                const newContent = content.replace(regex, '$1')
                await window.api.writeFile(file.path, newContent)
              }
            } catch {
              // Skip
            }
          }
        }
      } catch {
        // Skip
      }
    }

    await processDir(rootPath)
    await get().scanAllTags()
  },

  renameTag: async (oldName: string, newName: string) => {
    const rootPath = useFileStore.getState().rootPath
    if (!rootPath) return

    async function processDir(dirPath: string) {
      try {
        const files = await window.api.readDir(dirPath)
        for (const file of files) {
          if (file.isDirectory && !file.name.startsWith('.')) {
            await processDir(file.path)
          } else if (file.name.endsWith('.md') || file.name.endsWith('.markdown')) {
            try {
              const content = await window.api.readFile(file.path)
              const regex = new RegExp(`(^|\\s)#${oldName}(?=[\\s,;.!?\\n]|$)`, 'g')
              if (regex.test(content)) {
                const newContent = content.replace(regex, `$1#${newName}`)
                await window.api.writeFile(file.path, newContent)
              }
            } catch {
              // Skip
            }
          }
        }
      } catch {
        // Skip
      }
    }

    await processDir(rootPath)
    await get().scanAllTags()
  }
}))
