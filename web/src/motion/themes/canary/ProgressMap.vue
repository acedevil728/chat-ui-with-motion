<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 위 로드밸런서 → 왼쪽 현재 버전 · 오른쪽 새 버전 서버 묶음.
// 아래 트래픽 분할 막대는 단계(물결)마다 한 칸. 단계가 끝나면 칸이 새 버전 색으로 바뀐다. 단계 수는 3~10개로 다르다.
import { computed, useId } from 'vue'
import type { ProgressMapProps, StepState } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId()

const BAR_X = 6
const BAR_W = 128
const GAP = 2
const BAR_Y = 76
const BAR_H = 14
const LABEL_FS = 6
const STATUS_FS = 8

const isA2A = (s: StepState) => s.kind === 'delegate' || !!s.agent
const nameOf = (s: StepState) => s.short || s.title || s.key
/** 글자 폭 어림 (한글 1em, 그 밖 0.6em) */
const textW = (t: string, fs: number) => [...t].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e7f ? fs : fs * 0.6), 0)
/** 폭 w 안에 들어가게 자른다. 두 글자도 안 들어가면 '' */
function fit(t: string, w: number, fs: number): string {
  if (textW(t, fs) <= w) return t
  const chars = [...t]
  while (chars.length > 2) {
    chars.pop()
    const s = chars.join('') + '…'
    if (textW(s, fs) <= w) return s
  }
  return ''
}

const n = computed(() => Math.max(props.steps.length, 1))
const segW = computed(() => (BAR_W - GAP * (n.value - 1)) / n.value)

const segs = computed(() =>
  props.steps.map((s, i) => {
    const w = segW.value
    const x = BAR_X + i * (w + GAP)
    const a2a = isA2A(s)
    let label = ''
    if (a2a && s.agent?.name) label = fit(s.agent.name, w, LABEL_FS)
    else if (a2a) label = ['다른 팀 승인', '팀 승인', '승인'].find((t) => textW(t, LABEL_FS) <= w) ?? ''
    else label = fit(nameOf(s), w, LABEL_FS)
    if (!label && textW(String(i + 1), LABEL_FS) <= w) label = String(i + 1)
    const g = Math.min(3.2, w / 2 - 1.6)
    return { key: s.key, status: s.status, x, w, cx: x + w / 2, a2a, label, g, active: s.key === props.activeStep }
  }),
)

const cy = BAR_Y + BAR_H / 2
const glyphPath = (status: string, cx: number, g: number) => {
  if (status === 'ok') return `M${cx - g} ${cy}l${g * 0.7} ${g * 0.75}l${g * 1.3} -${g * 1.55}`
  if (status === 'fail') return `M${cx - g} ${cy - g}l${2 * g} ${2 * g}M${cx + g} ${cy - g}l-${2 * g} ${2 * g}`
  if (status === 'warn') return `M${cx} ${cy - g - 0.4}v${g * 1.3}`
  return ''
}

const doneCount = computed(() => props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length)
/** 새 버전 서버 중 켜진 수 (장식: 진행에 맞춰 0~3) */
const litNew = computed(() => (props.state === 'done' ? 3 : Math.round((doneCount.value / n.value) * 3)))
const failed = computed(() => props.steps.find((s) => s.status === 'fail'))
/** 롤백 화살표: 오류로 끝났거나, 진행 중 실패한 물결이 있을 때 (실패를 넘기고 완료되면 숨김) */
const rollback = computed(() => props.state === 'error' || (props.state !== 'done' && !!failed.value))
const active = computed(
  () => props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running'),
)
/** 일반 단계(물결)가 진행 중일 때만 트래픽 점이 흐른다 */
const flowing = computed(() => props.state === 'running' && !rollback.value && !!active.value && !isA2A(active.value) && active.value.status === 'running')

const statusText = computed(() => {
  const pick = (s?: StepState) => (s ? nameOf(s) : '')
  let t = '배포 대기'
  if (props.state === 'done') t = '✓ 완료 · 새 버전 전환'
  else if (props.state === 'error') t = '✕ 롤백 · ' + pick(failed.value ?? active.value ?? props.steps.at(-1))
  else if (props.state === 'running') t = '배포 중 · ' + pick(active.value)
  return fit(t, BAR_W, STATUS_FS) || t.slice(0, 8)
})

const label = computed(() => {
  const st = { idle: '대기', running: '배포 중', done: '완료, 새 버전 전환', error: '롤백' }[props.state]
  return `카나리 배포 ${st}, ${props.steps.length}단계 중 ${doneCount.value}단계 완료, 진행 ${Math.round(props.progress * 100)}%`
})

