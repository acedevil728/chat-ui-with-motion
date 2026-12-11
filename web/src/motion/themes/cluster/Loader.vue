<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
// 구름 윤곽 + 구름을 뚫고 올라가는 화살표(배포). 완료 = 구름 안 체크, 오류 = 구름 안 ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '배포 중', done: '배포 완료', error: '배포 오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <path class="cloud" d="M11 31 H29 A6 6 0 0 0 30 19.2 A8.5 8.5 0 0 0 14 17.5 A7 7 0 0 0 11 31 Z" />
    <g v-if="state === 'running' || state === 'idle'" class="arrow">
      <path d="M20 32 V18 M15.5 22.5 L20 18 L24.5 22.5" />
    </g>
    <path v-else-if="state === 'done'" d="M15 24.5l3.6 3.6 6.6-7.4" class="mark ok" />
    <path v-else d="M16.5 20.5l7 7M23.5 20.5l-7 7" class="mark fail" />
  </svg>
</template>

<style scoped>
.cloud { fill: var(--surface-2); stroke: var(--text-3); stroke-width: 2.4; stroke-linejoin: round; }
.running .cloud { stroke: var(--accent); fill: var(--accent-soft); }
.done .cloud { stroke: var(--ok); }
.error .cloud { stroke: var(--fail); }
.arrow path { fill: none; stroke: var(--text-3); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.running .arrow path { stroke: var(--accent-ink); }
.running .arrow { animation: rise 1.4s ease-in-out infinite; }
.mark { fill: none; stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes rise {
  0% { transform: translateY(9px); opacity: 0; }
  30% { opacity: 1; }
  70% { opacity: 1; }
  100% { transform: translateY(-9px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .running .arrow { animation: none; } }
</style>
