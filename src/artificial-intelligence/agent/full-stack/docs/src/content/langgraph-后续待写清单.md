# LangGraph 后续待写清单

> 用途：`langgraph-尚硅谷借鉴建议.md` 里尚未落地的内容，按这份清单逐项写进对应讲义，避免下次开写阶段五 / 七 / 八时漏掉。
> 基线：`@langchain/langgraph@1.7.3`（`examples/*/node_modules`）；API 结论以 d.ts 与 `examples/project-02-v1` 实跑为准。
> 状态：4.1–4.4、5.1–5.3 已全部落地；本清单只剩 8.2 的 `stream_mode` 全量与四个跨阶段钩子。

---

## 0. 已落地，勿重复写

| 位置 | 已写入 |
|---|---|
| 2.1 | LangChain / LangGraph 定位 note + 五维对比表 |
| 4.1 | superstep 三阶段图、职责对照清单、Graph API vs Functional API、`addSequence`、`createAgent = 模型节点 + ToolNode`、可视化练习 `s4-1-e5` |
| 4.2 | input / output 契约与三条实测行为、`Overwrite`、context 与 State 边界 |
| 4.3 | 六类边分类表、节点容错 note、`Send` 指向 |
| 4.4 | `durability` 三档、静态断点、Time Travel（含 `asNode`）、子图 / 并列表压缩 |
| 5.1 | 六模式对照表（含「最少能力」与「不该用」）、三拓扑表、上下文隔离、拓扑选型四问 |
| 5.2 | `Send` 五机制、私有 state / 主 State 边界、reducer vs reduce、冲突处理、子图 input/output 收窄 |
| 5.3 | `retryPolicy` 字段与默认值、`runTimeout` / `idleTimeout`、`errorHandler`、Fallback 链、限流、updates 排障 |

---

## 1. 5.1 多 Agent 拓扑与选型：设计模式对照表（已落地）

- **来源**：尚硅谷 05 的 13.2（Prompt Chaining / Parallelization / Routing / Orchestrator-worker / Evaluator-optimizer / Agent）
- **落点**：5.1 开头，一张表；不单独成篇
- **表的结构**（三列足够，不要写成六段）：

| 模式 | 图写法 | 我们哪篇 |
|---|---|---|
| Prompt Chaining | 顺序边，前一步输出是后一步输入 | 4.1 |
| Routing | 条件边 / `Command` 按分类分流 | 4.3 |
| Parallelization | 一个节点多条出边，或 `Send[]` 动态扇出 | 4.4 / 5.2 |
| Orchestrator-worker | 主管节点 + `Send` 分发 + reducer 汇总 | 5.2 |
| Evaluator-optimizer | 生成 → 评估 → 未通过回到生成，必须有 `recursionLimit` | 7.1 |
| Agent 循环 | 模型决定是否调工具，工具结果回填 | 1.4 / 2.1 |

- **要写清的三件事**：
  1. 模式的「动态性」：哪些路径编译期固定，哪些运行时决定
  2. 什么时候**不该**用多 Agent：单 Agent + 工具够用、上下文不需要隔离、团队没有调试能力
  3. 每个模式最少用到的 LangGraph 能力（边 / `Send` / reducer / 子图 / 中断）
- **JS 要点**：`Send` 只负责分发，不负责汇总；汇总靠 reducer 或一个 reduce 节点；`recursionLimit` 在 evaluator 循环里是必需项，不是保险丝
- **验收**：能对任一模式画出节点与边；能说出它靠哪几个 LangGraph 能力实现；能给出一个「不该用」的反例

---

## 2. 5.2 任务分解、上下文传递与结果聚合：`Send` 动态扇出（已落地）

- **来源**：尚硅谷 02 的 4.2.2 / 4.3、05 的 13.2.4
- **落点**：5.2「结果聚合」一节；4.3 / 4.4 只保留指向
- **机制细节**（按这个顺序讲）：
  1. 条件边返回 `Send[]`，运行时按数组长度创建任务，同一 superstep 并行执行
  2. 每个 `Send` 带**私有 state**，只对目标节点可见；主 State 不会被自动写入
  3. 目标节点必须在 compile 前注册；条件边第三个参数列出候选节点，渲染与静态校验都靠它
  4. 汇总字段必须有 reducer；多个任务写同一 last-value 字段会抛 `InvalidUpdateError`
  5. 结果顺序不等于完成顺序；需要稳定顺序就在 reduce 节点里排序
- **代码骨架**（片段进讲义，控制在 15 行内）：

```ts
function fanOut(state: typeof CustomerState.State) {
  return state.tasks.map((task) => new Send('worker', { task }))
}

graph.addConditionalEdges('plan', fanOut, ['worker'])
```

