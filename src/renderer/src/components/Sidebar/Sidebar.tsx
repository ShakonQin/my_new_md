import { useState, useCallback, useRef } from 'react'
import { Button, Input, Dropdown, message, Modal, Segmented } from 'antd'
import {
  FolderOpenOutlined,
  FileAddOutlined,
  FolderAddOutlined,
  SearchOutlined,
  ReloadOutlined,
  DeleteOutlined,
  EditOutlined,
  SettingOutlined,
  CopyOutlined,
  ScissorOutlined,
  SnippetsOutlined,
  FolderOutlined,
  UnorderedListOutlined,
  AppstoreOutlined,
  LinkOutlined,
  TagsOutlined
} from '@ant-design/icons'
import { useFileStore, type FileTreeNode } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'
import { SettingsPanel } from '../Settings/SettingsPanel'
import { BacklinksPanel } from '../Backlinks/BacklinksPanel'
import { TagPanel } from '../Tags/TagPanel'

type SidebarTab = 'files' | 'backlinks' | 'tags'

export function Sidebar() {
  const {
    rootPath, fileTree, selectedPath, searchQuery, searchResults,
    dragSourcePath, dropTargetPath, dropPosition,
    viewMode, folderColors,
    setRootPath, setSelectedPath, setSearchQuery, setSearchResults,
    setDragSourcePath, setDropTarget, setViewMode, setFolderColor,
    toggleExpanded, updateNodeChildren, refreshTree, loadDirectory, moveNode
  } = useFileStore()

  const openFile = useEditorStore((s) => s.openFile)
  const [isSearching, setIsSearching] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [clipboard, setClipboard] = useState<{ path: string; mode: 'copy' | 'cut' } | null>(null)
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('files')
  const dragOverRef = useRef<string | null>(null)

  const handleOpenFolder = useCallback(async () => {
    const path = await window.api.openDirectory()
    if (path) {
      setRootPath(path)
      setSearchQuery('')
      const children = await loadDirectory(path)
      useFileStore.setState({
        fileTree: [{
          name: path.split(/[/\\]/).pop() || path,
          path,
          isDirectory: true,
          children,
          isExpanded: true,
          isLoaded: true
        }]
      })
    }
  }, [setRootPath, setSearchQuery, loadDirectory])

  const handleOpenFile = useCallback(async () => {
    const path = await window.api.openFile()
    if (path) {
      try {
        const content = await window.api.readFile(path)
        openFile(path, content)
      } catch {
        message.error('无法读取文件')
      }
    }
  }, [openFile])

  const handleFileClick = useCallback(async (node: FileTreeNode) => {
    setSelectedPath(node.path)
    if (node.isDirectory) {
      if (!node.isLoaded) {
        const children = await loadDirectory(node.path)
        updateNodeChildren(node.path, children)
      } else {
        toggleExpanded(node.path)
      }
    } else {
      try {
        const content = await window.api.readFile(node.path)
        openFile(node.path, content)
      } catch {
        message.error('无法读取文件')
      }
    }
  }, [setSelectedPath, loadDirectory, updateNodeChildren, toggleExpanded, openFile])

  const handleCreateFile = useCallback(async (parentPath: string) => {
    Modal.confirm({
      title: '新建文件',
      content: (
        <Input
          id="newFileName"
          placeholder="请输入文件名，如 note.md"
          autoFocus
        />
      ),
      onOk: async () => {
        const input = document.getElementById('newFileName') as HTMLInputElement
        const name = input?.value?.trim()
        if (!name) return

        const filePath = parentPath + '/' + name
        try {
          await window.api.writeFile(filePath, `# ${name.replace(/\.md$/, '')}\n\n`)
          await refreshTree()
          const content = await window.api.readFile(filePath)
          openFile(filePath, content)
        } catch {
          message.error('创建文件失败')
        }
      }
    })
  }, [refreshTree, openFile])

  const handleCreateFolder = useCallback(async (parentPath: string) => {
    Modal.confirm({
      title: '新建文件夹',
      content: (
        <Input
          id="newFolderName"
          placeholder="请输入文件夹名称"
          autoFocus
        />
      ),
      onOk: async () => {
        const input = document.getElementById('newFolderName') as HTMLInputElement
        const name = input?.value?.trim()
        if (!name) return

        try {
          await window.api.createDir(parentPath + '/' + name)
          await refreshTree()
        } catch {
          message.error('创建文件夹失败')
        }
      }
    })
  }, [refreshTree])

  const handleDelete = useCallback(async (node: FileTreeNode) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除 "${node.name}" 吗？${node.isDirectory ? '文件夹内的所有内容都将被删除。' : ''}`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await window.api.deletePath(node.path)
          await refreshTree()
          message.success('已删除')
        } catch {
          message.error('删除失败')
        }
      }
    })
  }, [refreshTree])

  const handleRename = useCallback(async (node: FileTreeNode) => {
    Modal.confirm({
      title: '重命名',
      content: (
        <Input
          id="renameInput"
          defaultValue={node.name}
          autoFocus
        />
      ),
      onOk: async () => {
        const input = document.getElementById('renameInput') as HTMLInputElement
        const newName = input?.value?.trim()
        if (!newName || newName === node.name) return

        const parentDir = node.path.substring(0, node.path.lastIndexOf('/'))
        const newPath = parentDir + '/' + newName
        try {
          await window.api.renamePath(node.path, newPath)
          await refreshTree()
          message.success('已重命名')
        } catch {
          message.error('重命名失败')
        }
      }
    })
  }, [refreshTree])

  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query)
    if (!query.trim() || !rootPath) {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    const results: { name: string; path: string; isDirectory: boolean; size: number; mtime: number; extension: string }[] = []

    async function searchDir(dirPath: string) {
      try {
        const files = await window.api.readDir(dirPath)
        for (const file of files) {
          if (file.name.toLowerCase().includes(query.toLowerCase())) {
            results.push(file)
          }
          if (file.isDirectory && !file.name.startsWith('.')) {
            await searchDir(file.path)
          }
        }
      } catch {
        // Skip inaccessible directories
      }
    }

    await searchDir(rootPath)
    setSearchResults(results)
    setIsSearching(false)
  }, [rootPath, setSearchQuery, setSearchResults])

  // Clipboard operations
  const handleCopy = useCallback((node: FileTreeNode) => {
    setClipboard({ path: node.path, mode: 'copy' })
    message.success(`已复制 "${node.name}"`)
  }, [])

  const handleCut = useCallback((node: FileTreeNode) => {
    setClipboard({ path: node.path, mode: 'cut' })
    message.success(`已剪切 "${node.name}"`)
  }, [])

  const handlePaste = useCallback(async (targetDir: string) => {
    if (!clipboard) {
      message.warning('剪贴板为空')
      return
    }

    const sourceName = clipboard.path.split(/[/\\]/).pop() || ''
    const newPath = targetDir + '/' + sourceName

    if (clipboard.path === newPath) return

    try {
      if (clipboard.mode === 'copy') {
        // For copy, read source and write to new path
        const content = await window.api.readFile(clipboard.path)
        await window.api.writeFile(newPath, content)
      } else {
        await window.api.renamePath(clipboard.path, newPath)
      }
      await refreshTree()
      if (clipboard.mode === 'cut') {
        setClipboard(null)
      }
      message.success(clipboard.mode === 'copy' ? '已粘贴' : '已移动')
    } catch {
      message.error('粘贴失败')
    }
  }, [clipboard, refreshTree])

  // Drag & Drop handlers
  const handleDragStart = useCallback((e: React.DragEvent, node: FileTreeNode) => {
    e.stopPropagation()
    setDragSourcePath(node.path)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', node.path)
  }, [setDragSourcePath])

  const handleDragOver = useCallback((e: React.DragEvent, node: FileTreeNode) => {
    e.preventDefault()
    e.stopPropagation()

    const sourcePath = useFileStore.getState().dragSourcePath
    if (!sourcePath || sourcePath === node.path) return

    // Prevent dropping on own descendants
    if (node.path.startsWith(sourcePath + '/') || node.path.startsWith(sourcePath + '\\')) return

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const y = e.clientY - rect.top
    const height = rect.height

    let position: 'before' | 'inside' | 'after'
    if (node.isDirectory) {
      if (y < height * 0.25) {
        position = 'before'
      } else if (y > height * 0.75) {
        position = 'after'
      } else {
        position = 'inside'
      }
    } else {
      position = y < height * 0.5 ? 'before' : 'after'
    }

    setDropTarget(node.path, position)
    e.dataTransfer.dropEffect = 'move'
  }, [setDropTarget])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.stopPropagation()
    // Only clear if leaving the item entirely
    const relatedTarget = e.relatedTarget as HTMLElement
    if (!e.currentTarget.contains(relatedTarget)) {
      setDropTarget(null, null)
    }
  }, [setDropTarget])

  const handleDrop = useCallback(async (e: React.DragEvent, node: FileTreeNode) => {
    e.preventDefault()
    e.stopPropagation()

    const sourcePath = useFileStore.getState().dragSourcePath
    const dropPos = useFileStore.getState().dropPosition

    setDragSourcePath(null)
    setDropTarget(null, null)

    if (!sourcePath || !dropPos) return
    if (sourcePath === node.path) return

    await moveNode(sourcePath, node.path, dropPos)
  }, [setDragSourcePath, setDropTarget, moveNode])

  const handleDragEnd = useCallback(() => {
    setDragSourcePath(null)
    setDropTarget(null, null)
  }, [setDragSourcePath, setDropTarget])

  const FOLDER_COLOR_PRESETS = [
    '#1677ff', '#52c41a', '#faad14', '#f5222d', '#722ed1',
    '#13c2c2', '#eb2f96', '#fa8c16', '#2f54eb', '#a0d911'
  ]

  const getContextMenuItems = (node: FileTreeNode) => [
    ...(node.isDirectory ? [
      { key: 'newFile', label: '新建文件', icon: <FileAddOutlined />, onClick: () => handleCreateFile(node.path) },
      { key: 'newFolder', label: '新建文件夹', icon: <FolderAddOutlined />, onClick: () => handleCreateFolder(node.path) },
      { key: 'divider1', type: 'divider' as const },
    ] : []),
    { key: 'rename', label: '重命名', icon: <EditOutlined />, onClick: () => handleRename(node) },
    { key: 'copy', label: '复制', icon: <CopyOutlined />, onClick: () => handleCopy(node) },
    { key: 'cut', label: '剪切', icon: <ScissorOutlined />, onClick: () => handleCut(node) },
    ...(node.isDirectory ? [
      { key: 'paste', label: '粘贴', icon: <SnippetsOutlined />, disabled: !clipboard, onClick: () => handlePaste(node.path) },
      { key: 'color', label: '标记颜色', icon: <FolderOutlined style={{ color: folderColors[node.path] || 'inherit' }} />, children: [
        ...FOLDER_COLOR_PRESETS.map((color) => ({
          key: `color-${color}`,
          label: (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 16, height: 16, borderRadius: '50%', background: color, border: '1px solid rgba(0,0,0,0.1)' }} />
              <span>{color}</span>
            </div>
          ),
          onClick: () => setFolderColor(node.path, color)
        })),
        { key: 'color-divider', type: 'divider' as const },
        { key: 'color-reset', label: '清除颜色', onClick: () => setFolderColor(node.path, null) }
      ]}
    ] : []),
    { key: 'divider2', type: 'divider' as const },
    { key: 'copyPath', label: '复制文件路径', icon: <CopyOutlined />, onClick: () => {
      navigator.clipboard.writeText(node.path)
      message.success('路径已复制')
    }},
    { key: 'openInExplorer', label: '在资源管理器中打开', icon: <FolderOutlined />, onClick: () => {
      window.api.showInExplorer(node.path)
    }},
    { key: 'divider3', type: 'divider' as const },
    { key: 'delete', label: '删除', icon: <DeleteOutlined />, danger: true, onClick: () => handleDelete(node) }
  ]

  const getDropIndicatorClass = (node: FileTreeNode) => {
    if (dropTargetPath !== node.path) return ''
    if (dropPosition === 'before') return 'drop-before'
    if (dropPosition === 'inside') return 'drop-inside'
    if (dropPosition === 'after') return 'drop-after'
    return ''
  }

  const renderTreeNode = (node: FileTreeNode, depth: number = 0) => {
    const indents = Array.from({ length: depth }, (_, i) => (
      <span key={i} className="indent" />
    ))

    const folderColor = node.isDirectory ? folderColors[node.path] : undefined

    return (
      <div key={node.path}>
        <Dropdown menu={{ items: getContextMenuItems(node) }} trigger={['contextMenu']}>
          <div
            className={`file-tree-item ${selectedPath === node.path ? 'active' : ''} ${dragSourcePath === node.path ? 'dragging' : ''} ${getDropIndicatorClass(node)}`}
            style={{ paddingLeft: 12 + depth * 16 }}
            draggable
            onClick={() => handleFileClick(node)}
            onDragStart={(e) => handleDragStart(e, node)}
            onDragOver={(e) => handleDragOver(e, node)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, node)}
            onDragEnd={handleDragEnd}
          >
            {indents}
            {node.isDirectory ? (
              <span className="icon" style={folderColor ? { filter: 'none', color: folderColor } : undefined}>
                {node.isExpanded ? '📂' : '📁'}
              </span>
            ) : (
              <span className="icon">
                {getFileIcon(node.name)}
              </span>
            )}
            <span className="name">{node.name}</span>
            {folderColor && <span className="folder-color-dot" style={{ background: folderColor }} />}
          </div>
        </Dropdown>
        {node.isDirectory && node.isExpanded && node.children?.map((child) =>
          renderTreeNode(child, depth + 1)
        )}
      </div>
    )
  }

  const renderCardItem = (node: FileTreeNode) => {
    if (node.isDirectory) return null // Only show files in card view

    return (
      <div
        key={node.path}
        className={`file-card-item ${selectedPath === node.path ? 'active' : ''}`}
        onClick={() => handleFileClick(node)}
      >
        <div className="file-card-icon">{getFileIcon(node.name)}</div>
        <div className="file-card-name">{node.name}</div>
      </div>
    )
  }

  const collectFiles = (nodes: FileTreeNode[]): FileTreeNode[] => {
    const files: FileTreeNode[] = []
    for (const node of nodes) {
      if (!node.isDirectory) {
        files.push(node)
      }
      if (node.children) {
        files.push(...collectFiles(node.children))
      }
    }
    return files
  }

  const displayTree = searchQuery.trim() ? null : fileTree

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <Segmented
          size="small"
          value={sidebarTab}
          onChange={(v) => setSidebarTab(v as SidebarTab)}
          options={[
            { value: 'files', icon: <FolderOutlined />, label: '文件' },
            { value: 'backlinks', icon: <LinkOutlined />, label: '链接' },
            { value: 'tags', icon: <TagsOutlined />, label: '标签' }
          ]}
        />
        <div className="sidebar-actions">
          {sidebarTab === 'files' && rootPath && (
            <Segmented
              size="small"
              value={viewMode}
              onChange={(v) => setViewMode(v as 'list' | 'card')}
              options={[
                { value: 'list', icon: <UnorderedListOutlined /> },
                { value: 'card', icon: <AppstoreOutlined /> }
              ]}
            />
          )}
          <Button
            type="text"
            size="small"
            icon={<FolderOpenOutlined />}
            onClick={handleOpenFolder}
            title="打开文件夹"
          />
          {sidebarTab === 'files' && (
            <Button
              type="text"
              size="small"
              icon={<SearchOutlined />}
              onClick={() => setIsSearching(!isSearching)}
              title="搜索"
            />
          )}
          {rootPath && (
            <Button
              type="text"
              size="small"
              icon={<ReloadOutlined />}
              onClick={refreshTree}
              title="刷新"
            />
          )}
          <Button
            type="text"
            size="small"
            icon={<SettingOutlined />}
            onClick={() => setSettingsOpen(true)}
            title="设置"
          />
        </div>
      </div>

      {isSearching && (
        <div className="search-bar">
          <Input
            placeholder="搜索文件..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            allowClear
            autoFocus
          />
        </div>
      )}

      <div className={`sidebar-content ${viewMode === 'card' ? 'card-view' : ''}`}>
        {sidebarTab === 'backlinks' ? (
          <BacklinksPanel />
        ) : sidebarTab === 'tags' ? (
          <TagPanel />
        ) : !rootPath ? (
          <div className="empty-state" style={{ padding: 20 }}>
            <p style={{ fontSize: 13, textAlign: 'center' }}>
              点击上方文件夹图标<br />打开一个目录开始使用
            </p>
          </div>
        ) : searchQuery.trim() ? (
          searchResults.length > 0 ? (
            searchResults.map((file) => (
              <div
                key={file.path}
                className="file-tree-item"
                onClick={() => handleFileClick({
                  name: file.name,
                  path: file.path,
                  isDirectory: file.isDirectory,
                  children: file.isDirectory ? [] : undefined,
                  isExpanded: false,
                  isLoaded: false
                })}
              >
                <span className="icon">
                  {file.isDirectory ? '📁' : getFileIcon(file.name)}
                </span>
                <span className="name">{file.name}</span>
              </div>
            ))
          ) : (
            <div className="empty-state" style={{ padding: 20 }}>
              <p style={{ fontSize: 13 }}>未找到匹配的文件</p>
            </div>
          )
        ) : viewMode === 'card' ? (
          <div className="file-card-grid">
            {displayTree && collectFiles(displayTree).map(renderCardItem)}
          </div>
        ) : (
          displayTree?.map((node) => renderTreeNode(node))
        )}
      </div>

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}

function getFileIcon(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'md':
    case 'markdown':
      return '📝'
    case 'ts':
    case 'tsx':
      return '🔷'
    case 'js':
    case 'jsx':
      return '🟡'
    case 'json':
      return '📋'
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'webp':
      return '🖼️'
    case 'pdf':
      return '📕'
    case 'html':
      return '🌐'
    case 'css':
    case 'scss':
      return '🎨'
    default:
      return '📄'
  }
}
