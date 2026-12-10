<script setup lang="ts">
// 카페 테마 진행 맵: 전자동 커피 머신이 라떼를 만든다. 전체 진행률로 네 과정을 차례로 지난다 (단계 수와 무관).
//   0~25% 원두(호퍼 창의 원두가 갈려 내려감) → 25~50% 추출 버튼 → 50~75% 에스프레소(양쪽 노즐) → 75~100% 스팀 우유(가운데 노즐)
// 유리잔의 에스프레소·우유·거품 층이 진행률만큼 차오른다. 패널 화면은 머신이 하는 일 + 진행 막대, 패널 LED 는 단계별 상태.
// 질감은 그라디언트·하이라이트로 낸다 (SVG + CSS 만, 3D 렌더링 없음).
import { computed, useId } from 'vue'
import type { StepStatus } from '@/types/agent'
import { useReducedMotion } from '@/composables/reducedMotion'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const reduced = useReducedMotion()
const u = useId()
const id = (n: string) => `${n}-${u}`
const url = (n: string) => `url(#${id(n)})`

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const p = computed(() => (props.state === 'done' ? 1 : props.state === 'idle' ? 0 : clamp(props.progress)))
/** 지금 움직이는 과정: 0 원두 · 1 버튼 · 2 에스프레소 · 3 우유 (진행 중일 때만) */
const phase = computed(() => (props.state !== 'running' ? -1 : Math.min(3, Math.floor(p.value * 4))))

const beans = computed(() => 1 - 0.55 * clamp(p.value / 0.25))
const espresso = computed(() => clamp((p.value - 0.5) / 0.25))
const milk = computed(() => clamp((p.value - 0.75) / 0.25))
const lit = computed(() => p.value >= 0.25 && props.state !== 'error')

const BEANS: [number, number, number][] = [
  [36, 24, -20], [41, 24.5, 15], [46, 24, -5], [51, 24.3, 25], [55, 23.8, -15],
  [38.5, 21.5, 30], [43.5, 21.8, -25], [48.5, 21.4, 10], [53, 21.6, -30],
  [41, 19, 5], [46, 18.8, -15], [51, 19.2, 20],
]

const screen = computed(() => {
  if (props.state === 'error') return { text: '오류', tone: 'fail' }
  if (props.state === 'done') {
    return { text: '라떼 완성', tone: props.steps.some((s) => s.status === 'fail' || s.status === 'warn') ? 'warn' : 'ok' }
  }
  if (props.state === 'idle') return { text: '대기', tone: 'idle' }
  return { text: ['원두 분쇄', '추출 준비', '에스프레소', '스팀 우유'][Math.max(0, phase.value)], tone: 'run' }
})

// 패널 LED: 단계 수만큼 화면 아래에 균등 배치
const leds = computed(() => {
  const n = props.steps.length
  if (!n) return []
  const gap = n > 1 ? Math.min(7, 50 / (n - 1)) : 0
  const x0 = 78 - (gap * (n - 1)) / 2
  return props.steps.map((s, i) => ({
    key: s.key,
    x: x0 + i * gap,
    status: s.status as StepStatus,
    active: s.key === props.activeStep && props.state === 'running',
  }))
})
const label = computed(() => {
  const done = props.steps.filter((s) => s.status !== 'pending' && s.status !== 'running').length
  const base = { idle: '대기', running: '라떼 만드는 중', done: '라떼 완성', error: '오류로 중단' }[props.state]
  return props.steps.length ? `${base} · ${done}/${props.steps.length} 단계` : base
})
</script>

