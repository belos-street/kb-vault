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

export const p05 = defineLesson({
  id: 'p05',
  title: 'The Walk-In Clinic',
  topic: 'society-culture',
  minutes: 30,
  sessions: 3,
  targetPatterns: ['情态动词', '条件句'],
  canDo: ['能给出三条建议', '能表达条件与可能性'],
  blocks: [
    passage({
      title: 'The Walk-In Clinic',
      sentences: [
        {
          en: 'The walk-in clinic opens at eight in the morning.',
          zh: '这家随到随诊的诊所早上八点开门。'
        },
        {
          en: 'By half past eight, the waiting room is already full.',
          zh: '八点半，候诊室就已经满了。'
        },
        {
          en: 'A father holds a sleeping child in his arms.',
          zh: '一位父亲怀里抱着睡着的孩子。'
        },
        {
          en: 'An old man reads the same notice again and again.',
          zh: '一位老人一遍又一遍地读同一张告示。'
        },
        {
          en: 'A nurse calls the first name and asks a few questions.',
          zh: '护士叫第一个名字，问几个问题。'
        },
        {
          en: '"How long have you had the fever?" she asks.',
          zh: '“发烧多久了？”她问。'
        },
        {
          en: '"Since Tuesday," the father says. "He should stay home, but I cannot miss work."',
          zh: '“从周二开始，”父亲说。“他应该在家休息，但我不能缺勤。”'
        },
        {
          en: 'The nurse writes a note and asks him to wait.',
          zh: '护士写了一张单子，让他等一等。'
        },
        {
          en: "In the doctor's room, the child is examined quickly.",
          zh: '在诊室里，孩子很快被检查了一遍。'
        },
        {
          en: '"It is only a cold," the doctor says. "He can go back to school in two days."',
          zh: '“只是感冒，”医生说。“他两天后就能回学校。”'
        },
        {
          en: 'She gives the father a prescription and a short list.',
          zh: '她给父亲一张处方和一张短清单。'
        },
        {
          en: 'If the fever comes back, he should call the clinic.',
          zh: '如果又发烧，他应该给诊所打电话。'
        },
        {
          en: 'If the child cannot sleep, a warm drink might help.',
          zh: '如果孩子睡不着，一杯温热的饮料可能有帮助。'
        },
        {
          en: 'The father nods and puts the paper in his pocket.',
          zh: '父亲点点头，把纸放进口袋。'
        },
        {
          en: 'At the desk, he pays and asks for a receipt.',
          zh: '在服务台，他付了钱，要了一张收据。'
        },
        {
          en: 'The clinic does not take insurance after six.',
          zh: '六点以后诊所不接受保险。'
        },
        {
          en: 'He pays in cash and thanks the nurse.',
          zh: '他用现金付款，并向护士道谢。'
        },
        {
          en: 'Outside, the street is bright and noisy.',
          zh: '外面，街道明亮而喧闹。'
        },
        {
          en: 'The child wakes up and asks for breakfast.',
          zh: '孩子醒了，要吃早饭。'
        }
      ]
    }),
    vocab([
      {
        word: 'clinic',
        phonetic: '/ˈklɪnɪk/',
        meaning: 'n. 诊所',
        example: 'The walk-in clinic opens at eight in the morning.',
        collocation: 'a walk-in clinic'
      },
      {
        word: 'fever',
        phonetic: '/ˈfiːvər/',
        meaning: 'n. 发烧',
        example: '"How long have you had the fever?" she asks.',
        collocation: 'have a fever'
      },
      {
        word: 'prescription',
        phonetic: '/prɪˈskrɪpʃn/',
        meaning: 'n. 处方',
        example: 'She gives the father a prescription and a short list.',
        collocation: 'write a prescription'
      },
      {
        word: 'receipt',
        phonetic: '/rɪˈsiːt/',
        meaning: 'n. 收据',
        example: 'At the desk, he pays and asks for a receipt.',
        collocation: 'ask for a receipt'
      },
      {
        word: 'insurance',
        phonetic: '/ɪnˈʃʊərəns/',
        meaning: 'n. 保险',
        example: 'The clinic does not take insurance after six.',
        collocation: 'health insurance'
      },
      {
        word: 'examine',
        phonetic: '/ɪɡˈzæmɪn/',
        meaning: 'v. 检查；诊察',
        example: "In the doctor's room, the child is examined quickly.",
        collocation: 'examine a patient'
      },
      {
        word: 'pocket',
        phonetic: '/ˈpɒkɪt/',
        meaning: 'n. 口袋',
        example: 'The father nods and puts the paper in his pocket.',
        collocation: 'in his pocket'
      }
    ]),
    chunks([
      {
        text: 'holds a sleeping child in his arms',
        frame: 'hold sb in one’s arms',
        note: '抱在怀里；sleeping 是现在分词作定语。'
      },
      {
        text: 'again and again',
        frame: 'again and again',
        note: '一遍又一遍，比 repeatedly 更口语。'
      },
      {
        text: 'asks him to wait',
        frame: 'ask sb to do',
        note: '要求某人做某事，用 to do，不用 ask sb do。'
      },
      {
        text: 'comes back',
        frame: 'come back',
        note: '症状、问题“又出现”，用 come back。'
      },
      {
        text: 'pays in cash',
        frame: 'pay in cash',
        note: '付款方式用 in：in cash / by card。'
      },
      {
        text: 'asks for a receipt',
        frame: 'ask for + 名词',
        note: '索要某物用 ask for，不是 ask a receipt。'
      }
    ]),
    output({
      id: 'p05-writing',
      kind: 'writing',
      prompt:
        '用 5 句话给一个生病的同事三条建议：他应该做什么、如果情况变化该怎么办、什么时候该去看医生。',
      sample:
        'You should stay home and rest for a day.\nIf the fever comes back, you should call the clinic.\nYou might feel better after a warm drink.\nIf you cannot sleep, turn off your phone.\nYou should see a doctor if it lasts three days.',
      checklist: [
        '至少三条建议，用 should / might / can',
        '至少一句用 if 说明条件',
        '建议要具体，不写「多注意身体」这类空话',
        '检查 should 后面用的是动词原形'
      ]
    }),
    output({
      id: 'p05-retell',
      kind: 'retell',
      prompt:
        '把下面 5 句译成英文，尽量用课文里的说法：\n1. 他应该在家休息，但我不能缺勤。\n2. 只是感冒，他两天后就能回学校。\n3. 如果又发烧，他应该给诊所打电话。\n4. 如果孩子睡不着，一杯温热的饮料可能有帮助。\n5. 六点以后诊所不接受保险。',
      sample:
        'He should stay home, but I cannot miss work.\nIt is only a cold, and he can go back to school in two days.\nIf the fever comes back, he should call the clinic.\nIf the child cannot sleep, a warm drink might help.\nThe clinic does not take insurance after six.',
      checklist: [
        '五句都写完整，能独立成立',
        'should / might / can 后用动词原形',
        'if 从句用一般现在，不用 will',
        '先写完再看参考，不边看边抄'
      ]
    }),
    drill([
      {
        id: 'p05-d1',
        mode: 'spelling',
        prompt: 'clinic',
        hint: '诊所',
        answer: 'clinic'
      },
      {
        id: 'p05-d2',
        mode: 'spelling',
        prompt: 'fever',
        hint: '发烧',
        answer: 'fever'
      },
      {
        id: 'p05-d3',
        mode: 'spelling',
        prompt: 'prescription',
        hint: '处方',
        answer: 'prescription'
      },
      {
        id: 'p05-d4',
        mode: 'spelling',
        prompt: 'receipt',
        hint: '收据',
        answer: 'receipt'
      },
      {
        id: 'p05-d5',
        mode: 'dictation',
        prompt: 'If the fever comes back, he should call the clinic.',
        hint: '如果又发烧，他应该给诊所打电话。',
        answer: 'If the fever comes back, he should call the clinic.'
      },
      {
        id: 'p05-d6',
        mode: 'dictation',
        prompt: 'He pays in cash and thanks the nurse.',
        hint: '他用现金付款，并向护士道谢。',
        answer: 'He pays in cash and thanks the nurse.'
      },
      {
        id: 'p05-d7',
        mode: 'recall',
        prompt: '发烧多久了？',
        hint: 'How long have you ...',
        answer: 'How long have you had the fever?'
      },
      {
        id: 'p05-d8',
        mode: 'recall',
        prompt: '如果孩子睡不着，一杯温热的饮料可能有帮助。',
        hint: 'If the child cannot sleep, ...',
        answer: 'If the child cannot sleep, a warm drink might help.'
      }
    ]),
    grammar('modals-advice'),
    exercise('理解与形式', [
      {
        id: 'p05-e1',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '孩子得了什么病？',
        options: ['感冒', '骨折', '过敏', '牙疼'],
        answer: '感冒',
        solution: '"It is only a cold," the doctor says.'
      },
      {
        id: 'p05-e2',
        kind: 'choice',
        focus: 'comprehension',
        level: '基础',
        question: '六点以后，诊所不接受什么？',
        options: ['保险', '现金', '预约', '儿童'],
        answer: '保险',
        solution: 'The clinic does not take insurance after six.'
      },
      {
        id: 'p05-e3',
        kind: 'annotate',
        focus: 'comprehension',
        level: '强化',
        question:
          '用一句英文说明：Why can the father not stay home with his child?',
        answer: 'Because he cannot miss work.',
        solution:
          '参考答案不唯一。能写出 he cannot miss work / he has to go to work 都算对。'
      },
      {
        id: 'p05-e4',
        kind: 'choice',
        focus: 'form',
        level: '基础',
        question: 'He ___ stay home and rest.',
        options: ['should', 'should to', 'shoulds', 'is should'],
        answer: 'should',
        solution: 'should 是情态动词，后面直接跟动词原形，不加 to。'
      },
      {
        id: 'p05-e5',
        kind: 'fill',
        focus: 'form',
        level: '基础',
        question: 'If the fever ___ (come) back, call the clinic.',
        answer: 'comes',
        solution: 'if 从句表示将来条件时用一般现在，主语 fever 单数加 -s。'
      },
      {
        id: 'p05-e6',
        kind: 'correction',
        focus: 'form',
        level: '基础',
        question:
          '改错：If the fever will come back, he should call the clinic.',
        answer: 'If the fever comes back, he should call the clinic.',
        solution: 'if 从句不用 will；主句才用 will / should / can 表将来。'
      },
      {
        id: 'p05-e7',
        kind: 'annotate',
        focus: 'form',
        level: '强化',
        question:
          '划分成分：She gives the father a prescription and a short list.',
        answer:
          'She（主语）+ gives（谓语）+ the father（间接宾语）+ a prescription and a short list（直接宾语）',
        solution:
          'give sb sth 是双宾结构；可改写为 gives a prescription and a short list to the father。'
      }
    ])
  ]
})
