/**
 * 입력코드 발급: 코드를 새로 만들고, EDITOR_CODES 환경 변수에 넣을 항목(해시)을 출력한다.
 *
 *   npm run editor:code -- --role admin --label 교육혁신처
 *   npm run editor:code -- --role dept --label 영어영문학부 --dept 인문대학__영어영문학부_영어전공
 *
 * 코드는 이때 한 번만 보이므로 담당자에게 바로 전달하고, 출력된 JSON 항목을 EDITOR_CODES 배열에 추가한다.
 */
import { generateCode, hashCode, type EditorCodeEntry } from '../server/auth'

const args = process.argv.slice(2)
const get = (name: string) => args.flatMap((a, i) => (a === `--${name}` && args[i + 1] ? [args[i + 1]] : []))
const role = get('role')[0]
const label = get('label')[0]
const depts = get('dept')

if ((role !== 'admin' && role !== 'dept') || !label || (role === 'dept' && depts.length === 0)) {
  console.error('사용법: npm run editor:code -- --role admin|dept --label 이름 [--dept 학과ID ...]')
  process.exit(1)
}

const code = get('code')[0] ?? generateCode()
const entry: EditorCodeEntry = { codeHash: hashCode(code), role, label, ...(role === 'dept' ? { depts } : {}) }
console.log(`입력코드: ${code}`)
console.log('EDITOR_CODES 항목:')
console.log(JSON.stringify(entry))
