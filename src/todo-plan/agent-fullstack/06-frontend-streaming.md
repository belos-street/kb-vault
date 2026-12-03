# 06 · 前端与流式

> 门槛项，8h。**Vue3 / React 18 原理不用系统补，但要能讲清设计动机与代价**——你是前端 Leader 出身，这是存量优势；AI 创业公司的面试官多是后端或算法背景，会问「流式怎么接、状态怎么管、性能怎么优化」，偶尔顺手问一句「Fiber 是啥」。

---

## 1. 只补三块

| 主题 | 时长 | 会被问到的点 |
|---|---:|---|
| 流式渲染与状态 | 2h | 增量拼接不整段重渲染；只重渲染最后一条；AbortController 取消 |
| React 18 与 Fiber | 3h | Fiber 是什么、两个阶段、可中断的意义、并发特性对流式的影响 |
| Vue3 响应式与虚拟 DOM | 3h | Proxy 依赖收集、微任务调度、ref 与 reactive、diff 与编译期优化 |

**例外**：目标 JD 明确写 Vue 技术栈，再加 1 天。

---

## 2. 流式的三个真问题

面试问「流式前端怎么做」，平庸的回答是「用 useChat」；有区分度的回答是下面三个。

### 2.1 增量渲染与取消

- 消息列表用稳定 id 做 key；只把「正在生成的那条」放进独立状态单元
- 历史消息 memo，props 不变就不重渲染
- 长列表用虚拟滚动，但**正在生成的消息不要虚拟化**
- 取消要 `AbortController.abort()` 真的掐断请求——只清 UI 不清请求，服务端还在计费

### 2.2 断线重连与幂等

流断了以后不能简单重发，否则会产生重复消息。做法：

- 客户端带 `messageId`，服务端按 id 去重
- 重连时带 `lastEventId`，服务端从断点续推
- UI 上区分「生成中 / 已中断 / 已失败」三态

### 2.3 多段事件

工具调用会产生「先出文本、再出工具卡片、再回到文本」的多段结构。用事件类型区分（text / tool_call / tool_result / citation），按到达顺序 append，不要假设只有一种增量。

---

## 3. React Fiber 与 Vue3 原理

不用手写，但要能讲到「为什么这样设计、代价是什么」。面试官不指望你实现，只指望你不背概念。

### 3.1 React Fiber

**一句话**：把递归的渲染工作拆成可中断、可恢复、可分优先级的工作单元。

| 要讲清的点 | 内容 | 面试价值 |
|---|---|---|
| 为什么需要 | React 15 的栈调和是同步递归，一旦开始不能中断，长任务阻塞主线程导致掉帧 | 说明你懂历史动机 |
| 工作单元 | 每个 Fiber 节点保存组件类型、props / state、副作用标记，以及 child / sibling / return 三个指针，构成可遍历的链表树 | 说明 Fiber 不是「更快的 diff」 |
| 双缓冲 | current 树与 workInProgress 树通过 alternate 互指，渲染在 WIP 上进行，commit 时切换 root.current | 说明渲染为什么可以丢弃 |
| 两阶段 | render 阶段可中断、可重放、必须纯；commit 阶段同步不可中断，做 DOM 变更与 effect | 最高频追问点 |
| 优先级 | Lane 模型 + 时间切片，按优先级切片让出主线程 | 说明并发渲染怎么落地 |

**Hooks 存在哪**：每个 Fiber 节点上有 `memoizedState` 链表，hook 按调用顺序占位——这就是「不能在条件语句里写 hook」的根本原因，不是约定俗成。

**和流式的关系（这段必须会讲）**：

- token 高频到达，每来一段就 `setState`，会触发整棵树的 diff
- 并发渲染下中间渲染可能被合并或丢弃，观感上表现为「跳字」
- automatic batching 会把同一 tick 的多次更新合并，这对 SSE 反而是好事
- 正确做法：把「正在生成的消息」隔离成独立状态单元 + `useTransition` / `useDeferredValue` 降级非紧急更新 + 历史消息 memo

