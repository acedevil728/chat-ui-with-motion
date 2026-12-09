<script setup lang="ts">
// 개발자 테마 진행 맵: 가운데 Agent 허브와, step 수만큼 둘러싼 대상 노드의 시스템 다이어그램.
// - step 수·이름은 Agent 마다 다르다 → 원 위에 N개 균등 배치. 아이콘·작업 모션은 step.kind 로 고른다.
// - 진행 중인 step: 허브↔노드 사이를 요청·응답 패킷이 오가고, 노드에서 종류별 작업 모션 (DB 행 스캔, 로그 스크롤, 테스트 통과 등)
// - 끝난 step: 연결선·테두리가 상태 색(완료/주의/문제)으로 고정
// - 위임 step(kind=delegate, A2A): 겹친 상자로 그리고 다른 Agent 로 패킷이 나간다
import { computed } from 'vue'
import type { StepKind, StepStatus } from '@/types/agent'
import { useReducedMotion } from '@/composables/reducedMotion'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const reduced = useReducedMotion()

const C = 80
type Icon = 'code' | 'log' | 'db' | 'server' | 'search' | 'test' | 'llm' | 'delegate' | 'report' | 'generic'
const ICON_OF: Record<StepKind, Icon> = {
  lookup: 'search',
  code: 'code',
  log: 'log',
  db: 'db',
  server: 'server',
  search: 'search',
  test: 'test',
  llm: 'llm',
  delegate: 'delegate',
  report: 'report',
  generic: 'generic',
}

const layout = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const compact = n > 8
  return { n, R: compact ? 58 : 54, w: compact ? 24 : 30, h: compact ? 20 : 24, compact }
})

const nodes = computed(() => {
  const { n, R, w, h } = layout.value
  return props.steps.map((st, i) => {
    const a = ((-90 + (i * 360) / n) * Math.PI) / 180
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    const x = C + cos * R
    const y = C + sin * R
    const side = Math.abs(cos) > 0.3
    const anchor = side ? (cos > 0 ? 'start' : 'end') : 'middle'
    const lx = side ? x + Math.sign(cos) * (w / 2 + 3) : x
    const ly = side ? y + 3 : y + Math.sign(sin) * (h / 2 + 7) + 3
    const sx = C + cos * 19
    const sy = C + sin * 19
    // 노드 상자 가장자리까지
    const edge = Math.min(w / 2 / Math.max(Math.abs(cos), 0.01), h / 2 / Math.max(Math.abs(sin), 0.01))
    const ex = x - cos * edge
    const ey = y - sin * edge
    const status: StepStatus = st.status
    const active = props.activeStep === st.key && props.state === 'running'
    const label = st.short ?? (st.title ?? st.key).slice(0, 4)
    return {
      ...st,
      x,
      y,
      lx,
      ly,
      anchor,
      status,
      active,
      label,
      icon: ICON_OF[st.kind ?? 'generic'] ?? 'generic',
      path: `M${sx.toFixed(1)} ${sy.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`,
    }
  })
})
const running = computed(() => props.state === 'running')
const scale = computed(() => layout.value.w / 30)
</script>

