import type { Block } from '../data/types.ts'

export const lesson62: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**索引与过滤的调优**。6.1 把数据搬进向量库，查询能跑通；这一篇回答「为什么同样的数据，别人 P95 是 30ms，你是 300ms，召回还更低」。接口不动，动的是建索引时的参数、查询时的参数，以及过滤条件放在哪一层执行。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: 'ANN 索引是一笔三角交易',
    text: '召回率、延迟、内存，三者最多同时满足两个。HNSW 用内存换延迟与召回，IVF 用聚类换内存与构建速度，PQ 用量化再换一次内存。调参不是找「最优值」，而是先定预算，再在预算内找召回最高的组合。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-05 && bun run demo`，21 个 PASS；本篇重点看第 4–6 条',
      '`index-tuning` 实验台能打开：拖动 k 与选择率，切换「下推 / 后置」',
      '示例只有 36 块，本篇的索引参数用容量估算与实验台讲；可复现断言只覆盖 metric、维度与过滤',
      '时间预算：正文约 42 分钟，实验与 4 道练习约 48 分钟'
    ]
  },
  { kind: 'h2', text: '先认识四类索引' },
  {
    kind: 'table',
    head: ['索引', '怎么找近邻', '内存', '构建', '适合'],
    rows: [
      ['FLAT', '全量暴力比较', '原始向量', '无', '小数据、召回基线'],
      [
        'HNSW',
        '多层图，逐层贪心',
        '向量 + 图',
        '较慢',
        '低延迟、高召回、内存充足'
      ],
      [
        'IVF_FLAT',
        '先聚类，再扫 nprobe 个桶',
        '向量 + 聚类中心',
        '快',
        '中大规格、可接受略低召回'
      ],
      [
        'IVF_PQ',
        '聚类 + 乘积量化压缩',
        '大幅降低',
        '中等',
        '内存敏感、可接受精度损失'
      ],
      ['DiskANN', '图 + 磁盘', '内存小、磁盘大', '慢', '超大规模、冷热分层']
    ]
  },
  {
    kind: 'p',
    text: '这张表只用来选型。工程上最常见的路径是：先用 FLAT 建一条召回基线，再换 HNSW 调到接近基线，最后才考虑 IVF / PQ。没有基线就调参，等于不知道自己在损失什么。'
  },
  { kind: 'h2', text: 'HNSW：三个参数，两个阶段' },
  {
    kind: 'table',
    head: ['参数', '阶段', '作用', '常见起点', '调大之后'],
    rows: [
      [
        '`M`',
        '建索引',
        '每个节点的邻居数',
        '16–32',
        '召回更高、内存更大、构建更慢'
      ],
      [
        '`efConstruction`',
        '建索引',
        '建图时的候选队列长度',
        '64–200',
        '图质量更好、构建更慢'
      ],
      [
        '`ef` / `efSearch`',
        '查询',
        '搜索时的候选队列长度',
        '64–128',
        '召回更高、延迟更高'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: 'ef 必须大于 k',
    text: '`ef` 是搜索时保留的候选数，最终还要截到 k。`ef = k` 时几乎没有重排空间，召回会明显下降；常见起点是 `ef = 2k ~ 4k`，再按评估集调。把 `ef` 调小换延迟，必须先量召回掉了多少。'
  },
  {
    kind: 'code',
    title: 'Milvus：建索引与查询参数',
    lang: 'ts',
    code: String.raw`await client.createIndex({
  collection_name: 'kb_chunks',
  field_name: 'embedding',
  index_type: 'HNSW',
  metric_type: 'COSINE',
  params: { M: 16, efConstruction: 200 }
})

const result = await client.search({
  collection_name: 'kb_chunks',
  data: [queryVector],
  anns_field: 'embedding',
  filter: 'tenant_id == "acme" and status == "published"',
  limit: 5,
  output_fields: ['doc_id', 'content', 'version'],
  search_params: {
    metric_type: 'COSINE',
    params: { ef: 64 }
  }
})`,
    caption:
      '`M` 与 `efConstruction` 在建索引时定死，改要重建；`ef` 每次查询可调。`metric_type` 建索引与查询必须一致。'
  },
  {
    kind: 'p',
    text: '调参顺序固定：先把 `M` 定在 16 或 32，再把 `efConstruction` 拉到 200 左右建立一份好图，最后只调查询侧 `ef`。反过来先调 `ef`，会因为图本身质量差而看不到收益。'
  },
  { kind: 'h2', text: 'IVF：用聚类换内存' },
  {
    kind: 'table',
    head: ['参数', '阶段', '作用', '经验值'],
    rows: [
      [
        '`nlist`',
        '建索引',
        '把向量分成多少个簇',
        '`4 × sqrt(N)`，再按内存微调'
      ],
      ['`nprobe`', '查询', '查几个簇', '`nlist` 的 1%–10%'],
      ['`m`（PQ）', '建索引', '每个子向量切成几段', '维度能被 m 整除；8–32'],
      ['`nbits`（PQ）', '建索引', '每段用几位编码', '8（默认）']
    ]
  },
  {
    kind: 'math',
    latex: String.raw`\begin{aligned}
\operatorname{recall@}k &= \frac{\left|G \cap \operatorname{top}_k\right|}{\left|G\right|} \\
\text{scan} &\approx \frac{\text{nprobe}}{\text{nlist}}
\end{aligned}`,
    caption:
      '`G` 是标注的相关块集合。扫描比例只是候选规模的下界式估算：过滤条件会把有效候选再缩小，召回也随之变化。'
  },
  {
    kind: 'example',
    title: '手算一次：200 万块、nlist=4096、nprobe=32',
    problem:
      '语料 200 万块，`nlist = 4096`，查询时 `nprobe = 32`。问一次查询大约扫多少向量，占全库多少。',
    steps: [
      '每个簇平均 `2,000,000 / 4,096 ≈ 488` 条。',
      '`nprobe = 32` 时扫 `32 × 488 ≈ 15,616` 条。',
      '占全库 `15,616 / 2,000,000 ≈ 0.78%`。'
    ],
    answer:
      '扫描不到 1% 的向量，延迟会显著下降；代价是答案若落在未访问的簇里就召回不到。`nprobe` 从 32 调到 64，扫描翻倍，召回通常只涨一点——这就是要画召回-延迟曲线的原因。'
  },
  { kind: 'h2', text: '过滤下推：三种做法，只有一种能拿满 k' },
  {
    kind: 'table',
    head: ['做法', '过程', '返回条数', '风险'],
    rows: [
      [
        '取回后置过滤',
        'ANN 取全局 top-k → 再按租户/角色筛',
        '可能少于 k',
        '选择率低时大量缺位'
      ],
      [
        '先过滤再暴力搜',
        '筛出全部候选 → 逐条算相似度',
        '拿满 k',
        '候选多时延迟爆炸'
      ],
      [
        '过滤下推 + ANN',
        '标量索引 / 分区键先定位候选 → 在候选内 ANN',
        '通常拿满 k',
        '需要引擎支持，参数要重调'
      ]
    ]
  },
  {
    kind: 'p',
    text: '项目 05 的 `VectorFilter` 就是为第三种做法准备的：`tenantId`、`statuses`、`roles`、`docType` 全部作为查询条件传给 store。第 4 条断言把两种做法并排跑了一次：globex 租户在 acme 的全局 top-2 里一条都没有，后置过滤只能返回 0 条，下推能返回 2 条。'
  },
  { kind: 'demo', id: 'index-tuning' },
  {
    kind: 'p',
    text: '把选择率拖到 5%、k 拖到 10：后置过滤期望只回 0.5 条，缺 9.5 条；切到下推，返回拿满 10 条，但候选规模变成 10 万。结论不是「下推一定更好」，而是**低选择率必须让过滤先发生**，否则 top-k 根本代表不了答案。'
  },
  {
    kind: 'code',
    title: 'Milvus：表达式过滤与分区键',
    lang: 'ts',
    code: String.raw`// 建表时把租户声明为分区键，物理上按租户隔离
const schema = {
  fields: [
    {
      name: 'chunk_id',
      data_type: DataType.VarChar,
      max_length: 128,
      is_primary_key: true
    },
    {
      name: 'tenant_id',
      data_type: DataType.VarChar,
      max_length: 64,
      is_partition_key: true
    },
    { name: 'status', data_type: DataType.VarChar, max_length: 32 },
    {
      name: 'roles',
      data_type: DataType.Array,
      element_type: DataType.VarChar,
      max_capacity: 8,
      max_length: 32
    },
    { name: 'embedding', data_type: DataType.FloatVector, dim: 1536 }
  ]
}

// 查询时用 partition key 过滤，Milvus 会自动裁剪分区
await client.search({
  collection_name: 'kb_chunks',
  data: [queryVector],
  anns_field: 'embedding',
  filter:
    'tenant_id == "acme" and status == "published" and ARRAY_CONTAINS(roles, "agent")',
  limit: 5,
  search_params: { metric_type: 'COSINE', params: { ef: 96 } }
})`,
    caption:
      '`DataType` 从 Milvus SDK 引入；`VarChar` 必须给 `max_length`，`Array` 必须给 `max_capacity`，否则建 collection 会报 schema 校验错误。声明 `is_partition_key` 后，数据按租户自动分区，查询带 `tenant_id` 条件即可裁掉无关分区。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '过滤之后要重调参数',
    text: '同一个 `ef`，在无过滤与强过滤下召回不同：候选变少，图搜索更容易走偏。上线前用带过滤的评估集重跑 `ef` 曲线，不要复用无过滤的调参结果。'
  },
  { kind: 'h2', text: 'Milvus 最小架构：只记职责' },
  {
    kind: 'diagram',
    title: 'Milvus 最小架构：流处理与批处理分开',
    caption:
      '写入先落 WAL，由 Streaming Node 承接 growing 段与实时查询；封段后 DataNode 建索引落对象存储，QueryNode 只查 sealed 段。排障先看 WAL 与段状态，再看 QueryNode 内存。',
    width: 920,
    height: 360,
    groups: [
      { label: '接入层', x: 12, y: 24, w: 190, h: 300, tone: 'accent' },
      { label: '计算与存储', x: 210, y: 24, w: 698, h: 300, tone: 'blue' }
    ],
    nodes: [
      {
        id: 'sdk',
        label: 'SDK / 客户端',
        sub: 'search / insert',
        x: 34,
        y: 60,
        w: 150,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'proxy',
        label: 'Proxy',
        sub: '鉴权 / 路由 / 汇总',
        x: 230,
        y: 60,
        w: 160,
        h: 54,
        tone: 'blue'
      },
      {
        id: 'streaming',
        label: 'Streaming Node',
        sub: 'growing + 实时查询',
        x: 430,
        y: 60,
        w: 180,
        h: 54,
        tone: 'violet'
      },
      {
        id: 'query',
        label: 'QueryNode',
        sub: 'sealed ANN',
        x: 640,
        y: 60,
        w: 160,
        h: 54,
        tone: 'violet'
      },
      {
        id: 'wal',
        label: 'WAL',
        sub: 'Kafka / Pulsar / Woodpecker',
        x: 230,
        y: 210,
        w: 160,
        h: 54,
        mono: true,
        tone: 'amber'
      },
      {
        id: 'data',
        label: 'DataNode',
        sub: '封段后建索引',
        x: 430,
        y: 210,
        w: 180,
        h: 54,
        tone: 'violet'
      },
      {
        id: 'object',
        label: '对象存储',
        sub: '段文件 / 索引',
        x: 650,
        y: 210,
        w: 170,
        h: 54,
        tone: 'muted'
      },
      {
        id: 'coord',
        label: 'Coordinator',
        sub: '元数据 / 调度',
        x: 815,
        y: 135,
        w: 85,
        h: 54,
        tone: 'amber'
      }
    ],
    edges: [
      { from: 'sdk', to: 'proxy' },
      { from: 'proxy', to: 'streaming', label: '写入 / 实时' },
      { from: 'streaming', to: 'wal', label: '落日志' },
      { from: 'streaming', to: 'query', label: 'sealed 查询' },
      { from: 'streaming', to: 'data', label: '封段' },
      { from: 'data', to: 'object', label: '建索引' },
      { from: 'object', to: 'query', dashed: true, label: 'load' },
      { from: 'coord', to: 'streaming', dashed: true },
      { from: 'coord', to: 'query', dashed: true },
      { from: 'coord', to: 'data', dashed: true }
    ]
  },
  {
    kind: 'p',
    text: '这套架构的细节外链官方文档，工程上只需要记三件事：**写入先落 WAL，由 Streaming Node 承接 growing 段**；**封段后 DataNode 建索引并落对象存储**；**QueryNode 只查 sealed 段**。所以「刚写进去搜不到」通常不是向量算错了，而是段还没 flush / load。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '本地起 Milvus 是三件套',
    text: 'Milvus 依赖 etcd（元数据）与对象存储（MinIO / S3），本地用官方 compose 一次起三个服务；本篇不重复贴 YAML，命令以官方文档为准。只想要单容器时，回到 6.1 的 pgvector / Qdrant，别为了「试试看」先起一套集群。'
  },
  { kind: 'h2', text: 'segment 模型：为什么刚写入的数据搜不到' },
  {
    kind: 'table',
    head: ['状态', '含义', '对查询的影响'],
    rows: [
      ['Growing', '内存中的增量段', '可查，但不稳定；频繁小批写入会拖慢'],
      ['Sealed', '已封段，等待 flush', '可查，之后会落对象存储'],
      ['Flushed', '已持久化', '需要 load 到 QueryNode 才能查'],
      ['Compaction', '小段合并（过程）', '减少段数量，提升查询效率']
    ]
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '批量写、按版本删',
    text: '高频小批写入会产生大量 growing segment，查询要扫的段变多。入库按批提交（6.6），更新用「写新版本 + 删旧版本」，不要原地改向量。`consistency_level` 按业务选：检索类用 `Bounded` 换延迟，对账类用 `Strong`。'
  },
  { kind: 'h2', text: '容量估算：先把内存算清' },
  {
    kind: 'math',
    latex: String.raw`\text{raw} = N \times d \times 4\ \text{B} \qquad
\text{graph} \approx \text{raw} \times (0.2 \sim 0.5)`,
    caption:
      '`N` 是向量数，`d` 是维度，4 是 float32 字节数。HNSW 的图结构按 `M` 与层数另算，经验上再加 20%–50%。'
  },
  {
    kind: 'example',
    title: '手算一次：100 万块、1536 维',
    problem:
      '100 万块、1536 维、float32、HNSW，估算内存量级；如果换 PQ 压缩到 1/8，能省多少。',
    steps: [
      '原始向量：`1,000,000 × 1536 × 4 B ≈ 6.1 GB`。',
      'HNSW 图：按 30% 估，再加 `≈ 1.8 GB`，合计约 `8 GB`。',
      'PQ 压到 1/8：向量部分约 `0.77 GB`，加上图与元数据约 `2.5 GB` 量级。'
    ],
    answer:
      '100 万块就需要 8 GB 量级的内存，这就是为什么「先估内存再选索引」。PQ 能把内存打下来，但召回会掉，必须用评估集换参数。'
  },
  {
    kind: 'table',
    head: ['症状', '先查什么', '常见修复'],
    rows: [
      ['召回低', '`ef` 是否小于 2k、过滤后是否重调', '调大 `ef`、按租户分区'],
      [
        '延迟高',
        '`ef` / `nprobe` / growing 段数量',
        '降 `ef`、批量写入、compact'
      ],
      ['内存涨', '是否 HNSW + 原始 float32', '换 IVF_PQ、降维、分片'],
      [
        '刚写入搜不到',
        '段状态与 consistency',
        '等待 flush / load，或换一致性级别'
      ],
      ['过滤后结果少', '是否后置过滤', '下推过滤或改分区键']
    ]
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 4 条 PASS：globex 下推返回 2 条，后置过滤 0 条',
      '第 5 条 PASS：cosine 与归一化 dot 排序一致；维度不符抛错',
      '第 6 条 PASS：查询里出现未声明字段（`tenant`）直接抛 `UnknownFilterError`',
      '能解释 `ef` 为什么必须大于 k，以及 `nprobe / nlist` 与扫描比例的关系',
      '能算出 100 万块 × 1536 维的原始向量内存，并给出 HNSW 的增量估算'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走三组参数（HNSW / IVF / PQ）的调优顺序、一张过滤三做法的对照表、一套 Milvus 最小架构与容量估算。下一篇 6.3 把 ES 接进来：向量负责语义，BM25 负责精确词，用 RRF 把两路名次合起来。'
  },
  {
    kind: 'exercise',
    title: '6.2 练习：把索引调稳',
    items: [
      {
        id: 's6-2-e1',
        level: '基础',
        question:
          '在 `index-tuning` 实验台里把 k 固定为 5，选择率从 50% 拖到 5%，记录后置过滤的期望返回条数。',
        hint: '返回条数约等于 `k × 选择率`，不是「至少 k 条」。',
        answer:
          '50% 时 2.5 条，10% 时 0.5 条，5% 时 0.25 条；选择率越低，缺位越严重。',
        solution:
          '这就是为什么后置过滤不适合低选择率；下推的代价是候选规模变大，需要靠分区与标量索引压住。'
      },
      {
        id: 's6-2-e2',
        level: '改造',
        question:
          '项目 05 没有 Milvus / `ef`。改成纸面推算：同一批 query 下把 `ef` 从 64 降到 16，召回与延迟各怎么变；如果要在真实 Milvus 上验证，最小步骤是什么。',
        hint: '`ef` 小于 2k 时先看召回掉了多少；真实验证需要 Milvus 三件套。',
        answer:
          '延迟下降，召回明显下降；过滤选择率越低，下降越明显。真实验证起 Milvus 后建 HNSW 索引，改 `search_params.ef` 重跑同一评估集。',
        solution:
          '项目 05 的断言只覆盖内存实现，不要为了练习在内存库里伪造 `ef`；要么纸面推，要么在 Milvus playground / 本地 compose 上跑。'
      },
      {
        id: 's6-2-e3',
        level: '排障',
        question:
          'Milvus 刚 upsert 的文档立刻搜索搜不到，等几秒又出现。列出三种原因与验证方法。',
        hint: '从段状态、一致性级别、索引构建三个方向查。',
        answer:
          'growing segment 未 flush / consistency 为 Bounded / 新段索引未建完。',
        solution:
          '查 `get_load_state` 与段状态；把一致性调到 Strong 复现；确认索引任务完成。生产上不要依赖「写完立刻可查」，用版本号或队列确认。'
      },
      {
        id: 's6-2-e4',
        level: '设计',
        question:
          '1000 万块、1536 维、按 200 个租户过滤、P95 预算 50ms，给出索引与部署方案。',
        hint: '先算内存，再决定 HNSW / IVF_PQ，最后考虑分片与分区键。',
        answer:
          '按租户分片或分区键；HNSW 内存不够则 IVF_PQ；每租户独立 collection 或 partition，配合副本数换 QPS。',
        solution:
          '1000 万 × 1536 × 4B ≈ 61 GB 原始向量，HNSW 约 80 GB；单机放不下就分片。过滤必须下推，否则租户越小召回越差。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'HNSW 参数怎么调？',
        '先定 `M`（16/32），再拉 `efConstruction`（约 200）建好图，最后只调查询侧 `ef`，用带过滤的评估集选满足召回的最小值。'
      ],
      [
        '`ef` 和 k 是什么关系？',
        '`ef` 是搜索候选队列，最终截到 k；`ef` 必须大于 k，常用 `2k–4k`，否则没有重排空间。'
      ],
      [
        '为什么过滤要下推？',
        '后置过滤会让返回少于 k；下推先在候选集内搜，才能稳定拿满 k，代价是低选择率下延迟与召回要重调。'
      ],
      [
        'IVF 的 nlist / nprobe 怎么定？',
        '`nlist ≈ 4 × sqrt(N)`，`nprobe` 取 `nlist` 的 1%–10%；按召回-延迟曲线选，不要照抄。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：HNSW 为什么比 IVF 召回高？',
    text: 'HNSW 在多层图上贪心搜索，长边先跨区域、短边再精修，访问的节点更接近目标；IVF 只扫少数簇，答案落在未访问簇里就丢了。代价是 HNSW 内存更大、构建更慢，删除与更新也更贵。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'Milvus Index Explained',
        href: 'https://milvus.io/docs/index-explained.md',
        note: 'HNSW / IVF / PQ 的参数与适用场景'
      },
      {
        label: 'Milvus Search',
        href: 'https://milvus.io/docs/search.md',
        note: 'search 参数、过滤表达式与一致性'
      },
      {
        label: 'Milvus Partition Key',
        href: 'https://milvus.io/docs/use-partition-key.md',
        note: '多租户分区键与隔离'
      },
      {
        label: 'pgvector：Filtering',
        href: 'https://github.com/pgvector/pgvector#filtering',
        note: '过滤与索引扫描的取舍（6.1 的延伸）'
      }
    ]
  }
]
