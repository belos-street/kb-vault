# Agent 全栈 50 天作战手册

> 目标岗位：AI 创业公司的技术负责人 / 高级全栈（Agent 方向），Leader 线与 IC 线双投
> 状态：已离职，全职脱产，每天 8 小时
> 主线：项目驱动 + 面试导向（项目是面试素材，能讲 > 做完）
> 周期：2026-12-07 ~ 2027-01-25（50 天 = 7 周 + 1 天机动）
> 本文是索引，先读这里再按需跳转。

---

## 1. 文档地图

| 文档 | 解决什么问题 | 什么时候读 |
|---|---|---|
| [01-overview](./01-overview.md) | 计划假设、能力模型、时间账、执行机制、红线、交付清单 | 第一周读一次，改计划时回看 |
| [02-project](./02-project.md) | 主项目 Lumen 的定位、架构、数据模型、六条验收、简历条目 | W1 开始前读一次 |
| [03-agent-engineering](./03-agent-engineering.md) | 工具契约、循环控制、记忆、中间件、HITL、图编排、多 Agent、MCP | W1 / W3 / W4 |
| [04-rag-retrieval](./04-rag-retrieval.md) | 切分、Embedding、ANN、混合召回、Rerank、评估、Agentic RAG | W2 整周 |
| [05-backend-infra](./05-backend-infra.md) | 中间件三档、部署运维、Go / Rust / Python 边界 | W3 / W4，每日点补 |
| [06-frontend-streaming](./06-frontend-streaming.md) | 流式渲染、React 18 与 Vue3 的坑、断线重连与幂等 | W4 点补 |
| [07-security](./07-security.md) | 安全平台侧边界、污点图、注入防护、权限矩阵 | W5 |
| [08-algorithms](./08-algorithms.md) | 30 道 Hot 100 清单、8 道工程手撕、模式识别表 | 每天上午第一段 |
| [09-interview](./09-interview.md) | 定位与 Leader 八问、讲述脚本、八股分组、系统设计、双版本简历、GitHub 门面 | W6 / W7 |
| [10-playbook](./10-playbook.md) | 50 天逐日卡片：目标 / 输入 / 动作 / 产出 / 验收 | 每天只看当天 |
| [11-qa](./11-qa.md) | 关键决策的答疑记录，避免翻烧饼 | 改计划前看 |

---

## 2. 怎么用这套文档

1. **每天**：只看 [10-playbook](./10-playbook.md) 里当天那张卡片，别翻其它。
2. **每周日**：跑当周验收清单，再按需回到对应方向文档补漏。
3. **改计划前**：先看 [11-qa](./11-qa.md)，很多问题已经讨论过，别重复推翻。
4. **技术方向文档**是弹药库，不是教程正文——正文在 `src/artificial-intelligence/agent` 下，这里只放「要练到什么程度、要能答什么、在项目哪里落地」。

---

## 3. 学习方向与权重

| 方向 | 面试权重 | 文档 | 主要周次 | 达标线 |
|---|---:|---|---|---|
| 端到端交付与技术判断 | 25% | [02](./02-project.md) / [09](./09-interview.md) | W1–W7 | 能讲 30 分钟且被追问不崩 |
| Agent 工程 | 22% | [03](./03-agent-engineering.md) | W1 / W3 / W4 | 能说清循环、状态、中断恢复的取舍 |
| RAG 实战 | 16% | [04](./04-rag-retrieval.md) | W2 / W5 | 每个环节能给出自己的数字 |
| 工程体系与团队协作 | 13% | [09](./09-interview.md) | W6 | 基建四件事能讲成机制与结果，Leader 八问有素材 |
| 后端与运维 | 12% | [05](./05-backend-infra.md) | W3 / W4 | 每个中间件能讲一个坑 |
| 安全与合规 | 8% | [07](./07-security.md) | W5 | 能画污点图，且守住平台侧边界 |
| 成本与延迟 | 4% | [02](./02-project.md) / [05](./05-backend-infra.md) | W4 / W5 | 单次请求成本能算 |
| 算法与手撕 | 门槛项 | [08](./08-algorithms.md) | 每日 | 30 题 + 8 手撕能白板写 |
| 前端流式与原理 | 门槛项 | [06](./06-frontend-streaming.md) | W4 | 能答流式三坑 + 讲清 Fiber、Vue3 响应式与虚拟 DOM |
| 语言侧 | 加分项 | [05](./05-backend-infra.md) | W6 | Go / Rust 各能答四个问题 |

