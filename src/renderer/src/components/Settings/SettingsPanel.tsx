import { useState } from 'react'
import { Modal, Tabs, InputNumber, Select, Switch, Slider, ColorPicker, Button, Upload, message, Input } from 'antd'
import {
  SettingOutlined,
  BgColorsOutlined,
  EditOutlined,
  DownloadOutlined,
  UploadOutlined,
  UndoOutlined,
  FontSizeOutlined,
  CodeOutlined,
  EyeOutlined,
  DesktopOutlined
} from '@ant-design/icons'
import { useSettingsStore, type ThemeMode, type BackgroundType } from '../../stores/settingsStore'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SettingsStoreType = any

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
}

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const store = useSettingsStore()
  const [activeTab, setActiveTab] = useState('appearance')

  const handleExport = () => {
    const json = store.exportSettings()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'mynewmd-settings.json'
    a.click()
    URL.revokeObjectURL(url)
    message.success('设置已导出')
  }

  const handleImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (ev) => {
        const text = ev.target?.result as string
        if (store.importSettings(text)) {
          message.success('设置已导入')
        } else {
          message.error('导入失败，文件格式不正确')
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  const handleRestoreDefaults = () => {
    Modal.confirm({
      title: '恢复默认设置',
      content: '确定要恢复所有设置为默认值吗？此操作不可撤销。',
      okText: '恢复',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => {
        store.restoreDefaults()
        message.success('已恢复默认设置')
      }
    })
  }

  const tabItems = [
    {
      key: 'appearance',
      label: (
        <span><BgColorsOutlined /> 外观</span>
      ),
      children: <AppearanceSettings store={store} />
    },
    {
      key: 'editor',
      label: (
        <span><EditOutlined /> 编辑器</span>
      ),
      children: <EditorSettings store={store} />
    },
    {
      key: 'background',
      label: (
        <span><DesktopOutlined /> 背景</span>
      ),
      children: <BackgroundSettings store={store} />
    },
    {
      key: 'codeblock',
      label: (
        <span><CodeOutlined /> 代码块</span>
      ),
      children: <CodeBlockSettings store={store} />
    },
    {
      key: 'advanced',
      label: (
        <span><SettingOutlined /> 高级</span>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <SettingRow label="无干扰模式">
            <Switch checked={store.distractionFree} onChange={store.setDistractionFree} />
          </SettingRow>
          <SettingRow label="打字机模式">
            <Switch checked={store.typewriterMode} onChange={store.setTypewriterMode} />
          </SettingRow>
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button icon={<DownloadOutlined />} onClick={handleExport}>导出设置</Button>
            <Button icon={<UploadOutlined />} onClick={handleImport}>导入设置</Button>
            <Button icon={<UndoOutlined />} danger onClick={handleRestoreDefaults}>恢复默认</Button>
          </div>
        </div>
      )
    }
  ]

  return (
    <Modal
      title={
        <span><SettingOutlined /> 设置</span>
      }
      open={open}
      onCancel={onClose}
      footer={null}
      width={680}
      styles={{ body: { paddingTop: 12 } }}
    >
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
    </Modal>
  )
}

function AppearanceSettings({ store }: { store: SettingsStoreType }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <SettingRow label="主题模式">
        <Select
          value={store.theme}
          onChange={store.setTheme}
          style={{ width: 160 }}
          options={[
            { value: 'light', label: '浅色模式' },
            { value: 'dark', label: '深色模式' },
            { value: 'system', label: '跟随系统' }
          ]}
        />
      </SettingRow>

      <SettingRow label="界面字体">
        <Select
          value={store.fontFamily}
          onChange={store.setFontFamily}
          style={{ width: 240 }}
          options={[
            { value: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', label: '系统默认' },
            { value: '"Noto Sans SC", "Microsoft YaHei", sans-serif', label: '中文优先' },
            { value: '"Segoe UI", Tahoma, Geneva, sans-serif', label: 'Segoe UI' }
          ]}
        />
      </SettingRow>

      <SettingRow label="界面字号">
        <InputNumber
          value={store.fontSize}
          onChange={(v) => v && store.setFontSize(v)}
          min={12}
          max={20}
          step={1}
          addonAfter="px"
          style={{ width: 120 }}
        />
      </SettingRow>
    </div>
  )
}

function EditorSettings({ store }: { store: SettingsStoreType }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <SettingRow label="编辑器字体">
        <Select
          value={store.editorFontFamily}
          onChange={store.setEditorFontFamily}
          style={{ width: 280 }}
          options={[
            { value: '"JetBrains Mono", "Fira Code", "Cascadia Code", Consolas, monospace', label: 'JetBrains Mono' },
            { value: '"Fira Code", "Cascadia Code", Consolas, monospace', label: 'Fira Code' },
            { value: 'Consolas, "Courier New", monospace', label: 'Consolas' },
            { value: '"Source Code Pro", monospace', label: 'Source Code Pro' },
            { value: 'monospace', label: '系统等宽字体' }
          ]}
        />
      </SettingRow>

      <SettingRow label="编辑器字号">
        <InputNumber
          value={store.editorFontSize}
          onChange={(v) => v && store.setEditorFontSize(v)}
          min={10}
          max={24}
          step={1}
          addonAfter="px"
          style={{ width: 120 }}
        />
      </SettingRow>

      <SettingRow label="字间距">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: 240 }}>
          <Slider
            min={0}
            max={5}
            step={0.5}
            value={store.editorLetterSpacing}
            onChange={store.setEditorLetterSpacing}
            style={{ flex: 1 }}
          />
          <span style={{ minWidth: 40, textAlign: 'right' }}>
            {store.editorLetterSpacing}px
          </span>
        </div>
      </SettingRow>

      <SettingRow label="段落间距">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: 240 }}>
          <Slider
            min={0}
            max={24}
            step={2}
            value={store.editorParagraphSpacing}
            onChange={store.setEditorParagraphSpacing}
            style={{ flex: 1 }}
          />
          <span style={{ minWidth: 40, textAlign: 'right' }}>
            {store.editorParagraphSpacing}px
          </span>
        </div>
      </SettingRow>

      <SettingRow label="Tab大小">
        <InputNumber
          value={store.tabSize}
          onChange={(v) => v && store.setTabSize(v)}
          min={2}
          max={8}
          step={2}
          addonAfter="空格"
          style={{ width: 120 }}
        />
      </SettingRow>

      <SettingRow label="自动换行">
        <Select
          value={store.wordWrap}
          onChange={store.setWordWrap}
          style={{ width: 120 }}
          options={[
            { value: 'on', label: '开启' },
            { value: 'off', label: '关闭' },
            { value: 'wordWrapColumn', label: '按列换行' }
          ]}
        />
      </SettingRow>

      <SettingRow label="显示行号">
        <Switch checked={store.showLineNumbers} onChange={store.setShowLineNumbers} />
      </SettingRow>

      <SettingRow label="自动保存">
        <Switch checked={store.autoSave} onChange={store.setAutoSave} />
      </SettingRow>

      {store.autoSave && (
        <SettingRow label="自动保存延迟">
          <InputNumber
            value={store.autoSaveDelay}
            onChange={(v) => v && store.setAutoSaveDelay(v)}
            min={500}
            max={10000}
            step={500}
            addonAfter="ms"
            style={{ width: 140 }}
          />
        </SettingRow>
      )}
    </div>
  )
}