<template>
  <svg class="latte" :class="[state, `ph${phase}`]" :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label">
    <defs>
      <linearGradient :id="id('body')" x1="0" x2="1">
        <stop offset="0" stop-color="#b9bec4" />
        <stop offset="0.1" stop-color="#eceef0" />
        <stop offset="0.5" stop-color="#dfe2e5" />
        <stop offset="0.9" stop-color="#eceef0" />
        <stop offset="1" stop-color="#aeb4ba" />
      </linearGradient>
      <linearGradient :id="id('panel')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#30353a" />
        <stop offset="1" stop-color="#14171a" />
      </linearGradient>
      <linearGradient :id="id('cavity')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#16181b" />
        <stop offset="1" stop-color="#2d3136" />
      </linearGradient>
      <linearGradient :id="id('chrome')" x1="0" x2="1">
        <stop offset="0" stop-color="#7d848b" />
        <stop offset="0.35" stop-color="#f6f7f8" />
        <stop offset="0.65" stop-color="#b8bec4" />
        <stop offset="1" stop-color="#737a81" />
      </linearGradient>
      <linearGradient :id="id('hopper')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3a3f45" stop-opacity="0.55" />
        <stop offset="1" stop-color="#111315" stop-opacity="0.8" />
      </linearGradient>
      <linearGradient :id="id('espresso')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a86a3a" />
        <stop offset="0.25" stop-color="#6e4120" />
        <stop offset="1" stop-color="#3a2210" />
      </linearGradient>
      <linearGradient :id="id('milk')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fbf4e8" />
        <stop offset="0.7" stop-color="#ead7bb" />
        <stop offset="1" stop-color="#c79a6a" />
      </linearGradient>
      <linearGradient :id="id('glass')" x1="0" x2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="0.32" />
        <stop offset="0.18" stop-color="#fff" stop-opacity="0.06" />
        <stop offset="0.82" stop-color="#fff" stop-opacity="0.03" />
        <stop offset="1" stop-color="#fff" stop-opacity="0.22" />
      </linearGradient>
      <radialGradient :id="id('btn')" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stop-color="#ffe2b8" />
        <stop offset="0.55" stop-color="#f0a14a" />
        <stop offset="1" stop-color="#a85a17" />
      </radialGradient>
      <radialGradient :id="id('shadow')">
        <stop offset="0" stop-color="#000" stop-opacity="0.28" />
        <stop offset="1" stop-color="#000" stop-opacity="0" />
      </radialGradient>
      <clipPath :id="id('win')"><rect x="32" y="13" width="26" height="13" rx="2" /></clipPath>
      <clipPath :id="id('cup')"><path d="M60.6 86.5 62 112.4h16l1.4-25.9z" /></clipPath>
    </defs>

    <!-- 바닥 그림자 -->
    <ellipse cx="70" cy="127" rx="54" ry="4" :fill="url('shadow')" />

    <!-- 몸체 -->
    <rect x="22" y="24" width="96" height="100" rx="10" :fill="url('body')" class="edge" />
    <path d="M30 25.2h80" class="top-hl" />

    <!-- 원두 호퍼: 반투명 창 안의 원두 -->
    <rect x="30" y="9" width="30" height="4.5" rx="2" class="lid" />
    <rect x="32" y="13" width="26" height="13" rx="2" :fill="url('hopper')" />
    <g :clip-path="url('win')">
      <g class="pile" :style="{ transform: `translateY(${(1 - beans) * 9}px)` }">
        <g v-for="(b, i) in BEANS" :key="i" :transform="`translate(${b[0]} ${b[1]}) rotate(${b[2]})`">
          <ellipse rx="2.3" ry="1.55" class="bean" />
          <path d="M-1.6 0q1.6-.7 3.2 0" class="crease" />
        </g>
      </g>
      <g v-if="phase === 0 && !reduced">
        <ellipse class="bean tumble t1" cx="42" cy="16" rx="1.9" ry="1.3" />
        <ellipse class="bean tumble t2" cx="49" cy="16" rx="1.9" ry="1.3" />
      </g>
    </g>
    <rect x="32" y="13" width="26" height="13" rx="2" class="win-edge" />
    <path d="M34 14.5v10" class="win-hl" />

    <!-- 조작 패널: 시작 버튼, 화면, 단계 LED -->
    <rect x="30" y="34" width="80" height="24" rx="5" :fill="url('panel')" class="panel-edge" />
    <circle cx="41" cy="46" r="6.4" :fill="url('chrome')" />
    <circle cx="41" cy="46" r="4.9" class="btn" :class="{ lit }" :fill="lit ? url('btn') : undefined" />
    <circle cx="41" cy="46" r="7.6" class="btn-ring" />
    <rect x="52" y="38" width="52" height="11" rx="2" class="screen" />
    <text x="78" y="45" text-anchor="middle" class="screen-tx" :class="screen.tone">{{ screen.text }}</text>
    <rect x="56" y="46.6" width="44" height="1" rx="0.5" class="bar-bg" />
    <rect x="56" y="46.6" :width="44 * p" height="1" rx="0.5" class="bar" :class="screen.tone" />
    <circle v-for="l in leds" :key="l.key" :cx="l.x" cy="53.6" r="1.35" class="led" :class="[l.status, { active: l.active }]" />

    <!-- 추출구 (커피 노즐 2 + 가운데 우유 노즐) -->
    <rect x="34" y="62" width="72" height="56" rx="6" :fill="url('cavity')" />
    <rect x="56" y="62" width="28" height="10" rx="3" :fill="url('chrome')" />
    <rect x="63.6" y="71.5" width="3" height="5.5" rx="1" :fill="url('chrome')" />
    <rect x="73.4" y="71.5" width="3" height="5.5" rx="1" :fill="url('chrome')" />
    <rect x="68.6" y="71.5" width="2.8" height="7.5" rx="1.2" class="milk-nozzle" />

    <!-- 줄기 (잔 내용물이 아래를 덮어 액면에서 끝나 보임) -->
    <path v-if="phase === 2" class="stream coffee" d="M65.1 77v35M74.9 77v35" />
    <path v-if="phase === 3" class="stream milk-s" d="M70 79v33" />

    <!-- 유리잔: 에스프레소 → 우유 → 거품 -->
    <g :clip-path="url('cup')">
      <rect x="60" y="103.4" width="22" height="9" class="layer" :fill="url('espresso')" :style="{ transform: `scaleY(${espresso})` }" />
      <rect x="60" y="89.4" width="22" height="14" class="layer" :fill="url('milk')" :style="{ transform: `scaleY(${milk})` }" />
      <rect x="60" y="86.5" width="22" height="3.2" class="foam" :style="{ opacity: milk >= 1 ? 1 : 0 }" />
    </g>
    <path d="M60.6 86.5 62 112.4h16l1.4-25.9z" :fill="url('glass')" class="glass" />
    <path d="M62.6 89v20" class="glass-hl" />

    <!-- 받침 그릴 · 받침대 -->
    <rect x="38" y="112.4" width="64" height="4" rx="1" :fill="url('chrome')" />
    <path class="grate" d="M42 113.4v2M46 113.4v2M50 113.4v2M54 113.4v2M58 113.4v2M82 113.4v2M86 113.4v2M90 113.4v2M94 113.4v2M98 113.4v2" />
    <rect x="30" y="116.4" width="80" height="7.6" rx="3" :fill="url('body')" class="edge" />
  </svg>
