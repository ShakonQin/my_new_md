# MyNewMD

一个现代化的本地优先 Markdown 笔记应用，基于 Electron + React + TypeScript 构建。

## 功能特性

- **Markdown 编辑与预览** — Monaco Editor 编辑器，实时预览，支持 GFM 表格、任务列表
- **数学公式与图表** — KaTeX 数学公式渲染，Mermaid 流程图/时序图/甘特图
- **代码高亮** — highlight.js 支持 20+ 编程语言语法高亮
- **文件管理** — 本地文件系统映射，无限层级文件夹，拖拽排序，右键菜单操作
- **目录导航** — 自动生成文档目录，支持无限层级伸缩，点击跳转
- **多标签页** — 同时打开多个笔记，自动保存，启动时恢复上次会话
- **自定义背景** — 纯色、渐变、图片背景，毛玻璃面板效果
- **主题切换** — 浅色/深色/跟随系统三种模式
- **双向链接** — `[[笔记名称]]` 语法引用其他笔记
- **设置面板** — 编辑器字体/字号、自动保存、背景自定义等

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Electron + React 18 + TypeScript |
| 构建 | Vite + electron-vite |
| 编辑器 | Monaco Editor |
| 状态管理 | Zustand |
| UI 组件 | Ant Design 5 |
| Markdown | Marked + highlight.js + KaTeX + Mermaid |

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装与运行

```bash
# 克隆项目
git clone https://github.com/<your-username>/my-new-md.git
cd my-new-md

# 安装依赖
npm install --legacy-peer-deps

# 启动开发模式
npm run dev
```

### 构建打包

```bash
# 构建生产版本
npm run build

# 预览生产构建
npm run preview
```

## 项目结构

```
my_new_md/
├── src/
│   ├── main/                # Electron 主进程
│   │   ├── index.ts         # 窗口管理、IPC 通信
│   │   └── fileSystem.ts    # 文件系统操作
│   ├── preload/             # 预加载脚本
│   │   └── index.ts         # 安全暴露 API
│   └── renderer/            # React 渲染进程
│       └── src/
│           ├── components/  # UI 组件
│           │   ├── Editor/  # Monaco 编辑器
│           │   ├── Preview/ # Markdown 预览
│           │   ├── Sidebar/ # 文件管理面板
│           │   ├── TOC/     # 目录导航
│           │   ├── Settings/# 设置面板
│           │   ├── TitleBar/# 标题栏
│           │   └── StatusBar/#状态栏
│           ├── stores/      # Zustand 状态管理
│           ├── utils/       # 工具函数
│           └── styles/      # 全局样式
├── electron.vite.config.ts
├── electron-builder.yml
└── package.json
```

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl + S` | 保存当前文件 |

## 使用说明

1. 点击侧边栏的文件夹图标打开一个本地目录
2. 点击文件即可在编辑器中打开，右侧实时预览
3. 点击齿轮图标打开设置面板，自定义背景、主题、编辑器等
4. 应用会自动保存您的打开状态，下次启动时恢复

## 许可证

MIT
