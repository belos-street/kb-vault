import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { collectQa } from './qa-data.ts'

const outDir = join(import.meta.dir, '..', 'content')
mkdirSync(outDir, { recursive: true })

const outFile = join(outDir, 'qa-snapshot.json')
writeFileSync(outFile, `${JSON.stringify(collectQa(), null, 2)}\n`)

console.log(`✓ QA 快照已写入 ${outFile}`)
