<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 둥근 사각형 레일 루프 + 단계마다 장비 스테이션 하나.
// OHT 가 진행 중인 단계의 스테이션으로 미끄러져 가고, 지나온 레일은 강조색으로 칠해진다.
// 단계 수(3~10개)에 맞춰 스테이션 위치를 둘레 비율로 계산한다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

// 레일 루프: (26,26)~(114,114), 모서리 반지름 14. 위쪽 가운데에서 시계 방향으로 출발
const X0 = 26, Y0 = 26, X1 = 114, Y1 = 114, R = 14, CX = 70
const STRAIGHT = X1 - X0 - 2 * R
const ARC = (Math.PI * R) / 2
const deg = Math.PI / 180

type Pt = { x: number; y: number; a: number } // a: 차량 회전각 (지역 +y 가 루프 안쪽을 향함)
type Seg = { len: number; at: (u: number) => Pt }
const line = (x0: number, y0: number, x1: number, y1: number, a: number, len: number): Seg => ({
  len,
  at: (u) => ({ x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u, a }),
})
const arc = (cx: number, cy: number, th0: number): Seg => ({
  len: ARC,
  at: (u) => {
    const th = th0 + 90 * u
    return { x: cx + R * Math.cos(th * deg), y: cy + R * Math.sin(th * deg), a: th + 90 }
  },
})
const SEGS: Seg[] = [
  line(CX, Y0, X1 - R, Y0, 0, STRAIGHT / 2),
  arc(X1 - R, Y0 + R, -90),
  line(X1, Y0 + R, X1, Y1 - R, 90, STRAIGHT),
  arc(X1 - R, Y1 - R, 0),
  line(X1 - R, Y1, X0 + R, Y1, 180, STRAIGHT),
  arc(X0 + R, Y1 - R, 90),
  line(X0, Y1 - R, X0, Y0 + R, 270, STRAIGHT),
  arc(X0 + R, Y0 + R, 180),
  line(X0 + R, Y0, CX, Y0, 360, STRAIGHT / 2),
]
const TOTAL = SEGS.reduce((s, g) => s + g.len, 0)
function pointAt(t: number): Pt {
  let d = Math.min(Math.max(t, 0), 1) * TOTAL
  for (const g of SEGS) {
    if (d <= g.len) return g.at(g.len ? d / g.len : 0)
    d -= g.len
  }
  return SEGS[SEGS.length - 1].at(1)
}
const RAIL_D = `M${CX} ${Y0}H${X1 - R}A${R} ${R} 0 0 1 ${X1} ${Y0 + R}V${Y1 - R}A${R} ${R} 0 0 1 ${X1 - R} ${Y1}H${X0 + R}A${R} ${R} 0 0 1 ${X0} ${Y1 - R}V${Y0 + R}A${R} ${R} 0 0 1 ${X0 + R} ${Y0}Z`

const activeIdx = computed(() => {
  const i = props.steps.findIndex((s) => s.key === props.activeStep)
  return i >= 0 ? i : props.steps.findIndex((s) => s.status === 'running')
})

const stations = computed(() => {
  const n = Math.max(props.steps.length, 1)
  return props.steps.map((s, i) => {
    const p = pointAt(i / n)
    const ox = Math.sin(p.a * deg), oy = -Math.cos(p.a * deg) // 바깥쪽 방향
    return {
      ...s,
      bx: p.x + ox * 14,
      by: p.y + oy * 14,
      px: p.x + ox * 5.5,
      py: p.y + oy * 5.5,
      a2a: s.kind === 'delegate' || !!s.agent,
      active: i === activeIdx.value,
    }
  })
})

const vehicle = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const t = props.state === 'done' || activeIdx.value < 0 ? (props.state === 'done' ? 1 : 0) : activeIdx.value / n
  const p = pointAt(t)
  return { transform: `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) rotate(${p.a.toFixed(1)}deg)` }
})