<template>
  <svg
    class="pipe"
    :class="state"
    :width="size"
    :height="size"
    viewBox="-6 -6 172 172"
    role="img"
    :aria-label="`진행 ${Math.round(progress * 100)}% · ${steps.length}단계`"
  >
    <!-- 연결선 + 패킷 -->
    <g v-for="n in nodes" :key="`e-${n.key}`" class="edge" :class="[n.status, { active: n.active }]">
      <path :d="n.path" class="wire" />
      <template v-if="n.active && !reduced">
        <circle r="2.6" class="pkt out">
          <animateMotion :path="n.path" dur="1.1s" repeatCount="indefinite" />
        </circle>
        <circle r="2.2" class="pkt in">
          <animateMotion :path="n.path" dur="1.1s" begin="0.55s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
        </circle>
      </template>
    </g>

    <!-- 허브 (Agent) -->
    <g class="hub" :class="{ spin: running }">
      <rect x="62" y="62" width="36" height="36" rx="9" class="hub-box" />
      <g class="gear">
        <path
          d="M80 70.5l2 .3.6 2.3 2 .9 2-1.3 1.6 1.6-1.3 2 .9 2 2.3.6.3 2-.3 2-2.3.6-.9 2 1.3 2-1.6 1.6-2-1.3-2 .9-.6 2.3-2 .3-2-.3-.6-2.3-2-.9-2 1.3-1.6-1.6 1.3-2-.9-2-2.3-.6-.3-2 .3-2 2.3-.6.9-2-1.3-2 1.6-1.6 2 1.3 2-.9.6-2.3z"
          class="gear-body"
        />
        <circle cx="80" cy="80" r="3.4" class="gear-hole" />
      </g>
    </g>

    <!-- 노드 -->
    <g
      v-for="n in nodes"
      :key="n.key"
      class="node"
      :class="[n.status, n.icon, { active: n.active }]"
      :transform="`translate(${n.x.toFixed(1)} ${n.y.toFixed(1)}) scale(${scale})`"
    >
      <title>{{ n.title ?? n.key }}{{ n.agent ? ` · ${n.agent.name}` : '' }}</title>
      <!-- 위임(A2A): 다른 Agent 를 뜻하는 겹친 상자 -->
      <rect v-if="n.icon === 'delegate'" x="-12" y="-15" width="30" height="24" rx="5" class="box ghost" />
      <rect x="-15" y="-12" width="30" height="24" rx="5" class="box" />

      <g v-if="n.icon === 'code'" class="ic">
        <path d="M-10 -1l-2.5 2.5 2.5 2.5M10 -1l2.5 2.5-2.5 2.5" class="stroke" />
        <rect x="-8" y="-6" width="13" height="2" rx="1" class="bar t1" />
        <rect x="-6" y="-1" width="11" height="2" rx="1" class="bar t2" />
        <rect x="-8" y="4" width="9" height="2" rx="1" class="bar t3" />
      </g>
      <g v-else-if="n.icon === 'log'" class="ic">
        <g class="scroll">
          <g v-for="k in 6" :key="k" :transform="`translate(0 ${-9 + (k - 1) * 4.5})`">
            <circle cx="-9" cy="0" r="1" :class="k % 3 === 0 ? 'lv-warn' : 'lv'" />
            <rect x="-6.5" y="-0.9" :width="8 + ((k * 5) % 8)" height="1.8" rx="0.9" class="bar" />
          </g>
        </g>
      </g>
      <g v-else-if="n.icon === 'db'" class="ic">
        <path d="M-8 -6v12c0 1.7 3.6 3 8 3s8-1.3 8-3v-12" class="stroke fillbg" />
        <ellipse cx="0" cy="-6" rx="8" ry="3" class="stroke fillbg" />
        <rect x="-7" y="-1.6" width="14" height="2" class="row r1" />
        <rect x="-7" y="1.6" width="14" height="2" class="row r2" />
        <rect x="-7" y="4.8" width="14" height="2" class="row r3" />
      </g>
      <g v-else-if="n.icon === 'server'" class="ic">
        <rect x="-9" y="-1" width="4" height="9" class="mbar m1" />
        <rect x="-2" y="-5" width="4" height="13" class="mbar m2" />
        <rect x="5" y="-3" width="4" height="11" class="mbar m3" />
        <path d="M-11 8.5h22" class="stroke" />
      </g>
      <g v-else-if="n.icon === 'search'" class="ic">
        <rect x="-9" y="-6" width="12" height="2" rx="1" class="bar" />
        <rect x="-9" y="-1" width="9" height="2" rx="1" class="bar" />
        <rect x="-9" y="4" width="11" height="2" rx="1" class="bar" />
        <g class="lens">
          <circle cx="3" cy="-1" r="4" class="stroke fillbg" />
          <path d="M6 2l3.5 3.5" class="stroke" />
        </g>
      </g>
      <g v-else-if="n.icon === 'test'" class="ic">
        <rect v-for="k in 4" :key="k" :x="-10 + (k - 1) * 5.4" y="-6" width="4" height="4" rx="1" class="tc" :class="`tc${k}`" />
        <rect x="-10" y="1" width="20" height="2" rx="1" class="bar" />
        <rect x="-10" y="5" width="13" height="2" rx="1" class="bar" />
      </g>
      <g v-else-if="n.icon === 'llm'" class="ic">
        <path d="M-10 -7h20v10h-12l-4 4v-4h-4z" class="stroke fillbg" />
        <circle v-for="k in 3" :key="k" :cx="-5 + (k - 1) * 5" cy="-2" r="1.4" class="dotp" :class="`d${k}`" />
      </g>
      <g v-else-if="n.icon === 'delegate'" class="ic">
        <circle cx="-6" cy="0" r="3.4" class="stroke fillbg" />
        <circle cx="7" cy="0" r="3.4" class="stroke fillbg" />
        <path d="M-2 0h5" class="stroke arrow" />
        <path d="M1.5 -2l2 2-2 2" class="stroke arrow" />
      </g>
      <g v-else-if="n.icon === 'report'" class="ic">
        <path d="M-7 -8h10l4 4v12h-14z" class="stroke fillbg" />
        <rect x="-4.5" y="-3" width="8" height="1.6" rx="0.8" class="bar t1" />
        <rect x="-4.5" y="0.5" width="9" height="1.6" rx="0.8" class="bar t2" />
        <rect x="-4.5" y="4" width="6" height="1.6" rx="0.8" class="bar t3" />
      </g>
      <g v-else class="ic">
        <circle cx="0" cy="0" r="5" class="stroke ring" />
        <circle cx="0" cy="0" r="1.6" class="bar" />
      </g>

      <!-- 상태 배지 -->
      <g v-if="n.status === 'ok' || n.status === 'warn' || n.status === 'fail'" transform="translate(13 -10)">
        <circle r="4.2" class="badge" />
        <path v-if="n.status === 'ok'" d="M-2 0l1.4 1.4L2.2-1.4" class="badge-mark" />
        <path v-else-if="n.status === 'warn'" d="M0-2v2.2M0 1.9v.1" class="badge-mark" />
        <path v-else d="M-1.6-1.6l3.2 3.2m0-3.2l-3.2 3.2" class="badge-mark" />
      </g>
    </g>

    <!-- 라벨 (많으면 생략, 노드 title 로 확인) -->
    <template v-if="!layout.compact">
      <text v-for="n in nodes" :key="`l-${n.key}`" :x="n.lx" :y="n.ly" :text-anchor="n.anchor" class="label" :class="n.status">
        {{ n.label }}
      </text>
    </template>
  </svg>
