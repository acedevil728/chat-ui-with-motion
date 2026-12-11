<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 단계 점(node)의 모양·배치, 진행 막대, @keyframes. 단계 종류는 step.kind (lookup·code·log·db·server·search·test·llm·delegate·report·generic)
// 그림: plan/apply 출력처럼 루트 "계획" 아래 트리 선으로 이어진 리소스 줄. 줄 머리 기호 = 변경 상태
//   + 예정 · ~ 적용 중 · ✓ 완료 · ! 경고 · ✕ 실패 · - 건너뜀. A2A 단계는 점선 "모듈" 상자.
//   단계 6개 이상이면 두 칸. 위 막대 = 적용 진행률, 아래 줄 = 현재 단계·전체 결과
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const STATUS_TEXT: Record<string, string> = {
  pending: '생성 예정', running: '적용 중', ok: '생성됨', warn: '경고 있음', fail: '생성 실패', skipped: '건너뜀',
}
const SYMBOL: Record<string, string> = {
  pending: 'M-2.6 0H2.6M0-2.6V2.6',
  running: 'M-3.2 0.9Q-1.6-2.4 0 0T3.2-0.9',
  ok: 'M-2.7 0.1L-0.8 2.1L2.9-2.3',
  warn: 'M0-2.9V0.6M0 2.6v0.1',
  fail: 'M-2.4-2.4L2.4 2.4M2.4-2.4L-2.4 2.4',
  skipped: 'M-2.6 0H2.6',
}
const ICON: Record<string, string> = {
  lookup: 'M-2.8-3.6h3.6l2 2v5.2h-5.6zM-1.4-0.4h2.8M-1.4 1.6h2.8',
  code: 'M-1.2-3L-3.6 0l2.4 3M1.2-3L3.6 0l-2.4 3',
  log: 'M-3.4-2.6h6.8M-3.4 0h6.8M-3.4 2.6h4',
  db: 'M-3-2.2a3 1.3 0 0 0 6 0a3 1.3 0 0 0-6 0v4.4a3 1.3 0 0 0 6 0v-4.4',
  server: 'M0-3.8L3.4-2v4L0 3.8L-3.4 2v-4zM-3.4-2L0-0.2L3.4-2M0-0.2v4',
  search: 'M-3.2-0.8a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M0.9 0.9L3.4 3.4',
  test: 'M-1.6-3.6h3.2M-1-3.6v2.4L-3.4 3.4h6.8L1-1.2v-2.4',
  llm: 'M0-3.8L1-1L3.8 0L1 1L0 3.8L-1 1L-3.8 0L-1-1z',
  delegate: 'M-3.6-3.6h7.2v7.2h-7.2zM-1.6-1.6h3.2v3.2h-3.2z',
  report: 'M-3-3.6h6v7.2h-6zM-1.6 2v-1.6M0 2v-3.4M1.6 2v-2.4',
  generic: 'M-3-3h6v6h-6z',
}

// 글자 폭 어림 (한글 1em, 영문 약 0.55em) → 상자에 맞게 자르기
function textWidth(t: string, fs: number) {
  let w = 0
  for (const ch of t) w += ch === '…' || ch.charCodeAt(0) > 0x2e80 ? fs : /[A-Z0-9]/.test(ch) ? fs * 0.62 : fs * 0.52
  return w
}
function fit(t: string, max: number, fs: number) {
  if (textWidth(t, fs) <= max) return t
  let out = ''
  for (const ch of t) {
    if (textWidth(out + ch + '…', fs) > max) break
    out += ch
  }
  return out + '…'
}

const TOP = 21 // 줄 영역 시작
const AREA = 95 // 줄 영역 높이 (아래 상태 줄 위까지)

const layout = computed(() => {
  const n = props.steps.length
  const cols = n >= 6 ? 2 : 1
  const perCol = Math.max(1, Math.ceil(n / cols))
  const rowH = Math.min(cols === 1 ? 28 : 24, AREA / perCol)
  const W = cols === 1 ? 136 : 66
  const compact = cols === 2
  const sub = !compact && rowH >= 23 // 줄이 넉넉하면 상태 설명을 둘째 줄에
  const fs = compact ? 7 : 8.5
  return { n, cols, perCol, rowH, W, compact, sub, fs }
})

