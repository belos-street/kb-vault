# 尚硅谷 LangGraph 教程（Python）借鉴建议

> 评估对象：`~/Downloads/1、笔记/1.笔记` 下 00–05 共 6 个 md（约 1.1 MB，2026-07 版本）。
> 我们的基线：`content/lesson-4-1.ts` ~ `lesson-4-4.ts`（TS + `@langchain/langgraph@1.7.3`，见各 example 的 `node_modules`）。
> 结论：原文的主题覆盖比我们宽，但 4.x 缺的不是新主题，而是**机制解释层**。可搬的是「讲法 + 参数语义 + 边界条件」，代码必须按 JS API 重写。
>
> **落地状态（2026-12-02）**：落在 4.1–4.4 的 P0/P1/P2 已写进讲义：4.1 的 superstep 与可视化练习、4.2 的 input/output + `Overwrite`、4.3 的边分类 + 节点容错、4.4 的 `durability` + 静态断点 + Time Travel。5.1 设计模式、5.2 `Send` 扇出、8.2 `stream_mode` 的细节见 [langgraph-后续待写清单.md](./langgraph-后续待写清单.md)。

---

## 1. 一句话评估

这套笔记对阶段四有 **4 个 P0 增量**（superstep 运行模型、input/output schema 分离、`Overwrite`、`durability` + 静态断点），对阶段五/七/八有 **3 组素材**（Send 扇出、节点容错、设计模式、stream mode）。

它的优势是把「一个 API 有哪些参数、参数之间怎么配合」写透了；劣势是 Python 生态内容（conda、PyCharm、Postgres 部署、`langgraph-cli`）占比高，且代码全部不可直接用于 TS。

---

## 2. 主题对照总表

| 尚硅谷章节 | 主题 | 我们现状 | 建议 |
|---|---|---|---|
| 1.0 | LangChain 1.x 与 LangGraph 定位 | 2.1 已补定位 note + 对比表 | 已覆盖，只用作校对 |
| 1.2 | Superstep 三阶段：计划 / 执行 / 提交 | 4.1 讲图结构，未讲运行模型 | **P0 补进 4.1** |
| 1.3 | Graph API vs Functional API | 未提 | P2：4.1 一条 note + 外链 |
| 2.5 | 图可视化（mermaid / png） | 未提 | P1：4.1 练习 `s4-1-e5` 落地 |
| 3.1–3.2 | State 定义方式、reducer、默认 Last-Write-Wins | 4.2 已讲 `StateSchema` + `ReducedValue`，并明写 last-value 语义（L146） | 已覆盖，不改 |
| 3.3.3 | `Overwrite` 绕过 reducer | 未提 | **P0 补进 4.2** |
| 3.4 | Multi Schema（输入 / 输出 schema 分离） | 未提 | **P0 补进 4.2** |
| 3.5 | `MessagesState` / `AgentState` | 4.2 用 `MessagesValue`，已够用 | 不单独展开 |
| 4.1.2 | `addSequence` 线性编排 | 未提 | P2：4.1 一句话 |
| 4.3 | Fan-in（静态扇入 / MapReduce） | 4.4 表格提过 `Send`，未展开 | P1：4.3 或 5.2 |
| 4.5 | 边的完整分类（入口 / 条件入口 / 终止边） | 4.3 只讲条件边与 `Command` | P1：4.3 小结表 |
| 5.2–5.6 | 节点容错：重试 / 超时 / 错误处理 / 缓存 / 全图默认 | 4.3 只有 `recursionLimit`、5.3 才讲容错 | P1：4.3 一条 note，细节留 5.3 |
| 6.3 | `durability` 三档 | 4.4 未提 | **P0 补进 4.4** |
| 6.4 / 6.5.4 | 历史检查点、Time Travel（Replay / Fork） | 4.4 只讲最新 checkpoint 恢复 | P1：4.4 加「看历史 / 回到某步」 |
| 7.2 | 长期记忆 `Store` | 大纲放在 9.4 | 不搬进 4.x |
| 7.3 | `runtime.context` vs State | 4.2 已用 `context` 供工具读 | 已覆盖，可补「为什么请求参数不进 State」 |
| 8.1 / 8.2 | 动态中断 / 静态断点 | 4.4 只有 `interrupt()` | **P0 补静态断点** |
| 10.1 | 手动工具节点 vs `ToolNode` | 4.1 已用 `ToolNode`（包一层传 context） | P2：只补一句「`createAgent` 内部 = 模型节点 + `ToolNode`」 |
| 11.2 | `stream_mode` 全量取值 | 4.1 只用到 `updates` | P2：留给 8.2 |
| 12.x | 子图两种嵌入、持久化策略、流式 | 4.4 已有「了解边界即可」的表，caption 已写 `compile({ checkpointer: true })` | 已覆盖，不改 |
| 12.5 | LangChain Agent 与图的关系 | 2.1 / 4.1 已讲 | 已覆盖 |
| 13.2 | 六种运行图设计模式 | 5.1 / 5.2 / 7.1 分散覆盖 | P1：做一张模式 → 阶段对照表 |

