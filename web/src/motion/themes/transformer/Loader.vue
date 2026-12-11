<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 층 막대 3개 + 아래에서 위로 올라가는 신호. 완료 ✓ / 오류 ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
const bars = [27, 17, 7] // 아래 → 위
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <line x1="5" y1="36" x2="5" y2="4" class="res" />
    <g class="stack">
      <g v-for="(y, i) in bars" :key="y">
        <rect x="9" :y="y" width="25" height="6" rx="2" class="bar" />
        <rect x="9" :y="y" width="25" height="6" rx="2" class="glow" :style="{ animationDelay: i * 0.45 - 0.05 + 's' }" />
      </g>
    </g>
    <circle v-if="state === 'running'" cx="5" cy="35" r="2.6" class="sig" />
    <circle v-if="state === 'running'" cx="21.5" cy="35" r="1.8" class="sig inner" />
    <template v-if="state === 'done'">
      <path d="M12 20.5l5.5 5.5 10.5-11" class="halo" />
      <path d="M12 20.5l5.5 5.5 10.5-11" class="mark ok" />
    </template>
    <template v-else-if="state === 'error'">
      <path d="M14 14l12 12M26 14L14 26" class="halo" />
      <path d="M14 14l12 12M26 14L14 26" class="mark fail" />
    </template>
  </svg>
</template>

<style scoped>
.res { stroke: var(--border-strong); stroke-width: 1.6; stroke-linecap: round; }
.bar { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.4; }
.glow { fill: var(--accent); opacity: 0; }
.running .res { stroke: var(--accent); opacity: 0.5; }
.running .bar { fill: var(--accent-soft); stroke: var(--accent); }
.running .glow { animation: lit 1.4s ease-in-out infinite; }
.sig { fill: var(--accent); stroke: var(--surface); stroke-width: 1; animation: up 1.4s linear infinite; }
.sig.inner { fill: var(--surface); stroke: var(--accent); stroke-width: 1.2; }
.done .stack, .error .stack, .done .res, .error .res { opacity: 0.35; }
.done .bar { stroke: var(--ok); }
.error .bar { stroke: var(--fail); }
.halo { fill: none; stroke: var(--surface); stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; }
.mark { fill: none; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes up {
  0% { transform: translateY(0); opacity: 0; }
  15% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translateY(-31px); opacity: 0; }
}
@keyframes lit { 0%, 100% { opacity: 0; } 20% { opacity: 0.55; } 45% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .sig { animation: none; transform: translateY(-15px); }
  .running .glow { animation: none; opacity: 0.25; }
}
</style>