const rows = computed(() => {
  const L = layout.value
  return props.steps.map((s, i) => {
    const c = Math.floor(i / L.perCol)
    const r = i % L.perCol
    const x0 = c === 0 ? 2 : 72
    const yc = TOP + r * L.rowH + L.rowH / 2
    const trunk = x0 + (L.compact ? 5 : 6)
    const a2a = s.kind === 'delegate' || !!s.agent
    const name = s.short || s.title || ''
    const boxX = trunk + (L.compact ? 4 : 5)
    const boxW = x0 + L.W - 1 - boxX
    const symX = boxX + (L.compact ? 3.5 : 5)
    const iconX = symX + (L.compact ? 7.5 : 11)
    const labelX = iconX + (L.compact ? 5 : 7)
    const right = x0 + L.W - (L.compact ? 2 : 3)
    const tag = a2a ? (s.agent ? `모듈 ${s.agent}` : '모듈') : ''
    const tagFs = 6.5
    const tagInline = a2a && !L.compact && !L.sub
    const tagText = tagInline ? fit(tag, 46, tagFs) : ''
    const labelMax = right - labelX - (tagInline ? textWidth(tagText, tagFs) + 4 : 0)
    const label = fit(name, labelMax, L.fs)
    const labelY = L.sub ? yc : yc + L.fs * 0.36
    const subText = L.sub ? fit(STATUS_TEXT[s.status] + (a2a ? ` · ${tag}` : ''), right - labelX, 6) : ''
    return {
      ...s, i, c, x0, yc, trunk, a2a, boxX, boxW, symX, iconX, labelX, labelY, right,
      label, labelW: textWidth(label, L.fs), tagText, subText,
      active: s.key === props.activeStep,
      icon: ICON[a2a ? 'delegate' : s.kind ?? 'generic'] ?? ICON.generic,
      symbol: SYMBOL[s.status] ?? SYMBOL.pending,
      tip: `${s.title || name} · ${STATUS_TEXT[s.status] ?? s.status}${a2a ? ` · ${tag}` : ''}`,
    }
  })
})

// 트리 선: 루트 "계획" → 칸마다 세로 줄기 (둘째 칸은 위쪽 가로선으로 이어짐)
const trunks = computed(() => {
  const out: string[] = []
  const rootX = rows.value[0]?.trunk ?? 8
  for (let c = 0; c < layout.value.cols; c++) {
    const inCol = rows.value.filter((r) => r.c === c)
    if (!inCol.length) continue
    const last = inCol[inCol.length - 1].yc
    const x = inCol[0].trunk
    out.push(c === 0 ? `M${x} 16V${last}` : `M${rootX} 18H${x}V${last}`)
    for (const r of inCol) out.push(`M${x} ${r.yc}H${r.boxX}`)
  }
  return out.join('')
})

const active = computed(
  () => props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running'),
)
const footer = computed(() => {
  const n = props.steps.length
  const made = props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length
  if (props.state === 'error') {
    const f = props.steps.find((s) => s.status === 'fail')
    return { kind: 'fail', text: fit(`적용 실패${f ? ` · ${f.short || f.title}` : ''}`, 122, 8) }
  }
  if (props.state === 'done') return { kind: 'ok', text: fit(`적용 완료 · ${made}/${n}개 생성`, 122, 8) }
  if (props.state === 'running' || active.value) {
    const a = active.value
    const who = a && (a.kind === 'delegate' || a.agent) ? ` (모듈${a.agent ? ' ' + a.agent : ''})` : ''
    return { kind: 'running', text: fit(a ? `적용 중 · ${a.short || a.title}${who}` : '적용 중', 122, 8) }
  }
  return { kind: 'pending', text: `계획 · 리소스 ${n}개` }
})

