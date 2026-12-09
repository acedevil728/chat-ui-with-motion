<script setup lang="ts">
// 개발자 테마 진행 맵: 가운데 Agent 허브와 6개 대상(코드·로그·DB·서버·사례·리포트) 시스템 다이어그램.
// - 진행 중인 단계: 허브↔대상 사이를 요청·응답 패킷이 오가고, 대상마다 작업 모션 (DB 행 스캔, 로그 스크롤, CPU 막대, 테스트 통과 등)
// - 끝난 단계: 연결선·테두리가 상태 색(완료/이상/원인)으로 고정
// 'definition'(알람 정의 조회) 단계는 허브 자체의 링으로 표시한다.
import { computed } from 'vue'
import type { PhaseKey, StepStatus } from '@/types/agent'
import { useReducedMotion } from '@/composables/reducedMotion'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const reduced = useReducedMotion()

type Kind = 'code' | 'log' | 'db' | 'server' | 'search' | 'test'
const NODES: { phase: PhaseKey; kind: Kind; label: string }[] = [
  { phase: 'code', kind: 'code', label: '코드' },
  { phase: 'splunk', kind: 'log', label: '로그' },
  { phase: 'db', kind: 'db', label: 'DB' },
  { phase: 'resource', kind: 'server', label: '서버' },
  { phase: 'cases', kind: 'search', label: '사례' },
  { phase: 'report', kind: 'test', label: '리포트' },
]
const C = 80
const R = 54

const statusOf = (phase: PhaseKey): StepStatus => props.steps.find((s) => s.phase === phase)?.status ?? 'pending'

const nodes = computed(() =>
  NODES.map((n, i) => {
    const a = ((-90 + i * 60) * Math.PI) / 180
    const x = C + Math.cos(a) * R
    const y = C + Math.sin(a) * R
    // 라벨: 좌우 노드는 박스 바깥 옆, 위·아래 노드는 박스 바깥 위·아래
    const side = Math.abs(Math.cos(a)) > 0.3
    const anchor = side ? (Math.cos(a) > 0 ? 'start' : 'end') : 'middle'
    const lx = side ? x + Math.sign(Math.cos(a)) * 18 : x
    const ly = side ? y + 3 : y + Math.sign(Math.sin(a)) * 19 + 3
    const status = statusOf(n.phase)
    const active = props.activePhase === n.phase && props.state === 'running'
    // 허브 가장자리 → 노드 가장자리
    const sx = C + Math.cos(a) * 19
    const sy = C + Math.sin(a) * 19
    const ex = C + Math.cos(a) * (R - 14)
    const ey = C + Math.sin(a) * (R - 14)
    return { ...n, x, y, lx, ly, anchor, status, active, path: `M${sx.toFixed(1)} ${sy.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}` }
  }),
)
const hubStatus = computed(() => statusOf('definition'))
const running = computed(() => props.state === 'running')
</script>

