# 02 · 主项目 Lumen

> 50 天里唯一持续迭代的东西。它同时是：简历第一条、面试讲述的主线、GitHub 第一个 pin。

---

## 1. 一句话与业务壳

**上传文档 → 混合检索 → Agent 决策 → 带引用流式回答 → 人工审核 → 成本可视** 的多租户知识库工作台。

### 1.1 业务壳不是课程主线

课程讲的是能力（工具循环、检索、图编排、协议、观测），跟客服没有绑定。这里说的「业务壳」是另一回事：

| 骨架（不变） | 外壳（可换） |
|---|---|
| 多租户、入库流水线、混合检索、图编排、工具协议、观测、部署 | 语料、工具的 mock 数据、UI 文案 |

选售后客服的三个实际理由：

1. **省造语料的时间**：仓库里已有客服语料、订单 / 工单工具示例与对应讲义。
2. **面试好讲**：面试官一听就知道痛点，不用花 5 分钟解释业务。
3. **验收清晰**：客服天然有「答错会出事」的属性，逼你把拒答、引用、审核做出来。

换业务域只改三处：语料、工具 mock 数据、UI 文案。可选替代：研发知识库、合同审阅、内部制度问答。

---

## 2. 功能分级

| 级别 | 功能 | 完成周 |
|---|---|---|
| P0 | SSE 流式对话、工具调用循环、会话落库、Compose 一键起 | W1 |
| P0 | 切分 + Embedding + pgvector、BM25 混合召回、Rerank、引用溯源、拒答 | W2 |
| P1 | LangGraph 图编排、多轮记忆与压缩、HITL 审核恢复、多 Agent、租户隔离与配额 | W3 |
| P1 | MCP 工具网关、全链路 trace、成本面板、CI、公网上线 | W4 |
| P2 | 注入防护、PII 脱敏、审计、E2E 测试、评估进 CI、降级演练 | W5 |

**砍单顺序与理由**见 [01-overview](./01-overview.md) §3。

---

## 3. 技术栈

| 层 | 选型 | 备注 |
|---|---|---|
| 运行时 / 包管理 | Bun | 与仓库规范一致 |
| 语言 | TypeScript（strict） | 不开 strict 等于放弃类型 |
| Web 框架 | Hono | 轻、SSE 友好、边缘可部署 |
| 校验 | Zod | 接口与工具入参共用一套 schema |
| ORM | Drizzle | SQL 可控，迁移简单 |
| 数据库 | PostgreSQL + pgvector | 业务表与向量放一起，省一个中间件 |
| 缓存 / 队列 | Redis + BullMQ | 会话、限流、异步入库 |
| Agent | LangChain.js / LangGraph.js | W1 手写，W3 换框架 |
| 前端 | React（Vite）+ Vercel AI SDK | 流式对话 + 审核台 |
| 观测 | Langfuse | trace + 成本 |
| 交付 | Docker Compose + GitHub Actions + VPS | 三条命令起，一条流水线过 |

---

## 4. 架构

```mermaid
flowchart TB
    subgraph FE["前端 apps/web"]
        UI["对话 UI<br/>流式渲染 · 引用高亮 · 审核台"]
    end

    subgraph BE["后端 apps/api"]
        API["Hono 路由层<br/>JWT · 租户 · 配额"]
        GRAPH["LangGraph 编排<br/>路由 → 检索 → 工具 → 生成"]
        TOOLS["工具层<br/>订单 / 工单 / 文档"]
        INGEST["入库流水线<br/>解析 → 切分 → 向量化"]
    end

    subgraph INFRA["基础设施"]
        PG[("PostgreSQL<br/>业务表 + pgvector")]
        REDIS[("Redis<br/>会话 · 限流 · 队列")]
        OBS["Langfuse<br/>trace · 成本"]
    end

    subgraph EXT["外部"]
        LLM["模型 API<br/>主 + 兜底链"]
        MCP["MCP Server<br/>内部工具协议化"]
    end

    UI -->|SSE| API
    API --> GRAPH
    GRAPH --> TOOLS
    GRAPH --> PG
    TOOLS --> MCP
    INGEST --> REDIS
    INGEST --> PG
    GRAPH --> LLM
    BE --> OBS
    API --> REDIS
```

