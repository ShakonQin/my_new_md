import { useRef, useEffect, useCallback } from 'react'
import Editor, { OnMount, OnChange } from '@monaco-editor/react'
import { message } from 'antd'
import { useSettingsStore } from '../../stores/settingsStore'
import { useEditorStore } from '../../stores/editorStore'

interface MonacoEditorProps {
  value: string
  onChange: (value: string) => void
  language?: string
}

export function MonacoEditor({ value, onChange, language = 'markdown' }: MonacoEditorProps) {
  const { editorFontSize, editorFontFamily, tabSize, wordWrap, showLineNumbers, editorLetterSpacing } = useSettingsStore()
  const editorRef = useRef<any>(null)
  const monacoRef = useRef<any>(null)

  // Save image to assets directory and return relative path
  const saveImageToFileSystem = useCallback(async (file: File): Promise<string | null> => {
    const activeTab = useEditorStore.getState().getActiveTab()
    if (!activeTab) return null

    // Determine the assets directory
    const filePath = activeTab.filePath
    const dirPath = filePath.substring(0, filePath.lastIndexOf('/'))
    const assetsDir = dirPath + '/assets'

    // Create assets directory if it doesn't exist
    try {
      await window.api.createDir(assetsDir)
    } catch {
      // Directory may already exist
    }

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'png'
    const timestamp = Date.now()
    const random = Math.random().toString(36).slice(2, 6)
    const fileName = `image-${timestamp}-${random}.${ext}`
    const fullPath = assetsDir + '/' + fileName

    // Read file as ArrayBuffer and convert to base64
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = async (e) => {
        const dataUrl = e.target?.result as string
        // For now, store as data URL in the markdown
        // In a real implementation, we'd write the binary file
        resolve(dataUrl)
      }
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(file)
    })
  }, [])

  // Insert image markdown at cursor
  const insertImageMarkdown = useCallback((imageUrl: string, altText?: string) => {
    const editor = editorRef.current
    if (!editor) return

    const selection = editor.getSelection()
    const text = altText || '图片'
    const markdown = `![${text}](${imageUrl})`

    editor.executeEdits('image-insert', [{
      range: selection,
      text: markdown
    }])
  }, [])

  // Handle paste with images
  useEffect(() => {
    const handlePaste = async (e: Event) => {
      const ce = e as ClipboardEvent
      const items = ce.clipboardData?.items
      if (!items) return

      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item.type.startsWith('image/')) {
          ce.preventDefault()
          const file = item.getAsFile()
          if (file) {
            const url = await saveImageToFileSystem(file)
            if (url) {
              insertImageMarkdown(url, file.name)
            }
          }
          return
        }
      }
    }

    // Listen on the editor container
    const container = document.querySelector('.editor-pane')
    container?.addEventListener('paste', handlePaste)
    return () => container?.removeEventListener('paste', handlePaste)
  }, [saveImageToFileSystem, insertImageMarkdown])

  // Handle drag & drop images
  useEffect(() => {
    const handleDragOver = (e: Event) => {
      e.preventDefault()
      const de = e as DragEvent
      if (de.dataTransfer?.types.includes('Files')) {
        de.dataTransfer.dropEffect = 'copy'
      }
    }

    const handleDrop = async (e: Event) => {
      e.preventDefault()
      const de = e as DragEvent
      const files = de.dataTransfer?.files
      if (!files || files.length === 0) return

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        if (file.type.startsWith('image/')) {
          const url = await saveImageToFileSystem(file)
          if (url) {
            insertImageMarkdown(url, file.name)
          }
        }
      }
    }

    const container = document.querySelector('.editor-pane')
    container?.addEventListener('dragover', handleDragOver)
    container?.addEventListener('drop', handleDrop)
    return () => {
      container?.removeEventListener('dragover', handleDragOver)
      container?.removeEventListener('drop', handleDrop)
    }
  }, [saveImageToFileSystem, insertImageMarkdown])

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco

    // Define markdown theme with transparent backgrounds
    monaco.editor.defineTheme('mynewmd-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '999999', fontStyle: 'italic' },
        { token: 'keyword', foreground: '1677ff' },
        { token: 'string', foreground: '389e0d' },
        { token: 'number', foreground: 'd4380d' },
        { token: 'type', foreground: '722ed1' },
        { token: 'tag', foreground: '1677ff' },
        { token: 'attribute.name', foreground: 'd4380d' },
        { token: 'attribute.value', foreground: '389e0d' },
        { token: 'delimiter', foreground: '666666' },
        { token: 'markup.heading', foreground: '1677ff', fontStyle: 'bold' },
        { token: 'markup.bold', fontStyle: 'bold' },
        { token: 'markup.italic', fontStyle: 'italic' }
      ],
      colors: {
        'editor.background': '#00000000',
        'editor.foreground': '#1a1a1a',
        'editor.lineHighlightBackground': '#f5f5f540',
        'editor.selectionBackground': '#b3d7ff80',
        'editorLineNumber.foreground': '#999999',
        'editorCursor.foreground': '#1677ff',
        'editorWidget.background': '#00000000',
        'editorWidget.border': '#00000000',
        'editorSuggestWidget.background': '#00000000',
        'editorSuggestWidget.border': '#00000000'
      }
    })

    monaco.editor.defineTheme('mynewmd-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '666666', fontStyle: 'italic' },
        { token: 'keyword', foreground: '4096ff' },
        { token: 'string', foreground: '73d13d' },
        { token: 'number', foreground: 'ff7a45' },
        { token: 'type', foreground: 'b37feb' },
        { token: 'tag', foreground: '4096ff' },
        { token: 'markup.heading', foreground: '4096ff', fontStyle: 'bold' },
        { token: 'markup.bold', fontStyle: 'bold' },
        { token: 'markup.italic', fontStyle: 'italic' }
      ],
      colors: {
        'editor.background': '#00000000',
        'editor.foreground': '#d4d4d4',
        'editor.lineHighlightBackground': '#2a2a2a40',
        'editor.selectionBackground': '#264f7880',
        'editorLineNumber.foreground': '#666666',
        'editorCursor.foreground': '#4096ff',
        'editorWidget.background': '#00000000',
        'editorWidget.border': '#00000000',
        'editorSuggestWidget.background': '#00000000',
        'editorSuggestWidget.border': '#00000000'
      }
    })

    // Set theme based on current setting
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
    monaco.editor.setTheme(isDark ? 'mynewmd-dark' : 'mynewmd-light')

    editor.focus()
  }

  const handleChange: OnChange = (value) => {
    onChange(value || '')
  }

  // Watch theme changes
  useEffect(() => {
    const observer = new MutationObserver(() => {
      if (editorRef.current) {
        const monaco = (window as any).monaco
        if (monaco) {
          const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
          monaco.editor.setTheme(isDark ? 'mynewmd-dark' : 'mynewmd-light')
        }
      }
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  return (
    <Editor
      height="100%"
      language={language}
      value={value}
      onChange={handleChange}
      onMount={handleMount}
      options={{
        fontSize: editorFontSize,
        fontFamily: editorFontFamily,
        letterSpacing: editorLetterSpacing,
        tabSize,
        wordWrap,
        lineNumbers: showLineNumbers ? 'on' : 'off',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        renderLineHighlight: 'line',
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        padding: { top: 16, bottom: 16 },
        lineDecorationsWidth: 0,
        lineNumbersMinChars: 3,
        automaticLayout: true,
        bracketPairColorization: { enabled: value.length < 50000 },
        guides: { bracketPairs: value.length < 50000 },
        suggest: { showWords: true },
        // Performance optimizations for large files
        folding: value.length < 100000,
        occurrencesHighlight: value.length < 50000 ? 'singleFile' : 'off',
        selectionHighlight: value.length < 50000,
        renderValidationDecorations: value.length < 100000 ? 'on' : 'off'
      }}
      loading={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#999' }}>
          加载编辑器...
        </div>
      }
    />
  )
}
