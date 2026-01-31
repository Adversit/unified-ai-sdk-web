# Unified AI SDK Web Platform

🤖 在单一 Web 页面中集成 Claude、Codex 和 Gemini 三大 AI SDK

[![CI/CD](https://github.com/Adversit/unified-ai-sdk-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Adversit/unified-ai-sdk-web/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## ✨ 功能特性

- **多模型统一入口** - 一次输入，同时调用多个 AI 模型
- **多种执行模式** - 支持并行执行、顺序执行（Pipeline）
- **预设组合** - 内置常用场景预设（规划+执行、全模型对比等）
- **实时结果展示** - Markdown 渲染、代码高亮、延迟显示
- **统一 API** - 后端封装三套 SDK，屏蔽厂商差异
- **速率限制** - 防止 API 滥用
- **完整日志** - Winston 日志系统
- **Docker 部署** - 一键容器化部署

## 🚀 快速开始

### 方式一：本地开发

```bash
# 克隆项目
git clone https://github.com/Adversit/unified-ai-sdk-web.git
cd unified-ai-sdk-web

# 安装依赖
npm run install:all

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入你的 API Keys

# 启动开发服务器
npm run dev
```

访问 http://localhost:5173

### 方式二：Docker 部署

```bash
# 配置环境变量
cp .env.example .env
# 编辑 .env 文件

# 启动容器
docker-compose up -d

# 查看日志
docker-compose logs -f
```

访问 http://localhost:3000

## 📖 使用说明

### 基本使用

1. 在输入框中输入任务或代码
2. 选择任务类型（解释/生成/重构/审查）
3. 选择要调用的模型（可多选）
4. 选择执行模式（并行/顺序）
5. 点击「执行任务」

### 预设组合

| 预设 | 模型组合 | 模式 | 说明 |
|------|---------|------|------|
| Plan + Execute | Claude → Codex | 顺序 | Claude 规划 → Codex 执行 |
| Full Comparison | Claude + Codex + Gemini | 并行 | 三模型并行对比 |
| Quick Review | Claude + Gemini | 并行 | 快速审查模式 |

## 🛠️ 技术栈

### 前端

| 技术 | 用途 |
|------|------|
| React 18 | UI 框架 |
| TypeScript | 类型安全 |
| Vite | 构建工具 |
| react-markdown | Markdown 渲染 |
| react-syntax-highlighter | 代码高亮 |
| Axios | HTTP 客户端 |

### 后端

| 技术 | 用途 |
|------|------|
| Node.js 20 | 运行时 |
| Express 4 | Web 框架 |
| TypeScript | 类型安全 |
| Anthropic SDK | Claude 集成 |
| OpenAI SDK | Codex 集成 |
| Google Generative AI | Gemini 集成 |
| Winston | 日志系统 |
| Jest | 单元测试 |

## 📁 项目结构

```
unified-ai-sdk-web/
├── .github/
│   └── workflows/
│       └── ci.yml              # CI/CD 流程
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts          # 环境变量
│   │   │   └── logger.ts       # 日志配置
│   │   ├── middleware/
│   │   │   ├── errorHandler.ts # 错误处理
│   │   │   └── rateLimiter.ts  # 速率限制
│   │   ├── orchestrator/
│   │   │   └── task.orchestrator.ts
│   │   ├── routes/
│   │   │   └── task.routes.ts
│   │   ├── services/
│   │   │   ├── base.interface.ts
│   │   │   ├── claude.service.ts
│   │   │   ├── codex.service.ts
│   │   │   └── gemini.service.ts
│   │   └── index.ts
│   ├── test/                   # 单元测试
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/         # React 组件
│   │   ├── services/           # API 调用
│   │   ├── styles/             # 样式文件
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── docs/                       # 文档
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   └── API.md
├── scripts/
│   └── setup.sh                # 初始化脚本
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

## 🔧 API 接口

### 执行任务

```bash
POST /api/task/execute
Content-Type: application/json

{
  "input": "解释这个函数...",
  "models": ["claude", "codex", "gemini"],
  "mode": "parallel",
  "taskType": "explain"
}
```

### 响应示例

```json
{
  "success": true,
  "results": {
    "claude": {
      "success": true,
      "output": "...",
      "latency": 1234
    },
    "codex": { ... },
    "gemini": { ... }
  },
  "meta": {
    "totalLatency": 1234,
    "latency": { "claude": 1234, ... },
    "errors": {}
  }
}
```

### 健康检查

```bash
GET /api/health
```

## 🧪 测试

```bash
# 运行所有测试
cd backend && npm test

# 监听模式
npm run test:watch

# 生成覆盖率报告
npm test -- --coverage
```

## 📦 构建

```bash
# 构建前后端
npm run build

# 仅构建前端
npm run build:frontend

# 仅构建后端
npm run build:backend
```

## 🚢 部署

### Docker（推荐）

```bash
# 生产环境构建
docker-compose -f docker-compose.prod.yml build

# 启动服务
docker-compose up -d
```

### 手动部署

```bash
# 构建
npm run build

# 启动
npm run start:backend
```

## 🤝 贡献指南

1. Fork 本项目
2. 创建分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🙏 致谢

- [Anthropic](https://www.anthropic.com/) - Claude SDK
- [OpenAI](https://openai.com/) - Codex API
- [Google](https://developers.google.com/) - Gemini API

---

**Built with ❤️ for AI Developers**

![Unified AI SDK Web Platform](https://img.shields.io/badge/Unified-AI_SDK-blue)