**追问与陷阱**

| 追问 | 答法 |
|---|---|
| Fiber 一定比 15 快吗 | 不一定，调度本身有开销，首次渲染可能更慢；收益是可中断与优先级 |
| render 阶段为什么必须纯 | 可能被丢弃或重放，副作用会重复执行 |
| StrictMode 为什么双调用 | 开发态故意重复 render 与 effect，暴露不纯的副作用 |
| key 为什么不能用 index | 复用错位导致组件状态串位，与 Fiber 的复用策略直接相关 |
| React 18 的并发特性有哪些 | `useTransition`、`useDeferredValue`、Suspense、自动批处理、可中断渲染 |

### 3.2 Vue3 响应式

**一句话**：Proxy 拦截读写，读时收集依赖、写时触发更新，再用微任务把同一轮更新合并。

| 要讲清的点 | 内容 |
|---|---|
| 依赖收集 | `targetMap: WeakMap<target, Map<key, Dep>>`，Dep 里存 effect；get 时 track，set 时 trigger |
| effect | 被包装的函数，执行时把自己设为 activeEffect，读到的属性就被记成依赖 |
| 调度 | trigger 不立刻执行，推入微任务队列，同一 tick 内多次修改只跑一次 |
| computed | 懒执行 + dirty 标记，依赖变了只标脏，下次访问才重算 |
| ref vs reactive | reactive 用 Proxy 代理对象；ref 用 getter / setter 包一层 value（对象再转 reactive），因为 Proxy 代理不了原始值 |

**组件更新**：每个组件有一个 render effect，数据变化触发组件级重渲染；patch 时靠编译期产物（Block tree、dynamicChildren、PatchFlag）把 diff 范围缩到动态节点。

**和流式的关系**：

- 微任务批处理天然把高频 token 合并到一帧，观感比逐次提交更平滑
- 但深层 mutate 大对象会产生大量依赖收集，流式列表应整体替换数组而不是 `push`
- `nextTick` 之后才能拿到 DOM，滚动到底、引用高亮都依赖它

**追问与陷阱**

| 追问 | 答法 |
|---|---|
| Vue3 比 Vue2 快在哪 | Proxy 能监听新增 / 删除 / 数组索引；惰性代理减少初始化开销；编译期优化缩小 diff 范围 |
| Proxy 的局限 | 代理不了原始值（所以有 ref）、不支持 IE、特殊场景需要 `shallowRef` |
| 为什么解构 reactive 会丢响应式 | 解构拿到的是值快照，脱离了 Proxy 的 get 拦截 |
| 3.4 之后有什么变化 | 依赖收集改成双向链表 + 版本计数，收益在内存与性能，原理不变 |

### 3.3 虚拟 DOM 与 diff

**一句话**：用 JS 对象描述 UI，更新时先算出「最小改动集」，再批量落到真实 DOM。

| 要讲清的点 | 内容 |
|---|---|
| 为什么需要 | 跨平台（runtime-core 与 runtime-dom 分离）、批量更新、让「状态 → UI」变成可预测的计算 |
| vnode 是什么 | 普通对象，含 `type`、`props`、`children`、`key`、`patchFlag`、`shapeFlag` |
| 同层比较 | 只 diff 同一层，不跨层移动；`key` 决定节点能否复用 |
| patchKeyedChildren | 先处理首尾相同的前缀与后缀，中间乱序段求最长递增子序列，按结果做最小移动 |
| 编译期优化 | 静态提升、PatchFlag 标记动态属性、Block tree 收集动态子节点，运行时直接跳过静态子树 |

**为什么 key 不能用 index**：列表头部插入时所有 index 后移，diff 会把「复用」判成「替换」，导致组件状态错位与 DOM 重建。

**追问与陷阱**

