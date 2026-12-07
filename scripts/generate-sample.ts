/**
 * 내장 샘플 CSV(src/data/sample-english.csv)로 src/data/published-curriculum.json을 다시 만든다.
 * 사용: npm run sample
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseBuffer } from '../src/utils/excelParser'
import { buildCurriculum, DEFAULT_META } from '../src/utils/validator'
import { toPublishedCurriculum } from '../src/utils/exportJson'

const root = fileURLToPath(new URL('..', import.meta.url))
const csv = readFileSync(`${root}src/data/sample-english.csv`)
const parsed = parseBuffer(csv.buffer.slice(csv.byteOffset, csv.byteOffset + csv.byteLength), 'sample-english.csv')
const built = buildCurriculum(parsed)
const { issues, summary } = built
const data = toPublishedCurriculum(built.data, DEFAULT_META, new Date('2026-12-07T00:00:00.000Z'))

writeFileSync(`${root}src/data/published-curriculum.json`, JSON.stringify(data, null, 2) + '\n')
console.log('summary', summary)
console.log(`issues: ${issues.length}`)
for (const i of issues) console.log(` - [${i.severity}] ${i.message}`)
