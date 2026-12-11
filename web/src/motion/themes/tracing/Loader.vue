<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 구간 막대 3개가 계단처럼 차례로 펼쳐졌다가 다시 시작
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <template v-if="state === 'running' || state === 'idle'">
      <line x1="5" y1="7" x2="35" y2="7" class="ruler" />
      <rect x="6" y="11" width="18" height="5" rx="1.5" class="span s1" />
      <rect x="12" y="18.5" width="16" height="5" rx="1.5" class="span s2" />
      <rect x="18" y="26" width="16" height="5" rx="1.5" class="span s3" />
    </template>
    <template v-else>
      <circle cx="20" cy="20" r="15" class="ring" />
      <path v-if="state === 'done'" d="M13 20.5l5 5 9-10" class="mark ok" />
      <path v-else d="M14 14l12 12M26 14L14 26" class="mark fail" />
    </template>
  </svg>
</template>

<style scoped>
.ruler { stroke: var(--border-strong); stroke-width: 1.2; stroke-dasharray: 1.2 3.6; }
.span { fill: var(--accent); transform-box: fill-box; transform-origin: left center; }
.idle .span { fill: var(--border-strong); }
.running .s1 { animation: s1 2.2s ease-out infinite; }
.running .s2 { animation: s2 2.2s ease-out infinite; }
.running .s3 { animation: s3 2.2s ease-out infinite; }
.ring { fill: none; stroke-width: 3; }
.done .ring { stroke: var(--ok); }
.error .ring { stroke: var(--fail); }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes s1 {
  0% { transform: scaleX(0); opacity: 1; }
  14% { transform: scaleX(1); }
  80% { transform: scaleX(1); opacity: 1; }
  92%, 100% { transform: scaleX(1); opacity: 0; }
}
@keyframes s2 {
  0%, 18% { transform: scaleX(0); opacity: 1; }
  32% { transform: scaleX(1); }
  80% { transform: scaleX(1); opacity: 1; }
  92%, 100% { transform: scaleX(1); opacity: 0; }
}
@keyframes s3 {
  0%, 36% { transform: scaleX(0); opacity: 1; }
  50% { transform: scaleX(1); }
  80% { transform: scaleX(1); opacity: 1; }
  92%, 100% { transform: scaleX(1); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .running .span { animation: none; } }
</style>