const GRADIENT_PRESETS = [
  { value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', label: '紫罗兰' },
  { value: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', label: '粉红' },
  { value: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', label: '天空蓝' },
  { value: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', label: '翠绿' },
  { value: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', label: '日落' },
  { value: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)', label: '薰衣草' },
  { value: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)', label: '暖阳' },
  { value: 'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)', label: '清新' },
  { value: 'linear-gradient(135deg, #fddb92 0%, #d1fdff 100%)', label: '清晨' },
  { value: 'linear-gradient(135deg, #c1dfc4 0%, #deecdd 100%)', label: '薄荷' },
  { value: 'linear-gradient(135deg, #0c3483 0%, #a2b6df 100%)', label: '深海' },
  { value: 'linear-gradient(135deg, #e8198b 0%, #c7eafd 100%)', label: '极光' }
]

function BackgroundSettings({ store }: { store: SettingsStoreType }) {
  const handleImageUpload = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      store.setBackgroundImage(dataUrl)
      store.setBackgroundType('image')
      message.success('背景图片已设置')
    }
    reader.readAsDataURL(file)
    return false
  }

  const handleVideoUpload = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      store.setBackgroundVideo(dataUrl)
      store.setBackgroundType('video')
      message.success('动态背景已设置')
    }
    reader.readAsDataURL(file)
    return false
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <SettingRow label="背景类型">
        <Select
          value={store.backgroundType}
          onChange={(v) => store.setBackgroundType(v as BackgroundType)}
          style={{ width: 160 }}
          options={[
            { value: 'color', label: '纯色背景' },
            { value: 'gradient', label: '渐变背景' },
            { value: 'image', label: '静态图片' },
            { value: 'video', label: '动态背景' }
          ]}
        />
      </SettingRow>

      {store.backgroundType === 'color' && (
        <SettingRow label="背景颜色">
          <ColorPicker
            value={store.backgroundColor}
            onChange={(_value, hex) => store.setBackgroundColor(hex)}
            showText
          />
        </SettingRow>
      )}

      {store.backgroundType === 'gradient' && (
        <>
          <SettingRow label="渐变预设">
            <Select
              style={{ width: 240 }}
              onChange={(v) => store.setBackgroundColor(v)}
              options={GRADIENT_PRESETS}
            />
          </SettingRow>
          <SettingRow label="自定义渐变">
            <Input
              value={store.backgroundColor}
              onChange={(e) => store.setBackgroundColor(e.target.value)}
              placeholder="linear-gradient(...)"
              style={{ width: 280 }}
            />
          </SettingRow>
        </>
      )}

      {store.backgroundType === 'image' && (
        <>
          <SettingRow label="背景图片">
            <Upload
              accept="image/jpeg,image/png,image/webp,image/gif"
              showUploadList={false}
              beforeUpload={handleImageUpload}
            >
              <Button icon={<BgColorsOutlined />}>选择图片</Button>
            </Upload>
          </SettingRow>

          {store.backgroundImage && (
            <>
              <SettingRow label="当前预览">
                <div style={{ position: 'relative' }}>
                  <div
                    style={{
                      width: 200,
                      height: 120,
                      borderRadius: 8,
                      backgroundImage: `url(${store.backgroundImage})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      border: '1px solid var(--border-color)'
                    }}
                  />
                  <Button
                    size="small"
                    danger
                    style={{ position: 'absolute', top: 4, right: 4 }}
                    onClick={() => {
                      store.setBackgroundImage('')
                      store.setBackgroundType('color')
                    }}
                  >
                    移除
                  </Button>
                </div>
              </SettingRow>
              <SettingRow label="适配方式">
                <Select
                  value={store.backgroundFit}
                  onChange={store.setBackgroundFit}
                  style={{ width: 160 }}
                  options={[
                    { value: 'cover', label: '覆盖' },
                    { value: 'contain', label: '包含' },
                    { value: 'fill', label: '拉伸' },
                    { value: 'repeat', label: '平铺' }
                  ]}
                />
              </SettingRow>
            </>
          )}
        </>
      )}

      {store.backgroundType === 'video' && (
        <>
          <SettingRow label="动态背景">
            <Upload
              accept="image/gif,image/apng,video/webm,video/mp4"
              showUploadList={false}
              beforeUpload={handleVideoUpload}
            >
              <Button icon={<BgColorsOutlined />}>选择文件</Button>
            </Upload>
          </SettingRow>
          {store.backgroundVideo && (
            <SettingRow label="当前预览">
              <div style={{ position: 'relative' }}>
                <video
                  src={store.backgroundVideo}
                  style={{ width: 200, height: 120, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-color)' }}
                  muted
                  autoPlay
                  loop
                />
                <Button
                  size="small"
                  danger
                  style={{ position: 'absolute', top: 4, right: 4 }}
                  onClick={() => {
                    store.setBackgroundVideo('')
                    store.setBackgroundType('color')
                  }}
                >
                  移除
                </Button>
              </div>
            </SettingRow>
          )}
          <SettingRow label="适配方式">
            <Select
              value={store.backgroundFit}
              onChange={store.setBackgroundFit}
              style={{ width: 160 }}
              options={[
                { value: 'cover', label: '覆盖' },
                { value: 'contain', label: '包含' },
                { value: 'fill', label: '拉伸' }
              ]}
            />
          </SettingRow>
        </>
      )}

      <SettingRow label="背景透明度">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: 240 }}>
          <Slider
            min={0}
            max={1}
            step={0.05}
            value={store.backgroundOpacity}
            onChange={store.setBackgroundOpacity}
            style={{ flex: 1 }}
          />
          <span style={{ minWidth: 40, textAlign: 'right' }}>
            {Math.round(store.backgroundOpacity * 100)}%
          </span>
        </div>
      </SettingRow>

      <SettingRow label="行高">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: 240 }}>
          <Slider
            min={1.0}
            max={2.5}
            step={0.1}
            value={store.lineHeight}
            onChange={store.setLineHeight}
            style={{ flex: 1 }}
          />
          <span style={{ minWidth: 40, textAlign: 'right' }}>
            {store.lineHeight.toFixed(1)}
          </span>
        </div>
      </SettingRow>
    </div>
  )
}

function CodeBlockSettings({ store }: { store: SettingsStoreType }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <SettingRow label="代码块字体">
        <Select
          value={store.codeBlockFontFamily}
          onChange={store.setCodeBlockFontFamily}
          style={{ width: 280 }}
          options={[
            { value: '"JetBrains Mono", "Fira Code", Consolas, monospace', label: 'JetBrains Mono' },
            { value: '"Fira Code", "Cascadia Code", Consolas, monospace', label: 'Fira Code' },
            { value: 'Consolas, "Courier New", monospace', label: 'Consolas' },
            { value: '"Source Code Pro", monospace', label: 'Source Code Pro' },
            { value: 'monospace', label: '系统等宽字体' }
          ]}
        />
      </SettingRow>

      <SettingRow label="代码块字号">
        <InputNumber
          value={store.codeBlockFontSize}
          onChange={(v) => v && store.setCodeBlockFontSize(v)}
          min={10}
          max={20}
          step={1}
          addonAfter="px"
          style={{ width: 120 }}
        />
      </SettingRow>

      <SettingRow label="背景颜色">
        <ColorPicker
          value={store.codeBlockBackgroundColor || '#f5f5f5'}
          onChange={(_value, hex) => store.setCodeBlockBackgroundColor(hex)}
          showText
        />
      </SettingRow>

      <SettingRow label="边框颜色">
        <ColorPicker
          value={store.codeBlockBorderColor || '#e0e0e0'}
          onChange={(_value, hex) => store.setCodeBlockBorderColor(hex)}
          showText
        />
      </SettingRow>

      <SettingRow label="圆角">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: 240 }}>
          <Slider
            min={0}
            max={16}
            step={1}
            value={store.codeBlockBorderRadius}
            onChange={store.setCodeBlockBorderRadius}
            style={{ flex: 1 }}
          />
          <span style={{ minWidth: 40, textAlign: 'right' }}>
            {store.codeBlockBorderRadius}px
          </span>
        </div>
      </SettingRow>
    </div>
  )
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span style={{ fontSize: 14, color: 'var(--text-primary)' }}>{label}</span>
      {children}
    </div>
  )
}
