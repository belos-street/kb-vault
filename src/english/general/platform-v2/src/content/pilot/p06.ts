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

export const p06 = defineLesson({
  id: 'p06',
  title: 'The Sunday Market',
  topic: 'travel-place',
  minutes: 30,
  sessions: 3,
  targetPatterns: ['一般过去', '数量表达'],
  canDo: ['能叙述一次过去的经历', '能使用数量词与量词'],
  blocks: [
    passage({
      title: 'The Sunday Market',
      sentences: [
        {
          en: 'On Sunday morning, the market opens before seven.',
          zh: '周日早上，市场七点前就开了。'
        },
        {
          en: 'Farmers arrive in old vans and unload wooden boxes.',
          zh: '农民开着旧货车来，卸下木箱。'
        },
        {
          en: 'The air smells of coffee, bread, and wet leaves.',
          zh: '空气里有咖啡、面包和湿叶子的味道。'
        },
        {
          en: 'A woman named Rosa sells eggs and honey at the corner stall.',
          zh: '一位叫罗莎的女士在角落的摊位上卖鸡蛋和蜂蜜。'
        },
        {
          en: 'She has kept the same stall for twelve years.',
          zh: '她在同一个摊位卖了十二年。'
        },
        {
          en: 'Last week, a storm broke two of her tables.',
          zh: '上周，一场暴风雨弄坏了她两张桌子。'
        },
        {
          en: 'Her son fixed them with wood from an old door.',
          zh: '她儿子用一扇旧门的木料把它们修好了。'
        },
        {
          en: 'By nine, the narrow street is crowded.',
          zh: '到九点，狭窄的街道就挤满了人。'
        },
        {
          en: 'People move slowly between the stalls, carrying cloth bags.',
          zh: '人们提着布袋，在摊位间慢慢移动。'
        },
        {
          en: 'A man bargains for a basket of peaches.',
          zh: '一个男人为一篮桃子讨价还价。'
        },
        {
          en: 'He offers half the price, and the vendor laughs.',
          zh: '他出价一半，摊主笑了。'
        },
        {
          en: 'In the end, they agree on a few coins less.',
          zh: '最后，他们以少几个硬币的价格成交。'
        },
        {
          en: 'A child samples a piece of cheese and asks for more.',
          zh: '一个孩子尝了一块奶酪，还要更多。'
        },
        {
          en: 'The vendor gives her a second piece for free.',
          zh: '摊主又免费给了她一块。'
        },
        {
          en: 'Some stalls sell out before noon.',
          zh: '有些摊位中午前就卖光了。'
        },
        {
          en: 'Others stay open until the light fades.',
          zh: '其他的开到天光暗下来。'
        },
        {
          en: "Rosa counts her money and writes the day's numbers in a small book.",
          zh: '罗莎数了钱，把当天的数字写进一个小本子。'
        },
        {
          en: 'She sold three hundred eggs and fourteen jars of honey.',
          zh: '她卖了三百个鸡蛋和十四罐蜂蜜。'
        },
        {
          en: 'Then she packs the empty boxes and drives home.',
          zh: '然后她收好空箱子，开车回家。'
        }
      ]
    }),
    vocab([
      {
        word: 'stall',
        phonetic: '/stɔːl/',
        meaning: 'n. 摊位',
        example: 'A woman named Rosa sells eggs and honey at the corner stall.',
        collocation: 'a market stall'
      },
      {
        word: 'vendor',
        phonetic: '/ˈvendər/',
        meaning: 'n. 摊主；小贩',
        example: 'He offers half the price, and the vendor laughs.',
        collocation: 'a street vendor'
      },
      {
        word: 'bargain',
        phonetic: '/ˈbɑːɡɪn/',
        meaning: 'v. 讨价还价；n. 便宜货',
        example: 'A man bargains for a basket of peaches.',
        collocation: 'bargain with sb'
      },
      {
        word: 'sample',
        phonetic: '/ˈsɑːmpl/',
        meaning: 'v. 品尝；抽样',
        example: 'A child samples a piece of cheese and asks for more.',
        collocation: 'sample the food'
      },
      {
        word: 'jar',
        phonetic: '/dʒɑːr/',
        meaning: 'n. 罐子',
        example: 'She sold three hundred eggs and fourteen jars of honey.',
        collocation: 'a jar of honey'
      },
      {
        word: 'storm',
        phonetic: '/stɔːm/',
        meaning: 'n. 暴风雨',
        example: 'Last week, a storm broke two of her tables.',
        collocation: 'a heavy storm'
      },
      {
        word: 'coin',
        phonetic: '/kɔɪn/',
        meaning: 'n. 硬币',
        example: 'In the end, they agree on a few coins less.',
        collocation: 'a few coins'
      }
    ]),
    chunks([
      {
        text: 'smells of coffee, bread, and wet leaves',
        frame: 'smell of + 名词',
        note: '有……的气味，用 of，不用 like（like 更像“闻起来像”）。'
      },
      {
        text: 'By nine',
        frame: 'by + 时间点',
        note: '到某个时间为止，常与完成或状态连用。'
      },
      {
        text: 'In the end',
        frame: 'in the end',
        note: '最终；区别于 at the end of（在……的末尾）。'
      },
      {
        text: 'agree on a few coins less',
        frame: 'agree on + 结果',
        note: '就价格达成一致用 agree on。'
      },
      {
        text: 'sell out',
        frame: 'sell out',
        note: '卖光；主语是商品或摊位，常用主动。'
      },
      {
        text: 'for free',
        frame: 'for free',
        note: '免费；不说 for free of charge。'
      }
    ]),
    output({
      id: 'p06-writing',
      kind: 'writing',
      prompt:
        '用 5 句话叙述你最近一次逛市场或夜市的经历：什么时候、买了什么、和谁、发生了什么、最后怎么回家。',
      sample:
        'Last Saturday, I went to the night market with my sister.\nWe bought two boxes of strawberries and a bag of nuts.\nA vendor gave us a free piece of cake.\nIt started to rain, so we shared one umbrella.\nWe took the last bus home at eleven.',
      checklist: [
        '动词用一般过去，形式要对',
        '至少两处数量表达（数字、量词或 a few / a little）',
        '至少一句写一个具体的细节，不写“很好吃”这类空话',
        '结尾交代怎么回家'
      ]
    }),
    output({
      id: 'p06-retell',
      kind: 'retell',
      prompt:
        '把下面 5 句译成英文，尽量用课文里的说法：\n1. 上周，一场暴风雨弄坏了她两张桌子。\n2. 她儿子用一扇旧门的木料把它们修好了。\n3. 到九点，狭窄的街道就挤满了人。\n4. 最后，他们以少几个硬币的价格成交。\n5. 她卖了三百个鸡蛋和十四罐蜂蜜。',
      sample:
        'Last week, a storm broke two of her tables.\nHer son fixed them with wood from an old door.\nBy nine, the narrow street is crowded.\nIn the end, they agree on a few coins less.\nShe sold three hundred eggs and fourteen jars of honey.',
      checklist: [
        '五句都写完整，能独立成立',
        '过去的动作用一般过去',
        '数量表达检查单复数与量词',
        '先写完再看参考，不边看边抄'
      ]
    }),
    drill([
      {
        id: 'p06-d1',
        mode: 'spelling',
        prompt: 'stall',
        hint: '摊位',
        answer: 'stall'
      },
      {
        id: 'p06-d2',
        mode: 'spelling',
        prompt: 'vendor',
        hint: '摊主',
        answer: 'vendor'
      },
      {
        id: 'p06-d3',
        mode: 'spelling',
        prompt: 'storm',
        hint: '暴风雨',
        answer: 'storm'
      },
      {
        id: 'p06-d4',
        mode: 'spelling',
        prompt: 'price',
        hint: '价格',
        answer: 'price'
      },
      {
        id: 'p06-d5',
        mode: 'dictation',
        prompt: 'The air smells of coffee, bread, and wet leaves.',
        hint: '空气里有咖啡、面包和湿叶子的味道。',
        answer: 'The air smells of coffee, bread, and wet leaves.'
      },
      {
        id: 'p06-d6',
        mode: 'dictation',
        prompt: 'She sold three hundred eggs and fourteen jars of honey.',
        hint: '她卖了三百个鸡蛋和十四罐蜂蜜。',
        answer: 'She sold three hundred eggs and fourteen jars of honey.'
      },
      {
        id: 'p06-d7',
        mode: 'recall',
        prompt: '她在同一个摊位卖了十二年。',
        hint: 'She has kept ...',
        answer: 'She has kept the same stall for twelve years.'
      },
      {
        id: 'p06-d8',
        mode: 'recall',
        prompt: '有些摊位中午前就卖光了。',
        hint: 'Some stalls ...',
        answer: 'Some stalls sell out before noon.'
      }
    ]),
    grammar('past-simple-quantifiers'),
    exercise('理解与形式', [
      {
        id: 'p06-e1',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '罗莎在同一个摊位卖了多少年？',
        options: ['十二年', '十二天', '两年', '二十年'],
        answer: '十二年',
        solution: 'She has kept the same stall for twelve years.'
      },
      {
        id: 'p06-e2',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '暴风雨弄坏的桌子是谁修好的？',
        options: ['她的儿子', '罗莎', '邻居', '市场管理员'],
        answer: '她的儿子',
        solution: 'Her son fixed them with wood from an old door.'
      },
      {
        id: 'p06-e3',
        kind: 'annotate',
        focus: 'comprehension',
        level: '强化',
        question: '用一句英文说明：How does Rosa record the day’s sales?',
        answer: 'She writes the day’s numbers in a small book.',
        solution:
          '参考答案不唯一。能写出 writes the numbers / in a small book 都算对。'
      },
      {
        id: 'p06-e4',
        kind: 'choice',
        focus: 'form',
        level: '基础',
        question: 'Last week, a storm ___ two of her tables.',
        options: ['broke', 'breaks', 'break', 'is breaking'],
        answer: 'broke',
        solution: 'Last week 是明确过去时间，用一般过去 broke。'
      },
      {
        id: 'p06-e5',
        kind: 'fill',
        focus: 'form',
        level: '基础',
        question: 'She sold three hundred ___ (egg).',
        answer: 'eggs',
        solution: 'three hundred 后接可数名词复数。'
      },
      {
        id: 'p06-e6',
        kind: 'correction',
        focus: 'form',
        level: '基础',
        question: '改错：She sold three hundreds eggs.',
        answer: 'She sold three hundred eggs.',
        solution: 'hundred 前有具体数字时不加 -s；三百是 three hundred。'
      },
      {
        id: 'p06-e7',
        kind: 'annotate',
        focus: 'form',
        level: '强化',
        question:
          '划分成分：Farmers arrive in old vans and unload wooden boxes.',
        answer:
          'Farmers（主语）+ arrive（谓语 1）+ in old vans（状语）+ and unload（谓语 2）+ wooden boxes（宾语）',
        solution:
          '两个谓语并列：arrive 不及物，unload 及物；in old vans 表示方式。'
      }
    ])
  ]
})
