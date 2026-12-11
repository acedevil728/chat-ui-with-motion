// 모션 테마 규칙 검사 — 스킬에 글로 적던 규칙을 코드로 확인한다. 틀린 줄만 ✗ 로 출력.
//
//   npm run check-theme -- <id>            # 규칙 검사
//   npm run check-theme -- <id> --types    # + 타입 검사 (vue-tsc)
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const [id, ...flags] = process.argv.slice(2)
const dir = join(WEB, 'src', 'motion', 'themes', id ?? '')
if (!id || !existsSync(dir)) {
  console.error(`사용: npm run check-theme -- <id> [--types]   (없음: src/motion/themes/${id ?? ''})`)
  process.exit(1)
}

let fails = 0
const check = (ok, msg, why = '') => {
  if (!ok) fails++
  console.log(`${ok ? '✓' : '✗'} ${msg}${ok || !why ? '' : ` — ${why}`}`)
}
/** 경고: 실패로 세지 않음 */
const warn = (ok, msg) => ok || console.log(`⚠ ${msg}`)

// ---------------------------------------------------------------- index.ts
const index = readFileSync(join(dir, 'index.ts'), 'utf8')
check(new RegExp(`id:\\s*'${id}'`).test(index), `index.ts id = '${id}' (폴더 이름과 같게)`)
for (const k of ['label', 'description', 'progressCaption']) check(new RegExp(`${k}:\\s*'[^']+'`).test(index), `index.ts ${k} 있음`)
check(/category:\s*'(semi|ai|devops|life)'/.test(index), `index.ts category 있음`, "semi 반도체 · ai AI · devops DevOps · life 생활 중 하나")
const comps = index.match(/components:\s*\{([^}]*)\}/)?.[1] ?? ''
for (const slot of ['Loader', 'ProgressMap', 'Avatar', 'Hero']) check(new RegExp(`\\b${slot}\\b`).test(comps), `슬롯 ${slot} 연결`)
// 슬롯 파일 (index.ts 가 슬롯에 연결한 컴포넌트) — 나머지 .vue 는 테마 안의 도우미 컴포넌트
const importOf = Object.fromEntries([...index.matchAll(/import\s+(\w+)\s+from\s+'\.\/([\w.-]+\.vue)'/g)].map((m) => [m[1], m[2]]))
const slotFiles = new Set([...comps.matchAll(/(\w+)(?:\s*:\s*(\w+))?/g)].map((m) => importOf[m[2] ?? m[1]]).filter(Boolean))
const accent = index.match(/^\s*accent:\s*\{[\s\S]*?\n\s*\},/m)?.[0]
if (accent) check(/light:/.test(accent) && /dark:/.test(accent), 'accent 는 light·dark 둘 다')

// ---------------------------------------------------------------- 각 .vue
// 테마가 가져와도 되는 것: vue · 슬롯 계약 · 테마 공용 도우미 · 자기 폴더 (check-boundaries.mjs 와 같은 규칙)
const ALLOWED_IMPORT = /^(vue|\.\.\/\.\.\/types|\.\.\/\.\.\/shared\/[\w-]+|\.\/[\w.-]+)$/
for (const f of readdirSync(dir).filter((n) => n.endsWith('.vue'))) {
  const src = readFileSync(join(dir, f), 'utf8')
  const tpl = src.match(/<template>([\s\S]*)<\/template>/)?.[1] ?? ''
  const style = src.match(/<style[^>]*>([\s\S]*)<\/style>/)?.[1] ?? ''
  const imports = [...src.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1])
  const bad = imports.filter((p) => !ALLOWED_IMPORT.test(p))
  check(!bad.length, `${f}: 새 의존성 없음 (SVG + CSS 만)`, `import ${bad.join(', ')}`)
  if (slotFiles.has(f)) check(/defineProps<\w+Props>/.test(src), `${f}: 계약 타입으로 defineProps (LoaderProps 등)`)
  const delegates = !/<svg/.test(tpl) && /<[A-Z]\w+/.test(tpl) // 그림을 다른 컴포넌트에 맡김
  if (!delegates) check(/role="img"/.test(tpl) || /aria-hidden="true"/.test(tpl), `${f}: 루트 svg 에 role="img" + aria-label (장식이면 aria-hidden)`)
  if (/role="img"/.test(tpl)) check(/:?aria-label=/.test(tpl), `${f}: aria-label 로 상태를 말함`)
  const animates = /animation\s*:/.test(style) || /<animate/.test(tpl)
  // 전역 규칙(styles/base.css)이 CSS 애니메이션을 멈추지만, 멈춘 화면이 의미 있게 보이도록 테마마다 정하는 것을 권장
  if (animates) warn(/prefers-reduced-motion/.test(style) || /useReducedMotion/.test(src), `${f}: 모션 줄이기 정지 화면을 직접 정하지 않음 (전역 규칙으로 멈추기만 함)`)
  if (/<animate/.test(tpl)) check(/useReducedMotion/.test(src), `${f}: SMIL(<animate…>) 은 CSS 로 안 꺼짐 → useReducedMotion() 으로 렌더링 막기`)
  check(!/<(?:defs|clipPath|linearGradient|radialGradient|mask|pattern|filter|marker)\b[\s\S]*?\sid="/.test(tpl) && !/\sid="[^"]+"/.test(tpl), `${f}: SVG id 는 useId() 로 (화면에 여러 개 뜸)`, '정적 id="…" 있음 → :id="uid + \'-x\'"')
  check(!/@keyframes[^}]*\{[^}]*blur\(/.test(style) && !/animation[^;]*blur/.test(style), `${f}: blur() 애니메이션 없음 (무거움)`)
  check(!/steps\[\d+\]/.test(src) && !/steps\.length\s*[=!]==?\s*\d/.test(src), `${f}: 단계 수에 기대지 않음`, 'steps[숫자] 또는 steps.length === 숫자')
  const fast = [...style.matchAll(/animation:[^;]*?(\d*\.?\d+)(ms|s)[^;]*infinite/g)].filter((m) => (m[2] === 'ms' ? +m[1] / 1000 : +m[1]) < 0.34)
  check(!fast.length, `${f}: 초당 3회 넘는 반복 없음 (광과민성)`, fast.map((m) => m[0]).join('; '))
}

if (flags.includes('--types')) {
  try {
    execSync('npx vue-tsc -b', { cwd: WEB, stdio: 'pipe' })
    check(true, '타입 검사 (vue-tsc)')
  } catch (e) {
    check(false, '타입 검사 (vue-tsc)', String(e.stdout).trim().split('\n').slice(0, 8).join('\n'))
  }
}
console.log(fails ? `실패 ${fails}건` : `통과 — 다음: npm run dev → http://localhost:5173/motion-lab 에서 ${id} 확인 (3·5·7 단계, 라이트·다크)`)
process.exit(fails ? 1 : 0)