---

## 3. P0：建议直接补进 4.x 的内容

### 3.1 4.1 补「superstep 三阶段」

- **来源**：01 的 1.2 节
- **现状**：4.1 讲了 State / Node / Edge 和最小图，但没有解释「一张图是怎么一步一步跑起来的」。读者能画图，却解释不了并行节点为什么读不到彼此的更新、checkpoint 为什么落在节点边界。
- **建议写法**：一个 `h3` + 一张图 + 一个反例
  - 计划：按当前 State 与边，选出本轮要跑的节点
  - 执行：本轮节点并行跑，都基于**本轮开始时的状态快照**，互相看不到对方的更新
  - 提交：全部结束后统一按 reducer 合并，生成新快照，进入下一轮
  - 反例：`agent` 与 `audit` 同轮并行，`audit` 读不到 `agent` 本轮写入的字段——它只能读到上一轮的值
- **落点**：4.1「最小图：两个节点加一条条件边」之前
- **收益**：后面 4.2 的 reducer、4.2 的并行写冲突（`InvalidUpdateError`）、4.4 的 checkpoint 边界全部有共同前提，不用各讲一遍

### 3.2 4.2 补 input / output schema 分离

- **来源**：01 的 3.4 节（Multi Schema）
- **现状**：4.2 只有一张 `CustomerState`，入口能传什么、出口能拿什么没有约束。
- **JS 写法**（`StateGraphInit` 的 `state` / `input` / `output`，1.7.3 已支持）。直接复用项目 02 v2 的 `CustomerState`，不引入第二套示例：

```ts
const GraphInput = new StateSchema({ messages: MessagesValue })
const GraphOutput = new StateSchema({
  messages: MessagesValue,
  approved: z.boolean()
})

const graph = new StateGraph({
  state: CustomerState,
  input: GraphInput,
  output: GraphOutput
})
```

- **讲什么**：入口只收 `messages`，`intent` / `steps` / `events` 不暴露给调用方；出口只回 `messages + approved`，审批接口要的字段留下，审计字段不出图。本质是「图的 API 契约」，和 1.2 的入口/core 分层是同一件事。
- **必须按实测写：input schema 不是严格门卫**（JS 1.7.3，project-02-v1 实跑）：

| 输入 | 实际行为 |
|---|---|
| 未声明字段 | **静默丢弃**，不报错（`secret: 'injected'` 进不来，字段保持默认值） |
| 已声明字段类型不符 | 抛普通 `Error`，文案形如 `Validation failed for field "..."`，没有专用错误类 |
| `messages` 传字符串 | `MessagesValue` 把它**强转**成一条 `HumanMessage`，不报错 |

- **落点**：4.2「五个字段与四种合并语义」之后
- **验收断言**：按上表三条写——未声明字段被丢弃、已声明字段给错类型命中 `Validation failed for field`、`messages: 'x'` 会被包成消息。不要写成「非法输入一定报错」。

### 3.3 4.2 补 `Overwrite` 绕过 reducer

- **来源**：01 的 3.3.3 节
- **现状**：4.2 讲了 append 与 last-value 两种语义，但没有「append 字段怎么整体清空」的答案。
- **讲什么**：`Overwrite` 是一次性的「绕过 reducer 直接写」，用于清空 `messages`、重置 `events`、用服务端全量结果替换本地累积值。它不是新的合并语义，只是一次例外写入。
- **JS 映射**：`Overwrite` 从 `@langchain/langgraph` 根导出；清空消息另有 `REMOVE_ALL_MESSAGES`。
- **落点**：4.2「reducer：旧值和新值怎么合并」之后，配一条 warn note：能不用就不用，出现 `Overwrite` 说明字段的默认语义和业务不一致
- **收益**：补齐 reducer 机制的最后一环，也解释 2.4 消息裁剪为什么强调「State 存原始消息、节点内再裁」

### 3.4 4.4 补 `durability` 三档

- **来源**：03 的 6.3 节
- **现状**：4.4 说「checkpoint 落盘、进程可退出」，但没有区分「什么时候写」。
- **讲什么**（JS `PregelOptions.durability`，`invoke` / `stream` 配置）：

