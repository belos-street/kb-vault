import type { Block } from '../data/types.ts'

export const lessonM32: Block[] = [
  {
    kind: 'note',
    tone: 'info',
    title: '说明',
    text: '工具层的验收标准：3 个「10 行案例」脱离教程能重写，并讲得清「每个算子在 RAG/Agent 里干什么」。机理（Embedding 怎么学出来、相似度为什么有效）一律留到 04。'
  },
  {
    kind: 'h2',
    text: '学习目标'
  },
  {
    kind: 'list',
    items: [
      '三个 10 行案例各自独立重写：Embedding 查表、softmax 归一化、cosine 相似度',
      '每个案例都能回答「这对我的 RAG / Agent 有什么用」',
      '能给出 PyTorch / NumPy / 纯 Python 的选型结论（三条判断依据，不背文档）'
    ],
    ordered: false
  },
  {
    kind: 'h2',
    text: '0. 三个案例的共同套路'
  },
  {
    kind: 'p',
    text: '每个案例都按同一套路呈现：**机理一句话 → 10 行代码跑通 → 输出长什么样 → 落回你的应用场景**。不要在案例阶段深挖公式，那是 04 的事。'
  },
  {
    kind: 'h2',
    text: '1. 案例一：nn.Embedding 查表（10 行）'
  },
  {
    kind: 'p',
    text: '**机理一句话**：Embedding 层 = 一张可学习的大表（形状 `词表大小 × 向量维度`）；输入整数 token id，输出对应那一行向量。它「查表」而非「计算」，所以这是模型里最便宜的操作之一。'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\nimport torch.nn as nn\n\n# 词汇表 6 个词，每个词一个 4 维向量 → 表形状 (6, 4)\nemb = nn.Embedding(num_embeddings=6, embedding_dim=4)\n\n# 一句话的 token id 序列 → 逐 id 查表\nids = torch.tensor([2, 0, 5, 2], dtype=torch.long)\nvectors = emb(ids)                              # (4 个 token) → (4, 4)\n\nprint(vectors.shape)                            # torch.Size([4, 4])\nprint(torch.equal(vectors[0], emb.weight[2]))   # True：查表 = 取 weight 第 2 行'
  },
  {
    kind: 'mermaid',
    chart:
      'graph LR\n    IDS["token ids [2, 0, 5, 2]"] --> EMB["nn.Embedding 查表<br/>weight: 6 × 4"]\n    EMB --> VEC["输出向量 (4, 4)"]\n    W["emb.weight[row]（可学习参数）"] -. "行 2 被取走" .-> VEC'
  },
  {
    kind: 'p',
    text: '输出里最后一行是关键：`emb.weight` 就是那张表本身，查表就是取行。训练时反向往这张表回传梯度，让「上下文相似的 token 向量靠近」——这是训练目标，机理 04 讲。'
  },
  {
    kind: 'p',
    text: '**对 RAG / Agent 有什么用**：RAG 检索链路中的向量索引、Agent 工具描述的「token 化」都需要先经查表拿到向量；Embedding 层的存在意味着「id → 向量」是模型自己学出来的，不是人写的规则。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '提示',
    text: '两个常用参数顺带记住：`padding_idx`（指定 id 不参与梯度，固定为 0 向量）与 `nn.Embedding.from_pretrained(权重)`（用现成向量初始化再做查表）。官方文档：[nn.Embedding](https://pytorch.org/docs/stable/generated/torch.nn.Embedding.html)。'
  },
  {
    kind: 'h2',
    text: '2. 案例二：softmax 归一化（10 行）'
  },
  {
    kind: 'p',
    text: '**机理一句话**：softmax 把任意一组实数评分（logits）变成一组**和为 1 的非负概率**，同时保持原来的大小排序，并放大「差距大」的项。'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\n\n# 两行 logits：一行代表一个候选集\nlogits = torch.tensor([[2.0, 1.0, 0.1],\n                       [1.0, 3.0, 2.0]])\n\nprobs = torch.softmax(logits, dim=1)            # 沿第 1 维（每一行）归一化\nprint(probs)\n# tensor([[0.6590, 0.2424, 0.0986],\n#         [0.0900, 0.6652, 0.2447]])\nprint(probs.sum(dim=1))                         # tensor([1.0000, 1.0000])'
  },
  {
    kind: 'mermaid',
    chart:
      'graph LR\n    L1["logits [2.0, 1.0, 0.1]"] --> SM["softmax(dim=1)"]\n    SM --> P1["概率 [0.66, 0.24, 0.10]<br/>和为 1"]'
  },
  {
    kind: 'p',
    text: '验证方法（手算一遍就有直觉）：$\\text{softmax}(x)_i = \\frac{e^{x_i}}{\\sum_j e^{x_j}}$，第一行 $e^2 / (e^2 + e^1 + e^{0.1}) \\approx 7.39 / 11.21 \\approx 0.66$。`torch.softmax` 内部已做「减最大值偏移」，数值稳定，不需要自己写 `exp(x)/sum(exp(x))`。'
  },
  {
    kind: 'p',
    text: '**对 RAG / Agent 有什么用**：二选一的场景（LLM 输出分类、打分排序、采样）都需要把「谁更可能是答案」变成「可比较的概率」。05 讲 temperature 采样时，你会看到 LLM 输出就是这么来的：先 softmax 成分布，再按概率采样。'
  },
  {
    kind: 'h2',
    text: '3. 案例三：cosine 相似度（10 行）'
  },
  {
    kind: 'p',
    text: '**机理一句话**：cosine 衡量两个向量「方向有多像」，只看夹角、不看长度。$\\cos(\\theta) = \\frac{a \\cdot b}{\\|a\\| \\cdot \\|b\\|}$，取值 [-1, 1]，1 表示方向完全一致。'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\nimport torch.nn.functional as F\n\nq = torch.tensor([1.0, 0.0, 1.0])               # 查询向量（比如用户问题）\ndocs = torch.tensor([[1.0, 1.0, 0.0],           # 候选文档 1\n                     [1.0, 1.0, 1.0]])          # 候选文档 2\n\nscores = F.cosine_similarity(q.expand(2, 3), docs, dim=1)  # 逐行算相似度\nprint(scores)                                   # tensor([0.5000, 0.8165])\n\n# 3 行手工版（面试常考，背下来）：点积 / (模长之积)\ndef cos(a: torch.Tensor, b: torch.Tensor) -> torch.Tensor:\n    return (a @ b) / (a.norm() * b.norm())\n\nprint(cos(q, docs[1]))                          # tensor(0.8165)'
  },
  {
    kind: 'p',
    text: '手算验证：q 与文档 2 点积 = 1·1 + 0·1 + 1·1 = 2；模长 $|q| = \\sqrt{2}$、$|d_2| = \\sqrt{3}$；$2 / (\\sqrt{2}\\sqrt{3}) \\approx 0.8165$。'
  },
  {
    kind: 'p',
    text: '**对 RAG / Agent 有什么用**：RAG 的「查询 → top-k 文档」就是 query 向量与每个 chunk 向量算 cosine 再排序——这是检索链路的心脏。为什么选 cosine 而不是欧氏距离？因为文本向量经常被归一化，且我们关心「语义方向」而不是「向量长度」（长度受句子长短、写法影响，与语义无关）；这条结论在练习里你会亲手验证，04-2 再展开。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '提示',
    text: '批量形状提醒：`F.cosine_similarity(x1, x2, dim=1)` 要求 x1、x2 前 N-1 维可广播，输出在该 dim 上被 squeeze。想一次对 K 个文档打分，把 docs 堆成 `(K, D)`、query 用 `expand` 复制成 `(K, D)` 即可，官方文档：[F.cosine_similarity](https://pytorch.org/docs/stable/generated/torch.nn.functional.cosine_similarity.html)。'
  },
  {
    kind: 'h2',
    text: '4. 串起来：10 行迷你检索'
  },
  {
    kind: 'p',
    text: '三个算子分开看是玩具，合起来就是 RAG 检索的最小骨架。下面这段完全可运行——查表 → 朴素的 mean pooling → 全量 cosine 打分 → top-k，就是向量检索的全部：'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\nimport torch.nn as nn\nimport torch.nn.functional as F\n\ntorch.manual_seed(0)\n\n# 语料：5 句「句子」，每句是 4 个 token id（0 留作 padding）\nvocab, dim = 8, 4\nemb = nn.Embedding(vocab, dim)\nsentences = torch.tensor([\n    [1, 2, 3, 0],   # 句 0 —— 查询句\n    [2, 1, 3, 0],   # 句 1\n    [4, 5, 0, 0],   # 句 2\n    [6, 5, 4, 0],   # 句 3\n    [1, 2, 7, 0],   # 句 4 —— 与句 0 共享 token 1、2\n])\n\nvecs = emb(sentences)                # ① 查表： (5, 4, 4)\ndoc_vecs = vecs.mean(dim=1)          # ② 平均成句向量： (5, 4)\nq = doc_vecs[0:1]                    # 查询句的向量： (1, 4)\nscores = F.cosine_similarity(q.expand(5, 4), doc_vecs, dim=1)  # ③ 逐句打分\nprint(scores)                        # tensor([1.0000, 1.0000, -0.1395, -0.2562, 0.9201])\ntop2 = torch.topk(scores, 2)\nprint(top2.indices)                  # tensor([0, 1])'
  },
  {
    kind: 'p',
    text: '真实输出（torch 2.13 实测）里有三个值得记下的点：'
  },
  {
    kind: 'list',
    items: [
      '**`scores[0] == 1.0`**：向量与自己 cosine 必为 1，这是检验「打分代码写对没有」的免费测试；',
      '**`scores[1] == 1.0` 是个陷阱**：句 1（[2,1,3,0]）与句 0（[1,2,3,0]）是同一批 token 的**排列组合**，而 mean pooling 是对所有 token 向量求平均——平均与顺序无关，两句话的句向量因此完全相同。朴素平均抹掉了位置信息，这是它最大的硬伤，也是 04-05 里「注意力（可学习的加权平均）」登场的动机；',
      '**句 4 得 0.92、句 2/3 得负分**：与查询共享 token 越多越接近，毫无关联的句子分数趋近于 0 甚至为负——检索按分数排序就能取出「语义相近」的候选。'
    ],
    ordered: true
  },
  {
    kind: 'p',
    text: '数组读数：top-2 = [句 0 自身, 句 1 排列组合] ≈ 并列第一，句 4 第三。到此，「为什么检索能命中相似内容」已被压缩到 10 行之内；04 会把每句换成真实 BPE 分词与预训练向量，并把 mean pooling 升级成带学习的聚合，原理不变。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '提示',
    text: '这段代码同时是 03-2 验收的缩影：Embedding 查表会用 → softmax/cosine 会用 → 组合成检索雏形 → 机理细节留给 04。全部脱离教程重写一遍，本模块就算过。'
  },
  {
    kind: 'h2',
    text: '5. Python 工具边界：PyTorch vs NumPy vs 纯 Python'
  },
  {
    kind: 'p',
    text: '三个案例跑通后，工具选型只用问三件事：要不要梯度？要不要 GPU？要不要自己写算子？'
  },
  {
    kind: 'table',
    head: ['维度', 'PyTorch', 'NumPy', '纯 Python'],
    rows: [
      [
        '核心能力',
        '自动微分 + GPU + 神经网络层',
        'ndarray + 广播 + 线性代数',
        '标准库，无依赖'
      ],
      ['自动微分', '✅', '❌', '❌'],
      ['GPU', '✅', '❌（需 CuPy 等）', '❌'],
      ['上手成本', '中（张量 / 设备 / 计算图）', '低（会数组就行）', '极低'],
      [
        '典型用途',
        '验证梯度、改模型、训练',
        '快速数值实验、对照计算',
        '讲清公式、零依赖演示'
      ],
      [
        '一句话',
        '要动模型 → PyTorch',
        '只做数值 → NumPy',
        '演示公式 → 纯 Python'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '选型结论',
    text: 'RAG/Agent 工程师的日常是「PyTorch 验证原理 + NumPy 做小对照」；纯 Python 只在讲公式、要求零依赖时出现。'
  },
  {
    kind: 'h2',
    text: '6. 工具层到此为止，机理留给 04'
  },
  {
    kind: 'p',
    text: '此刻你应该能：不查资料重写三个案例；讲出每个算子在 RAG 链路里的位置；面对「这段数值实验用什么工具」在 10 秒内给出选型。'
  },
  {
    kind: 'p',
    text: '还不需要回答（留到 04）：BPE 怎么切、Embedding 训练目标、稠密 vs 稀疏、为什么 cosine 在混合检索里更稳。'
  },
  {
    kind: 'h2',
    text: '7. 实践练习'
  },
  {
    kind: 'exercise',
    title: '实践练习',
    items: [
      {
        id: 'm3-2-e2',
        level: '改造',
        question:
          '用 torch 3 行实现 cosine；拿同一对文本向量分别算 cosine 与欧氏距离，观察两者排序是否一致，并解释差异。',
        hint: '先构造同一长度的向量对，比较 cosine 与欧氏距离排序；再把其中一个向量整体乘 10（方向不变、长度变），观察欧氏距离变大而 cosine 几乎不变。',
        answer:
          '能回答「为什么文本检索常选 cosine（对向量长度不敏感）」；能举出反例：当向量长度本身携带信息时，欧氏距离才有意义。'
      },
      {
        id: 'm3-2-e3',
        level: '排障',
        question:
          '把案例三扩展成「1 个 query 对 10 个候选文档一次打分并取 top-3」；再用 NumPy 手写一遍 cosine，比较两版输出。',
        hint: 'PyTorch 侧用 `torch.stack` 或 `expand` 把 query 复制成 `(10, D)` 再调 `F.cosine_similarity(..., dim=1)`；NumPy 侧用 `dot` / `linalg.norm`；top-3 用 `torch.topk` / `np.argsort`。',
        answer:
          '两版 top-3 顺序一致；能解释 PyTorch 张量与 NumPy ndarray 在形状、广播、GPU 上的差异。'
      }
    ]
  },
  {
    kind: 'h2',
    text: '8. 对比板块：PyTorch / NumPy / 纯 Python 的取舍'
  },
  {
    kind: 'table',
    head: ['维度', 'PyTorch', 'NumPy', '纯 Python'],
    rows: [
      [
        '性能',
        'GPU 加速，适合大规模',
        'CPU BLAS，中等规模很快',
        '慢，只适合教学'
      ],
      ['生态', '训练 / 推理 / 部署全链路', '科学计算生态', '无'],
      ['可读性', '张量 API 多，初学成本高', '数组 API 直观', '最直观'],
      [
        '本教程中的位置',
        '03-1 / 03-2 的主力工具',
        '练习里的对照实现',
        '只在解释公式时出现'
      ],
      [
        '什么时候选',
        '要梯度 / 要 GPU / 要改模型',
        '只做数值对照 / 不想装大依赖',
        '讲公式 / 零依赖演示'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '选型结论',
    text: '三者不是替代关系：PyTorch 负责「能改模型」，NumPy 负责「快速对照」，纯 Python 负责「把公式讲清楚」。日常主线是前两个，第三个只当教学脚手架。'
  },
  {
    kind: 'h2',
    text: '9. 面试问答'
  },
  {
    kind: 'qa',
    items: [
      {
        q: 'Embedding 层训练出来的是什么？',
        a: '一张可学习的查表（每个 token 一行向量）。初始化是随机的，训练目标让「上下文相似的 token 向量相近」——loss 反向传播只更新被用到的行。推理时按 token id 查出对应向量，查表本身没有计算。与之配套的常识：Embedding 层参数量 = 词表大小 × 维度，是非 Transformer 层之外最大的参数来源之一；`padding_idx` 指定的 id 不参与梯度更新。'
      },
      {
        q: '为什么打分（logits）之后要过 softmax？',
        a: '三个原因。一是**归一化成概率**：任何一组实数分数都能变成和为 1、非负的分布，方便比较、设阈值、做采样；二是**可导**：softmax 处处可导，梯度能顺利回传（而 argmax 不可导，没法训练）；三是**拉开差距**：指数运算放大了高分与低分的差异，让「次优选项」清晰可见。temperature 也是作用在这一步（对 logits 缩放再 softmax），这是 05 讲采样时的连接点。'
      },
      {
        q: 'PyTorch、NumPy 和纯 Python 怎么选？',
        a: '先问三件事：要不要梯度——要训练 / 验证机理就 PyTorch；要不要 GPU / 大规模——要就 PyTorch；只是数值对照或讲公式——NumPy 或纯 Python。日常组合：PyTorch 验证原理 + NumPy 做对照，纯 Python 只用于零依赖演示。'
      }
    ]
  },
  {
    kind: 'h2',
    text: '参考链接'
  },
  {
    kind: 'links',
    title: '一级来源',
    items: [
      {
        label: 'PyTorch nn.Embedding 官方文档',
        href: 'https://pytorch.org/docs/stable/generated/torch.nn.Embedding.html'
      },
      {
        label: 'torch.softmax 官方文档',
        href: 'https://pytorch.org/docs/stable/generated/torch.softmax.html'
      },
      {
        label: 'torch.nn.functional.cosine_similarity 官方文档',
        href: 'https://pytorch.org/docs/stable/generated/torch.nn.functional.cosine_similarity.html'
      },
      {
        label: 'PyTorch autograd 官方教程',
        href: 'https://pytorch.org/tutorials/beginner/blitz/autograd_tutorial.html',
        note: '（03-1 同源，供原理回查）'
      }
    ]
  }
]
