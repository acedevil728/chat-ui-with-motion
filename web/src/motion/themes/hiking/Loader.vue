<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 대각선으로 발자국이 하나씩 찍히고 사라짐 / 완료 ✓ / 오류 ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '산행 중', done: '정상 도착', error: '하산' })[props.state])
// 왼발·오른발이 번갈아 좌하단 → 우상단으로
const PRINTS = Array.from({ length: 5 }, (_, i) => {
  const side = i % 2 ? 1 : -1
  return { x: 9.5 + 5.3 * i + side * 2.2, y: 30.5 - 5.3 * i + side * 2.2, delay: `${(i * 0.28).toFixed(2)}s` }
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <g v-if="state === 'idle' || state === 'running'">
      <g v-for="(p, i) in PRINTS" :key="i" :transform="`translate(${p.x} ${p.y}) rotate(45)`">
        <g class="print" :style="{ animationDelay: p.delay }">
          <ellipse cx="0" cy="-1.2" rx="2.1" ry="2.8" />
          <ellipse cx="0" cy="2.9" rx="1.5" ry="1.3" />
        </g>
      </g>
    </g>
    <template v-else>
      <circle cx="20" cy="20" r="15" class="ring" />
      <path v-if="state === 'done'" d="M13 20.5l5 5 9-10" class="mark" />
      <path v-else d="M14 14l12 12M26 14L14 26" class="mark" />
    </template>
  </svg>
</template>

<style scoped>
.print { fill: var(--text-3); opacity: 0.35; }
.running .print { fill: var(--accent); opacity: 0.12; animation: step 2.8s ease-in-out infinite both; }
.ring { fill: none; stroke-width: 3; }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.done .ring, .done .mark { stroke: var(--ok); }
.error .ring, .error .mark { stroke: var(--fail); }
@keyframes step {
  0% { opacity: 0.12; }
  8%, 55% { opacity: 1; }
  78%, 100% { opacity: 0.12; }
}
@media (prefers-reduced-motion: reduce) {
  .running .print { animation: none; opacity: 0.85; }
}
</style>
