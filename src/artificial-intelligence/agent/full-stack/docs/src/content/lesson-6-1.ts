import type { Block } from '../data/types.ts'

export const lesson61: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**向量库**。3.1 的 `retrieve.ts` 把 chunk 放在一个数组里，每次查询全量算 cosine；这一篇把数组换成库，补上持久化、集合、ANN 索引、元数据过滤与 upsert。`Retriever.search(query, options)` 的签名一个字都不改，业务代码只换一个工厂函数。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '向量库不是「更快的数组」',
    text: '数组解决「怎么算相似度」，向量库解决「数据放哪、怎么扩、怎么按租户/角色过滤、怎么增量更新」。前者是一段代码，后者是一个有 schema、有索引、有事务边界的服务。把这两件事混在一起，选型就会退化成比 benchmark。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-05 && bun run demo`，21 个 PASS；本篇重点看第 1–3 条',
      '不需要 Docker：示例用内存店与快照店，pgvector / Qdrant 只出现在代码片段里',
      '`index-tuning` 实验台能打开，用来观察「过滤下推」的收益（6.2 展开）',
      '时间预算：正文约 40 分钟，demo 与 4 道练习约 50 分钟'
    ]
  },
  { kind: 'h2', text: '先给选型表，再谈安装' },
  {
    kind: 'p',
    text: '阶段六的第一条纪律是：**不要先起容器**。先看数据量、过滤条件、现有基础设施，再决定用哪个库。下面这张表就是 6.1–6.5 的导航。'
  },
  {
    kind: 'table',
    head: ['约束', '首选', '备选', '什么时候不用'],
    rows: [
      [
        '已有 PostgreSQL、数据量 < 千万',
        'pgvector',
        'Qdrant',
        '亿级向量 / 强过滤'
      ],
      ['独立向量服务、过滤条件多', 'Qdrant', 'Milvus', '已有 PG 且量小'],
      ['亿级 / 分布式 / 多租户', 'Milvus', '—', '小数据、单机'],
      [
        '订单号 / 发票号 / 错误码 / 中文分词',
        'ES / BM25',
        '—',
        '纯语义 FAQ，没有精确词需求'
      ],
      ['多跳关系 / 全局摘要', 'Neo4j', '—', '单跳 FAQ、没有关系数据'],
      ['精度不够', 'cross-encoder rerank', 'LLM rerank', '低延迟 / 低成本优先']
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '三条反模式',
    text: '语料只有几十条却先上 Milvus；没有精确词需求却硬加 ES；没有关系数据却上 GraphRAG。三条都在用运维成本换一个并不存在的规模问题。项目 05 的 20 篇文档，用 pgvector 或 Qdrant 单容器就够。'
  },
  {
    kind: 'p',
    text: '本册的默认分工：**ES 是混合召回的一等公民**（6.3 展开），向量库负责稠密召回（本篇与 6.2），Neo4j 只在多跳关系与全局摘要时进入可选增强（6.5）。三者不是三选一，而是各管一段。'
  },
  { kind: 'h2', text: '向量库比数组多做的五件事' },
  {
    kind: 'table',
    head: ['能力', '数组实现', '向量库', '工程影响'],
    rows: [
      ['持久化', '进程退出即丢', '落盘 / WAL / 副本', '重启后不用重建索引'],
      [
        '集合与 schema',
        'TypeScript 类型',
        'collection / table + 维度约束',
        '写错维度在写入时就报错'
      ],
      [
        'ANN 索引',
        '全量遍历 O(N)',
        'HNSW / IVF / DiskANN',
        '千万级才需要；参数见 6.2'
      ],
      [
        '元数据过滤',
        '取回后 `filter`',
        'payload / 标量列 + 索引',
        '过滤下推，避免 top-k 缺位（6.2）'
      ],
      [
        'upsert 与删除',
        '手写数组操作',
        '按主键覆盖 / 按条件删',
        '文档更新与版本下线靠它'
      ]
    ]
  },
  {
    kind: 'diagram',
    title: '接口不变：换的是 store，不是 retriever',
    caption:
      '上层只认 `VectorStore` 与 `Retriever`；Memory 是基线，pgvector / Qdrant / Milvus 是同一契约的三种实现。ES 走 BM25 那一路（6.3），Neo4j 只做关系扩展（6.5）。',
    width: 920,
    height: 360,
    groups: [
      { label: '调用方', x: 12, y: 24, w: 250, h: 300, tone: 'accent' },
      { label: '存储实现', x: 310, y: 24, w: 596, h: 300, tone: 'blue' }
    ],
    nodes: [
      {
        id: 'service',
        label: '客服知识库',
        sub: 'search(query, options)',
        x: 34,
        y: 60,
        w: 200,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'retriever',
        label: 'Retriever',
        sub: '混合 + rerank',
        x: 34,
        y: 152,
        w: 200,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'store',
        label: 'VectorStore',
        sub: 'upsert / search',
        x: 34,
        y: 244,
        w: 200,
        h: 54,
        mono: true,
        tone: 'violet'
      },
      {
        id: 'memory',
        label: 'Memory',
        sub: '示例基线',
        x: 340,
        y: 78,
        w: 170,
        h: 52,
        tone: 'muted'
      },
      {
        id: 'pg',
        label: 'pgvector',
        sub: 'SQL + HNSW',
        x: 540,
        y: 78,
        w: 170,
        h: 52,
        tone: 'blue'
      },
      {
        id: 'qdrant',
        label: 'Qdrant',
        sub: 'collection + payload',
        x: 740,
        y: 78,
        w: 150,
        h: 52,
        tone: 'blue'
      },
      {
        id: 'milvus',
        label: 'Milvus',
        sub: '亿级 / 分区键',
        x: 340,
        y: 186,
        w: 170,
        h: 52,
        tone: 'blue'
      },
      {
        id: 'es',
        label: 'ES / BM25',
        sub: '精确词召回',
        x: 540,
        y: 186,
        w: 170,
        h: 52,
        tone: 'amber'
      }
    ],
    edges: [
      { from: 'service', to: 'retriever' },
      { from: 'retriever', to: 'store' },
      { from: 'store', to: 'memory', dashed: true },
      { from: 'store', to: 'pg', label: 'SQL' },
      { from: 'store', to: 'qdrant', label: 'HTTP' },
      { from: 'store', to: 'milvus', dashed: true },
      { from: 'retriever', to: 'es', dashed: true, label: '第二路' }
    ]
  },
  { kind: 'h2', text: 'pgvector：一张表 + 一条 SQL' },
  {
    kind: 'p',
    text: '已有 PostgreSQL 时，pgvector 是成本最低的起点：向量就是表里的一列，事务、备份、权限、迁移全部复用。代价是索引与过滤的调优空间比专用库小，量级到亿级再考虑迁移。'
  },
  {
    kind: 'code',
    title: '单容器起步（可选）',
    lang: 'bash',
    code: String.raw`# pgvector：复用 PostgreSQL 生态
docker run -d --name kb-pg -p 5432:5432 \
  -e POSTGRES_PASSWORD=postgres pgvector/pgvector:pg17

# Qdrant：独立向量服务
docker run -d --name kb-qdrant -p 6333:6333 qdrant/qdrant`,
    caption:
      '示例工程不需要容器；接生产时用这两条命令或 compose 起单容器，再按下面的 DDL / collection 建表。镜像 tag 以官方文档为准。'
  },
  {
    kind: 'code',
    title: 'schema.sql：表、HNSW 索引与过滤索引',
    lang: 'sql',
    code: String.raw`CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE kb_chunks (
  chunk_id   text PRIMARY KEY,
  doc_id     text NOT NULL,
  version    int  NOT NULL,
  tenant_id  text NOT NULL,
  doc_type   text NOT NULL,
  status     text NOT NULL,
  roles      text[] NOT NULL,
  content    text NOT NULL,
  embedding  vector(1536) NOT NULL
);

CREATE INDEX kb_chunks_hnsw ON kb_chunks
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

CREATE INDEX kb_chunks_filter ON kb_chunks (tenant_id, status, doc_type);
CREATE INDEX kb_chunks_roles ON kb_chunks USING GIN (roles);`,
    caption:
      '维度写死在 `vector(1536)`：写入维度不符会直接报错。`tenant_id / status / doc_type` 用 B-tree，`roles` 的数组重叠查询用 GIN，否则 `roles &&` 走不了索引。'
  },
  {
    kind: 'code',
    title: 'query.sql：过滤下推 + 余弦距离',
    lang: 'sql',
    code: String.raw`SELECT chunk_id, doc_id, version, content,
       1 - (embedding <=> $1) AS score
FROM kb_chunks
WHERE tenant_id = $2
  AND status = 'published'
  AND roles && $3::text[]
  AND doc_type = $4
ORDER BY embedding <=> $1
LIMIT $5;`,
    caption:
      '`<=>` 是余弦距离，`1 - distance` 才是相似度；`roles &&` 是数组重叠。`doc_type` 固定过滤，不传类型时整行去掉（动态 SQL），不要写成 `($4 IS NULL OR ...)`。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '可选条件不要写成 OR',
    text: '把可选条件写成 `($4 IS NULL OR doc_type = $4)` 会让优化器难以使用 `doc_type` 索引；生产上按参数动态拼 SQL（或拆成两条语句），让「不过滤」和「按类型过滤」各自走最合适的计划。'
  },
  {
    kind: 'code',
    title: 'upsert：按 chunk_id 覆盖',
    lang: 'sql',
    code: String.raw`INSERT INTO kb_chunks (
  chunk_id, doc_id, version, tenant_id, doc_type,
  status, roles, content, embedding
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
ON CONFLICT (chunk_id) DO UPDATE SET
  version   = EXCLUDED.version,
  status    = EXCLUDED.status,
  content   = EXCLUDED.content,
  embedding = EXCLUDED.embedding;`,
    caption:
      '`chunk_id` 必须由内容位置决定（如 `doc@v2#3`），不能每次入库随机生成，否则重试会写出重复行。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '过滤与 ANN 的顺序不是免费的',
    text: '先过滤再 ANN 可能让图索引的候选变少、召回下降；先 ANN 再过滤又会缺位。pgvector 0.8 引入迭代索引扫描来缓解这个问题，1.0 起 HNSW 默认开启；低选择率场景（单租户占比很小）仍应优先用分区表或部分索引，别指望一条 SQL 通吃。'
  },
  { kind: 'h2', text: 'Qdrant：collection 与 payload 索引' },
  {
    kind: 'p',
    text: 'Qdrant 把向量与 payload 分开：向量进 HNSW，过滤字段进 payload 索引。没建 payload 索引时，过滤会退化成扫描；建了之后，过滤才能与向量检索一起下推。'
  },
  {
    kind: 'code',
    title: 'collection + payload index + 查询',
    lang: 'ts',
    code: String.raw`await client.createCollection('kb_chunks', {
  vectors: { size: 1536, distance: 'Cosine' }
})

await client.createPayloadIndex('kb_chunks', {
  field_name: 'tenant_id',
  field_schema: 'keyword'
})
await client.createPayloadIndex('kb_chunks', {
  field_name: 'status',
  field_schema: 'keyword'
})

const result = await client.query('kb_chunks', {
  query: queryVector,
  filter: {
    must: [
      { key: 'tenant_id', match: { value: tenantId } },
      { key: 'status', match: { value: 'published' } }
    ]
  },
  limit: k,
  with_payload: true
})`,
    caption:
      '`distance: Cosine` 建集合时定死，之后不能改；换 metric 要重建集合。payload 索引按实际过滤字段建，不要把所有字段都索引一遍。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: 'Qdrant 的 point id 不是任意字符串',
    text: 'point id 只接受无符号整数或 UUID。`doc@v1#3` 这种 chunkId 不能直接当 id，要么用确定性 UUID（如 UUID v5 对 chunkId 做哈希），要么单独维护一张 id 映射表。这个坑在迁移时最容易踩：本地测试用字符串 id 能跑，换版本就报 400。'
  },
  {
    kind: 'table',
    head: ['概念', 'pgvector', 'Qdrant', 'Milvus'],
    rows: [
      ['集合', '一张表', 'collection', 'collection'],
      ['主键', '`chunk_id` 主键', 'point id（uint / UUID）', '主键字段'],
      ['向量列', '`vector(1536)`', '命名向量', '`FLOAT_VECTOR` 字段'],
      [
        '过滤',
        '`WHERE` + 标量索引',
        'payload filter + payload index',
        '表达式 + 分区键'
      ],
      [
        '写入',
        '`INSERT ... ON CONFLICT`',
        '`upsert` + `wait`',
        '`insert` / `upsert`'
      ],
      ['一致性', '事务', '写入后可见（可等待）', 'consistency level']
    ]
  },
  { kind: 'h2', text: 'Milvus 与 ES 的位置' },
  {
    kind: 'p',
    text: 'Milvus 的索引参数、过滤下推与 segment 模型是 6.2 的主题，这里只定位：当向量到亿级、需要多租户隔离或分布式扩缩时，才从 pgvector / Qdrant 迁移到 Milvus。ES 则负责 BM25 那一路，6.3 会把它接进混合召回。现在只需要记住：**库里存什么、怎么过滤、怎么更新**这三件事，三家答案不同，但都藏在 `VectorStore` 后面。'
  },
  { kind: 'h2', text: '接口：把库挡在 store 后面' },
  {
    kind: 'p',
    text: '示例工程把「库」抽象成六个方法。上层 `HybridRetriever` 只认这个接口，所以第 1 条断言可以做到「换快照店，排序不变」。'
  },
  {
    kind: 'code',
    title: 'src/types.ts：VectorStore 契约',
    lang: 'ts',
    code: String.raw`export interface VectorFilter {
  tenantId: string
  docType?: DocType
  statuses: DocStatus[]
  roles: Role[]
}

export interface VectorStore {
  upsert(chunks: EmbeddedChunk[]): Promise<void>
  search(
    vector: number[],
    filter: VectorFilter,
    k: number
  ): Promise<ScoredChunk[]>
  count(): number
  removeDoc(docId: string): void
  removeOtherVersions(docId: string, version: number): void
  list(): EmbeddedChunk[]
}`,
    caption:
      '过滤条件作为参数传进 `search`，不是取回后再筛。`removeOtherVersions` 是版本下线的入口，6.6 / 6.7 会用到。'
  },
  {
    kind: 'code',
    title: 'src/retrieval.ts：内存实现只做三件事',
    lang: 'ts',
    code: String.raw`async search(vector, filter, k) {
  return [...this.items.values()]
    .filter((chunk) => canRead(chunk, filter))
    .map((chunk) => ({
      chunk,
      score: cosine(vector, chunk.vector)
    }))
    .sort((left, right) =>
      right.score - left.score ||
      left.chunk.chunkId.localeCompare(right.chunk.chunkId)
    )
    .slice(0, k)
}`,
    caption:
      '先 `canRead` 再算分，就是最小规模的「过滤下推」。`chunkId` 兜底排序保证同分时结果稳定，评估才能复现。'
  },
  { kind: 'h2', text: '示例工程：20 篇文档长什么样' },
  {
    kind: 'table',
    head: ['维度', '取值', '用途'],
    rows: [
      ['租户', '`acme` 16 篇 / `globex` 4 篇', '验证租户隔离与过滤下推'],
      ['角色', '`agent` / `editor` / `admin`', '验证 RBAC（6.7）'],
      ['状态', 'published 19 / draft 1 / archived 0', '验证草稿不可检索'],
      [
        '块数',
        '36 块（默认预算 70 字符，句末不截断）',
        '验证 upsert 幂等与版本'
      ],
      ['向量', '34 维词袋', '只为可复现；生产换 1536 维 Embedding']
    ]
  },
  {
    kind: 'p',
    text: '先回看 3.1 的检索闭环：向量库替换的只是「向量集合」那一个方块，前面的 chunk / embed、后面的 top-k / 拒答都不变。拖动 query 再看一遍，然后回到 `project-05` 对一遍断言。'
  },
  { kind: 'demo', id: 'retrieval-pipeline' },
  {
    kind: 'p',
    text: '实验台里是二维投影，`project-05` 里是 34 维词袋，真实项目是 1536 维 Embedding。维度不同，流程一样：embed → 过滤 → 相似度 → top-k → 阈值。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 1 条 PASS：快照店还原后 `chunks=36`，top-1 仍是 `d-refund-timing@v1#0`',
      '第 2 条 PASS：同一批块连写 3 次，`chunks` 仍是 36',
      '第 3 条 PASS：`docType=invoice` 只返回 `d-invoice-*`，acme 查询不含 `g-*`',
      '能说出 pgvector 的 `<=>` 与 `1 - distance` 的关系，以及 Qdrant 为什么不能直接拿字符串当 point id',
      '能解释「取回后再 filter」为什么会缺位'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一份 `VectorStore` 契约、一套 pgvector DDL 与 Qdrant collection 片段、一张三家对照表。下一篇 6.2 钻进 Milvus：HNSW / IVF 参数怎么调、过滤为什么要下推、segment 模型如何影响召回与延迟。'
  },
  {
    kind: 'exercise',
    title: '6.1 练习：把数组换成库',
    items: [
      {
        id: 's6-1-e1',
        level: '基础',
        question:
          '把 demo 第 1 条里构造快照店的三行代码（`SnapshotVectorStore`、`restoredRetriever`、`after`）注释掉，跑一次 demo；再自己补一个最小快照实现，让它恢复 PASS。',
        hint: '快照店在构造时吃 `store.snapshot()`；实现 `upsert` 与 `search` 即可，上层不用改。',
        answer:
          '注释后 demo 会在第 1 条抛错（`restoredRetriever` 为空）；补回实现后 21 条全部 PASS，`chunks=36`、top-1 不变。',
        solution:
          '这一步验证的是「换实现不换接口」。如果必须改 `HybridRetriever`，说明抽象漏了：先查是否有实现细节泄漏到上层。'
      },
      {
        id: 's6-1-e2',
        level: '改造',
        question:
          '给 `VectorStore` 增加 `removeOtherVersions` 的 pgvector 实现，并写出对应 SQL。',
        hint: '按 `doc_id` 删掉 `version <> $2` 的行；注意先删后写还是先写后删。',
        answer:
          '`DELETE FROM kb_chunks WHERE doc_id = $1 AND version <> $2`，在新版本写入成功后执行。',
        solution:
          '顺序很重要：先写新版本再删旧版本，失败时最多留下两份；反过来会有一段「查不到」的窗口。'
      },
      {
        id: 's6-1-e3',
        level: '排障',
        question:
          'pgvector 查询带上 `tenant_id` 过滤后，召回从 5 条变成 1 条。列出三种原因与排查顺序。',
        hint: '从数据、索引、执行计划三个方向查。',
        answer:
          '租户数据确实少 / 过滤索引缺失导致全表扫 / ANN 候选被过滤掉，执行计划走了先 ANN 后过滤。',
        solution:
          '先 `EXPLAIN ANALYZE` 看过滤是否下推，再确认 `tenant_id` 是否有索引，最后看该租户的块数与选择率；低选择率考虑分区表。'
      },
      {
        id: 's6-1-e4',
        level: '设计',
        question:
          '已有 PostgreSQL、200 万块、按租户过滤、QPS 20，选 pgvector 还是 Qdrant？给出三条理由与一条退出条件。',
        hint: '按「基础设施 / 过滤 / 规模 / 运维」四列写。',
        answer:
          '选 pgvector：复用备份与权限、事务内更新、延迟可接受；退出条件是过滤后 P95 超过预算或向量到亿级。',
        solution:
          '不要只比 QPS；把「团队会不会运维第二个服务」算进成本。真要退出，先按租户分区，再评估 Qdrant。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        '向量库怎么选？',
        '先看现有基础设施与过滤需求：有 PG 且千万级以内用 pgvector，独立服务与强过滤用 Qdrant，亿级多租户用 Milvus。'
      ],
      [
        'pgvector 的适用边界？',
        '千万级以内、需要事务与复用 PG 运维时最合适；亿级、强过滤、需要分布式扩缩时退出。'
      ],
      [
        '余弦距离与相似度怎么换算？',
        'pgvector 的 `<=>` 返回距离，相似度是 `1 - distance`；排序用距离升序等价于相似度降序。'
      ],
      [
        '为什么过滤要下推？',
        '先取全局 top-k 再过滤会缺位；过滤下推让候选集先变小，才能稳定拿满 k，但要注意低选择率下的召回与延迟。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：向量库能替代 ES 吗？',
    text: '不能。向量库解决语义相似，ES 解决精确词、编号、中文分词与 BM25；项目 05 把两路都保留，用 RRF 融合（6.3）。如果只能选一个，先问业务里有没有订单号、错误码、条款号这类精确词需求。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'pgvector',
        href: 'https://github.com/pgvector/pgvector',
        note: '类型、运算符、HNSW / IVFFlat 参数'
      },
      {
        label: 'Qdrant Collections',
        href: 'https://qdrant.tech/documentation/concepts/collections/',
        note: 'distance、payload index 与 point id'
      },
      {
        label: 'Qdrant Filtering',
        href: 'https://qdrant.tech/documentation/concepts/filtering/',
        note: 'must / should / must_not 与索引'
      },
      {
        label: 'Milvus Index Explained',
        href: 'https://milvus.io/docs/index-explained.md',
        note: '索引类型与适用场景（6.2 展开）'
      }
    ]
  }
]
