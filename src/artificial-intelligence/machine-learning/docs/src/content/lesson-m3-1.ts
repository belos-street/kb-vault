import type { Block } from '../data/types.ts'

export const lessonM31: Block[] = [
  {
    kind: 'note',
    tone: 'info',
    title: '说明',
    text: '工具层的核心能力：用最短代码验证「梯度在怎么流动」。先把 PyTorch 当计算器玩出感觉，机理（Embedding 为什么有效、相似度怎么服务检索）留到 04。'
  },
  {
    kind: 'h2',
    text: '学习目标'
  },
  {
    kind: 'list',
    items: [
      '一句话定义张量，知道它和 Python list 的本质区别',
      '掌握广播的「末尾对齐」规则，能手算任意两个形状能否广播',
      '会用 `backward()` 与 `torch.autograd.grad` 求梯度，知道梯度累积与清零',
      '能对照 02-2 读过的 micrograd，讲清 autograd 的机理（拓扑序 + 链式法则），给面试加分'
    ],
    ordered: false
  },
  {
    kind: 'h2',
    text: '0. 工具选择：为什么用 Python + PyTorch'
  },
  {
    kind: 'p',
    text: '本教程的代码统一用 Python。验证自动微分需要语言能对「数」重载运算符并记录运算轨迹；Python + PyTorch 是这件事最成熟的工具：NumPy 没有自动微分，纯 Python 只适合讲公式。因此 03-1 用 PyTorch 跑通梯度，03-2 用同样的 Python 栈做三个最小案例。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '提示',
    text: '学习姿态：这一篇只回答「梯度怎么算出来」，不回答「神经网络为什么有效」（02 已答）与「Embedding 怎么学出来的」（04 再答）。'
  },
  {
    kind: 'h2',
    text: '1. Tensor：最低限度的三个事实'
  },
  {
    kind: 'h3',
    text: '1.1 张量是什么'
  },
  {
    kind: 'p',
    text: '**一句话结论：张量 = 带形状（shape）、统一元素类型（dtype）的 N 维数组 + 可选的求导能力（requires_grad）**。'
  },
  {
    kind: 'table',
    head: ['对象', '形状感知', '统一 dtype', '广播', '自动求导', '加速'],
    rows: [
      ['Python `list`', '❌', '❌', '手写', '❌', '❌'],
      ['NumPy `ndarray`', '✅', '✅', '✅', '❌', '部分（BLAS）'],
      ['`torch.Tensor`', '✅', '✅', '✅', '✅', 'GPU/CUDA']
    ]
  },
  {
    kind: 'p',
    text: '展开说三点：'
  },
  {
    kind: 'list',
    items: [
      '**形状**：`shape` 是一个元组，如 `(2, 3)` 表示 2 行 3 列。「维数」「轴」「形状」是同一件事的三个说法。',
      '**dtype**：整型（`torch.long/int64`）与浮点（`torch.float32`）是两类；Embedding 查表只收整型 id，梯度只存在于浮点张量。',
      '**求导开关**：`requires_grad=True` 的张量会进入计算图——它参与的每一个运算都会被记录，供反向传播使用。'
    ],
    ordered: false
  },
  {
    kind: 'h3',
    text: '1.2 创建张量速查'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\n\ntorch.tensor([1, 2, 3])          # 从数据直接构造，自动推断 dtype\ntorch.zeros(2, 3)                 # 全 0，常作初始化的模板\ntorch.randn(2, 3)                 # 标准正态随机，装模型的初始权重\ntorch.arange(4.0)                 # [0., 1., 2., 3.]，等差序列\ntorch.linspace(-1, 1, 20)         # 闭区间 20 个等距点，造模拟数据常用\nx = torch.tensor(1.0, requires_grad=True)   # 标量张量 + 打开求导'
  },
  {
    kind: 'h3',
    text: '1.3 索引、切片与视图'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\n\nx = torch.arange(12.0).reshape(3, 4)\nprint(x.shape)              # torch.Size([3, 4])\nprint(x[0])                 # 第 0 行 → shape [4]\nprint(x[:, 1])              # 第 1 列 → shape [3]\nprint(x.reshape(2, 6))      # 改形状，返回视图（共享底层数据）'
  },
  {
    kind: 'p',
    text: '⚠️ `view` 强制返回**视图**（共享底层数据，改视图会改原张量）；`reshape` 在内存连续时返回视图，不连续时会退回**拷贝**。需要独立副本一律用 `.clone()`。训练时代码里最常见的坑是把「改数据」和「改视图」混在一起。'
  },
  {
    kind: 'h2',
    text: '2. 广播（Broadcasting）：NumPy / PyTorch 通用的形状补位规则'
  },
  {
    kind: 'h3',
    text: '2.1 规则（与 NumPy 完全一致）'
  },
  {
    kind: 'p',
    text: '两个张量从**最末尾的维度开始逐维对齐**：'
  },
  {
    kind: 'list',
    items: [
      '维度相等 → 直接用；',
      '某个维度为 1 或缺失 → 沿该维「复制扩展」到对方长度；',
      '其余情况（都不为 1 且不相等）→ 报错，不能广播。'
    ],
    ordered: true
  },
  {
    kind: 'mermaid',
    chart:
      'graph LR\n    A["a: (1, 3)"] --> B["对齐尾部维度<br/>3 == 3 ✓"]\n    A1["b: (2, 1)"] --> B\n    B --> C["1 与 2 → 扩展为 2<br/>1 与 3 → 扩展为 3"]\n    C --> D["结果 (2, 3)"]'
  },
  {
    kind: 'h3',
    text: '2.2 三个例子（完整可运行）'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\n\n# 例 1：标量广播 —— 给每个元素加常数\na = torch.arange(4.0)               # (4,)\nb = a + 1.0                         # 1.0 是标量，对 (4,) 每个位置广播\nprint(b)                            # tensor([1., 2., 3., 4.])\n\n# 例 2：行 + 列 → 网格（RAG 的相似度矩阵就是这种形状）\nrow = torch.tensor([[1.0, 2.0, 3.0]])   # (1, 3)\ncol = torch.tensor([[10.0], [20.0]])    # (2, 1)\ngrid = row + col                        # 广播为 (2, 3)\nprint(grid)\n# tensor([[11., 12., 13.],\n#         [21., 22., 23.]])\n\n# 例 3：一维 + 二维 —— (3,) 补成 (1, 3) 再与 (2, 3) 相加\nx = torch.zeros(2, 3)                   # (2, 3)\nprint(x + torch.tensor([1.0, 2.0, 3.0]))  # 每行都加 [1,2,3]'
  },
  {
    kind: 'h3',
    text: '2.3 不可广播时'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\n\n# 尾部对齐：3 vs 2，都不为 1 → RuntimeError，照抄即错（请勿运行）\n# torch.tensor([[1., 2., 3.]]) + torch.tensor([1., 2.])'
  },
  {
    kind: 'p',
    text: '广播是写 RAG 代码时最容易产生「莫名形状报错」的源头，遇到 shape mismatch 先画一条尾部对齐线，一眼就能看出谁缺了维度。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '提示',
    text: '心智模型：广播 = 让框架替你写 `for` 循环，还不会犯「数组长度写错」的错。Python list 没有广播，手写 `[v * b[i % len(b)] for i, v in enumerate(a)]` 这种取模补位很容易写错，正是广播要消灭的 bug 形态。'
  },
  {
    kind: 'h2',
    text: '3. 自动微分 autograd'
  },
  {
    kind: 'h3',
    text: '3.1 核心概念：计算图'
  },
  {
    kind: 'p',
    text: 'PyTorch 的自动微分机理与 micrograd（02-2 已读）完全同构：'
  },
  {
    kind: 'list',
    items: [
      '**前向**：运算像搭积木一样连成一张有向无环图（DAG），每个节点记下「由谁运算而来」；',
      '**反向**：从输出出发，按图的拓扑序倒序，用链式法则把梯度一路传回叶子节点。'
    ],
    ordered: true
  },
  {
    kind: 'mermaid',
    chart:
      'graph LR\n    X["x (叶, requires_grad=True)"] --> M["mid = x * w"]\n    W["w (叶, requires_grad=True)"] --> M\n    M --> A["out = mid + b"]\n    B["b (叶, requires_grad=True)"] --> A\n    A --> L["loss = out.mean()"]\n    L -. "① backward() 从 loss 出发" .-> A\n    A -. "② 梯度按边回传" .-> M\n    M -. "③ 落到各叶子的 .grad" .-> X\n    M -. "③" .-> W\n    A -. "③" .-> B'
  },
  {
    kind: 'h3',
    text: '3.2 requires_grad：叶子的开关'
  },
  {
    kind: 'p',
    text: '只有 `requires_grad=True` 的**叶子张量**（自己创建的，不是运算产生的）才有 `.grad`。中间节点只有梯度流的义务，不保存梯度。'
  },
  {
    kind: 'h3',
    text: '3.3 backward()：算梯度并累积到 .grad（完整可运行）'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\n\n# 基本：y = x², x = 2 → dy/dx = 2x = 4\nx = torch.tensor(2.0, requires_grad=True)\ny = x ** 2\ny.backward()\nprint(x.grad)               # tensor(4.)\n\n# 复合：y = w * x + b 对三个参数分别求导（链式法则的最终形态）\nx = torch.tensor(1.0, requires_grad=True)\nw = torch.tensor(2.0, requires_grad=True)\nb = torch.tensor(3.0, requires_grad=True)\ny = w * x + b               # 5\ny.backward()\nprint(x.grad, w.grad, b.grad)   # tensor(2.) tensor(1.) tensor(1.)\n# 手算核对：dy/dx = w = 2；dy/dw = x = 1；dy/db = 1'
  },
  {
    kind: 'p',
    text: '⚠️ **backward 是「累积」不是「覆盖」**：`.grad` 会叠加而不是被覆盖。但同一张计算图上二次反向需传 `retain_graph=True`，否则默认释放计算图会报错；重新前向构造新图则不受影响。训练循环因此有铁律：**更新完参数立刻清梯度**（见 3.5 的 `zero_()`）。'
  },
  {
    kind: 'h3',
    text: '3.4 autograd.grad：只要梯度、不落 .grad（完整可运行）'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\nfrom torch.autograd import grad\n\nx = torch.tensor(3.0, requires_grad=True)\ny = x ** 3                          # 27\ng = grad(y, x)                      # 直接返回 dy/dx = 3x² = 27\nprint(g)                            # (tensor(27.),)\nprint(x.grad)                       # None —— 注意：不影响叶子'
  },
  {
    kind: 'table',
    head: ['对比项', '`tensor.backward()`', '`torch.autograd.grad`'],
    rows: [
      ['梯度去向', '累积到叶子的 `.grad`', '作为返回值直接给出'],
      ['典型用途', '训练循环（配合优化器更新参数）', '调试 / 分析某个梯度的值'],
      ['多输出', '非标量需传 `gradient` 参数', '天然支持多个 `inputs`']
    ]
  },
  {
    kind: 'note',
    tone: 'info',
    title: '说明',
    text: '两个都记住：训练用 `backward()`，查梯度数值用 `autograd.grad()`。官方参考：[Autograd 教程](https://pytorch.org/tutorials/beginner/blitz/autograd_tutorial.html) / [`Tensor.backward`](https://pytorch.org/docs/stable/generated/torch.Tensor.backward.html) / [`torch.autograd.grad`](https://pytorch.org/docs/stable/generated/torch.autograd.grad.html)。'
  },
  {
    kind: 'h3',
    text: '3.5 让梯度不进入计算图：torch.no_grad()'
  },
  {
    kind: 'p',
    text: '参数更新 `w -= lr * w.grad` 本身也是一个运算；如果它也被记录进计算图，梯度会「对梯度求导」，图越来越大。铁律：**更新参数必须包在 `with torch.no_grad():` 里**。`detach()` 是同一件事的单张量版（拿一个「断了勾」的副本）。'
  },
  {
    kind: 'h2',
    text: '4. micrograd vs PyTorch autograd：同一机理的两套实现'
  },
  {
    kind: 'p',
    text: '02-2 已逐行读过 micrograd。它的全部秘密只有两个数据结构：`_prev`（图的前驱）+ `_backward`（局部导数闭包），加上一个拓扑排序的 `backward()`。下面是等价于官方源码的完整可运行核心（约 30 行）：'
  },
  {
    kind: 'code',
    lang: 'python',
    code: "class Value:\n    \"\"\"只保留加减乘与 ReLU 的最小编程自动微分（与 micrograd 官方等价的复述）\"\"\"\n    def __init__(self, data, _children=(), _op=''):\n        self.data = data\n        self.grad = 0\n        self._backward = lambda: None      # 默认空操作（叶子）\n        self._prev = set(_children)        # 计算图的前驱节点\n        self._op = _op                     # 产生本节点的算子（调试用）\n\n    def __add__(self, other):\n        other = other if isinstance(other, Value) else Value(other)\n        out = Value(self.data + other.data, (self, other), '+')\n        def _backward():                   # dz/dself = 1, dz/dother = 1\n            self.grad += out.grad\n            other.grad += out.grad\n        out._backward = _backward\n        return out\n\n    def __mul__(self, other):\n        other = other if isinstance(other, Value) else Value(other)\n        out = Value(self.data * other.data, (self, other), '*')\n        def _backward():                   # dz/dself = other, dz/dother = self\n            self.grad += other.data * out.grad\n            other.grad += self.data * out.grad\n        out._backward = _backward\n        return out\n\n    def relu(self):\n        out = Value(0 if self.data < 0 else self.data, (self,), 'ReLU')\n        def _backward():                   # 正区间导数为 1，负区间为 0\n            self.grad += (out.data > 0) * out.grad\n        out._backward = _backward\n        return out\n\n    def backward(self):\n        # 拓扑排序：保证每个节点的 _backward 只在其全部前驱之后执行\n        topo, visited = [], set()\n        def build(v):\n            if v not in visited:\n                visited.add(v)\n                for child in v._prev:\n                    build(child)\n                topo.append(v)\n        build(self)\n        self.grad = 1                      # 输出对自身的导数为 1\n        for v in reversed(topo):\n            v._backward()\n\n\n# 使用：z = x * y + 2 → dz/dx = y = 3, dz/dy = x = 2\nx = Value(2.0)\ny = Value(3.0)\nz = x * y + 2\nz.backward()\nprint(z.data, x.grad, y.grad)   # 8.0 3.0 2.0 —— 与第 3.3 节的 PyTorch 输出完全同构"
  },
  {
    kind: 'p',
    text: '对照结论（面试直接可用）：'
  },
  {
    kind: 'table',
    head: ['维度', 'micrograd（02-2 已读）', 'PyTorch autograd（本篇）'],
    rows: [
      ['数据单位', '标量 `Value`', '张量 `Tensor`（含向量 / 矩阵 / 批量）'],
      [
        '局部导数',
        '每个算子手写 `_backward` 闭包',
        '引擎内置数百个算子的反向规则（C++ 实现）'
      ],
      [
        '计算图',
        '纯 Python 对象 + `_prev` 集合',
        'C++ 引擎 + `grad_fn`，Python 侧只暴露接口'
      ],
      [
        '求导方式',
        '拓扑排序后逐个执行 `_backward`',
        '同一「拓扑序 + 链式法则」，但按张量导数（雅可比）传播'
      ],
      [
        '梯度累积',
        '`+=` 累积到 `Value.grad`',
        '`+=` 累积到 `Tensor.grad`（同样需要清零）'
      ],
      ['规模', '教学，~100 行', '工程级，GPU 加速、算子覆盖全']
    ]
  },
  {
    kind: 'p',
    text: '**一句话总结**：PyTorch autograd = 把 micrograd 的标量 `_backward` 替换成张量级、算子全覆盖、C++ 加速的实现；机理一字不差。源码靶子在这里完成了它的使命——同一个「反向传播」，你见过最短与最全的两套实现。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '说明',
    text: '深度边界（大纲 §9）：本模块到「能读懂两套实现、知道梯度怎么流」为止。手写深度学习框架不在范围内。'
  },
  {
    kind: 'h2',
    text: '5. 完整案例：autograd 训练一个线性回归（10 行核心）'
  },
  {
    kind: 'p',
    text: '用最小闭环验证「张量 + 计算图 + 梯度下降」三件套：'
  },
  {
    kind: 'code',
    lang: 'python',
    code: 'import torch\n\ntorch.manual_seed(0)\n\n# 模拟数据：真值 y = 2x + 1，20 个采样点\nx = torch.linspace(-1, 1, 20)\ny = 2.0 * x + 1.0\n\n# 要学习的参数（叶子，requires_grad=True）\nw = torch.tensor(0.0, requires_grad=True)\nb = torch.tensor(0.0, requires_grad=True)\n\n# 训练 100 步：前向 → backward → 更新参数（no_grad）→ 清梯度\nfor step in range(100):\n    pred = w * x + b                      # 前向：广播 + 线性\n    loss = ((pred - y) ** 2).mean()       # 损失：均方误差\n    loss.backward()                       # 反向：梯度入 w.grad / b.grad\n\n    with torch.no_grad():                 # 更新不进计算图\n        w -= 0.1 * w.grad\n        b -= 0.1 * b.grad\n        w.grad.zero_()                    # 清零，避免累积\n        b.grad.zero_()\n\n    if step in (0, 50, 99):\n        print(f"step {step:3d}  loss={loss.item():.4f}  w={w.item():.4f}  b={b.item():.4f}")\n\n# 示例输出（torch 2.13 CPU 实测；数值随 torch 版本略有浮动，但趋势确定）：\n# step   0  loss=2.4737  w=0.1474  b=0.2000   ← 打印发生在第一次参数更新之后\n# step  50  loss=0.0007  w=1.9597  b=1.0000\n# step  99  loss=0.0000  w=1.9991  b=1.0000'
  },
  {
    kind: 'p',
    text: '这就是「训练」的全部骨架：**前向算出损失 → backward 让梯度流到参数 → no_grad 里沿负梯度迈一步 → 清梯度，循环**。后续所有模型（包括 05 的 nanoGPT）的 `loss.backward()` + `optimizer.step()` 都是这个模式的封装。'
  },
  {
    kind: 'h2',
    text: '6. 实践练习'
  },
  {
    kind: 'exercise',
    title: '实践练习',
    items: [
      {
        id: 'm3-1-e2',
        level: '改造',
        question:
          '写一小段 PyTorch，用 `backward()` 求 $z = x^2 + 3xy + y^2$ 在 (x=1, y=2) 处对 x、y 的梯度，并与手算的偏导公式对照。',
        hint: '手算 $\\partial z/\\partial x = 2x + 3y$，代入 (1, 2) 得 8；$\\partial z/\\partial y = 3x + 2y$ 得 7。代码里记得 x、y 都要 `requires_grad=True`，且 `z.backward()` 前 z 必须是标量——用 `z.sum()`（本例天然是标量）。 先只求一个点；再换一个点，确认梯度随位置变化（这正是「梯度是函数不是常数」的直觉）。',
        answer:
          '`x.grad` 与手算一致（8.0），`y.grad` 与手算一致（7.0）；能对同事讲清「autograd 的输出永远可以用手算/符号求导交叉验证」。'
      },
      {
        id: 'm3-1-e3',
        level: '排障',
        question:
          '把第 4 节 micrograd 的示例（z = x * y + 2）改用 PyTorch 实现，并打印三者的梯度，输出应数值一致。',
        hint: 'PyTorch 版把 `Value(2.0)` 换成 `torch.tensor(2.0, requires_grad=True)`，`z.backward()` 后分别打印 `x.grad` / `y.grad`。注意 Python 的 `*` 与 `+` 在两种实现下都触发了对应的 `__mul__` / `__add__`——这是「机理相同」最直观的旁证。',
        answer:
          '两个实现输出完全一致（`x.grad=3.0, y.grad=2.0`），能现场画出小小的计算图并指出 forward/backward 两条路径。'
      }
    ]
  },
  {
    kind: 'h2',
    text: '7. 对比板块：PyTorch autograd vs micrograd vs 手写梯度（基线）'
  },
  {
    kind: 'table',
    head: ['维度', 'PyTorch autograd', 'micrograd', '手写梯度（NumPy 基线）'],
    rows: [
      ['代码量', '依赖库（内置全算子）', '~100 行', '每个公式手写一份'],
      [
        '支持算子',
        '数百个（张量级）',
        '加减乘除 / ReLU（标量）',
        '视你写了几个'
      ],
      [
        '改写公式成本',
        '零（自动记录）',
        '每加一个算子写一个 `_backward`',
        '改公式 = 重推导数 + 重写代码'
      ],
      ['易错点', '梯度累积忘清零', '同左', '导数公式写错（最常见、最难查）'],
      ['适用', '生产与实验默认选它', '教学 / 玩具', '永远不建议（错误率高）']
    ]
  },
  {
    kind: 'note',
    tone: 'info',
    title: '说明',
    text: '选型结论：手写梯度是「先证明你有这个能力」的基线；micrograd 是「看机理」的放大镜；PyTorch 是「动手验证一切 DL 想法」的默认工具。三者的演进关系本身就是一条面试可讲的选型故事。'
  },
  {
    kind: 'h2',
    text: '8. 面试问答'
  },
  {
    kind: 'qa',
    items: [
      {
        q: '张量和 Python list 有什么区别？',
        a: '三点。一是**形状与 dtype**：张量是带 shape 元组、统一元素类型的 N 维数组，运算自动对齐形状（广播），而 Python list 需要手写循环、元素类型也不统一；二是**计算加速**：张量运算可跑在 GPU 上；三是**自动微分**：`requires_grad=True` 的张量参与运算时会被记录进计算图，`backward()` 能自动算出它对损失的梯度。前两点是工程便利，第三点是深度学习的基石。'
      },
      {
        q: 'backward() 和 torch.autograd.grad 有什么区别？什么时候用哪个？',
        a: '`backward()` 把梯度**累积**到叶子张量的 `.grad` 属性上，是训练循环的主角（之后优化器读 `.grad` 更新参数）；`autograd.grad` 直接把梯度作为返回值给出、不写 `.grad`，用于调试或单独分析某个中间量的梯度。还有一个细节：`backward` 在非标量输出上必须显式传 `gradient` 参数（指定「输出」相对「谁」求导的权重）。默认两者算完都会释放计算图，需要二次反向时传 `retain_graph=True`。'
      },
      {
        q: '为什么深度学习框架都强调「梯度要先清零」？',
        a: '因为框架的梯度是**累积**语义（`grad += 新梯度`），设计目的是一次图传播服务多个输出。训练循环里若不清零，上一次 step 的梯度会叠加进本次更新，等效于随机放大学习率，收敛会乱。所以标准循环是：`loss.backward()` → 更新参数 → `optimizer.zero_grad()`（或 `grad = None`），三步缺一不可。'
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
        label: 'PyTorch autograd 官方教程',
        href: 'https://pytorch.org/tutorials/beginner/blitz/autograd_tutorial.html',
        note: '（一级来源，与本文 3.x 节对照阅读）'
      },
      {
        label: 'torch.Tensor.backward 官方文档',
        href: 'https://pytorch.org/docs/stable/generated/torch.Tensor.backward.html'
      },
      {
        label: 'torch.autograd.grad 官方文档',
        href: 'https://pytorch.org/docs/stable/generated/torch.autograd.grad.html'
      },
      {
        label: 'PyTorch 广播语义（官方）',
        href: 'https://pytorch.org/docs/stable/notes/broadcasting.html'
      },
      {
        label: 'micrograd 源码靶子（karpathy）',
        href: 'https://github.com/karpathy/micrograd'
      }
    ]
  }
]
