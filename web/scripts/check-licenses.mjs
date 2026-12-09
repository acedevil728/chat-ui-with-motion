// 배포 번들에 실제로 포함된 의존성의 라이선스를 점검한다 (§7.9 라이선스 정책).
// - 대상: vite build가 남긴 node_modules/.tmp/bundled-packages.json (간접 의존성 포함, 번들에 들어간 것만)
// - 허용 목록 밖이면 exit 1
// - 빌드 도구(vite, lightningcss 등 배포물에 포함되지 않는 패키지)는 참고로만 출력한다
// - --notices: THIRD_PARTY_NOTICES.md 생성 (MIT·Apache 등 고지 의무)
// 외부 도구 없이 각 패키지의 package.json / LICENSE 파일만 사용한다.
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ALLOWED = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD', 'Zlib', 'OFL-1.1'])

// 이중 라이선스는 허용 라이선스 쪽을 선택해 기록한다.
const DUAL_CHOICE = {
  dompurify: 'Apache-2.0', // (MPL-2.0 OR Apache-2.0)
}

const root = process.cwd()
const listFile = join(root, 'node_modules/.tmp/bundled-packages.json')
if (!existsSync(listFile)) {
  console.error('번들 목록이 없습니다. 먼저 `npx vite build`를 실행하세요.')
  process.exit(1)
}
const bundledDirs = JSON.parse(readFileSync(listFile, 'utf8'))
const pkgs = bundledDirs.map((dir) => ({ ...JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')), path: dir }))

function normalize(lic) {
  if (!lic) return undefined
  if (typeof lic === 'object') lic = lic.type
  return String(lic).trim()
}

/** SPDX 식에서 허용 라이선스 하나를 고른다 (OR만 지원, AND는 전부 허용이어야 함) */
function choose(name, expr) {
  if (DUAL_CHOICE[name]) return { chosen: DUAL_CHOICE[name], ok: true }
  if (!expr) return { chosen: 'UNKNOWN', ok: false }
  const e = expr.replace(/[()]/g, '')
  if (e.includes(' AND ')) {
    const parts = e.split(' AND ').map((s) => s.trim())
    return { chosen: expr, ok: parts.every((p) => ALLOWED.has(p)) }
  }
  const options = e.split(' OR ').map((s) => s.trim())
  const pick = options.find((o) => ALLOWED.has(o))
  return pick ? { chosen: pick, ok: true } : { chosen: expr, ok: false }
}

function licenseText(dir) {
  if (!dir || !existsSync(dir)) return ''
  const f = readdirSync(dir).find((n) => /^(licen[cs]e|copying|notice)(\.|$)/i.test(n))
  return f ? readFileSync(join(dir, f), 'utf8').trim() : ''
}

const seen = new Map()
for (const p of pkgs) {
  if (!p.name || p.path === root) continue
  const key = `${p.name}@${p.version}`
  if (seen.has(key)) continue
  const lic = normalize(p.license)
  const { chosen, ok } = choose(p.name, lic)
  seen.set(key, { name: p.name, version: p.version, declared: lic ?? 'UNKNOWN', chosen, ok, path: p.path })
}

const rows = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
const bad = rows.filter((r) => !r.ok)

const width = Math.max(...rows.map((r) => `${r.name}@${r.version}`.length))
for (const r of rows) {
  const id = `${r.name}@${r.version}`.padEnd(width)
  console.log(`${r.ok ? 'ok ' : 'NG '} ${id}  ${r.chosen}${r.chosen !== r.declared ? `  (선언: ${r.declared})` : ''}`)
}
console.log(`\n배포 번들 포함 ${rows.length}개 패키지 점검, 허용 목록 밖 ${bad.length}개`)

// 참고: 운영 의존성 트리에 있지만 번들에는 들어가지 않는 빌드 도구 (vue-router가 끌고 오는 vite 등)
try {
  const prod = JSON.parse(execSync('npm query ".prod"', { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))
  const inBundle = new Set(rows.map((r) => r.name))
  const buildOnly = prod.filter((p) => p.name && p.path !== root && !inBundle.has(p.name))
  const flagged = buildOnly.filter((p) => !choose(p.name, normalize(p.license)).ok)
  console.log(`참고: 번들 미포함(빌드 도구) ${buildOnly.length}개 중 허용 목록 밖 ${flagged.length}개 — 배포물이 아니므로 실패 처리하지 않음`)
  for (const p of flagged) console.log(`  - ${p.name}@${p.version}: ${normalize(p.license)}`)
} catch {
  /* npm query 실패는 무시 */
}

if (process.argv.includes('--notices')) {
  const out = [
    '# THIRD_PARTY_NOTICES',
    '',
    'PHT Alarm Agent Web UI에 포함된 오픈소스 구성요소와 라이선스 고지입니다.',
    '`npm run license:notices`로 자동 생성합니다. 직접 수정하지 마세요.',
    '',
    '| 패키지 | 버전 | 라이선스 |',
    '|---|---|---|',
    ...rows.map((r) => `| ${r.name} | ${r.version} | ${r.chosen} |`),
    '',
  ]
  for (const r of rows) {
    const text = licenseText(r.path)
    out.push(`## ${r.name}@${r.version} — ${r.chosen}`, '', text ? '```\n' + text + '\n```' : '(라이선스 파일 없음: package.json 선언 기준)', '')
  }
  writeFileSync(join(root, 'THIRD_PARTY_NOTICES.md'), out.join('\n'))
  console.log('THIRD_PARTY_NOTICES.md 생성')
}

if (bad.length) {
  console.error('\n허용되지 않은 라이선스:')
  for (const r of bad) console.error(`  ${r.name}@${r.version}: ${r.declared}`)
  process.exit(1)
}
