<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 장애 대응 타임라인. 경보 칩에서 출발한 선로 위에 단계 마디가 놓이고,
// "현재" 표시가 진행 중 마디로 미끄러진다. 끝에는 해결/미해결 깃발. 6단계 이상이면 2줄로 꺾인다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

type Step = ProgressMapProps['steps'][number]

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId()

const LFS = 6.5 // 마디 아래 글자 크기
const KO = /[ᄀ-ᇿ㄰-㆏가-힯]/
function textW(t: string, fs: number) {
  let w = 0
  for (const ch of t) w += KO.test(ch) ? fs * 0.95 : ch === ' ' ? fs * 0.3 : ch === '…' ? fs * 0.9 : fs * 0.6
  return w
}
function fit(t: string, maxW: number, fs: number) {
  if (textW(t, fs) <= maxW) return t
  const chars = [...t]
  for (let k = chars.length - 1; k >= 1; k--) {
    const s = chars.slice(0, k).join('') + '…'
    if (textW(s, fs) <= maxW) return s
  }
  return ''
}
const nameOf = (s: Step) => s.short || s.title || s.key
const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent

const ARC = 4 * Math.PI // 반지름 8 인 1/4 원호 길이 (2줄 배치의 꺾이는 모서리)
const geo = computed(() => {
  const n = props.steps.length
  const r = n <= 4 ? 7 : 6
  if (n <= 5) {
    const Y = 64
    const d = n > 1 ? 72 / (n - 1) : 72
    const pts = props.steps.map((_, i) => {
      const x = n === 1 ? 68 : 32 + i * d
      return { x, y: Y, dist: x - 24, maxW: Math.min(d - 3, 40) }
    })
    return { two: false, r, pts, chipY: Y, path: `M24 ${Y}H114`, total: 90, flag: { x: 114, y: Y, left: false } }
  }
  const Y1 = 40
  const Y2 = 86
  const c1 = Math.ceil(n / 2)
  const c2 = n - c1
  const d1 = 78 / (c1 - 1)
  const d2 = 70 / (c2 - 1)
  const turn = 96 + ARC + 30 + ARC
  const pts = props.steps.map((_, i) => {
    if (i < c1) {
      const x = 34 + i * d1
      return { x, y: Y1, dist: x - 24, maxW: Math.min(d1 - 3, 2 * (125 - x), 40) }
    }
    const x = 112 - (i - c1) * d2
    return { x, y: Y2, dist: turn + (120 - x), maxW: Math.min(d2 - 3, 2 * (125 - x), 40) }
  })
  return {
    two: true,
    r,
    pts,
    chipY: Y1,
    path: `M24 ${Y1}H120A8 8 0 0 1 128 ${Y1 + 8}V${Y2 - 8}A8 8 0 0 1 120 ${Y2}H28`,
    total: turn + 92,
    flag: { x: 28, y: Y2, left: true },
  }
})

const activeIdx = computed(() => {
  const i = props.steps.findIndex((s) => s.key === props.activeStep)
  return i >= 0 ? i : props.steps.findIndex((s) => s.status === 'running')
})

const MARK: Record<string, string> = {
  ok: 'M-2.8 0.2L-0.9 2.1L2.8-1.9',
  warn: 'M0-3V0.5M0 2.7V2.75',
  fail: 'M-2.3-2.3L2.3 2.3M2.3-2.3L-2.3 2.3',
}

const nodes = computed(() =>
  props.steps.map((s, i) => {
    const p = geo.value.pts[i]
    const a2a = isA2A(s)
    let text: string
    if (a2a) {
      const nm = s.agent?.name
      if (nm && textW(nm, LFS) <= p.maxW) text = nm
      else if (textW('다른 팀', LFS) <= p.maxW) text = '다른 팀'
      else if (textW('호출', LFS) <= p.maxW) text = '호출'
      else text = ''
    } else text = fit(nameOf(s), p.maxW, LFS)
    return { key: s.key, status: s.status, a2a, x: p.x, y: p.y, text, active: i === activeIdx.value, mark: MARK[s.status] ?? '' }
  }),
)

// 선로가 채워진 길이: 시작된 마지막 마디까지, 해결이면 깃발까지
const litDist = computed(() => {
  const g = geo.value
  if (props.state === 'done') return g.total
  let last = -1
  props.steps.forEach((s, i) => {
    if (s.status !== 'pending') last = i
  })
  return last < 0 ? 0 : g.pts[last].dist
})

