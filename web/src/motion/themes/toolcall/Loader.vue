<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. { ··· } 인자를 쓰고 → 화살표로 호출
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <path d="M9 9.5c-2.6 0-3.4 1.2-3.4 3.4v3.6c0 1.8-.9 3.1-2.6 3.5 1.7.4 2.6 1.7 2.6 3.5v3.6c0 2.2.8 3.4 3.4 3.4" class="brace" />
    <path d="M23 9.5c2.6 0 3.4 1.2 3.4 3.4v3.6c0 1.8.9 3.1 2.6 3.5-1.7.4-2.6 1.7-2.6 3.5v3.6c0 2.2-.8 3.4-3.4 3.4" class="brace" />
    <g v-if="state === 'running' || state === 'idle'" class="dots">
      <circle cx="11" cy="20" r="1.8" class="dot d1" />
      <circle cx="16" cy="20" r="1.8" class="dot d2" />
      <circle cx="21" cy="20" r="1.8" class="dot d3" />
    </g>
    <g v-if="state === 'running'" class="arrow">
      <path d="M31 20h6M34.5 17l3 3-3 3" />
    </g>
    <path v-if="state === 'done'" d="M10.5 20.5l3.8 3.8 7.2-8" class="mark ok" />
    <path v-else-if="state === 'error'" d="M11.5 15.5l9 9M20.5 15.5l-9 9" class="mark fail" />
  </svg>
</template>

<style scoped>
.brace { fill: none; stroke: var(--accent); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.idle .brace { stroke: var(--text-3); }
.done .brace { stroke: var(--ok); }
.error .brace { stroke: var(--fail); }
.dot { fill: var(--accent); }
.idle .dot { fill: var(--text-3); opacity: 0.5; }
.running .dot { opacity: 0.15; animation: type 1.6s ease-in-out infinite; }
.running .d2 { animation-delay: 0.2s; }
.running .d3 { animation-delay: 0.4s; }
.arrow path { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.arrow { opacity: 0; animation: shoot 1.6s ease-out infinite; }
.mark { fill: none; stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes type { 0% { opacity: 0.15; } 12%, 62% { opacity: 1; } 80%, 100% { opacity: 0.15; } }
@keyframes shoot {
  0%, 50% { opacity: 0; transform: translateX(-3px); }
  62% { opacity: 1; transform: translateX(-1px); }
  82% { opacity: 1; transform: translateX(2px); }
  100% { opacity: 0; transform: translateX(3px); }
}
@media (prefers-reduced-motion: reduce) {
  .running .dot { animation: none; opacity: 1; }
  .arrow { animation: none; opacity: 1; }
}
</style>
