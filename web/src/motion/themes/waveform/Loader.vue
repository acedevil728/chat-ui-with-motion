<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 작은 파형 뷰어 — 디지털 신호 + 데이터 버스, 시간 커서가 훑고 지나감
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '시뮬레이션 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <rect x="2.5" y="4.5" width="35" height="31" rx="3" class="frame" />
    <g class="waves">
      <path d="M6 17H10V10H15V17H19V10H26V17H29V10H34" class="sig" />
      <path d="M5 25.5L6.8 21.5H18.8L21.2 29.5H32.2L34 25.5M5 25.5L6.8 29.5H18.8L21.2 21.5H32.2L34 25.5" class="bus" />
      <text x="12.8" y="25.7" class="hex">A3</text>
      <text x="26.7" y="25.7" class="hex">7F</text>
    </g>
    <g class="cursor">
      <line x1="6" y1="6.5" x2="6" y2="33.5" />
    </g>
    <g v-if="state === 'done'" class="badge ok">
      <circle cx="20" cy="20" r="9" />
      <path d="M15.8 20.3l3 3 5.4-6.2" />
    </g>
    <g v-else-if="state === 'error'" class="badge fail">
      <circle cx="20" cy="20" r="9" />
      <path d="M16.6 16.6l6.8 6.8M23.4 16.6l-6.8 6.8" />
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.done .frame { stroke: var(--ok); }
.error .frame { stroke: var(--fail); }
.sig, .bus { fill: none; stroke: var(--accent); stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round; }
.bus { stroke-width: 1.1; }
.hex { font: 600 5px ui-monospace, Consolas, monospace; fill: var(--text-2); text-anchor: middle; dominant-baseline: central; }
.idle .sig, .idle .bus { stroke: var(--text-3); }
.done .waves, .error .waves { opacity: 0.3; }
.cursor line { stroke: var(--accent-ink); stroke-width: 1.4; stroke-linecap: round; }
.idle .cursor, .done .cursor, .error .cursor { opacity: 0; }
.running .cursor { animation: sweep 1.8s linear infinite; }
.badge circle { fill: var(--surface); stroke-width: 2; }
.badge path { fill: none; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.badge.ok circle, .badge.ok path { stroke: var(--ok); }
.badge.fail circle, .badge.fail path { stroke: var(--fail); }
@keyframes sweep {
  0% { transform: translateX(0); opacity: 0; }
  8% { opacity: 1; }
  92% { opacity: 1; }
  100% { transform: translateX(28px); opacity: 0; }
}
/* 모션 줄이기: 커서를 가운데에 세워 둔다 */
@media (prefers-reduced-motion: reduce) { .running .cursor { animation: none; transform: translateX(14px); } }
</style>