</template>

<style scoped>
.latte {
  display: block;
  flex: none;
  overflow: visible;
}
/* 머신·커피 색은 테마 고유 물체라 고정색 (라이트·다크 배경 모두에서 보이는 스테인리스 + 검은 패널) */
.edge {
  stroke: #9aa1a8;
  stroke-width: 0.8;
}
.top-hl {
  stroke: #fff;
  stroke-opacity: 0.8;
  stroke-width: 0.8;
  stroke-linecap: round;
}
.lid {
  fill: #2b2f34;
}
.win-edge {
  fill: none;
  stroke: #5d646b;
  stroke-width: 0.8;
}
.win-hl {
  stroke: #fff;
  stroke-opacity: 0.35;
  stroke-width: 1;
  stroke-linecap: round;
}
.bean {
  fill: #5a3418;
}
.crease {
  fill: none;
  stroke: #2e1a0b;
  stroke-width: 0.45;
}
.pile {
  transition: transform 0.6s ease;
}
.panel-edge {
  stroke: #0c0e10;
  stroke-width: 0.6;
}
.btn {
  fill: #23272c;
  transform-box: fill-box;
  transform-origin: center;
}
.btn-ring {
  fill: none;
  stroke: #f0a14a;
  stroke-width: 1;
  opacity: 0;
}
.error .btn {
  fill: #c0392b;
}
.screen {
  fill: #0a130e;
  stroke: #24302a;
  stroke-width: 0.6;
}
.screen-tx {
  font-family: var(--font-sans);
  font-size: 7.2px;
  font-weight: 600;
  letter-spacing: 0.02em;
  fill: #8ef0a8;
}
.screen-tx.warn {
  fill: #fbbf24;
}
.screen-tx.fail {
  fill: #ff8a80;
}
.screen-tx.idle {
  fill: #6f7d74;
}
.bar-bg {
  fill: #1f2a24;
}
.bar {
  fill: #8ef0a8;
  transition: width 0.6s ease;
}
.bar.warn {
  fill: #fbbf24;
}
.bar.fail {
  fill: #ff8a80;
}
.led {
  fill: #3a4046;
}
.led.ok {
  fill: #4ade80;
}
.led.warn {
  fill: #fbbf24;
}
.led.fail {
  fill: #f87171;
}
.led.running {
  fill: #f0a14a;
}
.led.skipped {
  fill: none;
  stroke: #5a6168;
  stroke-width: 0.5;
}
.milk-nozzle {
  fill: #e9eef2;
  stroke: #9aa1a8;
  stroke-width: 0.4;
}
.stream {
  fill: none;
  stroke-linecap: round;
  stroke-dasharray: 5 2;
}
.stream.coffee {
  stroke: #7a4622;
  stroke-width: 1.5;
}
.stream.milk-s {
  stroke: #fbf3e6;
  stroke-width: 2.2;
}
.layer {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  transition: transform 0.7s ease;
}
.foam {
  fill: #fffaf2;
  transition: opacity 0.4s;
}
.glass {
  stroke: #fff;
  stroke-opacity: 0.75;
  stroke-width: 0.8;
  stroke-linejoin: round;
}
.glass-hl {
  stroke: #fff;
  stroke-opacity: 0.55;
  stroke-width: 1.1;
  stroke-linecap: round;
}
.grate {
  stroke: #5d646b;
  stroke-width: 0.8;
}

