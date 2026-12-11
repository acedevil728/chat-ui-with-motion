<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 = 2배): 언덕 위 중계탑 셋과 기지국 접시 하나. 신호 점이 탑에서 탑으로 천천히 건너간다 (9초 반복)
import { computed, useId } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const uid = useId()

// 격자 탑 (밑동 x,y) — 크기 1.1 이라 꼭대기는 y - 30.8
const towers = [
  { x: 40, y: 82 },
  { x: 96, y: 72 },
  { x: 150, y: 80 },
]
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="무전 교신 테마 그림: 언덕 위 중계탑을 따라 신호가 건너감" class="hero">
    <defs>
      <clipPath :id="uid + '-frame'"><rect x="4" y="4" width="216" height="104" rx="14" /></clipPath>
    </defs>
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <g :clip-path="'url(#' + uid + '-frame)'">
      <circle cx="26" cy="26" r="9" class="sun" />
      <!-- 언덕 -->
      <path d="M4 90C20 84 28 82 40 82C62 82 76 72 96 72C116 72 132 80 150 80C170 80 184 90 198 90C208 90 214 91 220 91V108H4Z" class="hill-back" />
      <!-- 교신 경로 (옅은 점선) -->
      <path d="M40 51.2Q68 32 96 41.2Q123 32 150 49.2Q176 46 201.85 64.7" class="route" />
      <!-- 중계탑 -->
      <g v-for="t in towers" :key="t.x" class="tower" :transform="`translate(${t.x} ${t.y}) scale(1.1)`">
        <path d="M0 -26L-5 0M0 -26L5 0M-3.8 -6H3.8M-2.1 -15H2.1M-3.8 -6L2.1 -15M3.8 -6L-2.1 -15M0 -26V-27" class="body" />
        <circle cx="0" cy="-28" r="2.2" class="tip" />
      </g>
      <!-- 기지국 접시 (다른 Agent) -->
      <g class="tower dish" transform="translate(198 90) scale(1.1)">
        <path d="M-4 0L-1.5 -12.5L1 0M-3 -4H0" class="body" />
        <path d="M-8 -21Q-5 -8 7 -13Z" class="bowl" />
        <path d="M-1.5 -15L3.5 -23" class="body" />
        <circle cx="3.5" cy="-23" r="2" class="tip" />
      </g>
      <path d="M4 100C40 92 80 104 120 99C160 94 196 102 220 98V108H4Z" class="hill-front" />
      <!-- 신호가 닿을 때 퍼지는 전파 -->
      <path d="M35.76 46.96A6 6 0 0 0 35.76 55.44M44.24 46.96A6 6 0 0 1 44.24 55.44" class="ping p1" />
      <path d="M91.76 36.96A6 6 0 0 0 91.76 45.44M100.24 36.96A6 6 0 0 1 100.24 45.44" class="ping p2" />
      <path d="M145.76 44.96A6 6 0 0 0 145.76 53.44M154.24 44.96A6 6 0 0 1 154.24 53.44" class="ping p3" />
      <path d="M197.61 60.46A6 6 0 0 0 197.61 68.94M206.09 60.46A6 6 0 0 1 206.09 68.94" class="ping p4" />
      <!-- 신호 점 -->
      <circle cx="0" cy="0" r="2.6" class="hop" />
    </g>
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame-line" />
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); }
.frame-line { fill: none; stroke: var(--border); }
.sun { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1; opacity: 0.8; }
.hill-back { fill: var(--surface-3); }
.hill-front { fill: var(--accent-soft); }
.route { fill: none; stroke: var(--border-strong); stroke-width: 1.2; stroke-dasharray: 2 3; }
.body { fill: none; stroke: var(--text-2); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.bowl { fill: var(--accent-soft); stroke: var(--text-2); stroke-width: 1.5; stroke-linejoin: round; }
.tip { fill: var(--accent); }
.ping { fill: none; stroke: var(--accent); stroke-width: 1.5; stroke-linecap: round; opacity: 0; transform-box: fill-box; transform-origin: center; animation: ping 9s ease-out infinite both; }
.p2 { animation-delay: 2.25s; }
.p3 { animation-delay: 4.95s; }
.p4 { animation-delay: 7.65s; }
.hop { fill: var(--accent); stroke: var(--surface); stroke-width: 1; animation: hop 9s ease-in-out infinite both; }
@keyframes ping {
  0% { transform: scale(0.5); opacity: 0; }
  4% { opacity: 1; }
  16% { transform: scale(1.4); opacity: 0; }
  100% { transform: scale(1.4); opacity: 0; }
}
@keyframes hop {
  0% { transform: translate(40px, 51.2px); opacity: 0; }
  3% { transform: translate(40px, 51.2px); opacity: 1; }
  14% { transform: translate(68px, 30px); }
  25% { transform: translate(96px, 41.2px); }
  33% { transform: translate(96px, 41.2px); }
  44% { transform: translate(123px, 30px); }
  55% { transform: translate(150px, 49.2px); }
  63% { transform: translate(150px, 49.2px); }
  74% { transform: translate(176px, 44px); }
  85% { transform: translate(201.85px, 64.7px); opacity: 1; }
  93% { transform: translate(201.85px, 64.7px); opacity: 1; }
  100% { transform: translate(201.85px, 64.7px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ping, .hop { animation: none; }
  /* 정지 화면: 신호가 가운데 탑에 닿아 전파가 퍼진 순간 */
  .hop { transform: translate(96px, 41.2px); }
  .p2 { opacity: 0.8; }
}
</style>
