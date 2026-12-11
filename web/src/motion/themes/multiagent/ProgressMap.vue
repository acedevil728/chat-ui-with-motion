<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 팀 조직도. 맨 위 오케스트레이터, 단계 하나 = 일꾼 에이전트 하나.
// 6명 이하는 부채꼴 한 줄, 7명 이상은 안쪽·바깥쪽 두 줄(번갈아). A2A 단계는 점선 "우리 팀" 경계 밖 오른쪽 칸.
import { computed, useId } from 'vue'
import type { ProgressMapProps, StepState } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId()

const ROLE: Record<string, string> = {
  search: '검색', code: '코드', db: 'DB', log: '로그', server: '서버', test: '테스트',
  llm: 'LLM', report: '리포트', lookup: '조회', delegate: '위임', generic: '작업',
}
const nameOf = (s?: StepState) => (s ? s.short || s.title || s.key : '')
const cut = (t: string, n: number) => {
  const a = Array.from(t)
  return a.length > n ? a.slice(0, n - 1).join('') + '…' : t
}
const isA2A = (s: StepState) => s.kind === 'delegate' || !!s.agent

interface MapNode {
  key: string
  status: StepState['status']
  a2a: boolean
  active: boolean
  x: number
  y: number
  r: number
  role: string
  fs: number
  label: string
  /** 링크 경로 */
  link: string
  /** 카드 출발점과 이동량 (A2A 는 꺾인 길: bx 만큼 옆으로 → 아래로 → 노드) */
  sx: number
  sy: number
  dx: number
  dy: number
  bx: number
  badge: string
  bxC: number
  byC: number
  br: number
}

const HY = 14 // 오케스트레이터 중심 높이
const HUB_W = 50
const TOP = 2
const BOTTOM = 106

function badgeOf(status: string, x: number, y: number, b: number) {
  if (status === 'ok') return `M${x - b * 0.5} ${y}L${x - b * 0.12} ${y + b * 0.42}L${x + b * 0.55} ${y - b * 0.42}`
  if (status === 'fail') return `M${x - b * 0.42} ${y - b * 0.42}L${x + b * 0.42} ${y + b * 0.42}M${x + b * 0.42} ${y - b * 0.42}L${x - b * 0.42} ${y + b * 0.42}`
  if (status === 'warn') return `M${x} ${y - b * 0.55}V${y + b * 0.1}M${x} ${y + b * 0.52}v0.01`
  return ''
}