/* ---------- 진행 중: 지금 과정만 움직임 ---------- */
.tumble {
  animation: tumble 1s ease-in infinite;
}
.tumble.t2 {
  animation-delay: 0.5s;
}
.ph1 .btn {
  animation: press 1s ease-in-out infinite;
}
.ph1 .btn-ring {
  animation: ring 1s ease-out infinite;
}
.stream {
  animation: flow 0.45s linear infinite;
}
.led.active {
  animation: blink 1.1s ease-in-out infinite;
}
@keyframes tumble {
  0% {
    transform: translateY(0);
    opacity: 0;
  }
  20% {
    opacity: 1;
  }
  100% {
    transform: translateY(11px);
    opacity: 0;
  }
}
@keyframes press {
  0%,
  100% {
    transform: scale(1);
  }
  45% {
    transform: scale(0.82);
  }
}
@keyframes ring {
  0% {
    opacity: 0.9;
  }
  100% {
    opacity: 0;
  }
}
@keyframes flow {
  to {
    stroke-dashoffset: -7;
  }
}
@keyframes blink {
  50% {
    opacity: 0.3;
  }
}

/* 모션 줄이기: 움직임 없이 지금 과정의 정지 화면 (줄기 유무·화면 문구·잔 높이로 구분) */
@media (prefers-reduced-motion: reduce) {
  .latte * {
    animation: none !important;
    transition: none !important;
  }
}
</style>
