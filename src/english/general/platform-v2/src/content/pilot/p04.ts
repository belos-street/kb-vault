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

export const p04 = defineLesson({
  id: 'p04',
  title: 'The Rooftop Garden',
  topic: 'science-nature',
  minutes: 30,
  sessions: 3,
  targetPatterns: ['比较级', '可数与冠词'],
  canDo: ['能比较两个空间', '能正确使用 a / the 与复数'],
  blocks: [
    passage({
      title: 'The Rooftop Garden',
      sentences: [
        {
          en: 'On the roof of an old building, there is a small garden.',
          zh: '一栋旧楼的楼顶上，有一个小花园。'
        },
        {
          en: 'It is not bigger than a classroom, but it is full of life.',
          zh: '它不比一间教室大，却生机勃勃。'
        },
        {
          en: 'Eight families share the space and take turns watering the plants.',
          zh: '八户人家共用这块地方，轮流给植物浇水。'
        },
        {
          en: 'In spring, they plant tomatoes, beans, and a few sunflowers.',
          zh: '春天，他们种番茄、豆子和几株向日葵。'
        },
        {
          en: 'The soil is a mix of compost and old coffee grounds.',
          zh: '土是堆肥和旧咖啡渣混合而成的。'
        },
        {
          en: 'It is darker and softer than the soil in the park.',
          zh: '它比公园里的土更黑、更松软。'
        },
        {
          en: 'A woman named Ada keeps the keys to the water tap.',
          zh: '一位叫艾达的女士保管着水龙头的钥匙。'
        },
        {
          en: 'Every morning, she checks the leaves for insects.',
          zh: '每天早上，她检查叶子上有没有虫子。'
        },
        {
          en: 'If the leaves turn yellow, she adds a little compost.',
          zh: '如果叶子变黄，她就加一点堆肥。'
        },
        {
          en: 'The garden is hotter than the street below, but the wind is stronger.',
          zh: '花园比下面的街道热，但风也更大。'
        },
        {
          en: 'On windy days, the plants are tied to bamboo sticks.',
          zh: '刮风的日子，植物被绑在竹竿上。'
        },
        {
          en: 'The tallest sunflower reaches the railing.',
          zh: '最高的那株向日葵够到了栏杆。'
        },
        {
          en: 'In summer, the families pick beans twice a week.',
          zh: '夏天，这些人家一周摘两次豆子。'
        },
        {
          en: 'The harvest is small, but the tomatoes taste better than the ones in the shop.',
          zh: '收成不多，但番茄比店里的好吃。'
        },
        {
          en: 'Children run between the pots and count the bees.',
          zh: '孩子们在花盆间跑来跑去，数蜜蜂。'
        },
        {
          en: 'Nobody owns the garden; the building does.',
          zh: '花园不属于任何人，它属于这栋楼。'
        },
        {
          en: 'Still, everyone calls it "our garden".',
          zh: '但大家都叫它“我们的花园”。'
        },
        {
          en: 'In winter, the pots are covered with old cloth.',
          zh: '冬天，花盆被旧布盖起来。'
        },
        {
          en: 'The garden sleeps, and the families wait for spring.',
          zh: '花园睡了，人们等着春天。'
        }
      ]
    }),
    vocab([
      {
        word: 'compost',
        phonetic: '/ˈkɒmpɒst/',
        meaning: 'n. 堆肥',
        example: 'The soil is a mix of compost and old coffee grounds.',
        collocation: 'add compost'
      },
      {
        word: 'soil',
        phonetic: '/sɔɪl/',
        meaning: 'n. 土壤',
        example: 'The soil is a mix of compost and old coffee grounds.',
        collocation: 'rich soil'
      },
      {
        word: 'harvest',
        phonetic: '/ˈhɑːvɪst/',
        meaning: 'n. 收成；v. 收割',
        example:
          'The harvest is small, but the tomatoes taste better than the ones in the shop.',
        collocation: 'a small harvest'
      },
      {
        word: 'railing',
        phonetic: '/ˈreɪlɪŋ/',
        meaning: 'n. 栏杆',
        example: 'The tallest sunflower reaches the railing.',
        collocation: 'hold the railing'
      },
      {
        word: 'bamboo',
        phonetic: '/ˌbæmˈbuː/',
        meaning: 'n. 竹子',
        example: 'On windy days, the plants are tied to bamboo sticks.',
        collocation: 'bamboo sticks'
      },
      {
        word: 'insect',
        phonetic: '/ˈɪnsekt/',
        meaning: 'n. 昆虫',
        example: 'Every morning, she checks the leaves for insects.',
        collocation: 'a small insect'
      },
      {
        word: 'tap',
        phonetic: '/tæp/',
        meaning: 'n. 水龙头',
        example: 'A woman named Ada keeps the keys to the water tap.',
        collocation: 'turn on the tap'
      }
    ]),
    chunks([
      {
        text: 'full of life',
        frame: 'full of + 名词',
        note: '形容地方有生气，比 very lively 更具体。'
      },
      {
        text: 'take turns watering the plants',
        frame: 'take turns + doing',
        note: '轮流做某事，turn 用复数。'
      },
      {
        text: 'a mix of compost and old coffee grounds',
        frame: 'a mix of A and B',
        note: '混合物的固定说法；grounds 是咖啡渣，用复数。'
      },
      {
        text: 'checks the leaves for insects',
        frame: 'check A for B',
        note: '检查某物有没有 B，用 for。'
      },
      {
        text: 'tied to bamboo sticks',
        frame: 'tie A to B',
        note: '把 A 绑在 B 上，用 to。'
      },
      {
        text: 'taste better than the ones in the shop',
        frame: '比较级 + than + the ones',
        note: 'the ones 替代前面提到的复数名词，避免重复 tomatoes。'
      }
    ]),
    output({
      id: 'p04-writing',
      kind: 'writing',
      prompt:
        '用 5 句话比较两个你熟悉的空间（比如你的房间和阳台）：哪个更大、更亮、更安静，为什么。',
      sample:
        'My room is smaller than the balcony.\nThe balcony is brighter in the morning.\nThere is a wooden chair and two pots of flowers.\nThe street is noisier than my room, but the wind is softer.\nI like the balcony better on sunny days.',
      checklist: [
        '至少两句用比较级，比较对象要写清',
        '至少一句用 there be 说明有什么',
        '可数名词单数前不要漏 a / the',
        '至少一句说明你更喜欢哪个，以及为什么'
      ]
    }),
    output({
      id: 'p04-retell',
      kind: 'retell',
      prompt:
        '把下面 5 句译成英文，尽量用课文里的说法：\n1. 八户人家共用这块地方，轮流给植物浇水。\n2. 土是堆肥和旧咖啡渣混合而成的。\n3. 花园比下面的街道热，但风也更大。\n4. 刮风的日子，植物被绑在竹竿上。\n5. 收成不多，但番茄比店里的好吃。',
      sample:
        'Eight families share the space and take turns watering the plants.\nThe soil is a mix of compost and old coffee grounds.\nThe garden is hotter than the street below, but the wind is stronger.\nOn windy days, the plants are tied to bamboo sticks.\nThe harvest is small, but the tomatoes taste better than the ones in the shop.',
      checklist: [
        '五句都写完整，能独立成立',
        '比较级用对，比较对象不缺',
        '先写完再看参考，不边看边抄'
      ]
    }),
    drill([
      {
        id: 'p04-d1',
        mode: 'spelling',
        prompt: 'compost',
        hint: '堆肥',
        answer: 'compost'
      },
      {
        id: 'p04-d2',
        mode: 'spelling',
        prompt: 'soil',
        hint: '土壤',
        answer: 'soil'
      },
      {
        id: 'p04-d3',
        mode: 'spelling',
        prompt: 'harvest',
        hint: '收成',
        answer: 'harvest'
      },
      {
        id: 'p04-d4',
        mode: 'spelling',
        prompt: 'railing',
        hint: '栏杆',
        answer: 'railing'
      },
      {
        id: 'p04-d5',
        mode: 'dictation',
        prompt: 'The soil is a mix of compost and old coffee grounds.',
        hint: '土是堆肥和旧咖啡渣混合而成的。',
        answer: 'The soil is a mix of compost and old coffee grounds.'
      },
      {
        id: 'p04-d6',
        mode: 'dictation',
        prompt: 'The tallest sunflower reaches the railing.',
        hint: '最高的那株向日葵够到了栏杆。',
        answer: 'The tallest sunflower reaches the railing.'
      },
      {
        id: 'p04-d7',
        mode: 'recall',
        prompt: '八户人家共用这块地方，轮流给植物浇水。',
        hint: 'Eight families share ...',
        answer:
          'Eight families share the space and take turns watering the plants.'
      },
      {
        id: 'p04-d8',
        mode: 'recall',
        prompt: '收成不多，但番茄比店里的好吃。',
        hint: 'The harvest is small, but ...',
        answer:
          'The harvest is small, but the tomatoes taste better than the ones in the shop.'
      }
    ]),
    grammar('comparatives-articles'),
    exercise('理解与形式', [
      {
        id: 'p04-e1',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '这个花园归谁所有？',
        options: ['这栋楼', '艾达', '市政府', '孩子们'],
        answer: '这栋楼',
        solution: 'Nobody owns the garden; the building does.'
      },
      {
        id: 'p04-e2',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '刮风的日子，人们怎么处理植物？',
        options: ['绑在竹竿上', '搬进屋里', '停止浇水', '盖上旧布'],
        answer: '绑在竹竿上',
        solution: 'On windy days, the plants are tied to bamboo sticks.'
      },
      {
        id: 'p04-e3',
        kind: 'annotate',
        focus: 'comprehension',
        level: '强化',
        question:
          '用一句英文说明：Why is the garden hotter than the street below?',
        answer: 'Because it is on the roof and gets more sunlight.',
        solution:
          '参考答案不唯一。能写出 on the roof / more sun / less shade 都算对。'
      },
      {
        id: 'p04-e4',
        kind: 'choice',
        focus: 'form',
        level: '基础',
        question: 'The soil is ___ than the soil in the park.',
        options: ['darker', 'dark', 'more dark', 'darkest'],
        answer: 'darker',
        solution: 'dark 是短词，比较级加 -er；than 前用比较级。'
      },
      {
        id: 'p04-e5',
        kind: 'fill',
        focus: 'form',
        level: '基础',
        question: 'It is not bigger than ___ classroom.',
        answer: 'a',
        solution: 'classroom 是可数名词单数，首次提到用 a。'
      },
      {
        id: 'p04-e6',
        kind: 'correction',
        focus: 'form',
        level: '基础',
        question:
          '改错：The tomatoes taste more better than the ones in the shop.',
        answer: 'The tomatoes taste better than the ones in the shop.',
        solution: 'better 已经是比较级，不能再加 more。'
      },
      {
        id: 'p04-e7',
        kind: 'annotate',
        focus: 'form',
        level: '强化',
        question:
          '划分成分：On windy days, the plants are tied to bamboo sticks.',
        answer:
          'On windy days（时间状语）+ the plants（主语）+ are tied（被动谓语）+ to bamboo sticks（状语）',
        solution:
          'are tied 是被动语态；to bamboo sticks 表示绑在哪里，作状语。'
      }
    ])
  ]
})
