// 모듈 경계 검사 — 템플릿으로 쓸 때 화면 틀·모션 모듈이 서로 엉키지 않게 import 규칙을 확인한다.
//
//   1. 앱 코드(src/motion 밖)는 모션을 '@/motion' (공개 API) 으로만 가져온다
//   2. 테마(src/motion/themes/<id>/)는 자기 폴더 · '../../types' · '../../shared/*' · 'vue' 만 가져온다
//   3. 모션 모듈은 앱에서 정해진 것만 가져온다 (MOTION_MAY_IMPORT)
//
//   npm run check-boundaries      (npm run build 에 포함)
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')
/** 모션 모듈이 쓰는 앱 쪽 모듈 (계약 타입 · 색 모드 · 저장 키) */
const MOTION_MAY_IMPORT = ['@/types/agent', '@/composables/theme', '@/config']
const PACKAGES_OK_IN_THEMES = ['vue']

const files = []
;(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(ts|vue)$/.test(name)) files.push(p)
  }
})(SRC)

const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(?\s*['"]([^'"]+)['"]/g
const problems = []
for (const file of files) {
  const rel = relative(SRC, file).split(sep).join('/')
  const inMotion = rel.startsWith('motion/')
  const theme = rel.match(/^motion\/themes\/([^/]+)\//)?.[1]
  for (const m of readFileSync(file, 'utf8').matchAll(IMPORT)) {
    const spec = m[1] ?? m[2]
    if (!inMotion) {
      if (spec.startsWith('@/motion/') || (spec.startsWith('.') && /(^|\/)motion\//.test(spec)))
        problems.push(`${rel}: '${spec}' → '@/motion' 공개 API 로만 가져오세요`)
    } else if (theme) {
      const ok =
        spec.startsWith('./') ||
        spec === '../../types' ||
        spec.startsWith('../../shared/') ||
        PACKAGES_OK_IN_THEMES.includes(spec)
      if (!ok) problems.push(`${rel}: '${spec}' → 테마는 자기 폴더 · ../../types · ../../shared/* · vue 만`)
    } else if (spec.startsWith('@/') && !MOTION_MAY_IMPORT.includes(spec)) {
      problems.push(`${rel}: '${spec}' → 모션 모듈은 ${MOTION_MAY_IMPORT.join(' · ')} 만 앱에서 가져옵니다`)
    }
  }
}

if (problems.length) {
  console.log(problems.map((p) => `✗ ${p}`).join('\n'))
  console.log(`모듈 경계 위반 ${problems.length}건`)
  process.exit(1)
}
console.log(`모듈 경계 통과 (파일 ${files.length}개)`)