const layout = computed(() => {
  const team = props.steps.filter((s) => !isA2A(s))
  const outs = props.steps.filter(isA2A)
  const hasOut = outs.length > 0
  const left = 3
  const right = hasOut ? 110 : 137
  const cx = (left + right) / 2
  const n = team.length
  const zig = n > (hasOut ? 5 : 6)
  const r = n <= 3 ? 9 : n <= 4 ? 8.5 : n <= 6 ? 7.5 : n <= 8 ? 6 : 5.5
  const hw = (right - left) / 2 - r - 3
  const A1 = 162
  const span = 144
  const INNER = 0.6
  const ang = (i: number) => ((A1 - ((i + 0.5) * span) / Math.max(n, 1)) * Math.PI) / 180
  const f = (i: number) => (zig && i % 2 === 1 ? INNER : 1)
  let maxc = 0
  for (let i = 0; i < n; i++) maxc = Math.max(maxc, Math.abs(Math.cos(ang(i))) * f(i))
  const ry = zig ? 76 : 64
  const rx = Math.min(maxc > 0 ? hw / maxc : hw, zig ? 66 : 62)
  const labelLen = n <= 4 ? 6 : 4

  const mk = (s: StepState, x: number, y: number, rr: number, a2a: boolean, label: string): MapNode => {
    const role = ROLE[s.kind ?? 'generic'] ?? '작업'
    const fs = rr * (Array.from(role).length >= 3 ? 0.56 : 0.72)
    const br = Math.max(2.6, rr * 0.42)
    const bxC = x + rr * 0.74
    const byC = y - rr * 0.74
    let link: string
    let sx: number, sy: number, bx: number
    if (a2a) {
      sx = cx + HUB_W / 2
      sy = HY
      const bus = right + 3
      bx = bus - sx
      link = `M${sx} ${sy}H${bus}V${y}H${x - rr}`
    } else {
      sx = cx
      sy = HY
      bx = 0
      link = `M${sx} ${sy}L${x} ${y}`
    }
    return {
      key: s.key, status: s.status, a2a, active: s.key === props.activeStep,
      x, y, r: rr, role, fs, label, link, sx, sy, dx: (a2a ? x - rr : x) - sx, dy: y - sy, bx,
      badge: badgeOf(s.status, bxC, byC, br), bxC, byC, br,
    }
  }

  const workers = team.map((s, i) => {
    const t = ang(i)
    const k = f(i)
    return mk(s, cx + rx * k * Math.cos(t), HY + ry * k * Math.sin(t), r, false, zig ? '' : cut(nameOf(s), labelLen))
  })

  const k = outs.length
  const gap = k > 1 ? Math.min(26, (96 - HY) / (k - 1)) : 0
  const ro = k > 1 ? Math.min(7, gap / 2 - 1.5) : 7
  const showName = k === 1 || gap >= 22
  const others = outs.map((s, j) =>
    mk(s, right + 13.5, HY + j * gap, ro, true, showName ? cut(s.agent?.name || '다른 팀', 5) : ''),
  )
  return { left, right, cx, hasOut, nodes: [...workers, ...others] }
})