| 追问 | 答法 |
|---|---|
| 虚拟 DOM 一定比原生快吗 | 不一定。它的价值是可维护性、批量更新、跨平台；单点极致性能手写 DOM 可能更快 |
| 为什么 Svelte 不需要虚拟 DOM | 编译期直接生成 DOM 操作，没有运行时 diff；代价是表达能力与生态 |
| Vue3 的 diff 比 Vue2 快在哪 | Vue2 双端对比全量遍历；Vue3 靠 PatchFlag 只比对动态节点，静态部分跳过 |
| 最长递增子序列用在哪 | 在乱序子节点里找出「无需移动」的最长子序列，把 DOM 移动次数降到最少 |

### 3.4 两者的本质差异

| 维度 | React | Vue3 |
|---|---|---|
| 更新触发 | 手动 `setState`，靠调度与优先级控制 | 自动依赖收集，改数据即触发 |
| 中断能力 | 有（render 可中断） | 无（靠微任务批处理） |
| diff 范围 | 运行时全量 diff，靠 `memo` 手动收窄 | 编译期标好动态节点，运行时只 diff 这部分 |
| 优化手段 | `memo`、`useMemo`、依赖数组 | 编译期标记、`shallowRef`、精确依赖 |
| 心智负担 | 要管依赖数组与重渲染范围 | 要管解构与深层对象 |

**一句话答法**：React 把「什么时候渲染」交给调度器，Vue3 把「哪里变了」交给响应式系统；前者代价是手动优化，后者代价是隐式依赖。

### 3.5 流式场景的具体坑

| 框架 | 坑 | 现象 | 处理 |
|---|---|---|---|
| React | StrictMode 双跑 effect | 一进页面就发两次请求 | 用 ref 标记或放到事件里触发 |
| React | 自动 batching | 多个增量合并，观感一卡一卡 | 控制更新粒度，必要时 `flushSync` |
| React | 并发渲染中断 | 长任务时流式文字停顿 | `useTransition` 把非紧急渲染降级 |
| Vue3 | `ref` vs `reactive` | 深层对象更新不触发视图 | 流式列表用 `ref` 包数组，整体替换 |
| Vue3 | `watch` flush 时机 | 拿到的是上一条消息 | 明确 `flush: 'post'` 或改用 computed |
| Vue3 | `v-for` key | 增量更新时错位 | 用消息 id，不要用 index |

---

## 4. 两句能直接背的话

**流式**：

> 流式场景下前端真正的难点不是渲染，是「断线重连后的消息幂等」和「部分消息的增量更新」——我在项目里用 messageId 去重加事件类型分流解决。

**原理**：

> React 把「什么时候渲染」交给调度器，Vue3 把「哪里变了」交给响应式系统；前者代价是手动优化，后者代价是隐式依赖。

---

## 5. 自检清单

- [ ] 能说清「只重渲染最后一条」怎么实现
- [ ] 能解释 StrictMode 双跑为什么会导致重复请求
- [ ] 能说出取消请求时服务端也要停止计费
- [ ] 能设计一套断线重连的消息幂等方案
- [ ] 能在 3 分钟内讲清 Fiber 要解决什么问题、两个阶段各做什么
- [ ] 能画出 Vue3 依赖收集的数据结构（target → key → dep）
- [ ] 能说清 Vue3 里 key、PatchFlag、Block tree 分别在省什么
- [ ] 能回答「虚拟 DOM 一定比原生快吗」
- [ ] 能说出 React 与 Vue3 更新机制的差异与各自代价
- [ ] 能说清 Vue3 里 `ref` 与 `reactive` 在流式场景的取舍
- [ ] 能在 3 分钟内讲完一次流式链路的排障

---

## 6. 参考资料

- 讲义阶段八（流式交互层）：[full-stack/readme.md](../../artificial-intelligence/agent/full-stack/readme.md)
- 主项目接口约定：[02-project](./02-project.md) §6