const pct = computed(() => Math.round(Math.min(1, Math.max(0, props.progress)) * 100))
const label = computed(() => {
  const now = active.value ? `, 현재 ${active.value.short || active.value.title}` : ''
  const st = props.state === 'done' ? ', 적용 완료' : props.state === 'error' ? ', 적용 실패' : ''
  return `적용 진행 ${pct.value}%, 리소스 ${props.steps.length}개${now}${st}`
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="34" y="6.5" width="80" height="5" rx="2.5" /></clipPath>
    </defs>

    <!-- 루트 + 적용 진행 막대 -->
    <rect x="2" y="3" width="26" height="13" rx="3" class="root" />
    <text x="15" y="12.6" class="root-text">계획</text>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="34" y="6.5" width="80" height="5" class="bar-bg" />
      <rect x="34" y="6.5" width="80" height="5" class="bar" :style="{ transform: `scaleX(${pct / 100})` }" />
    </g>
    <text x="137" y="12" class="pct">{{ pct }}%</text>

    <!-- 트리 선 -->
    <path :d="trunks" class="tree" />

    <!-- 리소스 줄 -->
    <g
      v-for="r in rows"
      :key="r.key"
      :class="['row', r.status, { active: r.active, a2a: r.a2a, compact: layout.compact }]"
    >
      <title>{{ r.tip }}</title>
      <rect
        v-if="r.active || r.a2a"
        :x="r.boxX" :y="r.yc - layout.rowH / 2 + 1.2" :width="r.boxW" :height="layout.rowH - 2.4" rx="2.5"
        class="box"
      />
      <path :d="r.symbol" :transform="`translate(${r.symX} ${r.yc})`" class="sym" />
      <path :d="r.icon" :transform="`translate(${r.iconX} ${r.yc}) scale(${layout.compact ? 0.85 : 1})`" class="icon" />
      <text :x="r.labelX" :y="r.labelY" :style="{ fontSize: layout.fs + 'px' }" class="label">{{ r.label }}</text>
      <path v-if="r.status === 'skipped'" :d="`M${r.labelX} ${r.labelY - layout.fs * 0.32}h${r.labelW}`" class="strike" />
      <text v-if="r.subText" :x="r.labelX" :y="r.yc + 8" class="sub">{{ r.subText }}</text>
      <text v-if="r.tagText" :x="r.right" :y="r.yc + 2.3" class="tag">{{ r.tagText }}</text>
    </g>

    <!-- 상태 줄: 현재 단계 / 전체 결과 -->
    <path d="M2 120.5H138" class="sep" />
    <g :class="['foot', footer.kind]">
      <path :d="SYMBOL[footer.kind]" transform="translate(7 130.5)" class="sym" />
      <text x="14" y="133.4" class="foot-text">{{ footer.text }}</text>
    </g>
  </svg>
</template>

<style scoped>
text { font-family: inherit; }
.root { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.2; }
.done .root { stroke: var(--ok); }
.error .root { stroke: var(--fail); }
.root-text { fill: var(--accent-ink); font-size: 7.5px; font-weight: 700; text-anchor: middle; }
.pct { fill: var(--text-2); font-size: 7.5px; text-anchor: end; font-variant-numeric: tabular-nums; }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }
.tree { fill: none; stroke: var(--border-strong); stroke-width: 1; }
.sep { stroke: var(--border); stroke-width: 1; }

/* 줄 머리 기호: 모양 + 색으로 상태 구분 */
.sym { fill: none; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.row.pending .sym, .foot.pending .sym { stroke: var(--text-3); }
.row.running .sym, .foot.running .sym { stroke: var(--accent); stroke-width: 1.7; stroke-dasharray: 2.2 1.3; animation: dash 0.9s linear infinite; }
.row.ok .sym, .foot.ok .sym { stroke: var(--ok); stroke-width: 1.8; }
.row.warn .sym { stroke: var(--warn); stroke-width: 1.8; }
.row.fail .sym, .foot.fail .sym { stroke: var(--fail); stroke-width: 1.8; }
.row.skipped .sym { stroke: var(--text-3); }

.icon { fill: none; stroke: var(--text-2); stroke-width: 0.9; stroke-linejoin: round; stroke-linecap: round; }
.label { fill: var(--text); }
.row.pending .label { fill: var(--text-2); }
.row.running .label { fill: var(--accent-ink); font-weight: 700; }
.row.warn .label { fill: var(--text); }
.row.fail .label { fill: var(--fail); font-weight: 600; }
.row.skipped { opacity: 0.5; }
.row.skipped .label { fill: var(--text-3); }
.strike { stroke: var(--text-3); stroke-width: 0.8; }
.sub { fill: var(--text-3); font-size: 6px; }
.row.warn .sub { fill: var(--warn); }
.row.fail .sub { fill: var(--fail); }

/* 현재 단계 강조 / A2A = 점선 "모듈" 상자 */
.box { fill: none; stroke: none; }
.row.active .box { fill: var(--accent-soft); animation: glow 1.8s ease-in-out infinite; }
.row.a2a .box { stroke: var(--info); stroke-width: 1; stroke-dasharray: 2.5 1.8; }
.row.a2a .icon { stroke: var(--info); stroke-dasharray: 1.6 1; }
.tag { fill: var(--info); font-size: 6.5px; font-weight: 600; text-anchor: end; }
.row.a2a .sub { fill: var(--info); }
.row.a2a.warn .sub { fill: var(--warn); }
.row.a2a.fail .sub { fill: var(--fail); }

.foot-text { fill: var(--text-2); font-size: 8px; }
.foot.running .foot-text { fill: var(--accent-ink); font-weight: 600; }
.foot.ok .foot-text { fill: var(--ok); font-weight: 700; }
.foot.fail .foot-text { fill: var(--fail); font-weight: 700; }

@keyframes dash { to { stroke-dashoffset: -3.5; } }
@keyframes glow { 50% { opacity: 0.55; } }
@media (prefers-reduced-motion: reduce) {
  .row.running .sym, .foot.running .sym { animation: none; }
  .row.active .box { animation: none; }
  .bar { transition: none; }
}
</style>