- **坑**：
  - `Send` 的 `args` 是私有 state，不要指望 worker 读到主 State 的其他字段
  - worker 返回值仍要经过主 State 的 reducer 才能汇总
  - 任务数由运行时数据决定时，别在路由函数里做重活；路由只做分解
  - 每个任务可以带 per-task `timeout`（JS 1.7.3 `SendOptions`），但讲义里只在排障段落提一句
- **验收**：3 条断言——N 个任务都执行、reducer 汇总出 N 条结果、调换完成顺序结果不变
- **与前后文的衔接**：4.3 已有「动态并行见 5.2」；4.4 已有一句 `Send[]`；5.2 展开后回链两处

---

## 3. 8.2 AGUI 与 SSE 端到端：`stream_mode` 全量

- **来源**：尚硅谷 05 的 11.2 / 11.3
- **落点**：8.2 流式端到端；4.1 只用 `updates`，不展开
- **JS 取值**（`StreamMode`，与 Python 不完全同名）：

| 取值 | 输出 | 用途 | 注意 |
|---|---|---|---|
| `values` | 每步完整 State | 调试、快照对比 | 数据量大，不要直接推给前端 |
| `updates` | 每个节点的增量 | 节点进度、图可视化 | 默认模式 |
| `messages` | token 增量 + 消息元数据 | 打字机效果 | 与 `updates` 混用时注意顺序 |
| `checkpoints` / `tasks` | 检查点与任务描述 | 调试恢复、并行任务观测 | 低频使用 |
| `debug` | 计划 / 执行 / 提交事件 | 排障 | 噪音大，只在开发环境开 |
| `custom` | 节点内 `writer` 写出的数据 | 工具进度、业务事件 | 需要节点显式写 |
| `tools` | 工具调用事件 | 工具面板 | JS 侧新增，Python 教程没有 |

- **SSE 映射**：`messages` → `delta` 帧；`updates` → `node` 帧；`custom` → 业务事件帧；结束统一 `done` 帧；错误帧带 code
- **坑**：
  - `streamMode` 可以传数组，多路事件要带 `mode` 字段区分
  - 子图事件要 `subgraphs: true` 才会透出
  - 工具内写自定义事件要用运行时的 writer，不要 `console.log`
  - 断线重连要带 `thread_id` 与最后事件 id；不要重新起一条 thread
- **验收**：`curl -N` 能看到 delta 与 done；前端能渲染节点切换；断线重连不重复输出
- **不要写**：Vercel AI SDK 的 `useChat` 细节归 8.1；本节只讲协议与事件映射

---

## 4. 跨阶段钩子（不是遗漏，是别忘）

| 钩子 | 归属 | 说明 |
|---|---|---|
| 节点重试 / 超时 / errorHandler 细节 | 5.3（已落地） | 5.3 已写 `retryPolicy` 字段、执行顺序与策略选择 |
| Evaluator-optimizer / Self-RAG | 7.1 | 5.1 的设计模式表指向这里；必须写 `recursionLimit` 与评分退出条件 |
| 长期记忆 `Store` / `runtime.store` | 9.4 | 4.x 不引入；5.x 需要跨会话偏好时再上 |
| 跨进程 checkpointer | 9.3 | 4.4 只讲 `MemorySaver`；`PostgresSaver` 与容器部署归 9.3 |
| 节点缓存 `cachePolicy` | 阶段十 | 4.3 容错 note 不展开缓存；成本与评估篇再写 |

---

## 5. 已验证的 API 行为（写课时直接引用，不用再试）

- input schema：未声明字段**静默丢弃**；已声明字段类型不符抛普通 `Error`（`Validation failed for field "..."`）；`messages` 字符串会被 `MessagesValue` 强转成 `HumanMessage`
- 静态断点：返回体 `__interrupt__` 是空数组 `[]`；恢复用 `invoke(null, config)`
- `durability`：三节点图 `exit=1` 条历史、`async=5` 条；`exit` 下 `interrupt()` 仍落盘可恢复
- `updateState`：返回**新 config**；不传 `asNode` 会从节点入口重跑并再次 `interrupt`，传 `asNode='approval'` 才从出口收口
- `getStateHistory`：异步迭代器，必须 `for await`
- `Overwrite`：绕过 reducer 直接替换，已实跑

---

## 6. 写作顺序与完成标准

1. ~~5.1 设计模式表（最轻，先建立全局图）~~ 已落地
2. ~~5.2 `Send` 扇出 + 聚合（5.1 的下钻）~~ 已落地
3. 8.2 `stream_mode` 与 SSE 映射

每篇完成标准：可运行片段 / demo、至少 3 条断言、checklist 与正文预算一致（正文 + demo/练习 = 90 分钟）；新增 API 先写一条断言再进正文。