| 取值 | 写入时机 | 代价 | 适用 |
|---|---|---|---|
| `sync` | 每个 superstep 开始前同步写 | 延迟最高，最安全 | 审批、资金类流程 |
| `async`（默认） | 下一步执行时异步写 | 平衡 | 常规生产 |
| `exit` | 只在图退出或中断时写 | 最快，进程崩溃会丢最后一段 | 批处理、可重跑任务 |

- **落点**：4.4「三个硬前提与一条时间线」之后
- **注意**：讲清「`interrupt` 一定会落盘，`durability` 影响的是中间步骤」，否则读者会以为 `exit` 不能做人工审批
- **与 Time Travel 的交互**（两节都在 4.4，必须互相呼应）：`exit` 只在退出/中断时写，历史粒度最粗。实测同一张三节点图：`exit` 只有 1 条历史检查点，`async` 有 5 条（条数随图形状变化，口径是「exit 只在边界写、async 每步写」）。要回溯就把 `durability` 调回 `async` / `sync`
- **已实跑**：`durability: 'exit'` 下 `interrupt()` 仍会落盘并可恢复，「interrupt 一定落盘」成立

### 3.5 4.4 补静态断点

- **来源**：04 的 8.2 节
- **现状**：4.4 只有业务中断 `interrupt()`，读者容易把「调试断点」和「业务暂停」混为一谈。
- **讲什么**：
  - `compile({ interruptBefore: ['approval'] })` 或调用时传，在节点执行前/后暂停，用于调试与演示
  - 静态断点**不返回业务 payload**：返回体里 `__interrupt__` 是**空数组 `[]`**（不是没有这个键）；恢复用 `invoke(null, config)`，不是 `new Command(...)`；业务中断必须用 `interrupt()`
  - 两者都依赖 checkpointer + `thread_id`
- **落点**：4.4「恢复语义：节点从头重跑」之后，一条 note + 一个 5 行片段
- **收益**：把 4.4 的三种暂停方式（静态断点 / `interrupt()` / 中间件 HITL）边界一次说清，呼应 2.5

---

## 4. P1：值得写，但控制在一节以内

### 4.1 4.3 补「边的完整分类」

- 来源：02 的 4.5 节
- 一张表即可：普通边、条件边、入口点（`START` 普通边）、条件入口点（`START` 条件边）、终止边 / 条件终止点
- 顺带写两条纪律：一个节点尽量只用一种路由机制；指向 `END` 的边建议显式声明，方便渲染与阅读
- 落点：4.3「两种路由」小节收尾

### 4.2 4.3 / 5.2 补 `Send` 动态扇出

- 来源：02 的 4.2.2、4.3 节，05 的 13.2.4
- 讲什么：条件边返回 `Send[]`，运行时决定开多少个任务；每个任务拿私有 state；汇总字段必须有 reducer；结果顺序不等于完成顺序
- 落点：4.3 只留一句「动态并行见 4.4 表 / 5.2」，展开放 5.2 任务分解与结果聚合
- 注意：原文用 `path_map` 让渲染器知道候选节点，JS 侧对应条件边第三个参数（节点名数组），写的时候要核对

### 4.3 4.3 补节点级容错（一条 note）

- 来源：02 的 5.1–5.6
- JS 1.7.3 已支持：`addNode(name, fn, { retryPolicy, timeout, errorHandler })`、`setNodeDefaults(...)`、`cachePolicy`
- 只写「重试策略字段 + 执行顺序（超时/异常 → 重试 → errorHandler → 抛出）」，细节留给 5.3
- **版本差要注意**：原文说 timeout / error handling 要 `langgraph>=1.2`（它自己跑 1.1.2，只做概念说明）；我们 JS 1.7.3 已具备，可以写成可运行片段，但不能照抄原文「仅概念说明」的措辞

### 4.4 4.4 补历史检查点与 Time Travel

- 来源：03 的 6.4、6.5.4
- JS：`getStateHistory(config)`、`updateState(config, values, asNode)`
- **三个实跑才发现的坑**：
  - `updateState` **返回新 config**，后续必须以返回值为准（旧 config 仍指向原 checkpoint）
  - `getStateHistory` 返回**异步迭代器**，要 `for await` 消费
  - 不传第三参 `asNode` 会从节点入口重跑，中断图会再次 `interrupt`；要从出口继续必须传 `asNode`（如 `'approval'`）
