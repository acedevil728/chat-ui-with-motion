<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 다이 위로 매크로 하나가 미끄러져 들어와 자리를 잡고, 코어 둘레에 전원 링이 그려진다
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
// IO 패드: 다이 네 변을 따라 작은 사각형 (한 path)
const pads = [12, 19, 26].map((p) => `M${p} 6.5h2v2h-2zM${p} 31.5h2v2h-2zM6.5 ${p}h2v2h-2zM31.5 ${p}h2v2h-2z`).join('')
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="'플로어플랜 ' + label" :class="['loader', state]">
    <rect x="5" y="5" width="30" height="30" rx="2" class="die" />
    <path :d="pads" class="pads" />
    <rect x="11" y="11" width="18" height="18" pathLength="100" class="ring" />
    <template v-if="state === 'done' || state === 'error'">
      <path v-if="state === 'done'" d="M14 20.5l4 4 8-9" class="mark ok" />
      <path v-else d="M15 15l10 10M25 15L15 25" class="mark fail" />
    </template>
    <template v-else>
      <rect x="22" y="13.5" width="4.5" height="5" class="blk fixed" />
      <rect x="13.5" y="13.5" width="7" height="13" class="blk move" />
    </template>
  </svg>
</template>

<style scoped>
.die { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.5; }
.pads { fill: var(--text-3); }
.ring { fill: none; stroke: var(--border-strong); stroke-width: 1.6; stroke-dasharray: 3 2; }
.running .ring { stroke: var(--accent); stroke-dasharray: 100; animation: ring 2.4s ease-in-out infinite; }
.blk { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.2; }
.blk.fixed { fill: var(--surface-3); stroke: var(--border-strong); }
.running .blk.move { animation: place 2.4s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }
.done .ring { stroke: var(--ok); stroke-dasharray: none; }
.error .ring { stroke: var(--fail); stroke-dasharray: none; }
.done .die { stroke: var(--ok); }
.error .die { stroke: var(--fail); }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
/* 매크로: 왼쪽 위 바깥에서 들어와 살짝 지나쳤다가 제자리에 딱 맞음 */
@keyframes place {
  0% { transform: translate(-11px, -11px); opacity: 0; }
  32% { transform: translate(0.9px, 0.9px); opacity: 1; }
  40%, 88% { transform: translate(0, 0); opacity: 1; }
  100% { transform: translate(0, 0); opacity: 0; }
}
/* 전원 링: 매크로가 자리 잡은 뒤 코어 둘레를 따라 그려짐 */
@keyframes ring {
  0%, 38% { stroke-dashoffset: 100; opacity: 1; }
  78%, 90% { stroke-dashoffset: 0; opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .running .blk.move, .running .ring { animation: none; }
  .running .ring { stroke-dasharray: 3 2; }
}
</style>
