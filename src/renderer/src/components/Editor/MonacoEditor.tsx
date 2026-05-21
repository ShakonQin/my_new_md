import { useRef, useEffect } from 'react'
import Editor, { OnMount, OnChange } from '@monaco-editor/react'
import { useSettingsStore } from '../../stores/settingsStore'

interface MonacoEditorProps {
  value: string
  onChange: (value: string) => void
  language?: string
}

export function MonacoEditor({ value, onChange, language = 'markdown' }: MonacoEditorProps) {
  const { editorFontSize, editorFontFamily, tabSize, wordWrap, showLineNumbers } = useSettingsStore()
  const editorRef = useRef<any>(null)

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor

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
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true },
        suggest: { showWords: true }
      }}
      loading={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#999' }}>
          加载编辑器...
        </div>
      }
    />
  )
}