// "현재" 표시: 진행 중일 때 활성 마디 위. 위치는 유지한 채 투명도로 숨긴다 (미끄러지는 전환 유지)
const markerOn = computed(() => props.state === 'running' && activeIdx.value >= 0)
const markerPos = computed(() => {
  const g = geo.value
  const p = g.pts[Math.max(activeIdx.value, 0)] ?? { x: 34, y: g.chipY }
  return `translate(${p.x}px, ${p.y - g.r}px)`
})

const flagText = computed(() => (props.state === 'done' ? '해결' : props.state === 'error' ? '미해결' : ''))
const cloth = computed(() =>
  geo.value.flag.left ? 'M0-24H-22L-19-18L-22-12H0Z' : 'M0-24H22L19-18L22-12H0Z',
)

const statusText = computed(() => {
  const n = props.steps.length
  const cur = activeIdx.value >= 0 ? props.steps[activeIdx.value] : undefined
  if (props.state === 'done') return `✓ 해결 · ${n}단계`
  if (props.state === 'error') {
    const f = props.steps.find((s) => s.status === 'fail') ?? cur
    return `✕ 미해결${f ? ' · ' + nameOf(f) : ''}`
  }
  if (props.state === 'running') return `대응 중 · ${cur ? nameOf(cur) : '준비'}`
  return `대기 · ${n}단계`
})
const statusShown = computed(() => fit(statusText.value, 132, 7.5))
const label = computed(() => {
  const okN = props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length
  return `장애 대응 타임라인: ${statusText.value}, ${props.steps.length}단계 중 ${okN}단계 완료, 진행 ${Math.round(props.progress * 100)}%`
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', 'st-' + state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="4" y="127" width="132" height="4" rx="2" /></clipPath>
    </defs>

    <!-- 선로 -->
    <path :d="geo.path" class="rail" />
    <path :d="geo.path" class="lit" :style="{ strokeDasharray: geo.total, strokeDashoffset: geo.total - litDist }" />

    <!-- 출발점: 경보 칩 -->
    <g class="chip" :transform="`translate(2 ${geo.chipY - 6})`">
      <rect width="22" height="12" rx="6" />
      <text x="11" y="8.4">경보</text>
    </g>

    <!-- 끝: 깃발 -->
    <g :class="['flag', 'f-' + state]" :transform="`translate(${geo.flag.x} ${geo.flag.y})`">
      <line x1="0" y1="0" x2="0" y2="-24" class="pole" />
      <g class="cloth-g">
        <path :d="cloth" class="cloth" />
        <text v-if="flagText" :x="geo.flag.left ? -10 : 10" y="-15.9" class="flag-t">{{ flagText }}</text>
      </g>
      <circle r="1.8" class="foot" />
    </g>

    <!-- 단계 마디 -->
    <g
      v-for="s in nodes"
      :key="s.key"
      :class="['node', 'n-' + s.status, { a2a: s.a2a, active: s.active }]"
      :transform="`translate(${s.x} ${s.y})`"
    >
      <circle v-if="s.status === 'running'" :r="geo.r" class="pulse" />
      <template v-if="s.a2a">
        <g :transform="`scale(${geo.r / 6})`">
          <path d="M-6 4.6Q-4.8 3.3-4.8 0V-1.2A4.8 4.8 0 0 1 4.8-1.2V0Q4.8 3.3 6 4.6Z" class="bell" />
          <circle cy="-6.7" r="1.2" class="knob" />
          <circle cy="6.3" r="1.5" class="knob" />
        </g>
        <g v-if="s.mark" transform="translate(5.6 -4.6)" class="badge">
          <circle r="3.7" />
          <path :d="s.mark" transform="scale(0.62)" class="mk" />
        </g>
      </template>
      <template v-else>
        <circle :r="geo.r" class="dot" />
        <circle v-if="s.status === 'running'" r="2.3" class="core" />
        <path v-if="s.mark" :d="s.mark" class="mk" />
      </template>
      <text v-if="s.text" :y="geo.r + 9" class="lbl">{{ s.text }}</text>
    </g>

    <!-- 현재 표시 -->
    <g :class="['marker', { on: markerOn }]" :style="{ transform: markerPos }">
      <rect x="-10" y="-15.5" width="20" height="9.5" rx="4.75" />
      <path d="M-3-6.2H3L0-2.6Z" />
      <text y="-8.6">현재</text>
    </g>

    <!-- 상태 줄 + 진행 막대 -->
    <text x="70" y="119" class="status">{{ statusShown }}</text>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="4" y="127" width="132" height="4" class="bar-bg" />
      <rect x="4" y="127" width="132" height="4" class="bar" :style="{ transform: `scaleX(${progress})` }" />
    </g>
  </svg>
</template>

<style scoped>
.rail { fill: none; stroke: var(--border-strong); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.lit { fill: none; stroke: var(--accent); stroke-width: 2.6; stroke-linejoin: round; transition: stroke-dashoffset 0.6s ease; }
.st-done .lit { stroke: var(--ok); }
.st-error .lit { stroke: var(--fail); }

.chip rect { fill: var(--incident-beacon-soft); stroke: var(--incident-beacon); stroke-width: 1; }
.chip text { font-size: 6.5px; font-weight: 700; fill: var(--incident-beacon-ink); text-anchor: middle; }

.pole { stroke: var(--text-3); stroke-width: 1.3; stroke-linecap: round; }
.foot { fill: var(--text-3); }
.cloth { fill: none; stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 2 1.6; stroke-linejoin: round; }
.flag-t { font-size: 5.6px; font-weight: 700; fill: var(--surface); text-anchor: middle; }
.f-done .cloth { fill: var(--ok); stroke: var(--ok); stroke-dasharray: none; }
.f-error .cloth { fill: var(--fail); stroke: var(--fail); stroke-dasharray: none; }
.f-done .pole, .f-error .pole { stroke: var(--text-2); }
.f-done .foot, .f-error .foot { fill: var(--text-2); }
.f-done .cloth-g, .f-error .cloth-g { animation: plant 0.6s ease-out; }

.dot { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.6; }
.node.n-running .dot { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 2.2; }
.core { fill: var(--accent); }
.node.n-ok .dot { fill: var(--ok); stroke: var(--ok); }
.node.n-warn .dot { fill: var(--warn); stroke: var(--warn); }
.node.n-fail .dot { fill: var(--fail); stroke: var(--fail); }
.node.n-skipped { opacity: 0.45; }
.node.n-skipped .dot { fill: none; stroke-dasharray: 2.2 2; }
.mk { fill: none; stroke: var(--surface); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }

.bell { fill: var(--surface); stroke: var(--info); stroke-width: 1.6; stroke-linejoin: round; }
.knob { fill: var(--info); }
.node.a2a.n-pending { opacity: 0.7; }
.node.a2a.n-running .bell { fill: var(--accent-soft); }
.node.a2a.n-ok .bell, .node.a2a.n-warn .bell, .node.a2a.n-fail .bell { fill: var(--info); }
.node.a2a.n-skipped .bell { fill: none; stroke-dasharray: 2 1.8; }
.badge circle { stroke: var(--surface); stroke-width: 1; }
.node.n-ok .badge circle { fill: var(--ok); }
.node.n-warn .badge circle { fill: var(--warn); }
.node.n-fail .badge circle { fill: var(--fail); }
.badge .mk { stroke-width: 2.4; }

.lbl { font-size: 6.5px; fill: var(--text-3); text-anchor: middle; }
.node.n-ok .lbl, .node.n-warn .lbl, .node.n-fail .lbl { fill: var(--text-2); }
.node.a2a .lbl { fill: var(--info); font-weight: 600; }
.node.active .lbl { fill: var(--accent-ink); font-weight: 700; }

.pulse { fill: none; stroke: var(--accent); stroke-width: 1.5; transform-box: fill-box; transform-origin: center; animation: pulse 1.8s ease-out infinite; }

.marker { opacity: 0; transition: transform 0.6s ease, opacity 0.3s ease; }
.marker.on { opacity: 1; }
.marker rect, .marker path { fill: var(--accent); }
.marker text { font-size: 6px; font-weight: 700; fill: var(--surface); text-anchor: middle; }

.status { font-size: 7.5px; font-weight: 600; fill: var(--text-2); text-anchor: middle; }
.st-running .status { fill: var(--accent-ink); }
.st-done .status { fill: var(--ok); }
.st-error .status { fill: var(--fail); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.st-done .bar { fill: var(--ok); }
.st-error .bar { fill: var(--fail); }

@keyframes pulse { 0% { transform: scale(1); opacity: 0.7; } 100% { transform: scale(2); opacity: 0; } }
@keyframes plant { from { transform: translateY(-5px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .pulse { animation: none; transform: scale(1.45); opacity: 0.5; }
  .lit, .marker, .bar { transition: none; }
  .f-done .cloth-g, .f-error .cloth-g { animation: none; }
}
</style>
