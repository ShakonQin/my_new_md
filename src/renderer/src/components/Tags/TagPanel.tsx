import { useEffect, useState, useCallback } from 'react'
import { Input, Modal, message, Button } from 'antd'
import { DeleteOutlined, EditOutlined, SearchOutlined } from '@ant-design/icons'
import { useKnowledgeStore } from '../../stores/knowledgeStore'
import { useFileStore } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'

export function TagPanel() {
  const { tags, selectedTag, scanAllTags, setSelectedTag, deleteTag, renameTag } = useKnowledgeStore()
  const rootPath = useFileStore((s) => s.rootPath)
  const openFile = useEditorStore((s) => s.openFile)
  const [filter, setFilter] = useState('')

  useEffect(() => {
    if (rootPath) {
      scanAllTags()
    }
  }, [rootPath, scanAllTags])

  const filteredTags = filter.trim()
    ? tags.filter((t) => t.name.toLowerCase().includes(filter.toLowerCase()))
    : tags

  const handleTagClick = useCallback((tagName: string) => {
    setSelectedTag(selectedTag === tagName ? null : tagName)
  }, [selectedTag, setSelectedTag])

  const handleFileClick = useCallback(async (filePath: string) => {
    try {
      const content = await window.api.readFile(filePath)
      openFile(filePath, content)
    } catch {
      message.error('无法打开文件')
    }
  }, [openFile])

  const handleRename = useCallback((oldName: string) => {
    Modal.confirm({
      title: '重命名标签',
      content: (
        <Input
          id="renameTagInput"
          defaultValue={oldName}
          autoFocus
        />
      ),
      onOk: async () => {
        const input = document.getElementById('renameTagInput') as HTMLInputElement
        const newName = input?.value?.trim()
        if (!newName || newName === oldName) return
        await renameTag(oldName, newName)
        message.success('标签已重命名')
      }
    })
  }, [renameTag])

  const handleDelete = useCallback((tagName: string) => {
    Modal.confirm({
      title: '删除标签',
      content: `确定要删除标签 "#${tagName}" 吗？这将从所有文件中移除该标签。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        await deleteTag(tagName)
        message.success('标签已删除')
      }
    })
  }, [deleteTag])

  return (
    <div className="tag-panel">
      <div className="tag-panel-header">
        <div className="tag-panel-title">标签</div>
        <Input
          size="small"
          placeholder="筛选标签..."
          prefix={<SearchOutlined />}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          allowClear
          style={{ marginBottom: 8 }}
        />
      </div>

      <div className="tag-panel-content">
        {filteredTags.length === 0 ? (
          <div className="tag-empty">暂无标签</div>
        ) : (
          filteredTags.map((tag) => (
            <div key={tag.name} className="tag-group">
              <div
                className={`tag-item ${selectedTag === tag.name ? 'active' : ''}`}
                onClick={() => handleTagClick(tag.name)}
              >
                <span className="tag-name">#{tag.name}</span>
                <span className="tag-count">{tag.count}</span>
                <div className="tag-actions">
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={(e) => { e.stopPropagation(); handleRename(tag.name) }}
                  />
                  <Button
                    type="text"
                    size="small"
                    icon={<DeleteOutlined />}
                    danger
                    onClick={(e) => { e.stopPropagation(); handleDelete(tag.name) }}
                  />
                </div>
              </div>
              {selectedTag === tag.name && (
                <div className="tag-files">
                  {tag.files.map((filePath) => (
                    <div
                      key={filePath}
                      className="tag-file-item"
                      onClick={() => handleFileClick(filePath)}
                    >
                      {filePath.split(/[/\\]/).pop()}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
