# 项目 04：数据分析助手

主管 + SQL 专家 + 可视化节点 + 并行分析子图。演示 Supervisor 拓扑、`Send` 动态扇出与节点级容错，全部用内存假数据与假模型，不需要 API Key。

## 安装

```bash
bun install
```

## 无 Key 验收

```bash
bun run demo
```

预期 10 个 PASS：

1. 单任务走专家节点，不进并行子图。
2. 多任务由子图并行执行并汇总，3 个 worker 各跑一次。
3. 子 Agent 只看到 `Send` 带过去的私有 state（`index,task`）。
4. 两组不同的完成延迟下，汇总顺序都按任务顺序 `t1,t2,t3`。
5. 多个 `Send` worker 写同一个 last-value 字段，抛 `InvalidUpdateError`。
6. 瞬时错误按 `retryPolicy` 重试，第 3 次成功。
7. 永久失败在重试耗尽后由 `errorHandler` 降级，整图仍然完成。
8. 节点超时抛 `NodeTimeoutError`，能读出节点名与超时类型。
9. 主模型 429 时 `withFallbacks` 切到备用模型。
10. `streamMode: 'updates'` 能按节点顺序看到执行进度。

## 文件职责

| 文件 | 职责 |
|------|------|
| `src/state.ts` | 父图 State、子图 State 与 input / output 契约 |
| `src/tools.ts` | 假 SQL（内存指标表）与假可视化（图表描述） |
| `src/models.ts` | `ScriptedChatModel` 与 `AlwaysFailModel` |
| `src/graph.ts` | 主管路由、专家节点、并行子图、容错配置 |
| `src/resilience.ts` | 超时实验图 |
| `src/demo.ts` | 10 条断言，不需要 Key |

## 拓扑

```text
START → supervisor ─┬─ 0 个任务 ───────────────→ synthesize → END
                    ├─ 1 个任务 → sqlAgent ───→ visualize → synthesize
                    └─ 多个任务 → analysisTeam ─→ visualize → synthesize
                                     ├─ plan → Send[] → analyst × N
                                     └─ reduce（按 index 排序）
```

## 边界

- 假数据只覆盖 `gmv` / `orders` / `refund_rate` 三个指标，不连接真实数据库；真实 SQL 工具与只读事务见 2.3 / 11.1。
- 主管用模型输出 JSON 计划，生产里要加 `responseFormat` 或结构化输出校验，见 2.3。
- `retryPolicy` 为了 demo 稳定把退避压到 1ms 并关掉抖动；生产用默认退避与抖动。
- `errorHandler` 只做降级写入，不重放副作用；跨服务补偿用 `Command({ goto })`，见 5.3。
- 演示用 `MemorySaver` 只在 CLI 场景需要；`demo.ts` 不挂 checkpointer。
- 限流、预算护栏与真实指标看板分别归 10.5 与 10.3，不在本示例范围。