const activeStep = computed(() => props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running'))
const working = computed(() => props.steps.filter((s) => s.status !== 'skipped').length)
const statusText = computed(() => {
  if (props.state === 'done') return `완료 · 에이전트 ${working.value}명`
  if (props.state === 'error') {
    const bad = props.steps.find((s) => s.status === 'fail') ?? activeStep.value
    return bad ? `오류 · ${cut(nameOf(bad), 12)}` : '오류'
  }
  if (props.state === 'running') return activeStep.value ? `작업 중 · ${cut(nameOf(activeStep.value), 12)}` : '작업 중'
  return `대기 · 에이전트 ${props.steps.length}명`
})
const label = computed(() => `멀티 에이전트 진행 ${Math.round(props.progress * 100)}%, 에이전트 ${props.steps.length}명. ${statusText.value}`)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="4" y="125" width="132" height="3.5" rx="1.75" /></clipPath>
    </defs>

    <!-- 우리 팀 경계 -->
    <rect :x="layout.left" :y="TOP" :width="layout.right - layout.left" :height="BOTTOM - TOP" rx="8" class="team" />
    <text :x="layout.left + 5" :y="BOTTOM - 4" class="team-label">우리 팀</text>

    <!-- 링크 -->
    <path
      v-for="n in layout.nodes"
      :key="'l-' + n.key"
      :d="n.link"
      :pathLength="n.status === 'fail' ? 100 : undefined"
      :class="['link', n.status, { a2a: n.a2a }]"
    />

    <!-- 오케스트레이터 -->
    <g class="hub">
      <rect :x="layout.cx - HUB_W / 2" :y="HY - 7.5" :width="HUB_W" height="15" rx="4" />
      <text :x="layout.cx" :y="HY + 2.1">오케스트레이터</text>
    </g>

    <!-- 일꾼 에이전트 -->
    <g v-for="n in layout.nodes" :key="n.key" :class="['worker', n.status, { a2a: n.a2a, active: n.active }]">
      <circle :cx="n.x" :cy="n.y" :r="n.r" class="body" />
      <text :x="n.x" :y="n.y + n.fs * 0.36" :font-size="n.fs" class="role">{{ n.role }}</text>
      <g v-if="n.badge">
        <circle :cx="n.bxC" :cy="n.byC" :r="n.br" class="badge" />
        <path :d="n.badge" class="glyph" />
      </g>
      <text v-if="n.label" :x="n.x" :y="n.y + n.r + 5.6" class="lbl">{{ n.label }}</text>
    </g>

    <!-- 작업 카드 → 일꾼, 결과 칩 → 오케스트레이터 -->
    <template v-for="n in layout.nodes" :key="'c-' + n.key">
      <g v-if="n.status === 'running'" :transform="`translate(${n.sx} ${n.sy})`">
        <g
          :class="['card', { a2a: n.a2a }]"
          :style="{ '--dx': n.dx + 'px', '--dy': n.dy + 'px', '--bx': n.bx + 'px' }"
        >
          <rect x="-3.4" y="-2.5" width="6.8" height="5" rx="1" />
          <path d="M-1.9 -0.6h3.8M-1.9 1h2.4" />
        </g>
        <g
          :class="['result', { a2a: n.a2a }]"
          :style="{ '--dx': n.dx + 'px', '--dy': n.dy + 'px', '--bx': n.bx + 'px' }"
        >
          <rect x="-2.8" y="-1.8" width="5.6" height="3.6" rx="1.8" />
        </g>
      </g>
    </template>

    <!-- 상태 줄 + 진행 막대 -->
    <path v-if="state === 'done'" d="M5 116.5l2.2 2.2 4-4.6" class="st-icon ok" />
    <path v-else-if="state === 'error'" d="M5.4 114l5 5M10.4 114l-5 5" class="st-icon fail" />
    <circle v-else-if="state === 'running'" cx="7.8" cy="116.5" r="2.2" class="st-dot" />
    <text x="14" y="119" class="status">{{ statusText }}</text>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="4" y="125" width="132" height="3.5" class="bar-bg" />
      <rect x="4" y="125" width="132" height="3.5" class="bar" :style="{ transform: `scaleX(${Math.min(Math.max(progress, 0), 1)})` }" />
    </g>
  </svg>
</template>

<style scoped>
text { font-family: inherit; }
.team { fill: none; stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 3 2.5; }
.done .team { stroke: var(--ok); }
.error .team { stroke: var(--fail); }
.team-label { font-size: 5px; fill: var(--text-3); }

.link { fill: none; stroke: var(--border-strong); stroke-width: 1; }
.link.running { stroke: var(--accent); stroke-width: 1.4; stroke-dasharray: 3 2.5; animation: flow 0.9s linear infinite; }
.link.ok { stroke: var(--ok); stroke-width: 1.3; opacity: 0.75; }
.link.warn { stroke: var(--warn); stroke-width: 1.3; }
.link.fail { stroke: var(--fail); stroke-width: 1.3; stroke-dasharray: 42 16 100; }
.link.skipped { stroke-dasharray: 1.5 2; opacity: 0.5; }
.link.a2a { stroke: var(--info); stroke-dasharray: 2.5 2; }
.link.a2a.ok { stroke: var(--info); opacity: 1; }
.link.a2a.running { stroke: var(--accent); stroke-dasharray: 3 2.5; }
.link.a2a.fail { stroke: var(--fail); stroke-dasharray: 42 16 100; }

.hub rect { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.2; }
.hub text { font-size: 6px; font-weight: 600; fill: var(--accent-ink); text-anchor: middle; }
.done .hub rect { stroke: var(--ok); }
.error .hub rect { stroke: var(--fail); }

.body { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.2; }
.role { fill: var(--text-3); text-anchor: middle; font-weight: 600; }
.lbl { font-size: 5px; fill: var(--text-2); text-anchor: middle; }
.worker.pending .lbl { fill: var(--text-3); }
.worker.running .body { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.8; }
.worker.running .role, .worker.running .lbl { fill: var(--accent-ink); font-weight: 700; }
.worker.ok .body { fill: var(--surface); stroke: var(--ok); stroke-width: 1.5; }
.worker.ok .role { fill: var(--text-2); }
.worker.warn .body { fill: var(--surface); stroke: var(--warn); stroke-width: 1.5; }
.worker.warn .role { fill: var(--text-2); }
.worker.fail .body { fill: var(--surface); stroke: var(--fail); stroke-width: 1.5; }
.worker.fail .role { fill: var(--fail); }
.worker.skipped { opacity: 0.45; }
.worker.skipped .body { fill: none; stroke-dasharray: 2 1.6; }

/* 다른 팀(A2A) 에이전트: --info 색, 경계 밖 */
.worker.a2a .body { fill: var(--surface); stroke: var(--info); stroke-width: 1.6; }
.worker.a2a .role, .worker.a2a .lbl { fill: var(--info); }
.worker.a2a.pending { opacity: 0.7; }
.worker.a2a.running .body { fill: var(--accent-soft); stroke: var(--info); stroke-width: 2; }
.worker.a2a.fail .body { stroke: var(--fail); }
.worker.a2a.skipped .body { stroke-dasharray: 2 1.6; }

.badge { stroke: var(--surface); stroke-width: 0.8; }
.ok .badge { fill: var(--ok); }
.warn .badge { fill: var(--warn); }
.fail .badge { fill: var(--fail); }
.glyph { fill: none; stroke: var(--surface); stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }

.card rect { fill: var(--accent); }
.card path { fill: none; stroke: var(--surface); stroke-width: 0.7; stroke-linecap: round; }
.result { opacity: 0; }
.result rect { fill: var(--ok); stroke: var(--surface); stroke-width: 0.6; }
.card { animation: go 2.4s ease-in-out infinite; }
.result { animation: back 2.4s ease-in-out infinite; }
.card.a2a { animation-name: xgo; }
.result.a2a { animation-name: xback; }

.status { font-size: 7px; font-weight: 600; fill: var(--text-2); }
.running .status { fill: var(--accent-ink); }
.done .status { fill: var(--ok); }
.error .status { fill: var(--fail); }
.st-icon { fill: none; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.st-icon.ok { stroke: var(--ok); }
.st-icon.fail { stroke: var(--fail); }
.st-dot { fill: var(--accent); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes flow { to { stroke-dashoffset: -11; } }
@keyframes go {
  0% { transform: translate(0, 0); opacity: 0; }
  8% { opacity: 1; }
  40% { transform: translate(var(--dx), var(--dy)); opacity: 1; }
  48%, 100% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
}
@keyframes back {
  0%, 50% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
  58% { opacity: 1; }
  90% { transform: translate(0, 0); opacity: 1; }
  100% { transform: translate(0, 0); opacity: 0; }
}
/* 다른 팀: 옆으로 → 아래로 → 노드 (꺾인 길) */
@keyframes xgo {
  0% { transform: translate(0, 0); opacity: 0; }
  6% { opacity: 1; }
  20% { transform: translate(var(--bx), 0); }
  34% { transform: translate(var(--bx), var(--dy)); }
  40% { transform: translate(var(--dx), var(--dy)); opacity: 1; }
  48%, 100% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
}
@keyframes xback {
  0%, 50% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
  56% { transform: translate(var(--dx), var(--dy)); opacity: 1; }
  62% { transform: translate(var(--bx), var(--dy)); }
  76% { transform: translate(var(--bx), 0); }
  90% { transform: translate(0, 0); opacity: 1; }
  100% { transform: translate(0, 0); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .link.running { animation: none; }
  .card { animation: none; opacity: 1; transform: translate(calc(var(--dx) * 0.55), calc(var(--dy) * 0.55)); }
  .card.a2a { transform: translate(var(--bx), calc(var(--dy) * 0.5)); }
  .result { animation: none; opacity: 0; }
  .bar { transition: none; }
}
</style>
