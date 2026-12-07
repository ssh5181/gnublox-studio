/**
 * 공개용 빌드(dist/) 검사: Studio·엑셀 파서 코드가 번들에 섞여 있지 않은지 확인한다.
 * npm run build 뒤에 자동으로 실행된다 (postbuild). 실패하면 배포가 멈춘다.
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
const js = files.filter((f) => f.endsWith('.js'))
if (js.some((f) => /StudioPage/.test(f))) problems.push('Studio 청크 파일이 있습니다.')
// Studio 전용 코드에만 있는 문자열: 엑셀 파서(SheetJS)와 업로드 화면 문구
const markers = ['SheetJS', '파일을 끌어다 놓거나', 'gnublox.studio.settings']
for (const f of js) {
  const src = readFileSync(f, 'utf8')
  for (const m of markers) if (src.includes(m)) problems.push(`${f.slice(dist.length)}에 Studio 코드("${m}")가 있습니다.`)
}
for (const need of ['index.html', '_redirects', '_headers']) {
  if (!files.some((f) => f === join(dist, need))) problems.push(`${need} 파일이 없습니다.`)
}

if (problems.length) {
  console.error('\n공개용 빌드 검사 실패 (Studio를 포함하려면 npm run build:internal):')
  for (const p of problems) console.error(` - ${p}`)
  process.exit(1)
}
console.log(`공개용 빌드 검사 통과: JS ${js.length}개, Studio 코드 없음`)