const pct = computed(() => Math.round(Math.min(Math.max(props.progress, 0), 1) * 100))
const activeStepObj = computed(() => (activeIdx.value >= 0 ? props.steps[activeIdx.value] : undefined))
const centerText = computed(() => {
  if (props.state === 'done') return '반송 완료'
  const s = activeStepObj.value
  if (s) return s.short || (s.title || s.key).slice(0, 5)
  return props.state === 'error' ? '정지' : '대기'
})
const label = computed(() => {
  const n = props.steps.length
  const s = activeStepObj.value
  const where = s ? `, ${activeIdx.value + 1}번째 스테이션 ${s.title || s.short || s.key}` : ''
  const st = { idle: '대기', running: '반송 중', done: '완료', error: '오류로 정지' }[props.state]
  return `OHT ${st}, 진행 ${pct.value}%, 스테이션 ${n}개${where}`
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-hatch'" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="3.5" class="hatch-line" />
      </pattern>
    </defs>

    <!-- 레일 루프 + 지나온 구간 -->
    <path :d="RAIL_D" class="rail-bed" />
    <path :d="RAIL_D" class="rail-tie" />
    <path :d="RAIL_D" pathLength="100" class="rail-done" :style="{ strokeDashoffset: 100 - pct }" />

    <!-- 장비 스테이션 (단계 하나 = 스테이션 하나) -->
    <g
      v-for="s in stations"
      :key="s.key"
      :class="['st', s.status, { active: s.active, a2a: s.a2a }]"
    >
      <rect :x="s.px - 2.5" :y="s.py - 2.5" width="5" height="5" rx="1" class="lp" />
      <g :transform="`translate(${s.bx.toFixed(2)} ${s.by.toFixed(2)})`">
        <rect v-if="s.active" x="-10" y="-9" width="20" height="18" rx="5" class="halo" />
        <rect x="-7" y="-6" width="14" height="12" :rx="s.a2a ? 5 : 2" class="box" />
        <rect v-if="s.a2a" x="-7" y="-6" width="14" height="12" rx="5" :fill="'url(#' + uid + '-hatch)'" class="hatch" />
        <path v-if="s.a2a" d="M2.5 -8.5h6v6z" class="tag" />
        <path v-if="s.status === 'ok'" d="M-3.5 0.2l2.3 2.3 4.6-4.8" class="mark" />
        <path v-else-if="s.status === 'fail'" d="M-3 -3l6 6M3 -3l-6 6" class="mark" />
        <path v-else-if="s.status === 'warn'" d="M0 -3.4v3.6M0 3.2v0.1" class="mark" />
        <path v-else-if="s.status === 'skipped'" d="M-3.2 0h6.4" class="mark" />
        <circle v-else-if="s.status === 'running'" r="2.2" class="mark-dot" />
      </g>
    </g>

    <!-- 가운데: 현재 단계 + 진행률 -->
    <text x="70" y="65" text-anchor="middle" class="cap">{{ centerText }}</text>
    <text x="70" y="83" text-anchor="middle" class="pct">{{ pct }}%</text>

    <!-- OHT 차량 + 매달린 FOUP -->
    <g class="veh" :style="vehicle">
      <g class="hoist">
        <rect x="-0.75" y="0" width="1.5" height="8" class="belt" />
        <rect x="-3" y="6.6" width="6" height="1.6" class="flange" />
        <rect x="-4.5" y="8" width="9" height="7" rx="1.5" class="foup" />
      </g>
      <rect x="-7" y="-4.5" width="14" height="9" rx="2.5" class="body" />
      <rect x="-4" y="-1.2" width="8" height="2.4" rx="1" class="win" />
    </g>
  </svg>
</template>

<style scoped>
.rail-bed { fill: none; stroke: var(--surface-3); stroke-width: 6; }
.rail-tie { fill: none; stroke: var(--border-strong); stroke-width: 1.2; stroke-dasharray: 2 2.5; }
.rail-done {
  fill: none; stroke: var(--accent); stroke-width: 3; stroke-linecap: butt;
  stroke-dasharray: 100 100; transition: stroke-dashoffset 0.6s ease;
}
.error .rail-done { stroke: var(--fail); }
.done .rail-done { stroke: var(--ok); }

.lp { fill: var(--border-strong); }
.box { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.4; }
.hatch-line { stroke: var(--text-2); stroke-width: 1.1; opacity: 0.5; }
.tag { fill: var(--info); stroke: var(--surface); stroke-width: 0.8; }
.mark { fill: none; stroke: var(--surface); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.mark-dot { fill: var(--accent); }

.st.running .box { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.8; }
.st.running .lp { fill: var(--accent); }
.st.ok .box { fill: var(--ok); stroke: var(--ok); }
.st.ok .lp { fill: var(--ok); }
.st.warn .box { fill: var(--warn); stroke: var(--warn); }
.st.warn .lp { fill: var(--warn); }
.st.fail .box { fill: var(--fail); stroke: var(--fail); }
.st.fail .lp { fill: var(--fail); }
.st.skipped { opacity: 0.5; }
.st.skipped .box { stroke-dasharray: 2.5 2; }
.st.skipped .mark { stroke: var(--text-3); }
.st.a2a .box { stroke-width: 1.8; }

.halo { fill: none; stroke: var(--accent); stroke-width: 1.4; opacity: 0.55; }
.error .halo { stroke: var(--fail); }
.running .st.active .halo { animation: glow 1.4s ease-in-out infinite; }

.cap { font-size: 9px; font-family: inherit; fill: var(--text-2); }
.pct { font-size: 15px; font-weight: 700; font-family: inherit; fill: var(--text); }

.veh {
  transform-box: view-box; transform-origin: 0 0;
  transition: transform 0.7s cubic-bezier(0.45, 0, 0.25, 1);
}
.belt { fill: var(--text-2); }
.body { fill: var(--accent); stroke: var(--surface); stroke-width: 1.2; }
.win { fill: var(--accent-soft); }
.flange { fill: var(--accent-ink); }
.foup { fill: var(--surface); stroke: var(--accent-ink); stroke-width: 1.4; }
.idle .body { fill: var(--text-3); }
.done .body { fill: var(--ok); }
.error .body { fill: var(--fail); }
.error .foup { stroke: var(--fail); }
.running .hoist { animation: bob 1.3s ease-in-out infinite alternate; }

@keyframes glow { 50% { opacity: 0.15; } }
@keyframes bob { to { transform: translateY(2.5px); } }
@media (prefers-reduced-motion: reduce) {
  .veh, .rail-done { transition: none; }
  .running .hoist, .running .st.active .halo { animation: none; }
}
</style>
