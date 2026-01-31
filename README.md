# Unified AI SDK Web Platform

🤖 在单一 Web 页面中集成 Claude、Codex 和 Gemini 三大 AI SDK

## 功能特性

- **多模型统一入口** - 一次输入，同时调用多个 AI 模型
- **多种执行模式** - 支持并行执行、顺序执行（Pipeline）
- **预设组合** - 内置常用场景预设（规划+执行、全模型对比等）
- **实时结果展示** - Markdown 渲染、代码高亮、延迟显示
- **统一 API** - 后端封装三套 SDK，屏蔽厂商差异

## 技术栈

| 前端 | 后端 |
|------|------|
| React + TypeScript | Node.js + TypeScript |
| Vite | Express |
| react-markdown | Anthropic SDK |
| react-syntax-highlighter | OpenAI SDK (Codex) |
| | Google Generative AI SDK |

## 快速开始

### 1. 环境准备

```bash
# 克隆项目
git clone https://github.com/yourusername/unified-ai-sdk-web.git
cd unified-ai-sdk-web
```

### 2. 安装依赖

```bash
# 安装所有依赖
npm run install:all
# 或分别安装
cd frontend && npm install
cd ../backend && npm install
```

### 3. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，填入你的 API Keys
CLAUDE_API_KEY=sk-ant-api03-...
CODEX_API_KEY=sk-...
GEMINI_API_KEY=AIza...
```

### 4. 启动开发服务器

```bash
# 同时启动前后端
npm run dev

# 或分别启动
npm run dev:frontend  # http://localhost:5173
npm run dev:backend   # http://localhost:3000
```

## 使用说明

### 基本使用

1. 在输入框中输入任务或代码
2. 选择任务类型（解释/生成/重构/审查）
3. 选择要调用的模型（可多选）
4. 选择执行模式（并行/顺序）
5. 点击「执行任务」

### 预设组合

- **Plan + Execute** - Claude 规划 → Codex 执行
- **Full Comparison** - 三模型并行对比
- **Quick Review** - Claude + Gemini 快速审查

## 项目结构

```
unified-ai-sdk-web/
├── frontend/           # React SPA 前端
│   ├── src/
│   │   ├── components/  # UI 组件
│   │   ├── services/    # API 调用
│   │   ├── hooks/       # 自定义 Hooks
│   │   └── styles/      # 样式文件
│   └── package.json
│
├── backend/            # Node.js 后端
│   ├── src/
│   │   ├── services/    # SDK 封装
│   │   ├── orchestrator/# 任务编排
│   │   ├── routes/      # API 路由
│   │   └── middleware/  # 中间件
│   └── package.json
│
├── docs/               # 文档
│   ├── PRD.md          # 产品需求文档
│   ├── ARCHITECTURE.md # 架构设计文档
│   └── API.md          # API 接口文档
│
├── .env.example        # 环境变量模板
├── .gitignore
└── README.md
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/task/execute` | 执行任务（多模型） |
| POST | `/api/task/execute-single` | 执行单模型任务 |
| POST | `/api/task/execute-preset` | 执行预设组合 |
| GET | `/api/task/presets` | 获取预设列表 |
| GET | `/api/task/models` | 获取模型状态 |
| GET | `/api/health` | 健康检查 |

## 扩展开发

### 新增模型

1. 在 `backend/src/services/` 创建新的 Service
2. 实现 `AIService` 接口
3. 在 `TaskOrchestrator` 中注册
4. 在前端 `ModelSelector` 添加选项

### 新增执行模式

在 `TaskOrchestrator` 中添加新的执行方法，如 `executeAgentMode()`。

## License

MIT

---

**Built with ❤️ for AI Developers**