const racks = [0, 1, 2]
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state, { rollback, flowing }]">
    <defs>
      <pattern :id="uid + '-hatch'" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="4" height="4" class="hatch-bg" />
        <line x1="0" y1="0" x2="0" y2="4" class="hatch-line" />
      </pattern>
    </defs>

    <!-- 로드밸런서와 두 갈래 -->
    <path d="M62 15L33 25" class="link old-link" />
    <path d="M78 15L107 25" class="link new-link" />
    <rect x="54" y="3" width="32" height="12" rx="3" class="lb" />
    <text x="70" y="11.6" class="lb-text">LB</text>

    <!-- 트래픽 점: 진행 중인 물결이 새 버전으로 흐름 (장식) -->
    <g v-if="flowing" class="dots">
      <circle v-for="i in 3" :key="i" cx="78" cy="15" r="1.9" class="tdot" :style="{ animationDelay: (i - 1) * 0.45 + 's' }" />
    </g>

    <!-- 현재 버전 -->
    <g class="grp old-grp">
      <rect x="6" y="25" width="54" height="27" rx="4" class="grp-box" />
      <g v-for="r in racks" :key="r">
        <rect x="11" :y="29 + r * 7" width="44" height="5" rx="1.5" class="rack" />
        <circle cx="50" :cy="31.5 + r * 7" r="1.2" class="led" />
      </g>
      <text x="33" y="61" class="grp-text">현재 버전</text>
    </g>

    <!-- 새 버전 -->
    <g class="grp new-grp">
      <rect x="80" y="25" width="54" height="27" rx="4" class="grp-box" />
      <g v-for="r in racks" :key="r" :class="{ lit: r < litNew }">
        <rect x="85" :y="29 + r * 7" width="44" height="5" rx="1.5" class="rack" />
        <circle cx="124" :cy="31.5 + r * 7" r="1.2" class="led" />
      </g>
      <text x="107" y="61" class="grp-text">새 버전</text>
    </g>

    <!-- 롤백 화살표: 새 버전 → 현재 버전 -->
    <g v-if="rollback" class="back">
      <path d="M78 38.5H63" class="back-line" />
      <path d="M66.5 35L62.5 38.5L66.5 42" class="back-head" />
    </g>

    <!-- 트래픽 분할 막대: 단계마다 한 칸 -->
    <g v-for="s in segs" :key="s.key" :class="['seg', s.status, { a2a: s.a2a, active: s.active }]">
      <g v-if="s.a2a" class="gate">
        <path :d="`M${s.cx - 3.5} 73V66M${s.cx + 3.5} 73V66M${s.cx - 4.8} 66.2H${s.cx + 4.8}`" />
      </g>
      <rect :x="s.x" :y="BAR_Y" :width="s.w" :height="BAR_H" rx="2" class="cell" />
      <rect v-if="s.a2a && s.status !== 'skipped'" :x="s.x" :y="BAR_Y" :width="s.w" :height="BAR_H" rx="2" :fill="'url(#' + uid + '-hatch)'" class="hatch" />
      <rect v-if="s.status === 'running'" :x="s.x + 1" :y="BAR_Y + 1" :width="s.w - 2" :height="BAR_H - 2" rx="1.5" class="fill" />
      <circle v-if="s.a2a && (s.status === 'ok' || s.status === 'warn' || s.status === 'fail')" :cx="s.cx" :cy="cy" :r="s.g + 1.4" class="badge" />
      <path v-if="glyphPath(s.status, s.cx, s.g)" :d="glyphPath(s.status, s.cx, s.g)" class="glyph" />
      <circle v-if="s.status === 'warn'" :cx="s.cx" :cy="cy + s.g * 0.95" r="0.9" class="glyph-dot" />
      <path v-if="s.active" :d="`M${s.cx - 2.5} 94L${s.cx} 91.2L${s.cx + 2.5} 94Z`" class="caret" />
      <text v-if="s.label" :x="s.cx" y="101" class="seg-text">{{ s.label }}</text>
    </g>

    <!-- 상태 줄 + 얇은 진행 막대 -->
    <text x="70" y="116" class="status">{{ statusText }}</text>
    <rect x="6" y="123" width="128" height="3" rx="1.5" class="bar-bg" />
    <rect x="6" y="123" width="128" height="3" rx="1.5" class="bar" :style="{ transform: `scaleX(${Math.min(Math.max(progress, 0), 1)})` }" />
  </svg>
</template>

<style scoped>
text { font-family: inherit; text-anchor: middle; }
.link { fill: none; stroke-width: 1.4; stroke-linecap: round; }
.old-link { stroke: var(--border-strong); }
.new-link { stroke: var(--accent); }
.done .old-link { stroke-dasharray: 2 2; opacity: 0.6; }
.rollback .new-link { stroke: var(--fail); stroke-dasharray: 2 2; }
.lb { fill: var(--surface-2); stroke: var(--text-3); stroke-width: 1.2; }
.lb-text { font-size: 7px; font-weight: 700; fill: var(--text-2); }

