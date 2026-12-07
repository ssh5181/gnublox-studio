/**
 * 빌드 결과(dist/) 검사: 입력 화면(Studio)·엑셀 파서가 학생 화면 첫 묶음에 섞이지 않고,
 * 입력자모드에서만 내려받는 별도 묶음으로 나뉘었는지 확인한다. npm run build 뒤에 자동 실행된다.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const dist = new URL('../dist/', import.meta.url).pathname
const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else files.push(p)
  }
}
walk(dist)

const problems = []
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const entries = [...html.matchAll(/src="\/(static\/[^"]+\.js)"/g)].map((m) => join(dist, m[1]))
if (entries.length === 0) problems.push('index.html에서 첫 화면 스크립트를 찾지 못했습니다.')
// 입력 화면 전용 코드에만 있는 문자열
const markers = ['SheetJS', '파일을 끌어다 놓거나', 'gnublox.studio.settings']
for (const f of entries) {
  const src = readFileSync(f, 'utf8')
  for (const m of markers) if (src.includes(m)) problems.push(`첫 화면 묶음(${f.slice(dist.length)})에 입력 화면 코드("${m}")가 섞였습니다.`)
}
if (!files.some((f) => /StudioPage-[\w-]+\.js$/.test(f))) problems.push('입력 화면 묶음(StudioPage)이 따로 나뉘지 않았습니다.')
for (const need of ['_redirects', '_headers']) {
  if (!files.includes(join(dist, need))) problems.push(`${need} 파일이 없습니다.`)
}

if (problems.length) {
  console.error('\n빌드 검사 실패:')
  for (const p of problems) console.error(` - ${p}`)
  process.exit(1)
}
const kb = (f) => Math.round(statSync(f).size / 1024)
console.log(`빌드 검사 통과: 첫 화면 ${entries.map(kb).join('+')}KB, 입력 화면은 별도 묶음`)
