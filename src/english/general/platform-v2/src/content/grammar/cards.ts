import type { GrammarCard } from '../../data/types.ts'

/**
 * 语法卡注册表：课时只引 id，卡片跨讲复用。
 * 锚句必须来自同一单元已有内容的讲，由 validate 校验。
 */
export const grammarCards: Record<string, GrammarCard> = {
  'there-be-agreement': {
    id: 'there-be-agreement',
    title: '主谓一致与 there be',
    rule: '先找谓语，再回看主语；主语是单数就用 opens / is，表示“某地有某物”用 There be，不用 have。',
    anchors: [
      {
        lessonId: 'p01',
        text: 'The bakery on the corner opens before the sun.'
      },
      {
        lessonId: 'p01',
        text: 'There is a wooden table by the window.'
      },
      {
        lessonId: 'p01',
        text: 'The shop is small, but it holds a lot of stories.'
      }
    ],
    contrast:
      '中文“店里有张桌子”常被直译成 The shop has a table；英语更常说 There is a table in the shop。have 强调拥有关系，there be 强调存在。',
    commonErrors: [
      'There have a table...（错：there be 的 be 不能换成 have）',
      'The bakery on the corner open before the sun.（错：主语的核心词是 bakery，谓语要加 -s）'
    ]
  },
  'present-vs-progressive': {
    id: 'present-vs-progressive',
    title: '一般现在 vs 现在进行',
    rule: '路线、习惯、每次都发生用一般现在；此刻正在发生用 am / is / are + 动词 -ing。',
    anchors: [
      {
        lessonId: 'p02',
        text: 'He drives the same route six nights a week.'
      },
      {
        lessonId: 'p02',
        text: 'A nurse is coming home from a long shift; she is watching the dark streets.'
      },
      {
        lessonId: 'p01',
        text: 'Maria never hurries them.'
      }
    ],
    contrast:
      '中文“她每天看窗外”和“她正在看窗外”只差一个“正在”，动词不变；英语必须换形式：watches / is watching。把“每天”写成进行时，是中文母语者最常见的错之一。',
    commonErrors: [
      'He is driving the same route six nights a week.（习惯误用进行时）',
      'Look, she watches the street.（此刻动作误用一般现在）'
    ]
  },
  'passive-and-perfect': {
    id: 'passive-and-perfect',
    title: '被动语态与现在完成被动',
    rule: '被动 = be + 过去分词；现在完成被动 = has / have been + 过去分词。动作的承受者做主语时用被动。',
    anchors: [
      {
        lessonId: 'p03',
        text: 'Each book is checked in, wiped, and sorted by call number.'
      },
      {
        lessonId: 'p03',
        text: 'This copy of The Little Prince has been requested by four people.'
      },
      {
        lessonId: 'p03',
        text: 'Every morning, the queue is printed and folded.'
      }
    ],
    contrast:
      '中文一看到“被”才想到被动，但英语的流程说明大量使用被动，语气是中性的，不含“遭殃”的意思。写流程时，重点在“事情被怎么处理”，不在“谁来做”。',
    commonErrors: [
      'The book has requested by four people.（缺 been）',
      'The book is request by four people.（过去分词错）'
    ]
  },
  'comparatives-articles': {
    id: 'comparatives-articles',
    title: '比较级与冠词',
    rule: '短词比较级加 -er，长词用 more；两者比较用 than。可数名词单数前要有限定词：a / the / my。',
    anchors: [
      {
        lessonId: 'p04',
        text: 'It is not bigger than a classroom, but it is full of life.'
      },
      {
        lessonId: 'p04',
        text: 'It is darker and softer than the soil in the park.'
      },
      {
        lessonId: 'p04',
        text: 'The harvest is small, but the tomatoes taste better than the ones in the shop.'
      }
    ],
    contrast:
      '中文“比教室小”里没有冠词，英语比较对象是可数单数，必须写 a classroom。中文没有冠词系统，漏 a / the 是最高频的错误之一。',
    commonErrors: [
      'It is not bigger than classroom.（缺 a）',
      'more better than（双重比较级）'
    ]
  },
  'modals-advice': {
    id: 'modals-advice',
    title: '建议、可能与条件',
    rule: '建议用 should + 动词原形；可能用 may / might；条件用 if + 一般现在，主句用 should / can / will。',
    anchors: [
      {
        lessonId: 'p05',
        text: 'He should stay home, but I cannot miss work.'
      },
      {
        lessonId: 'p05',
        text: 'If the fever comes back, he should call the clinic.'
      },
      {
        lessonId: 'p05',
        text: 'If the child cannot sleep, a warm drink might help.'
      }
    ],
    contrast:
      '中文“应该”还能表示推测（他应该到了），英语 should 主要是建议；表示推测更常用 might / must。中文的“如果……就……”两边都可以用将来，英语 if 从句要用一般现在。',
    commonErrors: [
      'He should stays home.（should 后加 -s）',
      'If the fever will come back, ...（if 从句误用 will）'
    ]
  },
  'past-simple-quantifiers': {
    id: 'past-simple-quantifiers',
    title: '一般过去与数量表达',
    rule: '过去发生并结束用一般过去；数量注意可数不可数：a few / a little，many / much，a jar of / a piece of。',
    anchors: [
      {
        lessonId: 'p06',
        text: 'Last week, a storm broke two of her tables.'
      },
      {
        lessonId: 'p06',
        text: 'Her son fixed them with wood from an old door.'
      },
      {
        lessonId: 'p06',
        text: 'She sold three hundred eggs and fourteen jars of honey.'
      }
    ],
    contrast:
      '中文动词没有时态变化，“昨天卖”和“每天卖”是同一个“卖”；英语必须换形式：sold / sells。数量上，中文“三百个鸡蛋”不用管可数，英语要加复数 eggs。',
    commonErrors: [
      'Last week, a storm breaks two tables.（过去时间用现在时）',
      'three hundreds eggs（hundred 前有数字时不加 -s）'
    ]
  }
}

export function getGrammarCard(id: string): GrammarCard | undefined {
  return grammarCards[id]
}