<template>
  <svg
    class="pipe"
    :class="state"
    :width="size"
    :height="size"
    viewBox="-6 -6 172 172"
    role="img"
    :aria-label="`진행 ${Math.round(progress * 100)}%`"
  >
    <!-- 연결선 + 패킷 -->
    <g v-for="n in nodes" :key="`e-${n.phase}`" class="edge" :class="[n.status, { active: n.active }]">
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
    <g class="hub" :class="[hubStatus, { spin: running }]">
      <rect x="62" y="62" width="36" height="36" rx="9" class="hub-box" />
      <g class="gear">
        <path
          d="M80 70.5l2 .3.6 2.3 2 .9 2-1.3 1.6 1.6-1.3 2 .9 2 2.3.6.3 2-.3 2-2.3.6-.9 2 1.3 2-1.6 1.6-2-1.3-2 .9-.6 2.3-2 .3-2-.3-.6-2.3-2-.9-2 1.3-1.6-1.6 1.3-2-.9-2-2.3-.6-.3-2 .3-2 2.3-.6.9-2-1.3-2 1.6-1.6 2 1.3 2-.9.6-2.3z"
          class="gear-body"
        />
        <circle cx="80" cy="80" r="3.4" class="gear-hole" />
      </g>
    </g>

    <!-- 대상 노드 -->
    <g v-for="n in nodes" :key="n.phase" class="node" :class="[n.status, n.kind, { active: n.active }]"
       :transform="`translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`">
      <rect x="-15" y="-12" width="30" height="24" rx="5" class="box" />
      <!-- 코드: 줄이 타이핑됨 -->
      <g v-if="n.kind === 'code'" class="ic">
        <path d="M-10 -1l-2.5 2.5 2.5 2.5M10 -1l2.5 2.5-2.5 2.5" class="stroke" />
        <rect x="-8" y="-6" width="13" height="2" rx="1" class="bar t1" />
        <rect x="-6" y="-1" width="11" height="2" rx="1" class="bar t2" />
        <rect x="-8" y="4" width="9" height="2" rx="1" class="bar t3" />
      </g>
      <!-- 로그: 줄이 위로 흐름 -->
      <g v-else-if="n.kind === 'log'" class="ic">
        <g class="scroll">
          <g v-for="k in 6" :key="k" :transform="`translate(0 ${-9 + (k - 1) * 4.5})`">
            <circle cx="-9" cy="0" r="1" :class="k % 3 === 0 ? 'lv-warn' : 'lv'" />
            <rect x="-6.5" y="-0.9" :width="8 + ((k * 5) % 8)" height="1.8" rx="0.9" class="bar" />
          </g>
        </g>
      </g>
      <!-- DB: 원통 + 행 스캔 (쿼리) -->
      <g v-else-if="n.kind === 'db'" class="ic">
        <path d="M-8 -6v12c0 1.7 3.6 3 8 3s8-1.3 8-3v-12" class="stroke fillbg" />
        <ellipse cx="0" cy="-6" rx="8" ry="3" class="stroke fillbg" />
        <rect x="-7" y="-1.6" width="14" height="2" class="row r1" />
        <rect x="-7" y="1.6" width="14" height="2" class="row r2" />
        <rect x="-7" y="4.8" width="14" height="2" class="row r3" />
      </g>
      <!-- 서버: CPU·메모리 막대 -->
      <g v-else-if="n.kind === 'server'" class="ic">
        <rect x="-9" y="-1" width="4" height="9" class="mbar m1" />
        <rect x="-2" y="-5" width="4" height="13" class="mbar m2" />
        <rect x="5" y="-3" width="4" height="11" class="mbar m3" />
        <path d="M-11 8.5h22" class="stroke" />
      </g>
      <!-- 사례 검색: 돋보기 -->
      <g v-else-if="n.kind === 'search'" class="ic">
        <rect x="-9" y="-6" width="12" height="2" rx="1" class="bar" />
        <rect x="-9" y="-1" width="9" height="2" rx="1" class="bar" />
        <rect x="-9" y="4" width="11" height="2" rx="1" class="bar" />
        <g class="lens">
          <circle cx="3" cy="-1" r="4" class="stroke lens-c" />
          <path d="M6 2l3.5 3.5" class="stroke" />
        </g>
      </g>
      <!-- 리포트: 테스트 실행 (칸이 차례로 통과) -->
      <g v-else class="ic">
        <rect v-for="k in 4" :key="k" :x="-10 + (k - 1) * 5.4" y="-6" width="4" height="4" rx="1" class="tc" :class="`tc${k}`" />
        <rect x="-10" y="1" width="20" height="2" rx="1" class="bar" />
        <rect x="-10" y="5" width="13" height="2" rx="1" class="bar" />
      </g>
      <!-- 상태 배지 -->
      <g v-if="n.status === 'ok' || n.status === 'warn' || n.status === 'fail'" transform="translate(13 -10)">
        <circle r="4.2" class="badge" />
        <path v-if="n.status === 'ok'" d="M-2 0l1.4 1.4L2.2-1.4" class="badge-mark" />
        <path v-else-if="n.status === 'warn'" d="M0-2v2.2M0 1.9v.1" class="badge-mark" />
        <path v-else d="M-1.6-1.6l3.2 3.2m0-3.2l-3.2 3.2" class="badge-mark" />
      </g>
    </g>

    <!-- 라벨 -->
    <text v-for="n in nodes" :key="`l-${n.phase}`" :x="n.lx" :y="n.ly" :text-anchor="n.anchor" class="label" :class="n.status">
      {{ n.label }}
    </text>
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
.hub.running .hub-box,
.spin .hub-box {
  stroke: var(--accent);
}
.hub.ok .hub-box {
  stroke: var(--ok);
}
.hub.warn .hub-box {
  stroke: var(--warn);
}
.hub.fail .hub-box {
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
.node.active .box {
  stroke: var(--accent);
  stroke-width: 1.8;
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
.mbar {
  fill: currentColor;
}
.lv {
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
.badge {
  fill: var(--surface);
  stroke-width: 1.2;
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
/* ---- 노드별 작업 모션 (진행 중일 때만) ---- */
.bar,
.mbar,
.lens,
.scroll {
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
@media (prefers-reduced-motion: reduce) {
  .pipe * {
    animation: none !important;
  }
}
</style>
