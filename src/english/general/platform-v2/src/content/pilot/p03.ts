import {
  chunks,
  defineLesson,
  drill,
  exercise,
  grammar,
  output,
  passage,
  vocab
} from '../../data/builders.ts'

export const p03 = defineLesson({
  id: 'p03',
  title: 'The Library Hold Queue',
  topic: 'society-culture',
  minutes: 30,
  sessions: 3,
  targetPatterns: ['被动语态', '现在完成'],
  canDo: ['能用被动描述一个流程', '能用现在完成说等待与变化'],
  blocks: [
    passage({
      title: 'The Library Hold Queue',
      sentences: [
        {
          en: 'The library closes at nine, but the work is not finished.',
          zh: '图书馆九点关门，但工作还没结束。'
        },
        {
          en: 'A cart of returned books waits behind the desk.',
          zh: '一车归还的书在服务台后面等着。'
        },
        {
          en: 'Each book is checked in, wiped, and sorted by call number.',
          zh: '每本书都要登记、擦拭，再按索书号归类。'
        },
        {
          en: 'This copy of The Little Prince has been requested by four people.',
          zh: '这本《小王子》已经被四个人预约了。'
        },
        {
          en: 'It is placed on a shelf with a yellow slip.',
          zh: '它被放到架子上，附一张黄色便签。'
        },
        {
          en: 'The slip shows the name of the next reader.',
          zh: '便签上写着下一位读者的名字。'
        },
        {
          en: 'Every morning, the queue is printed and folded.',
          zh: '每天早上，预约队列会被打印、折好。'
        },
        {
          en: 'The first name on the list is called, then the second.',
          zh: '先叫名单上的第一个名字，再叫第二个。'
        },
        {
          en: 'A book has been waiting on the hold shelf for three days.',
          zh: '有一本书已经在预约架上等了三天。'
        },
        {
          en: 'If nobody picks it up, it goes back to the stacks.',
          zh: '如果没人来取，它就回到书库。'
        },
        {
          en: 'Today, a woman arrives with her daughter.',
          zh: '今天，一位女士带着女儿来了。'
        },
        {
          en: 'She has waited two weeks for this copy.',
          zh: '她为这本书等了两周。'
        },
        {
          en: 'The librarian scans her card and hands her the book.',
          zh: '图书管理员扫了她的卡，把书递给她。'
        },
        {
          en: '"It has been on the shelf since Monday," she says.',
          zh: '“它从周一就在架上了，”她说。'
        },
        {
          en: 'The daughter opens it at once and reads the first page.',
          zh: '女儿立刻翻开，读起第一页。'
        },
        {
          en: 'The mother smiles and says they will bring it back on time.',
          zh: '母亲笑着说她们会按时还。'
        },
        {
          en: 'The book has travelled through many hands.',
          zh: '这本书经过了许多人的手。'
        },
        {
          en: 'Now it will travel home with them.',
          zh: '现在它要跟她们回家了。'
        },
        {
          en: 'Tomorrow, another name will move to the top of the queue.',
          zh: '明天，另一个名字会排到队列最前面。'
        }
      ]
    }),
    vocab([
      {
        word: 'hold',
        phonetic: '/həʊld/',
        meaning: 'n. 预约保留；v. 拿着',
        example: 'A book has been waiting on the hold shelf for three days.',
        collocation: 'on the hold shelf'
      },
      {
        word: 'queue',
        phonetic: '/kjuː/',
        meaning: 'n. 队列；v. 排队',
        example: 'Every morning, the queue is printed and folded.',
        collocation: 'join the queue'
      },
      {
        word: 'slip',
        phonetic: '/slɪp/',
        meaning: 'n. 小纸条；便签',
        example: 'It is placed on a shelf with a yellow slip.',
        collocation: 'a yellow slip'
      },
      {
        word: 'stacks',
        phonetic: '/stæks/',
        meaning: 'n. 书库；一排排书架',
        example: 'If nobody picks it up, it goes back to the stacks.',
        collocation: 'back to the stacks'
      },
      {
        word: 'librarian',
        phonetic: '/laɪˈbreəriən/',
        meaning: 'n. 图书管理员',
        example: 'The librarian scans her card and hands her the book.',
        collocation: 'the school librarian'
      },
      {
        word: 'scan',
        phonetic: '/skæn/',
        meaning: 'v. 扫描；快速浏览',
        example: 'The librarian scans her card and hands her the book.',
        collocation: 'scan a card'
      },
      {
        word: 'request',
        phonetic: '/rɪˈkwest/',
        meaning: 'v. 预约；请求',
        example:
          'This copy of The Little Prince has been requested by four people.',
        collocation: 'request a book'
      }
    ]),
    chunks([
      {
        text: 'checked in',
        frame: 'check in',
        note: '登记、办理入库；酒店入住也用这个词。'
      },
      {
        text: 'sorted by call number',
        frame: 'sort by + 标准',
        note: '按某个标准分类，用 by。'
      },
      {
        text: 'has been requested by',
        frame: 'has / have been + 过去分词',
        note: '现在完成被动：既说“被预约”，也说“到现在为止”。'
      },
      {
        text: 'on the hold shelf',
        frame: 'on the + 名词 + shelf',
        note: '预约保留架；hold 在这里是“保留”，不是“抓住”。'
      },
      {
        text: 'picks it up',
        frame: 'pick up + 代词',
        note: '代词要放在中间：pick it up，不说 pick up it。'
      },
      {
        text: 'move to the top of the queue',
        frame: 'move to the top of + 名词',
        note: '排到最前面；queue 比 line 更常用于英式英语。'
      }
    ]),
    output({
      id: 'p03-writing',
      kind: 'writing',
      prompt:
        '用 5 句话说明你等一本书或一件东西的流程：怎么申请、它现在在哪里、你等了多久、什么时候能拿到。',
      sample:
        'I requested the book online last week.\nIt has been sent to the small library near my home.\nI have waited six days for it.\nA message will be sent to me when it arrives.\nI will pick it up at the front desk.',
      checklist: [
        '至少一句交代你怎么申请',
        '至少一句说清它现在在哪里',
        '至少一句用现在完成说等待多久',
        '至少一句用被动说明流程'
      ]
    }),
    output({
      id: 'p03-retell',
      kind: 'retell',
      prompt:
        '把下面 5 句译成英文，尽量用课文里的说法：\n1. 每本书都要登记、擦拭，再按索书号归类。\n2. 这本《小王子》已经被四个人预约了。\n3. 有一本书已经在预约架上等了三天。\n4. 如果没人来取，它就回到书库。\n5. 图书管理员扫了她的卡，把书递给她。',
      sample:
        'Each book is checked in, wiped, and sorted by call number.\nThis copy of The Little Prince has been requested by four people.\nA book has been waiting on the hold shelf for three days.\nIf nobody picks it up, it goes back to the stacks.\nThe librarian scans her card and hands her the book.',
      checklist: [
        '五句都写完整，能独立成立',
        '流程动作用被动，等待用现在完成',
        '先写完再看参考，不边看边抄'
      ]
    }),
    drill([
      {
        id: 'p03-d1',
        mode: 'spelling',
        prompt: 'queue',
        hint: '队列',
        answer: 'queue'
      },
      {
        id: 'p03-d2',
        mode: 'spelling',
        prompt: 'slip',
        hint: '便签',
        answer: 'slip'
      },
      {
        id: 'p03-d3',
        mode: 'spelling',
        prompt: 'stacks',
        hint: '书库',
        answer: 'stacks'
      },
      {
        id: 'p03-d4',
        mode: 'spelling',
        prompt: 'librarian',
        hint: '图书管理员',
        answer: 'librarian'
      },
      {
        id: 'p03-d5',
        mode: 'dictation',
        prompt: 'Each book is checked in, wiped, and sorted by call number.',
        hint: '每本书都要登记、擦拭，再按索书号归类。',
        answer: 'Each book is checked in, wiped, and sorted by call number.'
      },
      {
        id: 'p03-d6',
        mode: 'dictation',
        prompt: 'A book has been waiting on the hold shelf for three days.',
        hint: '有一本书已经在预约架上等了三天。',
        answer: 'A book has been waiting on the hold shelf for three days.'
      },
      {
        id: 'p03-d7',
        mode: 'recall',
        prompt: '这本《小王子》已经被四个人预约了。',
        hint: 'This copy of The Little Prince ...',
        answer:
          'This copy of The Little Prince has been requested by four people.'
      },
      {
        id: 'p03-d8',
        mode: 'recall',
        prompt: '图书管理员扫了她的卡，把书递给她。',
        hint: 'The librarian ...',
        answer: 'The librarian scans her card and hands her the book.'
      }
    ]),
    grammar('passive-and-perfect'),
    exercise('理解与形式', [
      {
        id: 'p03-e1',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '如果没人来取预约的书，会发生什么？',
        options: ['回到书库', '被直接扔掉', '一直放在架上', '转给作者'],
        answer: '回到书库',
        solution: 'If nobody picks it up, it goes back to the stacks.'
      },
      {
        id: 'p03-e2',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '这位女士为这本书等了多久？',
        options: ['两周', '三天', '一周', '一个月'],
        answer: '两周',
        solution: 'She has waited two weeks for this copy.'
      },
      {
        id: 'p03-e3',
        kind: 'annotate',
        focus: 'comprehension',
        level: '强化',
        question: '用一句英文说明：Why is this book put on the hold shelf?',
        answer:
          'Because four people have requested it, and the next reader is waiting.',
        solution:
          '参考答案不唯一。能写出 it has been requested / someone is waiting for it / the next reader 都算对。'
      },
      {
        id: 'p03-e4',
        kind: 'choice',
        focus: 'form',
        level: '基础',
        question: 'This copy of The Little Prince ___ by four people.',
        options: [
          'has been requested',
          'has requested',
          'is requesting',
          'requested'
        ],
        answer: 'has been requested',
        solution: '书是被预约的，且到目前有四个人，用现在完成被动。'
      },
      {
        id: 'p03-e5',
        kind: 'fill',
        focus: 'form',
        level: '基础',
        question: 'Every morning, the queue ___ (print) and folded.',
        answer: 'is printed',
        solution: '队列是被打印的，用一般现在被动：is + 过去分词。'
      },
      {
        id: 'p03-e6',
        kind: 'correction',
        focus: 'form',
        level: '基础',
        question: '改错：The book has requested by four people.',
        answer: 'The book has been requested by four people.',
        solution: '被动语态需要 be 的过去分词 been；has requested 是主动完成。'
      },
      {
        id: 'p03-e7',
        kind: 'annotate',
        focus: 'form',
        level: '强化',
        question:
          '划分成分：The librarian scans her card and hands her the book.',
        answer:
          'The librarian（主语）+ scans her card（谓语 1 + 宾语）+ and hands her the book（谓语 2 + 双宾）',
        solution:
          '两个谓语并列；hand sb sth 是双宾结构，可改写为 hands the book to her。'
      }
    ])
  ]
})