---

## 4. 五十天时间线

| 周 | 日期 | 主题 | 一句话目标 | 产出 |
|---|---|---|---|---|
| W0 | 12/01–12/06 | 准备 | 资产、账号、环境、简历初稿、JD 样本 | 立项一页纸 |
| W1 | 12/07–12/13 | 闭环 | 能对话、能调工具、能落库、一条命令起得来 | 项目 v0 |
| W2 | 12/14–12/20 | 检索 | 把召回率做成可解释的数字 | 检索 + 评估集 |
| W3 | 12/21–12/27 | 编排 | 从手写循环升级成图，补齐记忆与隔离 | 图 + HITL + 配额 |
| W4 | 12/28–01/03 | 上线 | 协议化、可观测、能回滚 | 公网地址 |
| W5 | 01/04–01/10 | 打磨 | 效果、可靠性、安全，敢交付 | v1.0 + 污点图 |
| W6 | 01/11–01/17 | 差异化 | 自研 runtime + 文章 + 简历 + 门面 | 开源仓库 + 文章 |
| W7 | 01/18–01/24 | 冲刺 | 把 49 天产出转成面试分数 | 八股 + 设计稿 |
| — | 01/25 | 机动 | 真实面试 / 补漏 / 休息 | — |

---

## 5. 进度看板

每周日打勾，不达标先看 [01-overview](./01-overview.md) 的红灯规则再决定砍什么。

- [ ] W1 闭环：能对话、能调工具、能落库、Compose 一键起
- [ ] W2 检索：三组对比数据 + 30 条评估集
- [ ] W3 编排：图 + 中断恢复 + 租户隔离
- [ ] W4 上线：公网可访问 + trace 可查 + 成本可算
- [ ] W5 打磨：v1.0 冻结 + 污点图 + CI 绿
- [ ] W6 差异化：agent-kernel 可跑 + 两篇文章 + 简历 v2
- [ ] W7 冲刺：120 题 + 3 份设计稿 + 两场模拟面
- [ ] D50 机动：交付清单全绿

---

## 6. 最终交付清单

- [ ] 主项目公网地址 + 演示账号
- [ ] 主项目仓库：六条验收 + 架构图 + 3 分钟 demo
- [ ] 评估报告：30 条评估集 + 三组对比数据
- [ ] 检索调优记录（一页纸）
- [ ] 污点图 + 拦截策略表 + 15 条注入测试
- [ ] agent-kernel 开源仓库：可克隆可跑
- [ ] 两篇深度文章
- [ ] 简历 v2 + 一页纸项目说明
- [ ] 30 分钟与 5 分钟两版讲述脚本
- [ ] 120 道八股错题本 + 3 份系统设计稿
- [ ] GitHub Profile README + 四个置顶仓库
- [ ] Go / Rust 各能答四个基础问题

---

## 7. 相关资产

仓库内可直接复用的教材与素材：

- 课程大纲与讲义：[full-stack/readme.md](../../artificial-intelligence/agent/full-stack/readme.md)
- 检索算法深度：[rag-algorithms/README.md](../../artificial-intelligence/agent/rag-algorithms/README.md)
- 自研 runtime 设计：[agent-kernel/readme.md](../../artificial-intelligence/agent/agent-kernel/readme.md)
- 旧版 11 阶段大纲：[agent-fullstack/readme.md](../../artificial-intelligence/agent/agent-fullstack/readme.md)
- Go 笔记：[go/outline.md](../../programming-languages/go/outline.md)
- Rust 笔记：[rust/outline.md](../../programming-languages/rust/outline.md)

> 讲义 `full-stack/docs` 是独立构建的 SPA，站点里不收录，路径只在仓库内有效。
