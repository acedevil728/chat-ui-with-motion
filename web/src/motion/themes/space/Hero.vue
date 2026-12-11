<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 로켓이 발사대에서 떠올라 행성 네 개를 지나가고, 처음부터 다시
import { computed } from 'vue'
import type { HeroProps } from '../../types'
import { useReducedMotion } from '../../shared/reducedMotion'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const reduced = useReducedMotion()

// 비행 경로: 발사대(22,88)에서 위로 → 행성 사이를 지나 오른쪽 끝으로
const flight = 'M22 88 C22 62 36 50 58 50 C80 50 92 62 110 62 C128 62 136 44 152 44 C168 44 178 56 196 56 C206 56 212 50 216 46'
const stars = [
  [14, 14], [40, 22], [30, 58], [86, 14], [96, 40], [124, 22], [138, 88], [170, 16],
  [178, 92], [206, 22], [212, 96], [72, 96], [46, 78], [160, 66],
]
const twinkle = new Set([1, 6, 9])
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="우주 탐사 테마 그림: 로켓이 발사대에서 떠올라 행성들을 지나감" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <circle v-for="(s, i) in stars" :key="i" :cx="s[0]" :cy="s[1]" :r="i % 3 === 0 ? 1 : 0.7" :class="['star', { tw: twinkle.has(i) }]" :style="{ animationDelay: `${i * 0.7}s` }" />

    <path :d="flight" class="trail" />

    <!-- 행성 네 개 (테마 고유 색) -->
    <circle cx="62" cy="32" r="8" class="planet p2" />
    <g>
      <path d="M92 82 A16 4.5 0 0 1 124 82" class="pring" />
      <circle cx="108" cy="82" r="9" class="planet p1" />
      <path d="M92 82 A16 4.5 0 0 0 124 82" class="pring" />
    </g>
    <circle cx="152" cy="28" r="7" class="planet p4" />
    <circle cx="196" cy="76" r="13" class="orbit" />
    <circle cx="196" cy="76" r="9" class="planet p5" />
    <g class="moon"><circle cx="209" cy="76" r="1.8" /></g>

    <!-- 발사대 -->
    <rect x="12" y="96" width="20" height="3" rx="1" class="pad" />
    <line x1="32" y1="74" x2="32" y2="99" class="tower" />
    <line x1="27" y1="84" x2="32" y2="84" class="tower" />

    <!-- 로켓 (+x 방향을 향해 그림, animateMotion 이 경로 방향으로 돌린다) -->
    <g :transform="reduced ? 'translate(110 62)' : undefined" class="rocket">
      <path d="M-4 -1.8 Q-12 0 -4 1.8 Z" class="flame" />
      <path d="M-1 -3 L-6 -6.5 L-4 -2.6 Z M-1 3 L-6 6.5 L-4 2.6 Z" class="fin" />
      <path d="M8 0 C5 -3.4 0 -3.4 -4 -3 L-4 3 C0 3.4 5 3.4 8 0 Z" class="body" />
      <circle cx="2.4" cy="0" r="1.4" class="window" />
      <template v-if="!reduced">
        <animateMotion :path="flight" dur="9s" repeatCount="indefinite" rotate="auto" keyPoints="0;0;1;1" keyTimes="0;0.12;0.9;1" calcMode="linear" />
        <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.04;0.86;0.92;1" dur="9s" repeatCount="indefinite" />
      </template>
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--sp-bg); stroke: var(--sp-edge); }
.star { fill: var(--sp-star); opacity: 0.75; }
.star.tw { animation: twinkle 4.5s ease-in-out infinite; }
.trail { fill: none; stroke: var(--sp-dim); stroke-width: 1; stroke-dasharray: 2 4; opacity: 0.7; }
.planet.p1 { fill: var(--sp-planet-1); }
.planet.p2 { fill: var(--sp-planet-2); }
.planet.p4 { fill: var(--sp-planet-4); }
.planet.p5 { fill: var(--sp-planet-5); }
.pring { fill: none; stroke: var(--sp-ring); stroke-width: 1.6; }
.orbit { fill: none; stroke: var(--sp-dim); stroke-width: 0.8; stroke-dasharray: 2 3; opacity: 0.6; }
.moon { transform-origin: 196px 76px; animation: orbit 12s linear infinite; }
.moon circle { fill: var(--sp-ink); }
.pad { fill: var(--sp-dim); }
.tower { stroke: var(--sp-dim); stroke-width: 1.4; stroke-linecap: round; }
.body { fill: var(--sp-probe); }
.fin { fill: var(--accent-soft); stroke: var(--sp-edge); stroke-width: 0.4; }
.window { fill: var(--sp-panel); }
.flame { fill: var(--sp-flame); animation: burn 0.8s ease-in-out infinite alternate; }
@keyframes twinkle { 50% { opacity: 0.25; } }
@keyframes orbit { to { transform: rotate(360deg); } }
@keyframes burn { from { opacity: 0.55; } to { opacity: 1; } }
/* 모션 줄이기: 로켓은 경로 한가운데 멈추고(useReducedMotion 으로 SMIL 을 그리지 않음) 별·위성도 멈춤 */
@media (prefers-reduced-motion: reduce) {
  .star.tw, .moon, .flame { animation: none; }
}
</style>
