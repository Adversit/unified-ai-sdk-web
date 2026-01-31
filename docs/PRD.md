# PRD：多 AI SDK 聚合 Web 平台（Claude + Codex + Gemini）

## 1. 项目基本信息

- **项目名称：** 多 AI SDK 聚合开发平台
- **英文名称：** Unified AI SDK Web Platform
- **版本号：** V2.0
- **文档状态：** Draft（Updated）
- **项目类型：** Web 应用 / AI 工具聚合平台
- **核心形态：** 单一 Web 页面 + 后端服务

---

## 2. 项目背景与问题定义

随着 Claude、Codex、Gemini 等大模型厂商陆续提供稳定 SDK 接口，AI 能力逐步从"工具级使用"进入"系统级编排"阶段。

### 2.1 现有问题

1. **SDK 使用场景割裂** - Claude SDK、Codex SDK、Gemini SDK 通常以独立服务或 demo 形式存在；开发者需要频繁在不同项目、不同接口之间切换。

2. **缺乏统一交互入口** - 多模型能力无法在同一页面进行对比、协作与结果聚合；不利于任务拆解、多模型交叉验证。

3. **工程化复用成本高** - SDK 初始化、鉴权、错误处理逻辑重复；不利于团队内部快速构建 AI 能力中台。

---

## 3. 项目目标

### 3.1 总体目标

构建一个统一的 Web 应用，在同一页面中集成并编排：
- Claude SDK
- Codex SDK
- Gemini SDK

用于支持 **多模型并行 / 协作 / 对比 / 聚合输出** 的工程化实践。

### 3.2 核心目标

1. 提供一个单一 Web 页面作为多 AI SDK 的统一入口
2. 后端以统一接口封装三套 SDK，屏蔽厂商差异
3. 支持多模型：
   - 独立调用
   - 并行调用
   - 协同调用（主模型 + 辅助模型）
4. 作为后续 AI 平台化、Agent 化的基础工程

---

## 4. 产品形态与整体架构

### 4.1 产品形态

- **前端：** 单页 Web 应用（SPA）
- **后端：** API 服务（统一 SDK 编排层）
- **交互模式：**
  1. 用户输入一次任务
  2. 后端分发至多个 SDK
  3. 前端统一展示结果

### 4.2 模型角色定位（明确分工）

| 模型 | SDK | 主要职责 |
|------|-----|----------|
| Claude | Claude SDK | 任务理解、规划、解释 |
| Codex | Codex SDK | 代码生成、重构、审查 |
| Gemini | Gemini SDK | 搜索、对照、补充验证 |

---

## 5. 目标用户与使用场景

### 5.1 目标用户

1. 软件工程师 / 架构师
2. AI 平台开发者
3. 技术负责人
4. 研究型开发者（需要多模型对照）

### 5.2 典型使用场景

#### 场景 1：多模型并行分析

用户在 Web 页面输入一个任务（如"重构以下代码并解释原因"）；系统同时调用：
- Claude SDK（解释与规划）
- Codex SDK（生成重构代码）
- Gemini SDK（给出补充建议）

前端并列展示结果。

#### 场景 2：主从模型协作

- Claude SDK 作为主模型拆解任务
- Codex SDK 负责执行代码相关子任务
- Gemini SDK 对结果进行补充或校验

#### 场景 3：模型对比与评估

同一输入，三模型分别输出，用于：
- 技术选型
- Prompt 调优
- 模型能力评估

---

## 6. 产品范围（Scope）

### 6.1 In Scope

1. **统一 Web 页面**
   - 输入区
   - 模型选择区
   - 输出展示区（分模型）

2. **后端统一 SDK 编排层**
   - Claude SDK 封装
   - Codex SDK 封装
   - Gemini SDK 封装

3. **多模型调度策略**
   - 单模型调用
   - 并行调用
   - 顺序调用（Pipeline）

4. **基础工程能力**
   - 错误处理
   - 超时控制
   - 日志记录

### 6.2 Out of Scope

- 用户系统（登录、权限）
- 计费系统
- 多租户隔离
- 模型微调
- 大规模任务队列

---

## 7. 功能需求（Functional Requirements）

### FR-1 Web 前端功能

#### FR-1.1 输入模块

- 支持文本输入（Prompt / 代码）
- 支持任务类型选择：
  - 解释
  - 生成
  - 重构
  - 审查

#### FR-1.2 模型选择模块

- 复选框方式选择：Claude / Codex / Gemini
- 支持预设组合：
  - "规划 + 执行"
  - "多模型对比"

#### FR-1.3 输出展示模块

- 按模型分栏展示输出结果
- 显示：
  - 模型名称
  - 响应时间
  - 输出内容
- 支持 Markdown 渲染（代码高亮）

### FR-2 后端 API 功能

#### FR-2.1 统一任务接口

- **接口：** `POST /api/task/execute`
- **请求参数：**
  ```json
  {
    "input": "用户输入",
    "models": ["claude", "codex", "gemini"],
    "mode": "parallel" | "sequential",
    "taskType": "explain" | "generate" | "refactor" | "review"
  }
  ```
- **响应结构：**
  ```json
  {
    "results": {
      "claude": { "output": "...", "latency": 1200 },
      "codex": { "output": "...", "latency": 800 },
      "gemini": { "output": "...", "latency": 1500 }
    },
    "meta": {
      "latency": { "total": 1500 },
      "errors": {}
    }
  }
  ```

### FR-3 SDK 封装层

每个 SDK 独立 service：
- `ClaudeService`
- `CodexService`
- `GeminiService`

对外暴露统一接口：
```typescript
interface AIService {
  executeTask(input: string, options: TaskOptions): Promise<TaskResult>;
}
```

### FR-4 多模型编排逻辑

- 并行执行（Promise.all）
- 顺序执行（前模型输出作为后模型输入）
- 可扩展为 Agent 模式（预留接口）

---

## 8. 非功能需求（NFR）

### 8.1 可维护性

- SDK 封装解耦
- 模型可插拔
- 新增模型不影响前端结构

### 8.2 安全性

- API Key 仅存于后端环境变量
- 前端不暴露任何密钥

### 8.3 性能

- 单次请求支持多模型并发
- 明确超时与失败策略

---

## 9. 技术选型

| 层级 | 技术 |
|------|------|
| 前端 | React / Vue（SPA） |
| 后端 | Node.js + TypeScript |
| AI 接入 | Claude SDK / Codex SDK / Gemini SDK |
| 通信 | REST API |
| 渲染 | Markdown + Code Highlight |

---

## 10. 项目结构（建议）

```
ai-sdk-web/
├── frontend/
│   └── src/
├── backend/
│   ├── services/
│   │   ├── claude.service.ts
│   │   ├── codex.service.ts
│   │   └── gemini.service.ts
│   ├── orchestrator/
│   └── api/
├── docs/
│   └── PRD.md
├── .env.example
└── README.md
```

---

## 11. 里程碑规划

| 阶段 | 内容 |
|------|------|
| M1 | 后端 SDK 封装 |
| M2 | Web 页面 + 单模型调用 |
| M3 | 多模型并行与协作 |
| M4 | 文档与开源发布 |

---

## 12. 成功标准

1. 单一页面可同时调用三套 SDK
2. 输出结果可清晰区分与对比
3. SDK 可独立升级或替换
4. 项目可作为 AI 平台化基础工程

---

*PRD V2.0 结束*
