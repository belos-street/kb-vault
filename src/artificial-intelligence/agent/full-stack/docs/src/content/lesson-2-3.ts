import type { Block } from '../data/types.ts'

export const lesson23: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**工具与输出契约**。上一章的 Agent 已经能循环调用工具，但工具还只是「一个函数 + 一段描述」。这一篇把工具入参、权限上下文和最终输出都收进同一套 Zod 契约，让模型调用变得可校验、可拒绝、可解析。'
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '为什么工具和输出放在一篇',
    text: '它们不是两个主题，而是同一套 Zod 契约的两端：工具入参是「模型 → 运行时」的契约，`responseFormat` 是「模型 → 业务」的契约。中间夹着的 Runtime Context，决定谁能调用。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '`cd docs/examples/2-3-tool-contract && bun install` 已执行',
      '`bun run demo` 用假模型输出 5 个 PASS（机制示例）；02 项目用真实模型验收',
      '示例依赖 `langchain@1.6.x` / `@langchain/core@1.x` / `zod@4`'
    ]
  },
  { kind: 'h2', text: '工具契约的三层' },
  {
    kind: 'table',
    head: ['层', '回答什么问题', '失败时发生什么'],
    rows: [
      [
        '入参 Schema',
        '模型传的参数对不对？',
        '运行时拒绝，把错误回填给模型重试'
      ],
      [
        '权限上下文',
        '这个用户 / 租户能不能调？',
        '业务函数不执行，返回 permission_denied'
      ],
      [
        '输出 Schema',
        '最终结果能不能被下游消费？',
        '解析失败可重试，或降级到人工 / 原始文本'
      ]
    ]
  },
  {
    kind: 'p',
    text: '只写第一层，工具会被模型用错；只写第二层，业务代码仍要猜参数；只写第三层，输出好看了，但越权调用已经发生。三层一起，才叫「契约」。'
  },
  {
    kind: 'diagram',
    title: '工具与输出契约：三道门',
    caption:
      '模型只提议调用；真正的执行要过入参 Schema 与权限两道门。工具结果回填后，最终输出再过一道 Schema，才算可被下游消费。',
    width: 920,
    height: 380,
    nodes: [
      {
        id: 'model',
        label: '模型',
        sub: '决定调用与参数',
        x: 20,
        y: 60,
        w: 150,
        h: 56,
        tone: 'blue'
      },
      {
        id: 'runtime',
        label: '运行时校验',
        sub: '入参 Zod + 权限上下文',
        x: 250,
        y: 52,
        w: 220,
        h: 72,
        tone: 'accent'
      },
      {
        id: 'tool',
        label: '工具函数',
        sub: 'run(args)',
        x: 520,
        y: 60,
        w: 170,
        h: 56
      },
      {
        id: 'output',
        label: '输出 Schema',
        sub: 'responseFormat + Zod',
        x: 250,
        y: 280,
        w: 220,
        h: 60,
        tone: 'violet'
      },
      {
        id: 'biz',
        label: '下游业务',
        sub: '类型安全',
        x: 540,
        y: 288,
        w: 170,
        h: 52,
        tone: 'accent'
      }
    ],
    edges: [
      { from: 'model', to: 'runtime', label: 'tool_calls' },
      { from: 'runtime', to: 'tool', label: '通过校验' },
      {
        from: 'tool',
        to: 'model',
        label: 'tool 消息',
        dashed: true,
        bend: -110
      },
      { from: 'model', to: 'output', label: '最终输出' },
      { from: 'output', to: 'biz', label: '可解析结果' }
    ]
  },
  { kind: 'h2', text: '入参 Schema：让模型和运行时用同一套类型' },
  {
    kind: 'code',
    title: 'tools.ts：tool() + Zod',
    lang: 'ts',
    code: String.raw`import { tool } from 'langchain'
import { z } from 'zod'

export const getOrderTool = tool(
  async ({ orderId }) => ({
    orderId,
    status: '已发货',
    carrier: '顺丰',
    eta: '明天 18:00 前'
  }),
  {
    name: 'getOrder',
    description: '查询订单状态。仅当用户明确询问订单时调用。',
    schema: z.object({
      orderId: z.string().regex(/^ORD-\d{4}$/).describe('订单号，例如 ORD-1024')
    })
  }
)

export const refundTool = tool(
  async ({ orderId, reason }, runtime) => {
    const role = runtime.context?.role
    if (role !== 'admin') {
      // 抛可识别错误；默认会被转成 error ToolMessage 回给模型
      throw new Error('permission_denied: refund 需要 admin 角色')
    }
    return { ok: true, orderId, reason, refundCny: 199 }
  },
  {
    name: 'refund',
    description: '提交退款申请。仅当用户明确要求退款时调用。',
    schema: z.object({
      orderId: z.string().regex(/^ORD-\d{4}$/),
      reason: z.enum(['damaged', 'late', 'other'])
    })
  }
)`,
    caption:
      '`description` 是给模型看的 API 文档；Zod Schema 是给运行时看的校验器；权限拒绝抛可识别错误，是回填还是终止由错误策略决定（默认回填，见下文）。'
  },
  {
    kind: 'p',
    text: '`tool()` 把三件事绑在一起：函数实现、给模型看的描述、运行时校验。模型只看到 `name`、`description` 和参数结构；运行时拿到参数后先过 Zod，再执行函数。任何一边缺失，都会出现「模型以为能调、运行时说不行」的错位。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: 'description 不是注释，是工具选择的主要依据',
    text: '写清三件事：什么时候用、什么时候不要用、参数长什么样。比如「查询订单」不如「查询指定订单的当前状态；用户问发货、物流、退款进度时调用；不要用于历史订单报表」。'
  },
  { kind: 'h2', text: '权限上下文：工具不是裸函数' },
  {
    kind: 'code',
    title: 'Runtime Context：把身份带进工具',
    lang: 'ts',
    code: String.raw`const context = {
  userId: 'u_1024',
  role: 'agent' as 'agent' | 'admin',
  tenantId: 't_acme'
}

const result = await agent.invoke(
  { messages: [{ role: 'user', content: '帮我把 ORD-1024 退掉' }] },
  { context }
)`,
    caption:
      '`runtime.context` 是工具读取身份的入口；重点是「身份随调用进入工具」，而不是把身份塞进全局变量。'
  },
  {
    kind: 'p',
    text: '权限校验必须放在工具实现或运行时中间件里，不能只写在 system prompt 里。Prompt 可以被注入绕过，运行时校验不会。工具内部的 `role !== "admin"` 是最后一道门。'
  },
  { kind: 'demo', id: 'tool-contract' },
  { kind: 'h2', text: '工具执行边界：危险工具的默认约束' },
  {
    kind: 'p',
    text: '入参合法、身份也够，不代表可以随便执行。`exec` / `bash` / 文件读写这类工具会把模型输出变成真实副作用：一条 `rm -rf` 或一个死循环就能拖垮进程。默认规则是「最小权限 + 有界执行」，而且必须落在代码里——Prompt 只能降低概率，约束是确定性的。'
  },
  {
    kind: 'table',
    head: ['约束', '默认值', '不加会怎样'],
    rows: [
      ['超时', '10s，超时杀进程', '死循环占满 CPU，整轮请求挂死'],
      [
        '输出上限',
        'stdout / stderr 各 8 KB，超限即失败',
        '日志刷爆上下文，token 直接失控'
      ],
      [
        '工作目录',
        '固定子进程 `cwd`，仅作相对路径基准',
        '相对路径随启动目录漂移；它不提供只读或路径隔离'
      ],
      ['命令白名单', '只放登记过的命令，参数限长', '被注入后执行任意命令'],
      ['非交互执行', '`shell: false`，参数数组传入', '字符串拼接导致命令注入']
    ]
  },
  {
    kind: 'code',
    title: 'exec.ts：给 exec 工具加最小约束',
    lang: 'ts',
    code: String.raw`import { execFile } from 'node:child_process'
import { tool } from 'langchain'
import { z } from 'zod'

const ALLOWED = ['ls', 'cat', 'grep'] as const
const TIMEOUT_MS = 10_000
const MAX_OUTPUT = 8 * 1024

export const execTool = tool(
  async ({ command, args }) =>
    await new Promise((resolve, reject) => {
      execFile(
        command,
        args,
        {
          cwd: '/workspace',
          timeout: TIMEOUT_MS,
          maxBuffer: MAX_OUTPUT,
          shell: false
        },
        (error, stdout, stderr) => {
          if (error) reject(error)
          else resolve({ stdout, stderr })
        }
      )
    }),
  {
    name: 'exec',
    description:
      '在固定工作目录执行白名单命令。仅在用户明确要求查看文件时调用；这是进程级约束，不提供只读或路径隔离。',
    schema: z.object({
      command: z.enum(ALLOWED),
      args: z.array(z.string()).max(5)
    })
  }
)`,
    caption:
      '`ALLOWED` 是唯一白名单来源；`tool()` 在调用函数前会先过 Zod，非法命令不会进入 `execFile`。`cwd` 只设置子进程工作目录，不限制 `cat /etc/passwd` 或 `../../`；`maxBuffer` 超限会直接杀进程，是 fail closed 而不是截断。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '进程级约束不是沙箱',
    text: '超时、命令白名单、参数个数只防「误用」，防不住「越权」：`args` 里的绝对路径和 `../` 没有被约束，工具仍跑在宿主进程里，能读环境变量、能访问网络。要真正限制路径，必须做路径归一化 + 根目录校验（拒绝 `..`、绝对路径与符号链接逃逸），或直接换沙箱；真正的隔离见 11.4。2.3 先把「这不是安全边界」写清楚。'
  },
  { kind: 'h2', text: '工具错误与重试：四类错误，四种处理' },
  {
    kind: 'table',
    head: ['错误类型', '例子', '处理方式', '是否重试'],
    rows: [
      [
        '入参校验失败',
        'orderId 格式不对',
        '把 Zod 错误回填给模型，让它修正一次',
        '一次'
      ],
      [
        '权限拒绝',
        'agent 调用 refund',
        '抛 permission_denied；默认回填 error ToolMessage，或配置为向上冒泡',
        '默认可能重试，需配重试上限'
      ],
      ['瞬时故障', '超时 / 429', '指数退避，最多 2 次', '有限次'],
      [
        '业务错误',
        '订单不存在',
        '返回结构化错误，由 Agent 决定是否转人工',
        '看策略'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '先定语义：回填给模型，还是终止本轮',
    text: 'LangChain 的 ToolNode 默认会把工具异常转成 `status: "error"` 的 ToolMessage 回给模型，模型可能据此重试。因此「抛错就终止本轮」只在显式改成向上冒泡时成立。'
  },
  {
    kind: 'list',
    items: [
      '**默认回填**：模型能看到 `permission_denied` 并修正；必须配重试上限（如 `toolCallLimitMiddleware`）或中间件拦截，否则会反复调用。',
      '**fail closed**：用 `toolErrorMiddleware({ onError: () => undefined })` 或自定义 `wrapToolCall` 让异常向上冒泡，本轮终止，由上层返回 403 / 转人工。',
      '**不要混用**：抛错终止就不会有 ToolMessage；转成 ToolMessage 就不会终止。'
    ]
  },
  {
    kind: 'code',
    title: 'fail closed：让工具异常向上冒泡',
    lang: 'ts',
    code: String.raw`import { createAgent, toolErrorMiddleware } from 'langchain'

// 沿用 tools.ts 的 getOrderTool / refundTool 与下文 agent.ts 的 CustomerContext
const agent = createAgent({
  model: 'openai:gpt-4o-mini',
  tools: [getOrderTool, refundTool],
  contextSchema: CustomerContext,
  // onError 不返回内容，异常继续向上冒泡
  middleware: [toolErrorMiddleware({ onError: () => undefined })]
})`,
    caption:
      '以 langchain 1.6.x 为例：不写 middleware 时，异常会被转成 error ToolMessage 回给模型；加上这层才是 fail closed。完整中间件用法见 2.5。'
  },
  {
    kind: 'p',
    text: '重试只对「模型能修正的入参错误」和「瞬时故障」有意义。权限拒绝、参数越界、业务规则不满足，重试不会变好，只会多烧 token。'
  },
  { kind: 'h2', text: '输出 Schema：把「可解析」变成契约' },
  {
    kind: 'code',
    title: 'agent.ts：responseFormat + Zod',
    lang: 'ts',
    code: String.raw`import { createAgent, toolStrategy } from 'langchain'
import { z } from 'zod'
import { getOrderTool, refundTool } from './tools.ts'

const TicketIntent = z.object({
  intent: z.enum(['refund_status', 'invoice', 'account', 'other']),
  orderId: z.string().regex(/^ORD-\d{4}$/).optional(),
  reply: z.string().min(1).max(120)
})

const CustomerContext = z.object({
  userId: z.string(),
  role: z.enum(['agent', 'admin']),
  tenantId: z.string()
})

const agent = createAgent({
  model: 'openai:gpt-4o-mini',
  tools: [getOrderTool, refundTool],
  contextSchema: CustomerContext,
  responseFormat: toolStrategy(TicketIntent)
})

const result = await agent.invoke(
  { messages: [{ role: 'user', content: '订单 ORD-1024 的退款到哪了？' }] },
  { context: { userId: 'u_1024', role: 'admin', tenantId: 't_acme' } }
)

console.log(result.structuredResponse)`,
    caption:
      '`contextSchema` 声明后，工具里的 `runtime.context` 才有类型与运行时校验；`toolStrategy` 与示例工程同一口径，`structuredResponse` 是最终结构化输出。`gpt-4o-mini` 只是示例，按当期模型清单替换。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '和 1.3 是同一份意图契约',
    text: '1.3 已在 Prompt 层定义 `TicketIntent`（intent + orderId + reply），2.3 用 `toolStrategy(TicketIntent)` 把同一份 Schema 变成 Agent 的输出契约；这里不新增字段，避免同一业务出现两套 Schema。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '为什么统一用 toolStrategy',
    text: '本篇统一用 `toolStrategy(TicketIntent)`：不支持原生 JSON Schema 的模型也能通过工具调用产出结构化结果。直接传 Zod schema 也能工作（官方示例支持），但不同 provider 的原生结构化能力不一致；需要跨 provider 时优先 `toolStrategy`。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: 'contextSchema 不是可选项',
    text: '只传 `{ context }` 而不在 `createAgent` 里声明 `contextSchema`，类型与运行时校验都不完整。官方做法是在 agent 上声明 Schema，工具再通过 `runtime.context` 读取。'
  },
  {
    kind: 'p',
    text: '裸文本不是「错的」，但它把解析责任推给了下游。`responseFormat` 把「可解析」变成模型调用的一部分：解析失败可以重试，而不是让业务代码在字符串里找 JSON。'
  },
  { kind: 'demo', id: 'output-contract' },
  {
    kind: 'note',
    tone: 'tip',
    title: '结构化输出失败的三级处理',
    text: '一级：把 Zod 错误回填给模型，要求按 Schema 重试一次；二级：降级到「原始文本 + 正则兜底」，并记录失败样本；三级：仍然失败就 fail closed，转人工或返回可解释错误。不要无限重试。'
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '项目 02 只保留一个对话入口',
    text: '1.4 的 `/api/chat`、`/api/classify`、`/api/agent` 是教学拆分。到 02 v1，意图由 `responseFormat` 产出，工具循环在 Agent 内执行，继续保留三个入口会让同一份业务出现三套调用方式。'
  },
  {
    kind: 'table',
    head: ['01 入口', '02 v1 去向'],
    rows: [
      ['`/api/chat`', '保留为唯一对话入口，内部走 Agent'],
      ['`/api/classify`', '收进 `responseFormat(TicketIntent)`，不再对外'],
      ['`/api/agent`', '合并进 `/api/chat`，工具循环不再单独暴露']
    ]
  },
  { kind: 'h2', text: '工具太多怎么办' },
  {
    kind: 'p',
    text: '工具一多，模型选错的概率会上升，上下文也会被工具描述撑爆。常见做法不是「把所有工具都塞进去」，而是分组、收窄、检索。'
  },
  {
    kind: 'table',
    head: ['策略', '适用场景', '代价'],
    rows: [
      ['命名空间 / 分组', '工具天然按业务域划分', '模型仍要在组间选'],
      [
        '工具检索（RAG over tools）',
        '几十到上百个工具',
        '多一层检索，可能召回错工具'
      ],
      ['按任务收窄', '当前意图明确', '需要先做意图识别'],
      ['合并工具', '多个工具只是参数不同', '单工具 Schema 变复杂'],
      ['人工兜底', '高风险写操作', '牺牲自动化率']
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '面试追问：工具太多怎么选？',
    text: '先分类，再收窄，最后才检索。回答顺序是：按业务域分组 → 用意图识别只暴露当前组 → 工具超过阈值再做工具检索 → 高风险工具加权限与人工确认。不要一上来就说「用向量检索所有工具」。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'p',
    text: '最小可运行工程在 `docs/examples/2-3-tool-contract`。在 `docs/` 目录下运行 `cd examples/2-3-tool-contract && bun install && bun run demo`，会看到 5 个 PASS：非法入参、agent 拒绝、admin 通过、`tool()` 非法入参回填、`responseFormat` 结构化输出。它用假模型驱动 `createAgent`，不需要真实 LLM。'
  },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 输出 5 个 PASS 与 `all contract checks passed`',
      '非法入参（如 `orderId: "1024"`）被 Zod 拒绝，错误信息能回填给模型',
      '合法入参返回 `{ ok: true, data }`，字段可被下游直接消费',
      '`responseFormat` 经假模型产出结构化结果，并通过同一套 Zod Schema'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走 `tools.ts`、`agent.ts`、`exec.ts` 边界样例、可运行的契约示例工程和一张工具契约表。下一篇 2.4 会把 Thread ID、Checkpointer 与上下文裁剪串成状态生命周期。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '项目 02 落点',
    text: '2.3 在 `02-customer-agent` 里新增 `tools.ts`（getOrder / search_faq / refund），`agent.ts` 加 `contextSchema` 与 `responseFormat`，`server.ts` 只保留 `/api/chat`；`docs/examples/2-3-tool-contract` 是零 Key 的机制示例，不替代项目。'
  },
  {
    kind: 'exercise',
    title: '2.3 练习：把契约收紧',
    items: [
      {
        id: 's2-3-e1',
        level: '基础',
        question:
          '给 `getOrder` 工具加一个可选参数 `includeTimeline`（默认 false），返回物流节点。',
        hint: '用 `z.boolean().default(false)`，别只在函数体里 `?? false`。',
        answer: '`includeTimeline: z.boolean().default(false)`。',
        solution:
          '注意默认值要在 Schema 里表达，不要只在函数体里 `?? false`；否则模型看到的参数结构与运行时不一致。'
      },
      {
        id: 's2-3-e2',
        level: '改造',
        question:
          '把 `refund` 的权限检查从工具内部移到中间件，再跑一次 agent 角色。',
        hint: '先想清楚中间件与工具内部各负责哪一层；拒绝应发生在工具执行前。',
        answer: '结果应仍然是 `permission_denied`，但拒绝发生在工具执行前。',
        solution:
          '中间件适合做统一鉴权与审计；工具内部保留最后一道校验，防止中间件被绕过。'
      },
      {
        id: 's2-3-e3',
        level: '排障',
        question:
          '模型调用 `refund` 时传了 `orderId: "1024"`，Zod 报错。应该改 Schema、改 description，还是改 Prompt？',
        hint: '先区分硬约束与软提示：Schema 负责硬约束，description / prompt 负责少犯错。',
        answer:
          '先改 description 与示例，让模型知道格式；Schema 保持严格；Prompt 只做补充。',
        solution:
          'Schema 是硬约束，不能为了「让模型通过」而放宽；description 里写清 `ORD-1234` 的格式与示例，必要时在 system prompt 里再提醒一次。'
      },
      {
        id: 's2-3-e4',
        level: '设计',
        question: '有 30 个工具，设计一套「分组 + 收窄 + 权限」的方案。',
        hint: '按业务域分组，先写组名，再写每组暴露哪 3~5 个工具，最后标出高风险写操作。',
        answer:
          '按业务域分 4~6 组；意图识别只暴露 1 组；写操作加 admin 与人工确认；超过阈值再做工具检索。',
        solution:
          '示例：订单组（查询 / 退款 / 改地址）、发票组、账号组、知识组。默认只暴露订单组；退款工具要求 admin；高危操作走 HITL；每组工具描述控制在 10 个以内。'
      },
      {
        id: 's2-3-e5',
        level: '设计',
        question:
          '给一个「运行 Python 画图」的工具设计执行边界：列出至少 5 条硬约束，并说明哪些在进程级做、哪些交给沙箱。',
        hint: '先分「进程级」与「环境级」：进程级管超时、输出、参数；环境级管文件、网络、依赖。',
        answer:
          '进程级：超时、输出上限、固定工作目录、非交互执行；环境级：无网络、只读代码目录、独立可写临时目录、资源配额、用完即销毁（容器 / microVM）。',
        solution:
          '画图工具要返回图片产物，所以工作目录可写但必须隔离，产物按白名单路径回收；依赖预装在镜像里，不让模型安装包，也不让执行环境访问内网。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        '工具怎么定义？',
        '函数实现 + 给模型看的 description + 运行时 Zod Schema，三件套缺一不可。'
      ],
      [
        '工具太多怎么办？',
        '先分组，再按意图收窄，超过阈值再做工具检索；高风险工具加权限与人工确认。'
      ],
      [
        '危险工具（exec / 文件读写）怎么限制？',
        '默认最小权限：命令白名单 + 超时 + 输出上限 + 固定只读目录 + `shell: false`；进程级约束管误用，容器 / microVM 管逃逸（11.4）。'
      ],
      [
        '如何保证结构化输出稳定可解析？',
        '用 responseFormat + Zod 把解析变成契约；失败回填错误重试一次，再降级或 fail closed。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：工具调用失败，怎么区分是模型错还是工具错？',
    text: '看 ToolMessage 与 trace：参数校验失败是模型 / description 的问题；工具内部异常是业务代码的问题；权限拒绝是上下文的问题。三类错误不要都归因成「模型不行」。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangChain createAgent 参考',
        href: 'https://reference.langchain.com/javascript/langchain/index/createAgent',
        note: 'createAgent 配置与 responseFormat'
      },
      {
        label: 'LangChain Agents',
        href: 'https://docs.langchain.com/oss/javascript/langchain/agents',
        note: 'Agent 与 structured output 总览'
      },
      {
        label: 'LangChain Tools / Runtime Context',
        href: 'https://docs.langchain.com/oss/javascript/langchain/tools#context',
        note: 'tool() 的 runtime.context 与 contextSchema'
      },
      {
        label: 'LangChain 内置中间件 / Tool Error',
        href: 'https://docs.langchain.com/oss/javascript/langchain/middleware/built-in#tool-error',
        note: 'toolErrorMiddleware 与工具错误回填'
      },
      {
        label: 'LangChain Structured Output',
        href: 'https://docs.langchain.com/oss/javascript/langchain/structured-output',
        note: 'responseFormat 与 provider / tool strategy'
      },
      {
        label: 'LangChain JS Tools',
        href: 'https://docs.langchain.com/oss/javascript/langchain/tools',
        note: 'tool() 与 Zod Schema'
      },
      {
        label: 'Zod',
        href: 'https://zod.dev/',
        note: '运行时校验与类型推导'
      },
      {
        label: 'OpenAI Structured Outputs',
        href: 'https://platform.openai.com/docs/guides/structured-outputs',
        note: '结构化输出与 JSON Schema'
      }
    ]
  }
]
