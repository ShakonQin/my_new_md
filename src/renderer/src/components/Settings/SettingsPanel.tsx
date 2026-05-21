import { useState } from 'react'
import { Modal, Tabs, InputNumber, Select, Switch, Slider, ColorPicker, Button, Upload, message } from 'antd'
import {
  SettingOutlined,
  BgColorsOutlined,
  FontSizeOutlined,
  EditOutlined
} from '@ant-design/icons'
import { useSettingsStore, type ThemeMode } from '../../stores/settingsStore'

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
}

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const store = useSettingsStore()
  const [activeTab, setActiveTab] = useState('appearance')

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
        <span><BgColorsOutlined /> 背景</span>
      ),
      children: <BackgroundSettings store={store} />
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
      width={640}
      styles={{ body: { paddingTop: 12 } }}
    >
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
    </Modal>
  )
}

function AppearanceSettings({ store }: { store: ReturnType<typeof useSettingsStore> }) {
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

function EditorSettings({ store }: { store: ReturnType<typeof useSettingsStore> }) {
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

function BackgroundSettings({ store }: { store: ReturnType<typeof useSettingsStore> }) {
  const handleImageUpload = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      store.setBackgroundImage(dataUrl)
      store.setBackgroundType('image')
      message.success('背景图片已设置')
    }
    reader.readAsDataURL(file)
    return false // Prevent default upload
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <SettingRow label="背景类型">
        <Select
          value={store.backgroundType}
          onChange={store.setBackgroundType}
          style={{ width: 160 }}
          options={[
            { value: 'color', label: '纯色背景' },
            { value: 'gradient', label: '渐变背景' },
            { value: 'image', label: '图片背景' }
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
        <SettingRow label="渐变预设">
          <Select
            style={{ width: 240 }}
            onChange={(v) => store.setBackgroundColor(v)}
            options={[
              { value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', label: '紫罗兰' },
              { value: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', label: '粉红' },
              { value: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', label: '天空蓝' },
              { value: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', label: '翠绿' },
              { value: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', label: '日落' },
              { value: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)', label: '薰衣草' },
              { value: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)', label: '暖阳' },
              { value: 'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)', label: '清新' }
            ]}
          />
        </SettingRow>
      )}

      {store.backgroundType === 'image' && (
        <>
          <SettingRow label="背景图片">
            <Upload
              accept="image/*"
              showUploadList={false}
              beforeUpload={handleImageUpload}
            >
              <Button icon={<BgColorsOutlined />}>选择图片</Button>
            </Upload>
          </SettingRow>

          {store.backgroundImage && (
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
          )}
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

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span style={{ fontSize: 14, color: 'var(--text-primary)' }}>{label}</span>
      {children}
    </div>
  )
}
