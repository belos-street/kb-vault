# 项目 05：客服知识库 v1

把阶段三的 50 行内存检索长成生产检索栈：向量库 + BM25 + RRF + rerank + 图谱扩展 + 异步入库 + 治理。全部用内存实现与词袋 embedding，不需要 Docker、不需要 API Key。

## 无依赖验收

```bash
bun run demo   # 21 条断言
bun run eval   # 20 条评估集：recall@5 / 引用命中 / 拒答 / 泄漏 / P95
```

`bun run demo` 预期 21 个 PASS，按篇分组：

| 篇 | 断言 |
|---|---|
| 6.1 | 换存储实现排序不变；upsert 幂等；租户与 docType 过滤不出界 |
| 6.2 | 过滤下推 vs 后置过滤；cosine 与归一化 dot 同序；未声明过滤字段抛错 |
| 6.3 | BM25 命中订单号；RRF 融合顺序；双路都守租户边界 |
| 6.4 | rerank 翻转首轮排序；多查询改写救回零命中；候选池上限与超时回退 |
| 6.5 | 两跳扩展补关系块；跨租户边不生效；无关系时不硬扩 |
| 6.6 | 切分可复现；租户 + 内容哈希幂等；失败重试与死信 |
| 6.7 | 审核状态机；RBAC 与草稿可见性；版本回滚；评估达标 |

`bun run eval` 的输出口径与项目 03 CLI 一致，多了「跨租户」与「权限」两类泄漏断言。

## 文件职责

| 文件 | 职责 |
|---|---|
| `src/types.ts` | `Chunk` / `Hit` / `Retriever` / `VectorStore` 契约，七篇共用 |
| `src/corpus.ts` | 20 篇客服政策（16 篇 acme + 4 篇 globex）、图谱边、20 条评估集 |
| `src/retrieval.ts` | 词袋 embedding、内存向量库、BM25、RRF、rerank、改写、图扩展 |
| `src/ingest.ts` | 切分、token 估算、租户 + 内容哈希、`IndexJob` 状态机与重试 |
| `src/governance.ts` | 审核状态机、角色/租户/状态可见性、版本发布 |
| `src/eval.ts` | 20 条评估集与验收阈值 |
| `src/demo.ts` | 21 条断言，按篇标注 |

## 边界

- 词袋 embedding 只为可复现：真实语义召回要换 Embedding API；换模型不影响 `Retriever` 契约。
- 内存向量库是 pgvector / Qdrant / Milvus 的替身；生产 DDL、collection 与索引参数见 6.1 / 6.2。
- BM25 是纯 TS 实现，生产用 Elasticsearch / OpenSearch；分片、分析器与 `minimum_should_match` 见 6.3。
- rerank 用词覆盖与短语命中模拟 cross-encoder，分数不可跨模型比较；真实模型见 6.4。
- 图谱是内存邻接表，生产用 Neo4j；Cypher 与约束见 6.5。
- 入库用内存 job 表，生产换 PostgreSQL job 表 + worker；MQ 与对象存储见 9.5。
- 评估集的 recall@5 是检索指标，不评估生成忠实度；生成侧评估见 3.3 / 10.4。
