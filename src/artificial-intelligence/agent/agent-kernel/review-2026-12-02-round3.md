# Kern 深度评审（第三轮外部评审 · 修订版 v2）

> **评审日期**：2026-12-02（v2 修订同日，吸收作者复核）
> **评审对象**：`agent-kernel/readme.md` + `doc/01`–`doc/10` + `todo.md`；辅以 `D:\code\personal\kern`（spikes / docs / **src/core 协议层骨架**）
> **辅助证据**：
> - kern 根 `bun test` **75 pass / 0 fail**（264 expect，13 文件 = spikes 64 + src 11）；spikes `tsc --noEmit` 退出 0；`run-task.ts` **5/5 manifests valid**
> - 本轮新增 `kern/demo/` 验证脚本 **5/5 通过**（SSE 聚合 / Windows 沙箱 / 压缩配对 / 协议探针 / thread 锁），4 个协议疑点实证 CONFIRMED
> - 跨文档 grep + 两份文档副本逐行比对 + src/core 逐文件核对
> **评审立场**：独立评审。只基于文档与本机可运行证据；外部框架行为未给源码/版本的标「未验证」。
> **结论**：**Go**（v0.1 可继续；协议冻结前修 **4 个 P1**，均为窄口规则而非结构问题）
> **归档说明（2026-12-02）**：本评审为历史产物，保留于 kb-vault；项目已迁至 [kern 仓库](https://github.com/belos-street/kern)，验证脚本在 `kern/demo/`、设计文档权威源在 `kern/docs/design/`，后续维护均在 kern。

> **v2 修订记录**（作者复核全部实证复现后指出，已逐条本机核实采纳）：
> - **E-01 关键事实更正**：初版误判「`kern/src` 为空」。实际 `src/core/` 自 2026-11-03 已有 7 文件（protocol / state / context / errors / events / checkpointer / index，非测试约 650 行）+ 11 测试。初版那次目录列表返回空是误判，未交叉验证，致 §5.2 工作量与可落地性扣分失准。已更正并重评分。
> - **E-02**：F-03 定性修正——02 的配对不变量本是**单向**（started ⇒ 恰一终结），文档不自相矛盾；矛盾在 spike 额外加的反向断言。推荐修法改为②（放宽 spike 反向断言），①会连锁改写三处「started 只在真正 execute 时发」。
> - **E-03**：F-02 修法机制修正——普通外层 async generator 的 `.return()` 同样排在 pending next() 之后，无法提前 abort；可落地规则是 **core 手写 iterator facade**（自定义 `return()/throw()` 先 abort 再委托收口）。
> - **E-04**：F-04 修正——06 §2.2「approvalId/decision 必填」与同节行为表「无 decision → 重发 approval-requested」先自相歧义，应先澄清文档再对齐 spike，非单向「spike 跟上」。
> - **E-05**：P5 延迟改为「约 1.45s（单次计时样本）」；model-finish 物理行数 28。
> - **并入作者补充的 M-01～M-08**（均经本机核实），其中 **M-01 升为第 4 个 P1**。

---

## 0. 结论摘要

- **前两轮修订全部落地**。R-01～R-29 逐条核对均已写入文档（§2），第三轮复核补丁 likewise；kb-vault 与 kern 两份设计文档逐行一致（仅跨仓库链接措辞不同），旧协议（`beforeStart` / 插件级 `enforce` / `answerKey` / 扁平 budget / rewind-fork 承诺）无残留。**两份文档副本已收敛；漂移在 spike 与 src 两侧**（F-04 / M-05）。
- **本轮 4 个 P1**（F-01～03 + 作者补充 M-01），同族问题：协议主干正确，边界规则缺失或实现侧断言越界：
  1. **F-01 `seq` 跨 suspend/resume 重复**——实证 seq=3 在流 1 是 `approval-requested`、流 2 是 `run-resumed`，违反 02 §5.1「run 内单调递增」。
  2. **F-02 消费者断连未 abort 就收口**——实证流在 in-flight await 时外部 `.return()` 延迟约 **1.45s**（先 abort 则 0ms）；修法须用 core 手写 iterator facade（E-03）。
  3. **F-03 spike 配对反向断言越界**——02 不变量单向、文档自洽；spike `assertToolEventPairing` 额外拒绝「completed 无 started」，与校验失败规则冲突（E-02，推荐放宽 spike 侧）。
  4. **M-01 断连路径事件配对 / telemetry 收口未定义**——break 后「不能再 yield」→ in-flight started 永无终结、`run-aborted` 发不出 → 07 span 泄漏，且与 09 `consumer-break` killPoint + 四项必填不变量**机械冲突**（§3.1）。
- **可行性实证补齐 spike 空白**：SSE 分片聚合（04）、Windows L1 沙箱含进程树 kill（07）、压缩成对删除（06/03 试金石 #6）、thread 锁（06 §2.3）全部可按文档实现（§4）。**架构无根本缺陷**。
- **最大风险不在设计，在「还没有能端到端跑的作品」**：`src/core` 已有协议层骨架 + 11 测试，但**无 loop / runtime / provider**，T0 未跑通；`run-task.ts` 只校验 manifest 与 fixture 前置条件，**不执行任务**；T1–T8 尚无一条真正跑通。对「面试重要项目」而言，这仍是第一优先级（§6）。
- **加权总分 4.03 / 5**（round2 为 3.60；初版 3.98 因 E-01 低估进度，已上修）。未满分因为作品化与 4 个 P1。

---

## 1. 评分卡（对照 round2）

| 维度 | 权重 | round2 | 本轮 | 一句话理由 |
| --- | --- | --- | --- | --- |
| 定位与边界 | 15% | 4 | **4.5** | core 定义统一为「Loop / Event / Hooks + `RunState` 契约」；图外置、HITL 工具级 vs 节点级区分在 readme/01/10 一致 |
| 架构效率 | 20% | 4 | **4** | 机制全部有可运行路径；剩余缺口是窄口协议规则（seq/abort/配对/断连收口），不是结构 |
| 合理性与一致性 | 20% | 3 | **4** | R-01～R-29 落地、两副本同步；漂移在 spike 与 src 侧（F-04/M-05）；少量文档小 bug |
| 轻量性 | 15% | 4 | **4** | core 仅 Zod 经 `RegisteredTool` 成立；LOC 紧但可行；10 篇文档偏重但已自洽 |
| 可落地性 | 20% | 3 | **3.75** | src 协议层骨架 + 11 测试已落地，spike + 5 demo 验证高风险机制（含 Windows）；但无 loop/runtime、无端到端任务执行 |
| 文档质量 | 10% | 4 | **4** | 决策记录/开放问题/manifest 优秀；05 §2 围栏 bug + 个别版本标签 |

**加权总分**：4.5×0.15 + 4×0.20 + 4×0.20 + 4×0.15 + 3.75×0.20 + 4×0.10 = **4.03 / 5**

> 权重沿用 round2。可落地性 3.75（E-01 更正后）：协议/状态/错误/事件/checkpointer 已完成大半，剩余 loop/runtime/provider/CLI 约 1100–1200 行；未到 4 是因为验收基建仍停在「manifest 可校验」，T0 未跑通。这一步跨过去，总分可上 4.3+。

---

## 2. 前两轮修订核对（逐条）

**结论：R-01～R-29 全部已落入文档；第三轮复核补丁 likewise。** 抽查证据：

| 组 | ID | 落地证据（文档位置） |
| --- | --- | --- |
| 审批插件化 | R-01 | 01 §11 `ToolCallContext`（state/call/pendingCall/approval/toolContext）；03 §4 前置闸门；05 §3 审批契约；demo04 P4 实证 allow/deny + principal 可读 |
| loop 控制流 | R-02/03/06/10 | 02 §3 `state.phase` 赋值 + ②a/②b；`run-started` 在 try 内；`tool-call-cancelled` 含 `aborted`；04 §3 `complete` 标记 + error finish 抛错 |
| 超时/terminal/并发 ask | R-04/05/07 | 03 §3 `hookTimeoutMs` 只管 pre/post + 首 chunk；02 §5.1 terminal 不可丢/不可改 type；05 §6 + 09 §2.3「有 ask 批次串行」 |
| principal/usage | R-08/09 | 06 §1 `RunState.principal` + §2.2 禁替换；01 §11 `RunContext.state` / `getUsage()` |
| 验收 | R-11 | 09 §4 T2a/T2b 拆分 + manifest schema/runner（kern 5/5 valid） |
| P2/P3 triage | R-12～R-29 | usage 三口径 / `CheckpointError` fatal / 先锁后 load / `onEvent` 有界队列 / `criticalHooks` / `ObserverContext` / rewind-fork 删除 / 保留服务名 / v0.4a-b 拆分 / wrapper 顺序 / `transformInput` 视图 / abort payload / 五要素降约定 / v0.1 协议瘦身 / 沙箱 finally / core 定义 / 版本唯一源 08 |

**两份副本一致性**：`doc/01-10` 与 `kern/docs/design/01-10` 逐行比对，仅 06/07/08/09 的跨仓库链接措辞不同，**内容零漂移**。kern 另有 `docs/upgrade/v0.1～v1.x` 版本任务书（kb-vault 未镜像，属合理分工），行数口径已统一为 300。

**半落地 / 漂移项**：R-12「含自然终止轮计数」文档 02 已修、spike 未跟上（F-04）；`src/core/events.ts` 与 02 存在字段漂移（M-05）。**「文档侧已收敛」应限定为「两份文档副本收敛」，spike 与 src 均需对齐。**

---

## 3. 本轮 Findings

> F-xx 为初版发现；M-xx 为作者复核补充（均已本机核实）。修法口径按 E-02/E-03/E-04 修正。

### 3.1 P1（协议冻结前必修）

| ID | 位置 | 问题 | 实证 | 最小修改建议 |
| --- | --- | --- | --- | --- |
| **F-01** | 02 §5.1 / 06 §1 / spike `run-phase.ts` L155-167 | `seq` 在保存点落盘，但 `approval-requested` 在 checkpoint **之后** yield，其 seq 未落盘；resume 从落盘 seq 续增 → 同一 `runId` 重复 seq。崩溃恢复同理 | demo04 P1：seq=3 流1=`approval-requested` / 流2=`run-resumed` | **挂起/终态事件先预留 seq 再落盘**（`state.seq+=1` → checkpoint → yield 该 seq）。02 本就允许 seq 空洞，预留后崩溃只产生空洞不产生重复，与现有协议自洽。同步 06 矩阵 + spike + 跨流 seq 回归。落点见 M-08（裸 yield 改走 `event()` helper） |
| **F-02** | 02 §3 finally / 06 §2.3 | 消费者 break / SSE 断连时未规定先 abort 再收口。`.return()` 排在 pending `next()` 之后，必须等 in-flight await 完成才执行 finally → fetch 跑完浪费 token、终态落盘与锁释放被拖住 | demo04 P5：不 abort≈1.45s，先 abort=0ms | **core 手写 iterator facade**：`stream()/resume()` 返回自定义 iterator，其 `return()/throw()` **先同步 `signal.abort()`，再委托内部生成器收口**（E-03：普通外层 `yield*` 生成器做不到提前 abort）。补「断连后 fetch 被取消」用例。与 M-01 收口通道配套 |
| **F-03** | spike `tool-events.ts` L169-173 / 07 §4.1 | **spike 反向断言越界**：02 §5.1 不变量是单向（started ⇒ 恰一终结），文档自洽；spike 额外要求 completed 必有 started，与「校验失败发 completed(ok:false)、started 只在 execute 时发」冲突 | demo04 P3：spike 抛 `tool-call-completed without started: c9` | **推荐②（修改面最小）**：保持 started=execute 语义，放宽 spike 反向断言（仅放行带 validation 标记的 completed）；07 span 表补「无 started 的 completed/cancelled → 建即关 span」。①「校验失败也发 started」会连锁改写 02 §3.1 / 05 §4 / 03 §4 三处，且 deny/expired 的 cancelled-without-started 是审批固有形态，①也不变全对称——不推荐 |
| **M-01** | 02 §5.1 L289 / 02 §3 finally L183-189 / 07 §4.1 / 09 §4 / 08 §2 L27 | **断连路径配对 / telemetry 收口未定义，与 manifest 验收机械冲突**：① 02 配对不变量无例外条款；② finally 明写 break 后「不能再 yield」→ in-flight started 永无终结、`run-aborted` 发不出；③ 07 靠 `run-aborted`/`cancelled` 关 span → 泄漏；④ 09 killPoints 含 `consumer-break` + 四项必填不变量含 `tool-event-pairing` → v0.3 机械不可满足；⑤ 08「break 后 status=aborted 且 ⑤ 已写」与 02 finally 的 awaiting-approval 豁免冲突（挂起时 break 应保持挂起） | 证据链逐条核对成立（文档原文） | 定义断连收口规则：runtime abort 后，**合成 `tool-call-cancelled(aborted)` + `run-aborted` 走 `transformEvent→onEvent` 通道（不经生成器 yield）**；或把不变量显式限定于正常/error/abort 路径 + telemetry 侧强制关 span。同步修 08 措辞（挂起豁免）。**与 F-01～03 一起冻结前修** |

### 3.2 P2（v0.1 实现期修）

| ID | 位置 | 问题 | 建议 |
| --- | --- | --- | --- |
| **F-04** | 06 §2.2 L157-171 / spike `run-phase.ts` L418-429 | ① spike 自然终止分支不递增 `runStep/totalSteps`（demo04 P2 实证 0/0，文档要求 1/1），全部测试零处断言 `totalSteps/runUsage/metadata`；② **文档先自相歧义**：resume 注释「approvalId/decision 必填」vs 行为表「无 decision 且未过期 → 重发 approval-requested」，spike「省略 → 自动选第一个未决项」是对行为表的合理解读（E-04） | 先澄清 06 口径（做决策时必填 / 省略 = 查询重问），再对齐 spike；spike 自然终止补计数 + 加 `totalSteps` 回归 |
| **F-05** | 03 §2 L34 / 08 §3 | **`AgentHooks` 完整 TS 接口仍缺**（全仓库 grep 无 `interface AgentHooks`），而 `criticalHooks` 已引用 `keyof AgentHooks`——**类型悬空**；transformX 精确入参/返回未冻结 | v0.1 步骤 1 前给出完整 `AgentHooks` 接口（每钩子输入/输出/ctx 类型），否则「协议先行」名不副实 |
| **F-06** | 02 §3 草图 | 权威草图完整性不足：`cancelled(aborted)` 发射、`onRunEnd/onError`、seq 预留、`requiresApproval` 硬下限执行点只在散文/05/spike，未画进「唯一权威」草图 | 补进草图或紧邻注释；M-08 可并入本条 |
| **F-07** | 05 §4 / 03 §3 | 工具 `timeoutMs`（内核强制）与 v0.2 `wrapToolExecution` retry 的包含顺序未定 | 明确「内核 timeout 包在 retry 外层，总时长有界」；补长工具 + retry 用例 |
| **F-08** | 07 §2/§3 | Windows 实证：被杀进程 `exitCode=1` 而非注释的 `null`（demo02）；`resolveWithinRoot` 需处理短路径 realpath 归一、不存在 cwd 拒绝、`path.join` 预归一化 `..`（须归一化前查原始 `..` 段） | `exitCode` 注释补「Windows 被杀可能非 null，判被杀以 `killed/timedOut` 为准」；草图补 realpath/短路径/不存在 cwd。`taskkill /T /F` 进程树 kill 已实证可行 |
| **M-02** | 04 §3 L77-103 / 01 §4 L91-92 | `ModelChunk.tool-call-started`（参数未完，模型流阶段）与 `AgentEvent.tool-call-started`（真正 execute 才发）**同名异义**；04 L103「同形」+ 01 时序图转发路径诱导直接转发 chunk → 破坏「挂起不发 started」；loop 对该 chunk 转发/改名/吞掉从未规定 | 明确 **chunk started 不转发为 agent event**；UI 早提示如需保留，v0.2 另立类型（如 `tool-call-pending`） |
| **M-03** | 05 §8 L223 / 05 §2 L69-73 / 01 §11 | `result_ref` 内容块**无协议定义**：05 §8「content 放 result_ref + 预览」、09 `read_result`、08 v0.2a 含 read_result，但 ContentBlock union 只有 text/image/diff，01 §11 推迟清单也没列 | 05 §2 补 `[v0.2] { type:'result_ref'; ref; preview; bytes }` 草案并进 01 §11 推迟清单（或明确它只是 text 约定） |
| **M-04** | 07 §3 L83-102 | 草图漏「signal 已 aborted」入场分支：**对已 aborted 的 signal `addEventListener('abort')` 不触发 listener**（本机探针 fired=false）；`aborted` 只由 listener 置位，`if (aborted) onAbort()` 接不住 pre-aborted → 子进程照跑满 | spawn 前检查 `opts.signal?.aborted` 短路；demo02 已补该用例（v2） |
| **M-05** | `src/core/events.ts` L64-81 vs 02 §5.1 | **src 漂移**：`approval-requested` 多 `expiresAt?`（合理新增，应回写文档）；`run-finished` 的 finishReason/usageDelta/runUsage/threadUsage 在 src **可选**、doc **必填**（违反三口径承诺） | 回写 02 补 `expiresAt?`；run-finished 四字段修 src 为必填或显式放宽文档。结论：漂移不止 spike，src 也在漂移 |

### 3.3 P3（文档/表达）

| ID | 位置 | 问题 | 建议 |
| --- | --- | --- | --- |
| **F-09** | 05 §2 L60-81 | 代码围栏未闭合：L60 开的块在 L75 散文前缺闭合 ```；L77 带 info string 不能闭合 → 散文与嵌套围栏被吞进代码块（真实破坏 VitePress 渲染） | L73 后补闭合 ``` |
| **F-10** | 09 §2.2 L45 | `metadata['harness:failstreak']` 违反 `metadata['plugin:<name>']` 约定 | 改 `metadata['plugin:harness']` 内 `failstreak` 键 |
| **F-11** | 09 §1 L16 | 「diff/图片 ✅ 协议 v0.1」与 01 §11「推迟 v0.2、不进冻结面」冲突 | 版本标 v0.2 |
| **F-12** | 02 §5.1 L262 | `run-resumed` 无 `threadId`，`run-started` 有（spike 已加） | 信封 payload 对称补 `threadId` |
| **F-13** | 05 §6 / spike `tool-scheduler.ts` | 文档「全局并发上限默认 4」，spike 裸 `Promise.all` 无上限 | spike 补上限或文档注明 spike 仅验证分组 |
| **M-06** | 01 §4 L87 | 时序图标签「transformInput（改写 messages）」与 03 定稿视图语义冲突，易误导写回 | 改「生成请求视图」 |
| **M-07** | 07 §3 / 03 §3 L86 | ① Windows 无 HOME，minimalEnv 缺 `USERPROFILE`（bun/git 解析 home 依赖它）；② 03「工具由自身 timeoutMs 控制」与 05「计时不归插件、更不归工具自身」措辞打架 | ① 补 USERPROFILE（demo02 已补）；② 改「由工具声明的 timeoutMs（内核强制）控制」 |
| **M-08** | 02 §3 L150-155 | 草图 `approval-requested` 是裸对象 yield，未走其它事件的 `event()` 信封 helper——正是 F-01 seq 预留落点 | 修 F-01 时顺手统一走 helper（可并入 F-06） |

---

## 4. 可行性实证（demo）

`kern/demo/` 5 个脚本全部通过（`bun run run-all.ts` → **5/5 ok**）。定位：**验证脚本，不是 core**；01/02/03/05 自包含按文档签名实现，04 直接驱动 kern spike 真实代码做诊断。

| demo | 验证章节 | spike 是否覆盖 | 结果 | 关键证据 |
| --- | --- | --- | --- | --- |
| [01-sse-tool-aggregation](file:///D:/code/personal/kern/demo/01-sse-tool-aggregation.ts) | 04 §3/§5 | ❌（model-finish 只测映射） | PASS | 交错分片还原 2 个完整 ToolCall；started 先于参数完成；stop+tool_calls→tool-calls；error finish 抛错；length+半截 JSON 拒绝；usage-only chunk 正常 |
| [02-sandbox-l1](file:///D:/code/personal/kern/demo/02-sandbox-l1.ts) | 07 §3 | ❌ | PASS（Windows） | 进程树 kill 孙进程回收；minimalEnv 密钥不透传/PATH 保留；cwd 越界拒绝；abort 联动；双管道各 128KB 不死锁+截断续 drain；finally 清理。**被杀 exitCode=1≠null**（F-08）。v2 补：pre-aborted 短路（M-04）+ USERPROFILE（M-07） |
| [03-compaction-pairs](file:///D:/code/personal/kern/demo/03-compaction-pairs.ts) | 06 §4 / 03 §7 #6 | ❌ | PASS | 成对删除后配对完整；system 永不压缩；canonical 不写回；瘦身路径前缀逐字稳定；单删一侧被拦截 |
| [04-protocol-probes](file:///D:/code/personal/kern/demo/04-protocol-probes.ts) | 02/05/06 边界 | 部分 | 4 CONFIRMED + 1 PASS | P1 seq 重复 / P2 计数 0/0 / P3 配对矛盾 / P5 abort 延迟≈1.45s→0ms（单次样本）；P4 wrapToolCall+principal 正向 PASS |
| [05-thread-lock](file:///D:/code/personal/kern/demo/05-thread-lock.ts) | 06 §2.3 | ❌（todo 自认无锁） | PASS | 同 thread 并发→ThreadBusyError；先锁后 load、busy 优先；挂起释放锁、resume 重获取；异常 finally 释放 |

**机制覆盖矩阵**：

- ✅ 已验证（spike 64 + src 11 + demo 5）：流式洋葱/零 chunk 重试、五保存点×resume、审批 allow/deny/expire/排队、principal 持久化、工具输出队列/事件配对、并发分组、SSE 聚合、Windows 沙箱（含 pre-aborted）、压缩配对、thread 锁、预算前置、terminal 保护、hook 超时、finishReason 映射、消息配对不变量（src `assertMessagePairing`）。
- ⚠️ 仍未验证（文档已标风险）：**Zod 4 `z.toJSONSchema` 版本**（kern 尚未装 zod）、**Bun × OTel SDK**、**node-pty TUI**、**真实模型 SSE 端点兼容性**、**多进程 thread 锁**。

---

## 5. 分维度分析（要点）

### 5.1 架构 soundness：无根本缺陷

- 单消费者 `AsyncGenerator` + `onEvent` 有界队列 + `transformEvent` 前置 + terminal 保护：自洽。
- 五保存点 + ③b + `PendingCall` + at-least-once + `sideEffect`：修 F-01/02/03 + M-01 后闭环。**不需要第六个保存点**。
- 审批工具级（core）vs 节点级（graph）区分清楚；principal opaque + 禁替换 + 挂起释放锁成立（demo04 P4 / demo05）。
- **scaling 注记**（非 blocker）：whole-state JSON 每保存点全量写，④ 每工具两次；长历史写放大线性增长。本地 SQLite 够用，v1.x 再评估增量 checkpoint。

### 5.2 LOC / 文件数可行性（E-01 更正后）

**已完成**（`src/core`，非测试约 650 行）：protocol 156 / state 194 / errors 101 / events 87 / context 81 / checkpointer 24 / index 6（非空行口径；含空行物理行数约 720）。配套 11 测试通过。

spike 机制代码约 1391 行（run-phase 604 / checkpoint-resume 297 / tool-events 174 / async-queue 55 / stream-middleware 79 / tool-scheduler 47 / budget 17 / hook-timeout 56 / model-finish 28 / event-transform 35），可大量迁入 core。

**剩余工作**：loop（含 resume/审批/收口，~400）、runtime 胶水（注册/setup/拓扑/services/锁/facade，~250）、工具管线（validate/调度/超时/队列，~250）、钩子管线（transformX/onX/critical/timeout，~180）、provider openai-compatible（插件，~250）。**core 剩余约 1100–1200 行**，加已完成 650 → 总量约 1750–1850，**贴着 1800 硬指标**。

- ≤10 文件可行（当前 7 + loop/runtime/tools ≈ 10）；单文件 ≤300 是目标（loop/protocol 必超）。
- 建议：1800 作硬门禁 + CI 报告，300 作目标，不为凑数拆无意义文件。

### 5.3 一致性

两份文档副本收敛。漂移在 **spike**（F-04）与 **src**（M-05）两侧。建议每批验收加「spike/src 行为断言对齐文档规则」，并把 src 字段变更纳入文档回写清单。

---

## 6. 学习价值与面试项目评估

### 6.1 值得讲的 6 个设计故事（附面试追问与答法要点）

| # | 故事 | 高频追问 | 答法要点 |
| --- | --- | --- | --- |
| 1 | **最小内核 + 硬约束**（≤10 文件 / 1800 LOC / 仅 Zod） | 怎么守住？砍了什么？ | `RegisteredTool` 把 Zod→JSON Schema 推出 core；图外置；协议先行 no-op；「能移出 core 而 API 仍自洽就必须移出」 |
| 2 | **流式优先 AsyncGenerator 洋葱 + 零 chunk 重试** | 为什么不用 EventEmitter/RxJS？首 chunk 后为何不能重试？ | pull 背压 / try-catch 语义 / `return()` 取消 / 零依赖；消费者已见部分响应 |
| 3 | **五保存点 + at-least-once + 配对不变量** | 为什么不做 exactly-once？为何 tool_use 先入 messages？ | 副作用无法仅凭 checkpoint 判定；否则恢复出 orphan tool_result（API 硬约束） |
| 4 | **HITL suspend/resume + principal 持久化** | 挂起为何释放锁？principal 为何禁替换？ | 不释放则 resume 被自己的锁挡；权限须由持久化 principal 重建，防提权 |
| 5 | **插件优先钩子（Vite/Koa/LangChain 三参照）+ 试金石** | 怎么证明钩子完备？ | 6 用例 + T1–T8；任一实现别扭 = 缺口 |
| 6 | **任务集验收 + 录制回放 + manifest 机械校验** | 不依赖真实模型怎么回归？ | fixture + 四不变量 + killPoints + schema runner |

> **F-01～03 + M-01 修好后本身就是好故事**：「我发现 seq 单调性在 resume 边界被破坏 / 断连收口被 in-flight await 拖住 / 断连路径配对不变量机械不可满足，这是修法与回归测试」——比「我实现了 9 个组件」更打动面试官。

### 6.2 当前短板（按影响排序）

1. **无端到端作品**：src 有协议层骨架 + 11 测试，但无 loop/runtime/provider，T0 未跑通；T 任务 runner 只校验不执行。面试官说「跑一下看看」时，目前只能跑 spike/demo。**第一优先级**。
2. **三问笔记未写**（08 §7）——项目自认「比代码更值钱的产出」，目前为空。
3. **广度风险**：harness 2.1–2.9 + W1–W6 + graph 蓝图面大；停在文档会被归为「设计文档型项目」。
4. **4 个 P1 未修** + 若干未验证技术点（Zod4/OTel/pty）。

### 6.3 作品化包装清单

- [ ] README quickstart：`cd kern && bun test`（75 pass）+ `cd kern/demo && bun run run-all.ts`（5/5）
- [ ] 一页架构图（core/plugins/harness/graph 边界 + 依赖方向）
- [ ] **3 分钟 demo 录屏**：T0 天气 Agent → T2 单文件编辑 diff → T5 审批 suspend/resume
- [ ] trace 截图（v0.2b 前 JSONL 即可）
- [ ] 回归数字牌：75 + demo 5 + T 任务 N pass
- [ ] **「我拒绝了什么」清单**：图进 core / exactly-once / 事件总线 / 热插拔 / rewind-fork / Rust-Go / 提前 monorepo——每条附代价
- [ ] 三问对照笔记 ×3（LangChain `createAgent` loop / LangGraph checkpointer / Claude Code harness）

### 6.4 优先级路线

1. 修 F-01/02/03 + **M-01**（+ F-05 完整 `AgentHooks`）→ **冻结 v0.1 协议**。
2. 按 08 §3 五步走 v0.1（协议层已就位，从裸 loop 起）→ **T0 端到端绿**（真实模型 + 录制回放双载体）。
3. v0.2a → T1/T2/T2a 端到端绿 + mini Claude Code 示例。
4. 写三问笔记 + 包装清单 → 具备「面试重要项目」完整证据链。
5. 其余按 08 推进，不抢跑、不为简历扩 v0.4。

---

## 7. 建议（修 / 补 / 延期 / 砍）

**修（冻结前，4 个 P1）**：F-01 seq 预留（落点 M-08）、F-02 core 手写 iterator facade、F-03 放宽 spike 反向断言（②）、**M-01 断连合成事件走 transformEvent→onEvent + 修 08 措辞**。

**补（v0.1 期）**：F-04 先澄清 06 口径再对齐 spike + totalSteps 回归、F-05 完整 `AgentHooks`、F-06 草图补全（含 M-08）、F-07 timeout/retry 顺序、F-08 Windows 注记、**M-02 chunk started 不转发**、**M-03 result_ref 协议草案**、**M-04 pre-aborted 短路**、**M-05 src 回写/对齐**；每批验收加「spike/src 对齐文档」断言。

**修（文档低成本）**：F-09 围栏、F-10 metadata 键、F-11 版本标签、F-12 信封对称、F-13 并发上限、**M-06 图标签**、**M-07 USERPROFILE + timeout 措辞**。

**延期（维持现状）**：OTel/todo/compaction 摘要 → v0.4a；子 agent/路由/评测 → v0.4b；多进程锁/PG/Redis/TUI/MCP/RAG/graph → v1.x。

**砍 / 克制**：不为简历扩面；加一份**「协议改动回写清单」**（改 seq/钩子/事件各要动哪几篇 + spike/src），把回写成本机械化。

---

## 8. 需要作者回答的问题（≤6）

1. **F-01 seq**：确认「预留 seq + 崩溃只产生空洞」方案？（与 02 现有空洞规则自洽，推荐）
2. **F-03 配对**：建议答 **②（非对称不变量）**——保持 started=execute，放宽 spike 反向断言放行带 validation 标记的 completed，07 补即关 span；①连锁改写三处且不解决 deny/expired 非对称。确认？
3. **F-02 + M-01 断连收口**：建议答 **「core 手写 iterator facade（return()/throw() 先 abort 再委托收口）+ 合成 cancelled/run-aborted 走 transformEvent→onEvent 通道」**组合。确认？（普通外层生成器做不到提前 abort，E-03）
4. **F-05 `AgentHooks`**：完整 TS 签名是否赶在 v0.1 步骤 1 之前冻结？
5. **v0.1 退出标准**：是否加「自然终止轮计入 totalSteps」+「断连配对收口」回归（同步 spike/src）？
6. **面试 demo 载体**：T0 真实模型还是录制回放？（推荐双载体）

---

## 9. 最后一句

**这套设计已经过了「能不能成立」的关——架构无根本缺陷、前两轮问题全部收敛、协议层骨架已落地、高风险机制都有可运行证据；现在决定成败的是「能不能在冻结前修掉 seq / abort-facade / 配对断言 / 断连收口这 4 个边界缝隙，并尽快让一个真实 agent 端到端跑通 T0→T2」。对面试而言，最值钱的不是 10 篇文档，而是「我拒绝了什么 + 我怎么验收 + 我修过哪些自己造的协议 bug」——本轮连同作者复核，已经替你找到了 4 个。**

---

## 附录：demo 运行方式

```bash
cd D:/code/personal/kern/demo
bun run run-all.ts        # 5/5 ok
```

- demo 04 经相对路径 `../spikes` 驱动 kern spike；其余自包含，零第三方依赖。
- demo 02 在 Windows 实证；进程树 kill 走 `taskkill /T /F`；v2 已补 pre-aborted 短路（M-04）与 USERPROFILE（M-07）。
- demo 是验证脚本，**不是 core 实现**；验证通过后其断言应迁入 kern 回归测试。
