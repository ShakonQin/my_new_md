import { useState, useCallback } from 'react'
import { Button, Input, Dropdown, message, Modal } from 'antd'
import {
  FolderOpenOutlined,
  FileAddOutlined,
  FolderAddOutlined,
  SearchOutlined,
  ReloadOutlined,
  DeleteOutlined,
  EditOutlined,
  SettingOutlined
} from '@ant-design/icons'
import { useFileStore, type FileTreeNode } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'
import { SettingsPanel } from '../Settings/SettingsPanel'

export function Sidebar() {
  const {
    rootPath, fileTree, selectedPath, searchQuery, searchResults,
    setRootPath, setSelectedPath, setSearchQuery, setSearchResults,
    toggleExpanded, updateNodeChildren, refreshTree, loadDirectory
  } = useFileStore()

  const openFile = useEditorStore((s) => s.openFile)
  const [isSearching, setIsSearching] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const handleOpenFolder = useCallback(async () => {
    const path = await window.api.openDirectory()
    if (path) {
      setRootPath(path)
      setSearchQuery('')
      // Load root directory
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
    // Simple file name search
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

  const getContextMenuItems = (node: FileTreeNode) => [
    ...(node.isDirectory ? [
      { key: 'newFile', label: '新建文件', icon: <FileAddOutlined />, onClick: () => handleCreateFile(node.path) },
      { key: 'newFolder', label: '新建文件夹', icon: <FolderAddOutlined />, onClick: () => handleCreateFolder(node.path) },
      { key: 'divider1', type: 'divider' as const },
    ] : []),
    { key: 'rename', label: '重命名', icon: <EditOutlined />, onClick: () => handleRename(node) },
    { key: 'delete', label: '删除', icon: <DeleteOutlined />, danger: true, onClick: () => handleDelete(node) }
  ]

  const renderTreeNode = (node: FileTreeNode, depth: number = 0) => {
    const indents = Array.from({ length: depth }, (_, i) => (
      <span key={i} className="indent" />
    ))

    return (
      <div key={node.path}>
        <Dropdown menu={{ items: getContextMenuItems(node) }} trigger={['contextMenu']}>
          <div
            className={`file-tree-item ${selectedPath === node.path ? 'active' : ''}`}
            onClick={() => handleFileClick(node)}
            style={{ paddingLeft: 12 + depth * 16 }}
          >
            {node.isDirectory ? (
              <span className="icon">
                {node.isExpanded ? '📂' : '📁'}
              </span>
            ) : (
              <span className="icon">
                {getFileIcon(node.name)}
              </span>
            )}
            <span className="name">{node.name}</span>
          </div>
        </Dropdown>
        {node.isDirectory && node.isExpanded && node.children?.map((child) =>
          renderTreeNode(child, depth + 1)
        )}
      </div>
    )
  }

  const displayTree = searchQuery.trim() ? null : fileTree

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h3>文件管理</h3>
        <div className="sidebar-actions">
          <Button
            type="text"
            size="small"
            icon={<FolderOpenOutlined />}
            onClick={handleOpenFolder}
            title="打开文件夹"
          />
          <Button
            type="text"
            size="small"
            icon={<SearchOutlined />}
            onClick={() => setIsSearching(!isSearching)}
            title="搜索"
          />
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

      <div className="sidebar-content">
        {!rootPath ? (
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