.tdot { fill: var(--accent); opacity: 0; animation: flow 1.35s linear infinite; }
@keyframes flow {
  0% { transform: translate(0, 0); opacity: 0; }
  15% { opacity: 1; }
  80% { opacity: 1; }
  100% { transform: translate(29px, 10px); opacity: 0; }
}

.grp-box { fill: var(--surface); stroke-width: 1.2; }
.grp-text { font-size: 7px; }
.old-grp .grp-box { stroke: var(--border-strong); }
.old-grp .rack { fill: var(--surface-3); }
.old-grp .led { fill: var(--text-3); }
.old-grp .grp-text { fill: var(--text-3); }
.done .old-grp { opacity: 0.5; }
.new-grp .grp-box { stroke: var(--accent); }
.new-grp .rack { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 0.6; }
.new-grp .led { fill: var(--border-strong); }
.new-grp .lit .led { fill: var(--accent); }
.new-grp .grp-text { fill: var(--accent-ink); font-weight: 700; }
.rollback .new-grp .grp-box { stroke: var(--fail); }
.flowing .new-grp .grp-box { stroke-width: 1.8; }

.back-line,
.back-head { fill: none; stroke: var(--fail); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.back-line { stroke-dasharray: 3 2; animation: back 0.9s linear infinite; }
@keyframes back { to { stroke-dashoffset: 5; } }

/* 칸 상태 */
.cell { fill: var(--surface-3); stroke: var(--border); stroke-width: 0.8; }
.seg.running .cell { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.2; }
.seg.ok .cell { fill: var(--accent); stroke: var(--accent); }
.seg.warn .cell { fill: var(--warn); stroke: var(--warn); }
.seg.fail .cell { fill: var(--fail); stroke: var(--fail); }
.seg.skipped .cell { fill: none; stroke: var(--border-strong); stroke-dasharray: 2 1.6; }
.seg.skipped { opacity: 0.5; }
.fill { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transform: scaleX(0.55); animation: grow 1.8s ease-in-out infinite; }
@keyframes grow {
  0% { transform: scaleX(0.08); opacity: 0.55; }
  75% { transform: scaleX(1); opacity: 1; }
  100% { transform: scaleX(1); opacity: 0.55; }
}
.glyph { fill: none; stroke: var(--surface); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.glyph-dot { fill: var(--surface); }

/* A2A: 다른 팀 승인 문 — 빗금 --info, 위에 문 모양 */
.hatch-bg { fill: var(--surface); }
.hatch-line { stroke: var(--info); stroke-width: 1.6; }
.seg.a2a .cell { fill: var(--surface); stroke: var(--info); stroke-width: 1.2; }
.seg.a2a.pending .hatch { opacity: 0.55; }
.seg.a2a.skipped .cell { stroke: var(--info); }
.seg.a2a .fill { fill: var(--info); opacity: 0.5; animation-name: grow-a2a; }
@keyframes grow-a2a {
  0% { transform: scaleX(0.08); opacity: 0.3; }
  75% { transform: scaleX(1); opacity: 0.6; }
  100% { transform: scaleX(1); opacity: 0.3; }
}
.badge { stroke: var(--surface); stroke-width: 0.8; }
.seg.a2a.ok .badge { fill: var(--accent); }
.seg.a2a.warn .badge { fill: var(--warn); }
.seg.a2a.fail .badge { fill: var(--fail); }
.gate path { fill: none; stroke: var(--info); stroke-width: 1.4; stroke-linecap: round; }
.seg.a2a.running .gate { animation: gate 1.6s ease-in-out infinite; }
@keyframes gate { 50% { opacity: 0.35; } }

.caret { fill: var(--accent); }
.seg-text { font-size: 6px; fill: var(--text-3); }
.seg.active .seg-text { fill: var(--accent-ink); font-weight: 700; }
.seg.a2a .seg-text { fill: var(--info); }

.status { font-size: 8px; font-weight: 700; fill: var(--accent-ink); }
.idle .status { fill: var(--text-3); font-weight: 400; }
.done .status { fill: var(--ok); }
.error .status { fill: var(--fail); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@media (prefers-reduced-motion: reduce) {
  /* 정지 화면: 점은 길 중간에, 채움 칸은 절반쯤, 롤백 화살표·문은 그대로 */
  .tdot { animation: none; opacity: 1; }
  .tdot:nth-child(1) { transform: translate(8px, 2.8px); }
  .tdot:nth-child(2) { transform: translate(16px, 5.5px); }
  .tdot:nth-child(3) { transform: translate(24px, 8.3px); }
  .fill { animation: none; transform: scaleX(0.55); opacity: 1; }
  .seg.a2a .fill { opacity: 0.5; }
  .back-line,
  .seg.a2a.running .gate { animation: none; }
  .bar { transition: none; }
}
</style>
