<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 안테나 탑 + 양옆으로 퍼지는 전파. 완료 = 전파 고정 + 초록 체크, 오류 = 전파 끊김 + 빨간 ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(
  () => ({ idle: '무전 대기', running: '교신 중 (분석 중)', done: '교신 완료', error: '교신 오류' })[props.state],
)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <!-- 전파: 안테나 끝(20,11)을 중심으로 좌우 대칭 호 -->
    <g v-if="state === 'running' || state === 'done'" class="waves">
      <path d="M16.46 7.46A5 5 0 0 0 16.46 14.54M23.54 7.46A5 5 0 0 1 23.54 14.54" class="wave w1" />
      <path d="M13.64 4.64A9 9 0 0 0 13.64 17.36M26.36 4.64A9 9 0 0 1 26.36 17.36" class="wave w2" />
      <path d="M10.81 1.81A13 13 0 0 0 10.81 20.19M29.19 1.81A13 13 0 0 1 29.19 20.19" class="wave w3" />
    </g>
    <!-- 오류: 끊긴 전파 (지그재그) -->
    <path v-if="state === 'error'" d="M12 5l2.5 3-2 2 2.5 3.5M28 5l-2.5 3 2 2-2.5 3.5" class="spark" />
    <!-- 안테나 탑 -->
    <path d="M10 35H30" class="ground" />
    <path d="M20 13L14 35M20 13L26 35M17.8 21H22.2M15.9 28H24.1M15.9 28L22.2 21M24.1 28L17.8 21" class="mast" />
    <circle cx="20" cy="11" r="2.4" class="tip" />
    <!-- 상태 배지 -->
    <g v-if="state === 'done'" class="badge ok">
      <circle cx="31" cy="30" r="6.5" />
      <path d="M28 30.2l2.1 2.1 3.9-4.3" />
    </g>
    <g v-else-if="state === 'error'" class="badge fail">
      <circle cx="31" cy="30" r="6.5" />
      <path d="M28.5 27.5l5 5M33.5 27.5l-5 5" />
    </g>
  </svg>
</template>

<style scoped>
.ground { stroke: var(--border-strong); stroke-width: 1.6; stroke-linecap: round; }
.mast { fill: none; stroke: var(--text-2); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.tip { fill: var(--accent); }
.idle .mast { stroke: var(--text-3); }
.idle .tip { fill: var(--surface-3); stroke: var(--text-3); stroke-width: 1.2; }
.error .tip { fill: var(--fail); }
.wave { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linecap: round; transform-box: fill-box; transform-origin: center; }
.done .w1 { opacity: 0.95; }
.done .w2 { opacity: 0.7; }
.done .w3 { opacity: 0.45; }
.running .wave { animation: wave 1.5s ease-out infinite both; }
.running .w2 { animation-delay: 0.5s; }
.running .w3 { animation-delay: 1s; }
.spark { fill: none; stroke: var(--fail); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; opacity: 0.8; }
.badge circle { stroke: var(--surface); stroke-width: 1.5; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.badge.ok circle { fill: var(--ok); }
.badge.fail circle { fill: var(--fail); }
@keyframes wave {
  0% { transform: scale(0.55); opacity: 0; }
  25% { opacity: 1; }
  100% { transform: scale(1.15); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .running .wave { animation: none; }
  .running .w1 { opacity: 0.95; }
  .running .w2 { opacity: 0.65; }
  .running .w3 { opacity: 0.35; }
}
</style>