</template>

<style scoped>
.pipe {
  display: block;
  flex: none;
  overflow: visible;
}
/* ---- 연결선 ---- */
.wire {
  fill: none;
  stroke: var(--border-strong);
  stroke-width: 1.4;
}
.edge.ok .wire {
  stroke: var(--ok);
}
.edge.warn .wire {
  stroke: var(--warn);
}
.edge.fail .wire {
  stroke: var(--fail);
}
.edge.skipped .wire {
  stroke-dasharray: 2 3;
  opacity: 0.5;
}
.edge.active .wire {
  stroke: var(--accent);
  stroke-width: 1.8;
  stroke-dasharray: 4 3;
  animation: flow 0.6s linear infinite;
}
.pkt.out {
  fill: var(--accent);
}
.pkt.in {
  fill: var(--info);
}
@keyframes flow {
  to {
    stroke-dashoffset: -7;
  }
}
/* ---- 허브 ---- */
.hub-box {
  fill: #111827;
  stroke: var(--border-strong);
  stroke-width: 1.5;
}
.spin .hub-box {
  stroke: var(--accent);
}
.done .hub-box {
  stroke: var(--ok);
}
.error .hub-box {
  stroke: var(--fail);
}
.gear {
  transform-box: view-box;
  transform-origin: 80px 80px;
}
.gear-body {
  fill: var(--accent);
}
.gear-hole {
  fill: #111827;
}
.spin .gear {
  animation: rot 2.4s linear infinite;
}
@keyframes rot {
  to {
    transform: rotate(360deg);
  }
}
/* ---- 노드 ---- */
.box {
  fill: var(--surface);
  stroke: var(--border-strong);
  stroke-width: 1.3;
}
.box.ghost {
  fill: var(--surface-2);
}
.node.active .box {
  stroke: var(--accent);
  stroke-width: 1.8;
}
.node.active .box:not(.ghost) {
  fill: var(--accent-soft);
}
.node.ok .box {
  stroke: var(--ok);
}
.node.warn .box {
  stroke: var(--warn);
}
.node.fail .box {
  stroke: var(--fail);
}
.node.skipped {
  opacity: 0.45;
}
.ic {
  color: var(--text-3);
}
.node.active .ic,
.node.ok .ic,
.node.warn .ic,
.node.fail .ic {
  color: var(--text-2);
}
.stroke {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.fillbg {
  fill: var(--surface);
}
.bar,
.mbar,
.lv,
.dotp {
  fill: currentColor;
}
.lv-warn {
  fill: var(--warn);
}
.row {
  fill: currentColor;
  opacity: 0.25;
}
.tc {
  fill: var(--surface-3);
  stroke: currentColor;
  stroke-width: 0.6;
}
.node.ok .tc {
  fill: var(--ok);
  stroke: var(--ok);
}
.arrow {
  stroke: var(--accent);
}
.badge {
  fill: var(--surface);
}
.ok .badge {
  fill: var(--ok);
}
.warn .badge {
  fill: var(--warn);
}
.fail .badge {
  fill: var(--fail);
}
.badge-mark {
  fill: none;
  stroke: #fff;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.label {
  font-size: 8.5px;
  font-weight: 600;
  fill: var(--text-3);
}
.label.running {
  fill: var(--accent);
}
.label.ok,
.label.warn,
.label.fail {
  fill: var(--text-2);
}
/* ---- 종류별 작업 모션 (진행 중일 때만) ---- */
.bar,
.mbar,
.lens,
.scroll,
.dotp,
.ring {
  transform-box: fill-box;
}
.active .t1,
.active .t2,
.active .t3 {
  transform-origin: left center;
  animation: type 1.6s steps(5, end) infinite;
}
.active .t2 {
  animation-delay: 0.3s;
}
.active .t3 {
  animation-delay: 0.6s;
}
.log .ic {
  clip-path: inset(-10px -12px -10px -12px);
}
.active .scroll {
  animation: scroll 1.2s linear infinite;
}
.active .row {
  fill: var(--accent);
  animation: scan 1.2s ease-in-out infinite;
}
.active .r2 {
  animation-delay: 0.4s;
}
.active .r3 {
  animation-delay: 0.8s;
}
.mbar {
  transform-origin: center bottom;
}
.active .mbar {
  fill: var(--accent);
  animation: load 0.9s ease-in-out infinite alternate;
}
.active .m2 {
  animation-delay: 0.3s;
}
.active .m3 {
  animation-delay: 0.6s;
}
.active .lens {
  animation: sweep 1.4s ease-in-out infinite alternate;
}
.active .tc {
  animation: pass 2s steps(1, end) infinite;
}
.active .tc2 {
  animation-delay: 0.4s;
}
.active .tc3 {
  animation-delay: 0.8s;
}
.active .tc4 {
  animation-delay: 1.2s;
}
.active .dotp {
  fill: var(--accent);
  animation: bounce 1s ease-in-out infinite;
}
.active .d2 {
  animation-delay: 0.15s;
}
.active .d3 {
  animation-delay: 0.3s;
}
.active .arrow {
  animation: nudge 0.8s ease-in-out infinite alternate;
}
.active .ring {
  transform-origin: center;
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes type {
  0% {
    transform: scaleX(0.15);
  }
  50%,
  100% {
    transform: scaleX(1);
  }
}
@keyframes scroll {
  to {
    transform: translateY(-4.5px);
  }
}
@keyframes scan {
  0%,
  100% {
    opacity: 0.2;
  }
  30% {
    opacity: 1;
  }
}
@keyframes load {
  from {
    transform: scaleY(0.35);
  }
  to {
    transform: scaleY(1);
  }
}
@keyframes sweep {
  from {
    transform: translateX(-6px);
  }
  to {
    transform: translateX(2px);
  }
}
@keyframes pass {
  0% {
    fill: var(--surface-3);
  }
  50%,
  100% {
    fill: var(--ok);
  }
}
@keyframes bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-2px);
  }
}
@keyframes nudge {
  from {
    transform: translateX(-1px);
  }
  to {
    transform: translateX(1.5px);
  }
}
@keyframes pulse {
  50% {
    transform: scale(1.25);
    opacity: 0.6;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pipe * {
    animation: none !important;
  }
}
</style>