- 讲什么：Replay 与 Fork 的区别；**Replay 会重新执行检查点之后的 LLM / 工具 / 中断**，不是只读缓存
- 落点：4.4 一条 info note + 练习 `s4-4-e5`（`updateState` + `asNode`）
- 风险提示必须写：重跑会重复计费、重复调用外部 API，副作用节点要幂等

### 4.5 4.1 补图可视化

- 来源：01 的 2.5 节
- JS：`const drawable = await graph.getGraphAsync()`，再 `drawMermaid()` / `drawMermaidPng()`（来自 `@langchain/core` 的 Graph）
- 用途：图结构改错时先看图，比读代码快；也可作为「本讲产出」的一张图
- 注意：Node 环境写 png 要自己落地成文件，浏览器环境是 Blob；`drawMermaidPng` 实际走 `https://mermaid.ink` 远程渲染（需联网，且图结构会发给第三方），离线场景只用 `drawMermaid()` 拿文本

### 4.6 5.1 补「设计模式 → 阶段」对照表

- 来源：05 的 13.2
- 映射建议：
  - Prompt Chaining → 阶段四（顺序边）
  - Routing → 4.3（条件边 / `Command`）
  - Parallelization、Orchestrator-worker（MapReduce）→ 5.2（`Send` + reducer）
  - Evaluator-optimizer → 7.1（Self-RAG / 重写重试）
  - Agent 循环 → 1.4 / 2.1 已覆盖
- 落点：5.1 开头一张表，不单独成篇

### 4.7 8.2 补 `stream_mode` 全量取值

- 来源：05 的 11.2
- 原文列了 `values / updates / messages / checkpoints / tasks / debug / custom`；我们 4.1 只用 `updates`
- 落点：8.2 流式端到端，4.x 不展开；只留一句「`updates` 看节点增量，`messages` 看 token」

---

## 5. P2：只做一句引用或外链

| 内容 | 来源 | 处理 |
|---|---|---|
| Graph API vs Functional API | 01 的 1.3 | 4.1 一条 note：复杂流程用图，已有过程式代码用 `entrypoint` / `task`（JS 1.7.3 已导出） |
| `addSequence` | 02 的 4.1.2 | 4.1 一句话：纯线性流程可省掉逐条 `addEdge` |
| `ToolNode` | 04 的 10.1 | 4.1 已用 `ToolNode`（包一层传 context），只补一句「`createAgent` 内部 = 模型节点 + `ToolNode`」 |
| 工具内更新状态 | 04 的 10.2.2 | 阶段五再讲，4.x 不引入 |
| 子图持久化策略 | 05 的 12.2 | 已覆盖（4.4 的 caption 已写 `compile({ checkpointer: true })`），删 |
| `runtime.context` vs State | 03 的 7.3 | 4.2 补一句：请求级参数（用户、权限、连接）放 context，不进 State，否则 checkpoint 膨胀且跨会话泄漏 |
| 长期记忆 `Store` | 03 的 7.2 | 归 9.4，不搬进 4.x |
| 节点缓存 | 02 的 5.5 | 归阶段十（成本与评估） |

---

## 6. 明确不搬

- **00 环境配置**：conda、PyCharm、Jupyter、pip 镜像——与我们的 Bun + TS 栈无关
- **9.x 部署**：`langgraph-cli`、LangGraph Studio、AgentChatUI——我们有自己的 Vite 讲义站与 Hono 服务
- **附录 A PostgreSQL 部署**：容器编排细节归 9.3，且原文是 Python `PostgresSaver.setup()` 口径
- **Python 语法层**：`TypedDict` / `Annotated` / Pydantic 校验、`create_agent` 下划线命名
- **包名事实**：原文「旧 Chain / Retriever / Memory 迁至 `langchain-classic`」是 Python 包结论，JS 侧不要照抄；我们 2.1 只写「Runnable / LCEL 退到组合层」是安全口径

---

## 7. 已经覆盖、无需再写

- 4.1：`createAgent` 与图的关系、为什么需要显式控制流、最小图结构
- 4.2：State 是数据总线、部分更新、reducer / last-value 的取舍、消息裁剪
- 4.3：条件边 vs `Command`、三层刹车、`recursionLimit` 只是保险丝、路由表单测
- 4.4：checkpointer 与 `interrupt` 的区别、三个硬前提、节点重跑与副作用、子图边界
- 2.1：LangChain 与 LangGraph 的定位（本轮已补）

---

## 8. 篇幅预算与取舍

四篇的 checklist 都已写死「正文 35 分钟 + demo/练习 55 分钟 = 90 分钟」，P0 增量不能加时长，只能置换。每条增量的形态上限与置换来源：

