<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
// 위의 분산기에서 점이 내려가고, 아래 인스턴스 줄이 2개 → 6개로 늘었다가 다시 2개로 줄어듦 (장식용)
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
// 인스턴스 칸 6개: x 위치. 앞 2개는 늘 켜져 있고 3~6번째가 차례로 늘었다 줄어듦
const slots = [0, 1, 2, 3, 4, 5].map((i) => ({ i, x: 22 + i * 31 }))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="오토스케일링 테마 그림: 분산기 아래 인스턴스가 늘었다 줄어듦" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 분산기와 배선 -->
    <line x1="112" y1="30" x2="112" y2="50" class="stem" />
    <path d="M112 50H34" class="bus left" />
    <path d="M112 50H190" class="bus right" />
    <line v-for="s in slots" :key="'d' + s.i" :x1="s.x + 12" y1="50" :x2="s.x + 12" y2="62" class="drop" />
    <rect x="88" y="14" width="48" height="16" rx="5" class="lb" />
    <path d="M112 18v4M104 26l8-4 8 4" class="lb-mark" />

    <!-- 내려가는 트래픽 점 -->
    <circle cx="112" cy="31" r="2.2" class="dot d1" />
    <circle cx="112" cy="31" r="2.2" class="dot d2" />
    <circle cx="112" cy="31" r="2.2" class="dot d3" />

    <!-- 인스턴스 줄 -->
    <rect v-for="s in slots" :key="'p' + s.i" :x="s.x" y="62" width="24" height="32" rx="4" class="slot" />
    <g v-for="s in slots" :key="'n' + s.i" :class="['inst', 'n' + (s.i + 1)]">
      <rect :x="s.x" y="62" width="24" height="32" rx="4" class="body" />
      <line :x1="s.x + 5" y1="70" :x2="s.x + 19" y2="70" class="led" />
      <line :x1="s.x + 5" y1="76" :x2="s.x + 13" y2="76" class="led dim" />
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.lb { fill: var(--accent); }
.lb-mark { fill: none; stroke: var(--accent-soft); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.stem { stroke: var(--accent); stroke-width: 1.5; }
.bus { fill: none; stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 4 4; animation: flow 1.6s linear infinite; }
.drop { stroke: var(--border-strong); stroke-width: 1.2; stroke-dasharray: 2 3; }
.slot { fill: none; stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 3 3; }
.body { fill: var(--surface); stroke: var(--accent); stroke-width: 1.6; }
.led { stroke: var(--accent); stroke-width: 2; stroke-linecap: round; }
.led.dim { opacity: 0.45; }
.inst { transform-box: fill-box; transform-origin: 50% 100%; }
.n3 { animation: s3 12s ease-in-out infinite; }
.n4 { animation: s4 12s ease-in-out infinite; }
.n5 { animation: s5 12s ease-in-out infinite; }
.n6 { animation: s6 12s ease-in-out infinite; }
.dot { fill: var(--accent); animation: fall 1.8s ease-in infinite; opacity: 0; }
.d2 { animation-delay: 0.6s; }
.d3 { animation-delay: 1.2s; }
@keyframes flow { to { stroke-dashoffset: -16; } }
@keyframes fall { 0% { opacity: 0; transform: translateY(0); } 20% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(18px); } }
/* 늘어날 땐 3→6, 줄어들 땐 6→3 순서 */
@keyframes s3 { 0%, 5% { opacity: 0; transform: scale(0.3); } 10%, 85% { opacity: 1; transform: scale(1); } 90%, 100% { opacity: 0; transform: scale(0.3); } }
@keyframes s4 { 0%, 15% { opacity: 0; transform: scale(0.3); } 20%, 75% { opacity: 1; transform: scale(1); } 80%, 100% { opacity: 0; transform: scale(0.3); } }
@keyframes s5 { 0%, 25% { opacity: 0; transform: scale(0.3); } 30%, 65% { opacity: 1; transform: scale(1); } 70%, 100% { opacity: 0; transform: scale(0.3); } }
@keyframes s6 { 0%, 35% { opacity: 0; transform: scale(0.3); } 40%, 55% { opacity: 1; transform: scale(1); } 60%, 100% { opacity: 0; transform: scale(0.3); } }
@media (prefers-reduced-motion: reduce) {
  .bus, .dot, .n3, .n4, .n5, .n6 { animation: none; }
  .dot { opacity: 0; }
  .n5, .n6 { opacity: 0; }
}
</style>
