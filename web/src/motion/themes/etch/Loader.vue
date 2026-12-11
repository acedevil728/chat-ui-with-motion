<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
// 막 단면 하나 + 마스크 구멍 하나. 플라즈마 입자가 떨어지며 트렌치가 깊어진다.
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '식각 중', done: '식각 완료', error: '식각 오류' })[props.state])
// 입자 6개: 구멍 위 x 위치와 지연
const ions = [
  { x: 17.5, d: 0 },
  { x: 20.5, d: 0.3 },
  { x: 22.5, d: 0.6 },
  { x: 19, d: 0.15 },
  { x: 21.5, d: 0.45 },
  { x: 18.2, d: 0.75 },
]
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <ellipse v-if="state === 'idle' || state === 'running'" cx="20" cy="6.5" rx="11" ry="3.6" class="glow" />
    <g v-if="state === 'running'">
      <circle v-for="(p, i) in ions" :key="i" :cx="p.x" cy="10" r="1.3" class="ion" :style="{ animationDelay: p.d + 's' }" />
    </g>
    <!-- 단면: 기판 / 막 / 마스크(구멍 하나) -->
    <rect x="5" y="31" width="30" height="4.5" class="sub" />
    <rect x="5" y="21" width="30" height="10" class="film" />
    <rect x="16" y="21" width="8" height="10" class="pit" />
    <rect v-if="state === 'error'" x="16" y="25" width="8" height="6" class="residue" />
    <line v-if="state === 'done'" x1="16" y1="31" x2="24" y2="31" class="floor" />
    <rect x="5" y="18" width="11" height="3" class="mask" />
    <rect x="24" y="18" width="11" height="3" class="mask" />
    <path v-if="state === 'done'" d="M14.5 9.5l3.8 3.8 7.4-7.6" class="mark ok" />
    <path v-else-if="state === 'error'" d="M15.5 5l9 9M24.5 5l-9 9" class="mark fail" />
  </svg>
</template>

<style scoped>
.sub { fill: var(--text-3); opacity: 0.75; }
.film { fill: var(--border-strong); }
.mask { fill: var(--text-2); }
.pit { fill: var(--surface); transform-box: fill-box; transform-origin: 50% 0; transform: scaleY(0); }
.running .pit { stroke: var(--accent); stroke-width: 0.8; animation: deepen 3s ease-in infinite; }
.done .pit { transform: scaleY(1); }
.error .pit { transform: scaleY(0.4); }
.residue { fill: var(--fail); }
.floor { stroke: var(--ok); stroke-width: 1.6; }
.glow { fill: var(--etch-plasma); opacity: 0.3; }
.idle .glow { opacity: 0.15; }
.running .glow { animation: glow 2.4s ease-in-out infinite; }
.ion { fill: var(--etch-plasma); opacity: 0; }
.running .ion { animation: fall 0.9s linear infinite; }
.mark { fill: none; stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes fall {
  0% { transform: translateY(0); opacity: 0; }
  20% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translateY(12px); opacity: 0; }
}
@keyframes deepen {
  0% { transform: scaleY(0.1); }
  85% { transform: scaleY(1); }
  100% { transform: scaleY(1); }
}
@keyframes glow { 50% { opacity: 0.65; } }
@media (prefers-reduced-motion: reduce) {
  .running .ion, .running .glow, .running .pit { animation: none; }
  .running .ion { opacity: 0.9; transform: translateY(5px); }
  .running .pit { transform: scaleY(0.55); }
  .running .glow { opacity: 0.6; }
}
</style>