**三条数据流**：

1. **问答流**：UI → API → 图 → 检索 / 工具 → 模型 → SSE 回流。
2. **入库流**：上传 → 队列 → 解析切分 → 批量向量化 → 落库 → 进度可查。
3. **观测流**：入口生成 trace id → 各节点打 span → 汇总成本与延迟。

---

## 5. 数据模型

| 表 | 关键字段 | 用途 |
|---|---|---|
| `tenants` | id, name, plan, quota_tokens | 多租户与配额 |
| `users` | id, tenant_id, email, role | 鉴权与审计 |
| `documents` | id, tenant_id, title, status, version | 文档治理与可见性 |
| `chunks` | id, document_id, content, embedding, meta | 检索单元 |
| `conversations` / `messages` | id, tenant_id, thread_id, role, content, tokens | 会话与成本账 |
| `runs` | id, thread_id, trace_id, cost, latency_ms, status | 可观测与算账 |

**设计约束**

- 所有业务表带 `tenant_id`，租户过滤统一在数据访问层做，不散落在业务代码里。
- `chunks.embedding` 的维度写进 migrations，换 embedding 模型要能建新表而不是原地改类型。
- `runs` 只追加不更新，成本口径以它为准。

---

## 6. 接口清单（最小集）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/chat` | SSE 流式对话，入参 threadId + message |
| POST | `/documents` | 上传文档，返回任务 id |
| GET | `/documents/:id/status` | 入库进度与状态 |
| GET | `/retrieve` | 检索调试接口，返回召回与分数 |
| POST | `/review/:runId` | HITL 审核，批准或修改后续跑 |
| GET | `/metrics/cost` | 成本与延迟聚合 |

**约定**：错误统一 `{ code, message, traceId }`；分页统一 `cursor`；时间统一 ISO8601。

---

## 7. 六条验收

| 标准 | 达标线 | 怎么演示 |
|---|---|---|
| 可启动 | `docker compose up` 三条命令起 | 从零 clone 到跑通 |
| 可降级 | 主模型 429 切兜底 | 改环境变量模拟 |
| 可鉴权 | 越权用例全拦 | 换租户 token 访问 |
| 可追踪 | 任意请求可复盘 | 打开 Langfuse 指一条 |
| 可测试 | 单测 + E2E + mock | 跑一条命令 |
| 可算账 | 成本面板 | 手算对比 |

---

## 8. 简历条目

1. 独立设计并实现多租户知识库 Agent 平台，覆盖文档入库、混合检索（向量 + BM25 + RRF）、Rerank 与引用溯源，检索命中率从 X% 提升到 Y%。
2. 基于 LangGraph 实现 路由 → 检索 → 工具 → 生成 的可恢复图，支持 HITL 审核中断与断点续跑，Agent 任务成功率从 X% 提升到 Y%。
3. 打通 Docker Compose + GitHub Actions + VPS 部署链路，接入 Langfuse 全链路追踪与成本面板，单次请求平均成本降低 X%。
4. 有安全平台侧开发经验（SCA / SAST 扫描平台）：熟悉扫描任务编排、规则配置与命中治理、误报抑制与 CI 集成；将该经验迁移到 Agent 工具链安全，落地「不可信输入 → 危险工具调用」的策略拦截，注入测试集拦截率 X%、误杀率 Y%。

> 数字在 W5 结束后回填，不提前编。第 4 条的措辞边界见 [11-qa](./11-qa.md) Q6。
> 完整的六条简历条目（含工程基建与 Leader 定位）见 [09-interview](./09-interview.md) §5，这里只保留项目相关部分。

---

## 9. 相关文档

- 逐日执行：[10-playbook](./10-playbook.md)
- Agent 侧实现要点：[03-agent-engineering](./03-agent-engineering.md)
- 检索侧实现要点：[04-rag-retrieval](./04-rag-retrieval.md)
- 安全侧实现要点：[07-security](./07-security.md)
