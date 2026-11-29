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

export const p02 = defineLesson({
  id: 'p02',
  title: 'The Night Bus',
  topic: 'travel-place',
  minutes: 30,
  sessions: 3,
  targetPatterns: ['一般现在', '现在进行', 'when / while'],
  canDo: ['能区分习惯动作与正在发生的动作', '能用 when / while 讲一段夜归'],
  blocks: [
    passage({
      title: 'The Night Bus',
      sentences: [
        {
          en: 'At half past eleven, the last bus leaves the terminal.',
          zh: '十一点半，末班车离开终点站。'
        },
        {
          en: 'Most seats are empty, but a few people are still awake.',
          zh: '大多数座位空着，但还有几个人醒着。'
        },
        {
          en: 'A nurse is coming home from a long shift; she is watching the dark streets.',
          zh: '一位护士下了长班回家，她看着黑下来的街道。'
        },
        {
          en: 'A student is typing on a laptop, trying to finish an essay.',
          zh: '一个学生在笔记本上打字，想赶完一篇论文。'
        },
        {
          en: 'The driver, Mr. Chen, knows every stop by heart.',
          zh: '司机陈先生记得每一站。'
        },
        {
          en: 'He drives the same route six nights a week.',
          zh: '他一周六个晚上开同一条路线。'
        },
        {
          en: 'When the bus reaches the river, the lights of the city open up.',
          zh: '公交车到河边时，城市的灯光铺展开来。'
        },
        {
          en: 'While the engine hums, nobody speaks.',
          zh: '发动机嗡嗡响着，没有人说话。'
        },
        {
          en: 'At each stop, the doors open and close with a soft hiss.',
          zh: '每到一站，车门伴着轻轻的嘶声开合。'
        },
        {
          en: 'Some passengers get off; a few get on.',
          zh: '一些乘客下车，几个人上车。'
        },
        {
          en: 'A man in a yellow jacket is waiting under a broken streetlight.',
          zh: '一个穿黄夹克的男人在坏掉的路灯下等车。'
        },
        {
          en: 'He waves, and the bus slows down.',
          zh: '他招手，车慢了下来。'
        },
        {
          en: 'He asks the driver whether the bus goes to the hospital.',
          zh: '他问司机这趟车到不到医院。'
        },
        {
          en: 'Mr. Chen nods and says, "Two more stops."',
          zh: '陈先生点头说：“还有两站。”'
        },
        {
          en: 'The man sits down and falls asleep at once.',
          zh: '男人坐下，立刻就睡着了。'
        },
        {
          en: 'At the last stop, Mr. Chen turns off the engine and checks the empty seats.',
          zh: '到终点站，陈先生关掉发动机，检查空座位。'
        },
        {
          en: 'He finds a pair of gloves and puts them on the dashboard.',
          zh: '他找到一副手套，把它们放在仪表盘上。'
        },
        {
          en: 'Tomorrow, someone will come back for them.',
          zh: '明天，会有人回来找它们。'
        },
        {
          en: 'Then he walks home through the quiet streets.',
          zh: '然后他穿过安静的街道走回家。'
        }
      ]
    }),
    vocab([
      {
        word: 'terminal',
        phonetic: '/ˈtɜːmɪnl/',
        meaning: 'n. 终点站；航站楼',
        example: 'At half past eleven, the last bus leaves the terminal.',
        collocation: 'the bus terminal'
      },
      {
        word: 'shift',
        phonetic: '/ʃɪft/',
        meaning: 'n. 班次；轮班',
        example:
          'A nurse is coming home from a long shift; she is watching the dark streets.',
        collocation: 'a night shift'
      },
      {
        word: 'route',
        phonetic: '/ruːt/',
        meaning: 'n. 路线',
        example: 'He drives the same route six nights a week.',
        collocation: 'the same route'
      },
      {
        word: 'hiss',
        phonetic: '/hɪs/',
        meaning: 'n. 嘶嘶声',
        example: 'At each stop, the doors open and close with a soft hiss.',
        collocation: 'a soft hiss'
      },
      {
        word: 'passenger',
        phonetic: '/ˈpæsɪndʒər/',
        meaning: 'n. 乘客',
        example: 'Some passengers get off; a few get on.',
        collocation: 'a bus passenger'
      },
      {
        word: 'streetlight',
        phonetic: '/ˈstriːtlaɪt/',
        meaning: 'n. 路灯',
        example:
          'A man in a yellow jacket is waiting under a broken streetlight.',
        collocation: 'a broken streetlight'
      },
      {
        word: 'engine',
        phonetic: '/ˈendʒɪn/',
        meaning: 'n. 发动机',
        example:
          'At the last stop, Mr. Chen turns off the engine and checks the empty seats.',
        collocation: 'turn off the engine'
      },
      {
        word: 'dashboard',
        phonetic: '/ˈdæʃbɔːd/',
        meaning: 'n. 仪表盘',
        example: 'He finds a pair of gloves and puts them on the dashboard.',
        collocation: 'on the dashboard'
      }
    ]),
    chunks([
      {
        text: 'leaves the terminal',
        frame: 'leave + 地点',
        note: '出发用 leave，不用 go out。'
      },
      {
        text: 'knows every stop by heart',
        frame: 'know sth by heart',
        note: '不是“用心知道”，而是记得很熟、背得下来。'
      },
      {
        text: 'the lights of the city open up',
        frame: 'open up',
        note: '视野打开、景色铺展开，比 see the lights 更有画面。'
      },
      {
        text: 'with a soft hiss',
        frame: 'with + 名词',
        note: '用声音描写动作，比 loudly / quietly 更具体。'
      },
      {
        text: 'falls asleep at once',
        frame: 'at once',
        note: '立刻，等于 immediately；不要写成 at once time。'
      },
      {
        text: 'come back for them',
        frame: 'come back for + 名词',
        note: '回来取某物用 for，不用 take。'
      }
    ]),
    output({
      id: 'p02-writing',
      kind: 'writing',
      prompt:
        '用 5 句话写你深夜回家的一段路：几点出发、车上有什么人、你在做什么、下车后看到什么。',
      sample:
        'The last train leaves the station at eleven.\nA cleaner is sleeping in the corner.\nI am reading the same page again and again.\nWhen I get off, the street is empty.\nI walk home under the yellow lights.',
      checklist: [
        '至少一句交代时间和地点',
        '至少一句写车上一个具体的人，他在做什么',
        '至少一句写你自己正在做的事',
        '至少一句用 when / while 交代两个动作的关系'
      ]
    }),
    output({
      id: 'p02-retell',
      kind: 'retell',
      prompt:
        '把下面 5 句译成英文，尽量用课文里的说法：\n1. 十一点半，末班车离开终点站。\n2. 陈先生一周六个晚上开同一条路线。\n3. 公交车到河边时，城市的灯光铺展开来。\n4. 一个穿黄夹克的男人在坏掉的路灯下等车。\n5. 到终点站，陈先生关掉发动机，检查空座位。',
      sample:
        'At half past eleven, the last bus leaves the terminal.\nHe drives the same route six nights a week.\nWhen the bus reaches the river, the lights of the city open up.\nA man in a yellow jacket is waiting under a broken streetlight.\nAt the last stop, Mr. Chen turns off the engine and checks the empty seats.',
      checklist: [
        '五句都写完整，能独立成立',
        '习惯动作用一般现在，正在发生用现在进行',
        '先写完再看参考，不边看边抄'
      ]
    }),
    drill([
      {
        id: 'p02-d1',
        mode: 'spelling',
        prompt: 'terminal',
        hint: '终点站',
        answer: 'terminal'
      },
      {
        id: 'p02-d2',
        mode: 'spelling',
        prompt: 'route',
        hint: '路线',
        answer: 'route'
      },
      {
        id: 'p02-d3',
        mode: 'spelling',
        prompt: 'engine',
        hint: '发动机',
        answer: 'engine'
      },
      {
        id: 'p02-d4',
        mode: 'spelling',
        prompt: 'dashboard',
        hint: '仪表盘',
        answer: 'dashboard'
      },
      {
        id: 'p02-d5',
        mode: 'dictation',
        prompt: 'At half past eleven, the last bus leaves the terminal.',
        hint: '十一点半，末班车离开终点站。',
        answer: 'At half past eleven, the last bus leaves the terminal.'
      },
      {
        id: 'p02-d6',
        mode: 'dictation',
        prompt: 'The man sits down and falls asleep at once.',
        hint: '男人坐下，立刻就睡着了。',
        answer: 'The man sits down and falls asleep at once.'
      },
      {
        id: 'p02-d7',
        mode: 'recall',
        prompt: '他一周六个晚上开同一条路线。',
        hint: 'He drives ...',
        answer: 'He drives the same route six nights a week.'
      },
      {
        id: 'p02-d8',
        mode: 'recall',
        prompt: '一个穿黄夹克的男人在坏掉的路灯下等车。',
        hint: 'A man in a yellow jacket ...',
        answer:
          'A man in a yellow jacket is waiting under a broken streetlight.'
      }
    ]),
    grammar('present-vs-progressive'),
    exercise('理解与形式', [
      {
        id: 'p02-e1',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '公交车为什么慢了下来？',
        options: ['有人招手', '到了终点站', '司机看到红灯', '有人下车'],
        answer: '有人招手',
        solution: 'He waves, and the bus slows down.'
      },
      {
        id: 'p02-e2',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '在最后一站，陈先生找到了什么？',
        options: ['一副手套', '一把伞', '一个钱包', '一本书'],
        answer: '一副手套',
        solution: 'He finds a pair of gloves and puts them on the dashboard.'
      },
      {
        id: 'p02-e3',
        kind: 'annotate',
        focus: 'comprehension',
        level: '强化',
        question:
          '用一句英文说明：Why does Mr. Chen put the gloves on the dashboard?',
        answer: 'So the owner can find them when he comes back tomorrow.',
        solution:
          '参考答案不唯一。能写出 for the owner / so someone can find them / tomorrow 都算对；只写 he likes gloves 不算。'
      },
      {
        id: 'p02-e4',
        kind: 'choice',
        focus: 'form',
        level: '基础',
        question: 'A nurse ___ home from a long shift now.',
        options: ['is coming', 'comes', 'come', 'coming'],
        answer: 'is coming',
        solution: 'now 表示此刻正在发生，用现在进行。'
      },
      {
        id: 'p02-e5',
        kind: 'fill',
        focus: 'form',
        level: '基础',
        question: 'He ___ the same route six nights a week.',
        answer: 'drives',
        solution: 'six nights a week 是习惯，用一般现在；主语 he，动词加 -s。'
      },
      {
        id: 'p02-e6',
        kind: 'correction',
        focus: 'form',
        level: '基础',
        question: '改错：She is coming home from a long shift every night.',
        answer: 'She comes home from a long shift every night.',
        solution: 'every night 是习惯，不表示此刻，不能用现在进行。'
      },
      {
        id: 'p02-e7',
        kind: 'annotate',
        focus: 'form',
        level: '强化',
        question:
          '划分成分：When the bus reaches the river, the lights of the city open up.',
        answer:
          'When the bus reaches the river（时间状语从句）+ the lights of the city（主语）+ open up（谓语）',
        solution:
          'when 引导时间状语从句；主句主语是 the lights of the city，谓语是 open up。'
      }
    ])
  ]
})