| 篇 | 增量 | 形态上限 | 置换来源 |
|---|---|---|---|
| 4.1 | superstep 三阶段 | 1 个 `h3` + 1 张图 + 1 个反例，正文 ≤5 分钟 | 「和 createAgent 的 diff」表压成 3 条 list |
| 4.1 | 图可视化（P1） | 只进练习 / demo，不进正文 | — |
| 4.2 | input / output 契约 | 1 个 8 行片段 + 1 张行为表，正文 ≤6 分钟 | 「手算两次归并」示例压成两步 |
| 4.2 | `Overwrite` | 1 条 warn + 3 行片段，≤2 分钟 | 并入 reducer 小节，不单开 `h2` |
| 4.3 | 边的完整分类 | 1 张表替换零散描述，≤4 分钟 | 两张表并存，净增约 6 分钟 |
| 4.3 | 节点容错 | 1 条 note，≤2 分钟 | 细节留 5.3 |
| 4.4 | `durability` + 静态断点 | 1 张表 + 1 个 5 行片段，≤8 分钟 | 子图 / 并列表压成一句 + 表注 |
| 4.4 | Time Travel | 正文只留 info note，片段放练习，≤3 分钟 | — |

超预算时按此顺序降档：可视化 → 练习；Time Travel → 练习；节点容错 → 外链 5.3；`addSequence` / Functional API 等 P2 一律只留一句话。

---

## 9. 建议落地顺序

1. 4.1 superstep 三阶段（后面三篇的共同前提）
2. 4.2 input / output schema + `Overwrite`
3. 4.4 `durability` + 静态断点
4. 4.3 边的完整分类
5. 4.3 节点容错一条 note（细节留 5.3）
6. 4.4 历史检查点与 Time Travel
7. 5.1 设计模式对照表、5.2 `Send` 扇出
8. 8.2 `stream_mode`

---

## 10. JS API 核对记录（`@langchain/langgraph@1.7.3`）

| 机制 | 原文（Python） | 我们（JS） | 结论 |
|---|---|---|---|
| State 定义 | `TypedDict` + `Annotated` | `StateSchema` / `Annotation` + `ReducedValue` / `MessagesValue` | 已在 4.2 使用 |
| 输入输出 schema | `input_schema` / `output_schema` | `new StateGraph({ state, input, output })` | 支持，P0 可写 |
| 覆盖写 | `Overwrite` | `Overwrite`（根导出）、`REMOVE_ALL_MESSAGES` | 支持 |
| 动态扇出 | `Send` | `new Send(node, args)` | 支持 |
| 跳转 | `Command(goto=...)` | `new Command({ goto, update })` | 已在 4.3 使用 |
| 中断恢复 | `Command(resume=...)` | `new Command({ resume })` | 已在 4.4 使用 |
| 静态断点 | `interrupt_before/after` | `compile({ interruptBefore / interruptAfter })` | 支持 |
| 历史检查点 | `get_state_history` | `getStateHistory` | 支持 |
| Time Travel | `update_state` | `updateState` | 支持 |
| 持久化档位 | `durability` | `durability: 'exit' \| 'async' \| 'sync'` | 支持 |
| 节点容错 | `RetryPolicy` / `TimeoutPolicy` / `error_handler` | `retryPolicy` / `timeout` / `errorHandler` / `setNodeDefaults` | 支持（字段为 camelCase） |
| 工具节点 | `ToolNode` | `@langchain/langgraph/prebuilt` 的 `ToolNode` | 支持 |
| 可视化 | `draw_mermaid_png` | `getGraphAsync()` + `drawMermaid()` / `drawMermaidPng()` | 支持（core 提供；png 走 mermaid.ink 远程渲染） |
| 函数式 API | `@entrypoint` / `@task` | `entrypoint` / `task` | 根导出，可写但非主线 |

> 核对方式：先读 `examples/*/node_modules/@langchain/langgraph/dist/**/*.d.ts`，再在 `examples/project-02-v1`（`@langchain/langgraph@1.7.3`）实跑，临时脚本已删。已验证：input 未声明字段被丢弃、已声明字段类型错误文案、`MessagesValue` 字符串强转、静态断点返回 `__interrupt__: []` 且 `invoke(null, cfg)` 可恢复、`exit` 1 条 vs `async` 5 条历史（三节点图）、`updateState` 返回新 config、不传 `asNode` 会再次 `interrupt` 而传 `asNode='approval'` 才从出口收口。落笔时每个新增片段仍需在 `examples/` 里补一条断言。
