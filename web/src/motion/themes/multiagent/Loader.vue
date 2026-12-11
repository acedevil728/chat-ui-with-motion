<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 삼각형으로 선 에이전트 셋 사이를 메시지 칩이 차례로 돈다 / 완료 ✓ / 오류 ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '에이전트끼리 작업 전달 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <path d="M20 9L31 28H9Z" class="edge" />
    <circle cx="20" cy="9" r="4.4" class="dot" />
    <circle cx="31" cy="28" r="4.4" class="dot" />
    <circle cx="9" cy="28" r="4.4" class="dot" />
    <g v-if="state === 'running'" transform="translate(20 9)">
      <g class="chip"><rect x="-3" y="-2" width="6" height="4" rx="1" /></g>
    </g>
    <g v-if="state === 'done' || state === 'error'">
      <circle cx="20" cy="22" r="7.5" class="plate" />
      <path v-if="state === 'done'" d="M16 22.2l2.8 2.8 5.2-5.8" class="mark ok" />
      <path v-else d="M16.8 18.8l6.4 6.4M23.2 18.8l-6.4 6.4" class="mark fail" />
    </g>
  </svg>
</template>

<style scoped>
.edge { fill: none; stroke: var(--border-strong); stroke-width: 1.4; stroke-dasharray: 2 2; }
.dot { fill: var(--surface-2); stroke: var(--text-3); stroke-width: 1.6; }
.running .dot { fill: var(--accent-soft); stroke: var(--accent); }
.done .dot { stroke: var(--ok); opacity: 0.55; }
.error .dot { stroke: var(--fail); opacity: 0.55; }
.chip rect { fill: var(--accent); stroke: var(--surface); stroke-width: 0.8; }
.running .chip { animation: pass 2.1s ease-in-out infinite; }
.plate { fill: var(--surface); stroke: none; }
.mark { fill: none; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
/* 위 → 오른쪽 아래 → 왼쪽 아래 → 위 (각 점에서 잠깐 머묾) */
@keyframes pass {
  0%, 8% { transform: translate(0, 0); }
  33%, 41% { transform: translate(11px, 19px); }
  66%, 74% { transform: translate(-11px, 19px); }
  100% { transform: translate(0, 0); }
}
@media (prefers-reduced-motion: reduce) {
  .running .chip { animation: none; transform: translate(5.5px, 9.5px); }
}
</style>
