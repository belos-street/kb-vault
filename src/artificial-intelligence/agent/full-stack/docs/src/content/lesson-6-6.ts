import type { Block } from '../data/types.ts'

export const lesson66: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**入库流水线**。前面五篇都在优化「怎么查」，这一篇回到入口：文档从 PDF / Word / Excel 进来，怎么变成可检索的块，怎么保证重复入库不产生重复数据，怎么在失败时不丢文档。`Retriever` 与 `VectorStore` 都不动，新增的是一条从解析到写库的异步链路。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '入库是一次性成本，但会反复发生',
    text: '很多人把入库当脚本：跑一次、写进库、结束。真实业务里文档每周都在改，模型每年都在换，权限随时在调。入库必须是一条可重跑、可幂等、可观测的流水线，而不是一段一次性脚本。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-05 && bun run demo`，21 个 PASS；本篇重点看第 15–17 条',
      '`chunk-lab` 实验台能打开：拖 chunk 大小与 overlap，观察块数与边界',
      '示例为了断言稳定把块预算压到 70 字符；生产按 token 预算 300–500，思路一致',
      '时间预算：正文约 42 分钟，实验与 4 道练习约 48 分钟'
    ]
  },
  { kind: 'h2', text: '解析：先统一成 Markdown' },
  {
    kind: 'table',
    head: ['格式', '常用库', '主要坑', '处理建议'],
    rows: [
      [
        'PDF',
        '`unpdf` / `pdf-parse`',
        '扫描件无文本层、双栏错序、页眉页脚',
        '先判文本层，空则走 OCR；按栏切'
      ],
      [
        'Word',
        '`mammoth`',
        '样式丢失、批注混入正文',
        '转 Markdown / HTML，再清洗'
      ],
      [
        'Excel',
        '`xlsx` / `exceljs`',
        '合并单元格、公式、多 sheet',
        '按 sheet 转 Markdown 表格，保留表头'
      ],
      ['PPT', '`officeparser`', '文本框顺序、备注页', '按页切块，备注单独标注'],
      [
        'HTML',
        '`readability` + `turndown`',
        '导航与广告混入',
        '先抽正文，再转 Markdown'
      ]
    ]
  },
  {
    kind: 'p',
    text: '解析的目标不是「拿到一段字符串」，而是「拿到保留结构的 Markdown」：标题层级、列表、表格、代码块都要保留。因为下一步的切分器就是按这些结构切的，结构丢了，切分只能按字数硬切。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '解析质量决定检索上限',
    text: '页眉页脚重复、表格错行、双栏串行，这些噪声会在每个块里出现，直接污染 BM25 与向量。切分器与 rerank 都修不了脏文本；解析阶段就要清洗，并保留「第几页 / 第几节」这类定位信息。'
  },
  { kind: 'h2', text: '切分：结构优先，长度为辅' },
  {
    kind: 'table',
    head: ['切分器', '切法', '适合', '注意'],
    rows: [
      [
        '`MarkdownTextSplitter`',
        '按标题 / 段落 / 列表切',
        '已解析成 Markdown 的政策文档',
        '标题要跟着块走，别让块失去上下文'
      ],
      [
        '`RecursiveCharacterTextSplitter`',
        '按分隔符优先级递归切',
        '纯文本、混合格式兜底',
        '分隔符顺序决定边界质量'
      ],
      [
        '`TokenTextSplitter`',
        '按 token 数切',
        '需要严格 token 预算时',
        '要指定 encodingName，成本更高'
      ]
    ]
  },
  {
    kind: 'code',
    title: '中文切分：分隔符顺序就是语义优先级',
    lang: 'ts',
    code: String.raw`import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 80,
  separators: ['\n\n', '\n', '。', '；', '，', ' ', '']
})

const chunks = await splitter.splitText(markdown)`,
    caption:
      'JS 版默认按字符长度计 `chunkSize`；中文一个字符约 0.6–1 个 token，所以 500 字符大致落在 300–500 token。要严格按 token 切，换 `TokenTextSplitter` 并指定编码。'
  },
  {
    kind: 'p',
    text: '`chunkOverlap` 建议 10%–20%：太小会切断跨句语义，太大会让索引膨胀、召回重复。示例工程用「重叠 1 句」而不是重叠字符，边界更自然，也更容易断言。'
  },
  {
    kind: 'math',
    latex: String.raw`\text{块数} \approx \left\lceil \frac{L - o}{s - o} \right\rceil`,
    caption:
      '`L` 是文档长度，`s` 是块大小，`o` 是重叠长度。它只是估算：真实块数还受标题、段落与句子边界影响。'
  },
  {
    kind: 'example',
    title: '手算一次：10 万字符的文档切多少块',
    problem:
      '一份 10 万字符的政策文档，`chunkSize=500`、`chunkOverlap=80`，估算块数；如果 overlap 改成 150 呢。',
    steps: [
      '有效步长 `500 - 80 = 420`，块数约 `100,000 / 420 ≈ 238`。',
      'overlap 改成 150，步长 `350`，块数约 `100,000 / 350 ≈ 286`。',
      '块数增加约 20%，索引与 embedding 成本同比例上升。'
    ],
    answer:
      'overlap 不是越大越好；跨句语义靠「按句子切」解决，不靠堆重叠。先用 10%–20% 做基线，再按召回归因调。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '小块召回，大块生成',
    text: '常见做法是 parent-child：用 200–300 token 的子块建索引，命中后回填它所属的父块（800–1200 token）给模型。召回精度与上下文完整性兼得；实现上给每个子块带 `parentId`，检索后按 `parentId` 去重回填。'
  },
  { kind: 'h2', text: 'token 计量：别用字符数当预算' },
  {
    kind: 'list',
    items: [
      '**Embedding 上限**远大于块大小（常见 8192），真正的约束是成本与语义纯度，不是模型上限。',
      '**生成上下文**按 token 计费，块越大，拼进上下文的成本越高；用 token 预算而不是字符预算。',
      '**中英混排**时字符与 token 的比例差异很大，必须用实际 tokenizer 量一次。',
      '**评估口径**要统一：入库按 token 统计，报表才可比。'
    ]
  },
  {
    kind: 'code',
    title: 'TokenTextSplitter：按编码切',
    lang: 'ts',
    code: String.raw`import { TokenTextSplitter } from '@langchain/textsplitters'

const splitter = new TokenTextSplitter({
  encodingName: 'cl100k_base',
  chunkSize: 400,
  chunkOverlap: 60
})

const chunks = await splitter.splitText(markdown)`,
    caption:
      '`encodingName` 要与模型 tokenizer 对齐；换模型时重新量一次。示例工程的 `estimateTokens` 只是近似值，用来展示预算，不用于计费。'
  },
  { kind: 'h2', text: '异步入库：job 表 + worker' },
  {
    kind: 'p',
    text: '解析与 embedding 都是慢操作，不能放在上传请求里同步做。最小实现是一张 PostgreSQL job 表加一个 worker：接口只负责落 job，worker 负责解析、切分、embed、写库，失败可重试。9.5 再把它换成 MQ + 对象存储，接口不变。'
  },
  {
    kind: 'code',
    title: 'index_jobs：幂等键与可重试状态',
    lang: 'sql',
    code: String.raw`CREATE TABLE index_jobs (
  id           bigserial PRIMARY KEY,
  tenant_id    text NOT NULL,
  doc_id       text NOT NULL,
  version      int  NOT NULL,
  content_hash text NOT NULL,
  status       text NOT NULL DEFAULT 'queued',
  attempts     int  NOT NULL DEFAULT 0,
  next_run_at  timestamptz NOT NULL DEFAULT now(),
  error        text,
  UNIQUE (tenant_id, content_hash)
);

CREATE INDEX index_jobs_claim
  ON index_jobs (tenant_id, status, next_run_at);`,
    caption:
      '幂等键是 `(tenant_id, content_hash)`，不是全局 `content_hash`：两个租户上传相同内容必须各自入库。`next_run_at` 承担退避，不需要额外调度器。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '死信会挡住重投',
    text: "整表唯一约束会把死信 job 也当成「已存在」，同一租户的同一内容修好后再提交会被约束挡住。要么把唯一索引改成部分索引（`UNIQUE (tenant_id, content_hash) WHERE status <> 'dead'`），要么重投前先重置死信记录；示例工程的 `enqueue` 选择跳过 dead 状态，就是这个原因。"
  },
  {
    kind: 'code',
    title: 'worker：抢占一条 job',
    lang: 'sql',
    code: String.raw`UPDATE index_jobs
SET status = 'running', attempts = attempts + 1
WHERE id = (
  SELECT id FROM index_jobs
  WHERE status = 'queued' AND next_run_at <= now()
  ORDER BY next_run_at
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
RETURNING *;`,
    caption:
      '`FOR UPDATE SKIP LOCKED` 让多个 worker 不会抢到同一条 job；`attempts` 在抢占时自增，失败后按指数退避写回 `next_run_at`。'
  },
  {
    kind: 'code',
    title: 'src/ingest.ts：先写新版本，再下线旧版本',
    lang: 'ts',
    code: String.raw`async execute(job, doc) {
  job.status = 'running'
  while (job.attempts < maxAttempts) {
    job.attempts += 1
    try {
      const chunks = splitDocument(doc, this.options.split)
      await this.store.upsert(embedChunks(chunks))
      this.store.removeOtherVersions(doc.id, doc.version)
      job.status = 'done'
      return
    } catch (error) {
      job.error = String(error)
      if (job.attempts >= maxAttempts) {
        job.status = 'dead'
        return
      }
      job.status = 'queued'
    }
  }
}`,
    caption:
      '顺序不能反：先写新块，成功后再删旧版本；中途失败最多留下两份，不会出现「查不到」的空窗。第 17 条断言验证一次失败后重试成功、永久失败进死信。'
  },
  {
    kind: 'diagram',
    title: '入库流水线：解析 → 切分 → embed → upsert → 下线旧版本',
    caption:
      '左侧是 job 表，负责排队、重试与幂等；右侧是数据处理。任何一步失败都只改 job 状态，不影响已上线的旧版本。',
    width: 920,
    height: 320,
    nodes: [
      {
        id: 'upload',
        label: '上传 / 变更',
        sub: '只落 job',
        x: 20,
        y: 120,
        w: 130,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'job',
        label: 'index_jobs',
        sub: 'queued / running',
        x: 190,
        y: 120,
        w: 150,
        h: 54,
        mono: true,
        tone: 'violet'
      },
      {
        id: 'parse',
        label: '解析',
        sub: 'PDF → Markdown',
        x: 380,
        y: 60,
        w: 140,
        h: 54,
        tone: 'blue'
      },
      {
        id: 'split',
        label: '切分',
        sub: '结构优先',
        x: 560,
        y: 60,
        w: 140,
        h: 54,
        tone: 'blue'
      },
      {
        id: 'embed',
        label: '批量 embed',
        sub: '8–16 条一批',
        x: 740,
        y: 60,
        w: 150,
        h: 54,
        tone: 'amber'
      },
      {
        id: 'upsert',
        label: 'upsert + 下线旧版本',
        sub: '按 chunkId',
        x: 380,
        y: 200,
        w: 220,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'dead',
        label: '死信',
        sub: 'attempts 用尽',
        x: 190,
        y: 220,
        w: 130,
        h: 48,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'upload', to: 'job' },
      { from: 'job', to: 'parse' },
      { from: 'parse', to: 'split' },
      { from: 'split', to: 'embed' },
      { from: 'embed', to: 'upsert' },
      { from: 'job', to: 'dead', dashed: true, label: '重试耗尽' },
      { from: 'upsert', to: 'job', dashed: true, label: 'done' }
    ]
  },
  { kind: 'h2', text: '更新、删除与模型升级' },
  {
    kind: 'table',
    head: ['场景', '处理方式', '幂等要点'],
    rows: [
      [
        '正文修改',
        '版本 +1，重切重嵌，写新版本后删旧版本',
        '`(tenant_id, content_hash)` 跳过未变内容'
      ],
      [
        '元数据变更（权限 / 状态）',
        '只更新 payload / 标量列，不重嵌',
        '按 `doc_id` 批量更新'
      ],
      [
        '文档删除',
        '先标记 `archived`，再按 `doc_id` 删块',
        '删除前确认无版本引用'
      ],
      [
        'Embedding 模型升级',
        '新 collection 重建，双写切换',
        'chunkId 或 collection 带模型版本'
      ],
      [
        '解析器升级',
        '全量重跑，按租户 + 内容哈希无法识别',
        '加 `parser_version` 进幂等键'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '模型升级必须重建',
    text: '不同 Embedding 模型的向量空间不可比；混写会让相似度失真。做法是新 collection 全量重建，评估通过后切读流量，再删旧 collection。不要在同一个 collection 里混两种模型的向量。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '为什么现在不用 MQ',
    text: '阶段六的目标是「一条命令跑通」：PostgreSQL job 表 + worker 已经覆盖排队、重试、幂等与死信，运维成本最低。到 9.5 再换 RabbitMQ / BullMQ 与 S3，`IndexJob` 接口不变。'
  },
  { kind: 'demo', id: 'chunk-lab' },
  {
    kind: 'p',
    text: '在实验台里把 chunk 大小从 240 拖到 40、overlap 从 0 拖到 80：块数上升、边界变碎、重叠重复变多。回到 `project-05`，同一份文档切两次的块数与 token 估算必须完全一致——这是第 15 条断言。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 15 条 PASS：同一文档两次切分都是 2 块，token 估算一致，没有块以逗号结尾',
      '第 16 条 PASS：同一租户内同一内容重复提交 `skipped=true`，块数不变',
      '第 17 条 PASS：第一次 embed 失败后重试成功（2 次），永久失败进死信（3 次）',
      '能算出 10 万字符文档在 500 / 80 参数下的块数，并解释 overlap 的代价',
      '能说出「先写新版本、再删旧版本」的原因'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走三条切分器选型、一份中文分隔符配置、一张 `index_jobs` DDL 与一段 `SKIP LOCKED` 抢占 SQL，以及「租户 + 内容哈希幂等 + 版本下线」的入库纪律。下一篇 6.7 收口：文档谁能看、什么时候能看、版本怎么退，以及项目 05 的 30 分钟验收。'
  },
  {
    kind: 'exercise',
    title: '6.6 练习：把入库做稳',
    items: [
      {
        id: 's6-6-e1',
        level: '基础',
        question:
          '把示例的 `maxChars` 从 70 改成 120，跑 demo，记录 `chunks` 与第 15 条断言的变化。',
        hint: '块变大，块数变少；断言里的 `<= 110` 要同步改成新预算。',
        answer:
          '`chunks` 从 36 降到 20：多数文档被压成 1 块；第 15 条仍要求切分可复现，但块长上限要跟着改。',
        solution:
          '块预算不是越小越好：太小丢上下文，太大会稀释相似度。先按 300–500 token 定基线，再用评估集调。'
      },
      {
        id: 's6-6-e2',
        level: '改造',
        question:
          '给 `IndexPipeline` 加指数退避：失败后 `next_run_at` 按 `2^attempts` 秒推迟。',
        hint: '把 `next_run_at` 写进 job，`run` 只处理到期的 job。',
        answer:
          '失败时设置 `job.nextRunAt = Date.now() + 1000 * 2 ** attempts`，worker 跳过未到期 job。',
        solution:
          '退避要加抖动，避免一批 job 在同一秒重试；`attempts` 到上限后进死信并告警。'
      },
      {
        id: 's6-6-e3',
        level: '排障',
        question:
          '同一篇文档被重复入库三次，检索出现三条重复结果。列出三种原因与修复。',
        hint: '从 chunkId、幂等键、版本下线三个方向查。',
        answer:
          'chunkId 随机生成 / 缺少 `(tenant_id, content_hash)` 唯一约束 / 新版本写入后没删旧版本。',
        solution:
          '先按 `doc_id + version` 清重复，再补唯一约束与稳定 chunkId；删除旧版本放在写入成功之后。'
      },
      {
        id: 's6-6-e4',
        level: '设计',
        question:
          '设计一条支持 PDF / Word / Excel 的入库流水线：解析、切分、计量、重试、模型升级各怎么处理。',
        hint: '按「阶段 / 失败怎么办 / 幂等键」三列写。',
        answer:
          '解析失败进死信并留原文件；按结构切分并记录页码；token 用 tokenizer 计量；重试带退避；模型升级新建 collection 双写切换。',
        solution:
          '幂等键要包含 `parser_version` 与 `embedding_version`，否则升级后旧内容会被误判为「已入库」。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        '文档更新怎么保证一致性？',
        '租户 + 内容哈希做幂等、版本号写新块、成功后删旧版本；删除先下线再清块，模型升级整库重建。'
      ],
      [
        '异步入库怎么防重复？',
        '`(tenant_id, content_hash)` 唯一约束 + 稳定 chunkId + upsert；同一租户的同一内容重复提交直接跳过。'
      ],
      [
        '切分器怎么选？',
        '有结构用 `MarkdownTextSplitter`，纯文本用 `RecursiveCharacterTextSplitter`，严格 token 预算用 `TokenTextSplitter`。'
      ],
      [
        '为什么要 parent-child？',
        '小块召回更准，大块生成更完整；命中子块后按 `parentId` 回填父块，兼顾精度与上下文。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：入库失败会丢文档吗？',
    text: '不会，只要 job 先落库再处理。失败只改 job 状态，旧版本仍在线上；重试成功后原子切换。真正会丢的是「解析成功但没记录版本」的脚本式入库——没有 job 表就没有可追溯的失败点。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangChain Text Splitters',
        href: 'https://docs.langchain.com/oss/javascript/integrations/splitters',
        note: '三种切分器与参数'
      },
      {
        label: 'PostgreSQL SKIP LOCKED',
        href: 'https://www.postgresql.org/docs/current/sql-select.html',
        note: 'FOR UPDATE SKIP LOCKED 的语义'
      },
      {
        label: 'unpdf',
        href: 'https://github.com/unjs/unpdf',
        note: 'PDF 文本提取'
      },
      {
        label: 'mammoth',
        href: 'https://github.com/mwilliamson/mammoth.js',
        note: 'Word 转 HTML / Markdown'
      }
    ]
  }
]
