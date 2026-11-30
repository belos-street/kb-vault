import type { Chapter, LessonMeta } from './types.ts'

function lesson(input: LessonMeta): LessonMeta {
  return input
}

export const chapters: Chapter[] = [
  {
    id: 'm1',
    label: '模块一',
    title: 'ML 全景概览',
    goal: '用一次专注会话建立 ML 全景图，让后续每个模块都能「对号入座」。',
    lessons: [
      lesson({
        id: 'm1-1',
        number: '1.1',
        title: 'ML 全景与学习范式',
        tagline:
          '一次会话建立范式全景：范式划分 → 四类任务 → 训练 vs 推理 → 范式↔Agent 工程对应。',
        minutes: 50,
        depth: '速过',
        points: [
          '监督 / 无监督 / 自监督 / 强化学习',
          '分类 / 回归 / 聚类 / 检索',
          '训练 vs 推理',
          '范式与 Agent 工程对应'
        ],
        live: true,
        positioning:
          '用一次专注会话建立 ML 全景图，让后续每个模块都能「对号入座」。',
        prerequisite: '阶段 1「AI 应用落地栈」已完成',
        sourceTarget: '—（本模块不写代码）',
        artifact: '5 分钟内不用术语，给非技术同事讲清 ML 在学什么',
        assertions: [
          '能区分监督 / 无监督 / 自监督 / 强化学习的答案来源',
          '能解释 RAG 检索为什么是度量学习而不是分类',
          '能说清训练与推理的工程分水岭',
          '能把三种范式映射到 Agent 工程结构'
        ],
        interview: [
          '监督 vs 自监督 vs 强化学习一句话区别',
          '为什么说 LLM 是自监督的',
          'RAG 检索为什么不是分类'
        ],
        file: 'm1-1.md'
      })
    ]
  },
  {
    id: 'm2',
    label: '模块二',
    title: '深度学习基础',
    goal: '弄懂神经网络为什么有效（前向 / 反向 / 损失函数的直觉），为 LLM 打地基。',
    lessons: [
      lesson({
        id: 'm2-1',
        number: '2.1',
        title: '神经网络与前向传播',
        tagline:
          '神经元、层、前向传播、损失函数直觉，先跑通 y = x·w + b 手算。',
        minutes: 55,
        depth: '精讲',
        points: [
          '神经元与层',
          '前向传播',
          '矩阵与广播',
          '非线性激活',
          '损失函数'
        ],
        live: true,
        positioning: '弄懂神经网络为什么有效，画出第一张 2 层网络数据流图。',
        prerequisite: '1.1 ML 全景与学习范式',
        sourceTarget: '—（手算 + NumPy 最小前向）',
        artifact: '不看资料画出 2 层网络数据流图',
        assertions: [
          '能手算单神经元前向并核对代码输出',
          '能解释为什么必须非线性激活',
          '能说清损失函数在训练中的角色',
          '能画出 2-3-1 网络的数据流图'
        ],
        interview: [
          '为什么神经网络一定要非线性激活',
          '损失函数在训练里起什么作用',
          '推理时还需要损失函数吗'
        ],
        file: 'm2-1.md'
      }),
      lesson({
        id: 'm2-2',
        number: '2.2',
        title: '训练三件套：反向传播 / 梯度下降 / 过拟合',
        tagline:
          '反向传播在做什么（不求导）、梯度下降与学习率、过拟合与 Dropout。',
        minutes: 70,
        depth: '精讲',
        points: [
          '训练循环',
          '反向传播直觉',
          'micrograd 三个机制',
          '梯度下降与学习率',
          '过拟合与 Dropout',
          'L2 正则'
        ],
        live: true,
        positioning: '读 micrograd，亲手把 2.1 的网络训练起来。',
        prerequisite: '2.1 神经网络与前向传播',
        sourceTarget: 'micrograd（~100 行自动微分）',
        artifact: '跑通 micrograd 训练 2 层 MLP 拟合 XOR，并解释单层为何失败',
        assertions: [
          '能讲清训练循环五步',
          '能读懂 micrograd 的三个关键机制',
          '能跑通 XOR 并达到 100% 准确率',
          '能解释 Dropout 训练 / 推理行为差异'
        ],
        interview: [
          '梯度下降具体在做什么',
          '学习率过大 / 过小会怎样',
          'Dropout 是干嘛的',
          '为什么深层网络难训练'
        ],
        file: 'm2-2.md'
      }),
      lesson({
        id: 'm2-3',
        number: '2.3',
        title: '架构演进：CNN / RNN / Transformer',
        tagline: '三种结构各自赌了什么，为什么最终 Transformer 赢了。',
        minutes: 55,
        depth: '速过',
        points: [
          'CNN 局部窗口',
          'RNN 串行链',
          'Transformer 全位置注意力',
          '并行与长依赖',
          '架构选型'
        ],
        live: true,
        positioning: '把 CNN / RNN / Transformer 放在同一张能力表里对比。',
        prerequisite: '2.1、2.2',
        sourceTarget: '—（架构对比）',
        artifact: '拿到业务场景能在 30 秒内给出架构选型结论',
        assertions: [
          '能给三个架构各配一句话定位',
          '能讲清 RNN 的两宗罪与 Transformer 的两个解法',
          '能说出 Transformer O(n²) 的代价',
          '能对给定场景做架构诊断'
        ],
        interview: [
          '为什么 RNN 不适合长文本',
          'Transformer 有什么代价',
          'CNN 为什么在语言侧输给 Transformer'
        ],
        file: 'm2-3.md'
      })
    ]
  },
  {
    id: 'm3',
    label: '模块三',
    title: 'PyTorch 最小案例',
    goal: '掌握「最短代码验证原理」的 Python 工具能力。',
    lessons: [
      lesson({
        id: 'm3-1',
        number: '3.1',
        title: '张量与自动微分',
        tagline: 'Tensor / 广播 / autograd.grad，与 micrograd 两套实现对照。',
        minutes: 55,
        depth: '精讲',
        points: [
          'Tensor 三事实',
          '广播规则',
          '计算图',
          'backward 与 autograd.grad',
          'no_grad',
          'micrograd vs PyTorch'
        ],
        live: true,
        positioning: '用最短代码验证「梯度在怎么流动」。',
        prerequisite: '2.2 训练三件套、2.3',
        sourceTarget: 'micrograd vs PyTorch autograd',
        artifact: '3 个最小案例脱离教程重写',
        assertions: [
          '能一句话定义张量并说出它与 JS 数组的区别',
          '能手算任意两个形状能否广播',
          '能用 backward 与 autograd.grad 求梯度',
          '能对照 micrograd 讲清 autograd 机理'
        ],
        interview: [
          '张量和普通数组有什么区别',
          'backward 与 autograd.grad 的区别',
          '为什么梯度要先清零'
        ],
        file: 'm3-1.md'
      }),
      lesson({
        id: 'm3-2',
        number: '3.2',
        title: '三个最小案例',
        tagline:
          'Embedding 查表 / softmax / cosine 各 10 行跑通，并组合成迷你检索。',
        minutes: 50,
        depth: '速过',
        points: [
          'nn.Embedding 查表',
          'softmax 归一化',
          'cosine 相似度',
          '10 行迷你检索',
          'PyTorch vs NumPy vs 纯 Python'
        ],
        live: true,
        positioning: '工具层先玩出感觉，机理留到模块四。',
        prerequisite: '3.1 张量与自动微分',
        sourceTarget: '—（10 行 Python 案例）',
        artifact: '三个最小案例脱离教程重写，并能组合出 10 行迷你检索',
        assertions: [
          '能重写 Embedding 查表案例',
          '能重写 softmax 与 cosine 案例',
          '能组合出 10 行迷你检索',
          '能给出 PyTorch / NumPy / 纯 Python 的三条判断依据'
        ],
        interview: [
          'Embedding 层训练出来的是什么',
          '为什么打分后要 softmax',
          'PyTorch、NumPy 和纯 Python 怎么选'
        ],
        file: 'm3-2.md'
      })
    ]
  },
  {
    id: 'm4',
    label: '模块四',
    title: 'NLP 基础',
    goal: '文本如何被机器理解：Tokenization → Embedding → 相似度，一条线打通。',
    lessons: [
      lesson({
        id: 'm4-1',
        number: '4.1',
        title: '分词与 BPE',
        tagline: 'Tokenizer 如何把文本变成 id、BPE 与 OOV。',
        minutes: 50,
        depth: '精讲',
        points: [
          '文本到 id 的四层映射',
          '词 / 字符 / 子词',
          'BPE 合并循环',
          '正则预分词',
          'special token',
          '无 OOV'
        ],
        live: true,
        positioning: '文本如何被机器理解的第一环：Tokenization。',
        prerequisite: '3.2 三个最小案例',
        sourceTarget: 'minbpe / tiktoken',
        artifact: '手写 get_stats + merge 主循环，讲清 BPE 无 OOV',
        assertions: [
          '能画出字符串 → UTF-8 → BPE → id 四层映射',
          '能手写 BPE 合并主循环',
          '能解释预分词与 special token 各自防什么',
          '能用字节兜底解释无 OOV'
        ],
        interview: [
          'BPE 怎么解决 OOV',
          '为什么 GPT 用子词而不是词 / 字符',
          'special token 为什么默认不解析'
        ],
        file: 'm4-1.md'
      }),
      lesson({
        id: 'm4-2',
        number: '4.2',
        title: 'Embedding 与相似度',
        tagline:
          '词 / 句 / 文档 Embedding、稠密 vs 稀疏 vs 混合、cosine vs 欧氏、MRL。',
        minutes: 55,
        depth: '精讲',
        points: [
          '三层粒度',
          '对比学习',
          '稠密 / 稀疏 / 多向量',
          'BGE-M3',
          'cosine vs 欧氏',
          'Matryoshka'
        ],
        live: true,
        positioning: 'token 有了 id，怎么变成「懂语义」的向量。',
        prerequisite: '4.1 分词与 BPE',
        sourceTarget: 'BGE-M3 模型卡',
        artifact: '能列出检索链路每一环的失败模式与优化手段',
        assertions: [
          '能讲清词 / 句 / 文档三级 Embedding 怎么来',
          '能用反例说明 cosine 为什么更适合文本',
          '能说出 dense / sparse / multi-vector 的取舍',
          '能解释 MRL 的成本-质量权衡'
        ],
        interview: [
          '为什么文本检索常用 cosine',
          '语义匹配为什么有效',
          '稠密向量这么好为什么还要混合检索'
        ],
        file: 'm4-2.md'
      }),
      lesson({
        id: 'm4-3',
        number: '4.3',
        title: '检索失败模式',
        tagline: '把「查询 → top-k」链路拆成 5 个环节，bad case 先定位再优化。',
        minutes: 50,
        depth: '精讲',
        points: [
          '检索 5 环链路',
          '查询侧失败',
          '切分侧失败',
          '向量化侧失败',
          '索引度量侧失败',
          '相关性 gap',
          '归因清单'
        ],
        live: true,
        positioning:
          '把分词、Embedding、相似度收口为全链路失败模式与归因清单。',
        prerequisite: '4.2 Embedding 与相似度',
        sourceTarget: '—（阶段 1 RAG 项目）',
        artifact: '对任意 bad case 走通「症状 → 定位 → 手段」三步',
        assertions: [
          '能画出检索 5 环数据流',
          '能用金标准探针区分模型问题与切分问题',
          '能按成本递进选择优化手段',
          '能给 5 个 bad case 各填一张归因卡'
        ],
        interview: [
          'RAG 检索不准一般出在哪些环节',
          '怎么判断是 Embedding 还是 chunking 问题',
          'top-k 看起来相似但没用是哪里坏了'
        ],
        file: 'm4-3.md'
      })
    ]
  },
  {
    id: 'm5',
    label: '模块五',
    title: '大语言模型原理',
    goal: '弄懂「大模型为什么聪明、又为什么胡说」，核心是注意力、next-token、采样与上下文窗口。',
    lessons: [
      lesson({
        id: 'm5-1',
        number: '5.1',
        title: 'Next-Token 与采样',
        tagline:
          '训练目标、temperature / top-p 与幻觉机制、「只输出合法 JSON」任务。',
        minutes: 55,
        depth: '精讲',
        points: [
          '下一 token 预测',
          '生成链路',
          'logits / softmax',
          'temperature',
          'top-p',
          '幻觉',
          '约束采样'
        ],
        live: true,
        positioning: '回答 LLM 怎么训练、怎么生成、为什么一本正经地胡说。',
        prerequisite: '4.2 Embedding 与相似度',
        sourceTarget: '—（采样与约束解码最小实现）',
        artifact: '用概率分布语言解释幻觉与四类缓解手段',
        assertions: [
          '能讲清 next-token 训练目标',
          '能画出 prompt → token 的生成链路',
          '能用实测数据解释 temperature / top-p',
          '能说清约束采样为什么能消灭结构错误'
        ],
        interview: [
          'LLM 为什么会幻觉',
          'temperature 和 top-p 有什么区别',
          '为什么不能靠 prompt 保证合法 JSON'
        ],
        file: 'm5-1.md'
      }),
      lesson({
        id: 'm5-2',
        number: '5.2',
        title: '注意力与位置编码',
        tagline: 'QKV 直觉、因果掩码、位置编码，结合 microgpt 源码逐段读。',
        minutes: 70,
        depth: '精讲',
        points: [
          '注意力动机',
          'QKV',
          '缩放点积',
          '因果掩码',
          '多头注意力',
          '位置编码与 RoPE'
        ],
        live: true,
        positioning: '搞懂模型内部到底怎么算出下一个 token 的概率。',
        prerequisite: '5.1 Next-Token 与采样',
        sourceTarget: 'microgpt / nanoGPT',
        artifact: '10 分钟讲清一次推理全过程',
        assertions: [
          '能用查资料类比讲清 Q / K / V',
          '能说出为什么除以 √d_k',
          '能读懂 microgpt 的单头注意力',
          '能解释因果掩码与 RoPE'
        ],
        interview: [
          'Q / K / V 分别是什么',
          '为什么点积后要除以 √d_k',
          'GPT 为什么是单向的',
          '位置编码为什么必要'
        ],
        file: 'm5-2.md'
      }),
      lesson({
        id: 'm5-3',
        number: '5.3',
        title: '上下文窗口与 KV Cache',
        tagline: '为什么不能无限大、推理成本、长文本策略。',
        minutes: 55,
        depth: '精讲',
        points: [
          '上下文窗口',
          '算力 / 显存 / 训练三本账',
          'KV Cache',
          'prefill / decode',
          '显存公式',
          '长文本五方案'
        ],
        live: true,
        positioning: '把注意力知识推进到工程侧：一次请求的钱和显存花在哪。',
        prerequisite: '5.2 注意力与位置编码',
        sourceTarget: 'microgpt / nanoGPT',
        artifact: '能手算一次长上下文请求的 KV 显存并给出选型',
        assertions: [
          '能从显存 / 算力 / 训练三角度解释窗口上限',
          '能讲清 KV Cache 为什么把 O(n³) 降回 O(n²)',
          '能手算 KV 显存',
          '能对长文本场景给出五档策略选型'
        ],
        interview: [
          '上下文窗口为什么不能无限大',
          'KV Cache 是显存换算力吗',
          'prompt 太长一般怎么处理',
          '为什么长 prompt 便宜、长输出贵'
        ],
        file: 'm5-3.md'
      }),
      lesson({
        id: 'm5-4',
        number: '5.4',
        title: '架构与选型',
        tagline:
          'Transformer vs Mamba vs 混合、微调 vs Prompt vs RAG、结构化输出、多模态定位。',
        minutes: 70,
        depth: '精讲',
        points: [
          'Mamba / SSM',
          '效率反转',
          '混合架构',
          '微调 / Prompt / RAG',
          '结构化输出',
          '多模态',
          'nanochat'
        ],
        live: true,
        positioning: '把前四篇收成长文工具与选型决策表。',
        prerequisite: '5.2、5.3',
        sourceTarget: 'nanochat（生产全链路延伸）',
        artifact: '5 个业务场景各给出选型结论与理由',
        assertions: [
          '能复述效率反转的实测数据',
          '能给出微调 / Prompt / RAG 决策表',
          '能讲清结构化输出 = 约束采样空间',
          '能一句话定位多模态模型'
        ],
        interview: [
          'RAG / 微调 / Prompt 怎么选',
          'Mamba 凭什么快、有没有反例',
          '结构化输出为什么能保证 JSON 不坏',
          '多模态和文本模型什么关系'
        ],
        file: 'm5-4.md'
      })
    ]
  },
  {
    id: 'm6',
    label: '模块六',
    title: '应用层原理与选型',
    goal: '把前五个模块收口为「能优化、能选型、能设计」，直接对标阶段 1 项目。',
    lessons: [
      lesson({
        id: 'm6-1',
        number: '6.1',
        title: '检索质量四件套',
        tagline: 'chunking / query 改写 / 混合检索 / rerank 各自解决什么。',
        minutes: 55,
        depth: '精讲',
        points: [
          '四类失效模式',
          'chunking',
          'query 改写',
          '混合检索与 RRF',
          'rerank',
          '组合决策'
        ],
        live: true,
        positioning:
          '把前五个模块的「为什么」翻译成阶段 1 项目里能拧的旋钮。',
        prerequisite: '4.3 检索失败模式、5.1 Next-Token 与采样',
        sourceTarget: '阶段 1 RAG 项目',
        artifact: '给项目拧一个旋钮并做前后对比',
        assertions: [
          '能说出四件套各自对治哪类失效',
          '能给出每个旋钮的代价',
          '能跑通 query 改写前后对比',
          '能按「先免费后付费」的次序组合四件套'
        ],
        interview: [
          'RAG 检索不准先查哪个环节',
          '什么时候该上 rerank',
          'rerank 和混合检索是一回事吗',
          'query 改写会不会引入新问题'
        ],
        file: 'm6-1.md'
      }),
      lesson({
        id: 'm6-2',
        number: '6.2',
        title: '评估与审计',
        tagline:
          'recall@k / MRR / NDCG@10 / faithfulness；20-30 条真实查询审计流程。',
        minutes: 55,
        depth: '精讲',
        points: [
          '分环节评估',
          'recall@k',
          'MRR',
          'NDCG@10',
          'faithfulness / relevancy',
          '审计四步',
          '日志与标注'
        ],
        live: true,
        positioning: '给四个旋钮配一个能证明有效的仪表盘。',
        prerequisite: '6.1 检索质量四件套',
        sourceTarget: '—（阶段 1 RAG 项目）',
        artifact: '产出带数据的 RAG 审计报告',
        assertions: [
          '能手算 recall@k / MRR / NDCG@10',
          '能说清 faithfulness 与 relevancy 的边界',
          '能跑通 20-30 条查询的四步审计',
          '能写出每条 bad case 的优化清单'
        ],
        interview: [
          '怎么评估一个 RAG 系统',
          'NDCG 和 recall 的区别',
          'faithfulness 和 relevancy 有什么区别',
          'LLM-as-judge 可信吗'
        ],
        file: 'm6-2.md'
      }),
      lesson({
        id: 'm6-3',
        number: '6.3',
        title: '模型与 Embedding 选型',
        tagline:
          '2026 格局（Gemini / Qwen3 / BGE-M3 / Cohere v4）、量化 / 蒸馏、成本与延迟。',
        minutes: 60,
        depth: '精讲',
        points: [
          '三张账',
          'Gemini Embedding',
          'Qwen3-Embedding',
          'BGE-M3',
          'Cohere Embed v4',
          '量化与蒸馏',
          '推理成本'
        ],
        live: true,
        positioning: '把旋钮和仪表盘打包成一次完整的技术选型。',
        prerequisite: '6.1、6.2',
        sourceTarget: '阶段 1 RAG 项目重读',
        artifact: '输出《我的 RAG 选型与优化方案》',
        assertions: [
          '能说出四家 Embedding 的定位与适用场景',
          '能用三张账讲清取舍',
          '能解释量化与蒸馏的适用边界',
          '能完成一份可对评审会讲的选型方案'
        ],
        interview: [
          'Embedding 模型怎么选',
          '榜单第一的模型可以直接用吗',
          '量化 / 蒸馏分别解决什么问题',
          '推理成本怎么权衡'
        ],
        file: 'm6-3.md'
      })
    ]
  }
]

export const allLessons = chapters.flatMap((chapter) => chapter.lessons)

export const liveLessons = allLessons.filter((item) => item.live)

export const lessonById = new Map(
  allLessons.map((item) => [item.id, item] as const)
)

export const chapterOfLesson = new Map(
  chapters.flatMap((chapter) =>
    chapter.lessons.map((item) => [item.id, chapter] as const)
  )
)

export const depthCounts = {
  精讲: allLessons.filter((item) => item.depth === '精讲').length,
  速过: allLessons.filter((item) => item.depth === '速过').length,
  引子: allLessons.filter((item) => item.depth === '引子').length
}

export const totalMinutes = allLessons.reduce(
  (sum, item) => sum + item.minutes,
  0
)
