import { StringOutputParser } from '@langchain/core/output_parsers'
import { ChatPromptTemplate } from '@langchain/core/prompts'
import { RunnableLambda } from '@langchain/core/runnables'
import { FakeListChatModel } from '@langchain/core/utils/testing'

const prompt = ChatPromptTemplate.fromMessages([
  ['system', '只输出一个词，不要解释。'],
  ['human', '{question}']
])

// 假模型返回带空格的字符串，用来验证 pipe 的类型与行为
const model = new FakeListChatModel({ responses: ['  退款  '] })
const trim = RunnableLambda.from((text: string) => text.trim())
const chain = prompt.pipe(model).pipe(new StringOutputParser()).pipe(trim)

const output = await chain.invoke({ question: '用一句话解释 token' })
console.log('output=' + JSON.stringify(output))

if (output !== '退款') {
  console.error('LCEL chain 输出不是去空格后的字符串')
  process.exit(1)
}

console.log('lcel pipe check passed')
