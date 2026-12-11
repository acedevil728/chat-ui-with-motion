<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
// 토큰 블록 3개가 차례로 생기고 다시 비워짐 + 옆 커서가 초당 1번 깜빡임
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
const BLOCKS = [3, 12.5, 22]
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <rect v-for="(x, i) in BLOCKS" :key="i" :x="x" y="14.5" width="7.5" height="11" rx="2" :class="['blk', 'b' + i]" />
    <rect v-if="state === 'running' || state === 'idle'" x="32" y="13" width="2" height="14" rx="1" class="caret" />
    <path v-if="state === 'done'" d="M30.5 20.5l2.6 2.8 5-6" class="mark ok" />
    <path v-else-if="state === 'error'" d="M31 16.5l6 7.5M37 16.5l-6 7.5" class="mark fail" />
  </svg>
</template>

<style scoped>
.blk { fill: var(--accent); transform-box: fill-box; transform-origin: center; }
.caret { fill: var(--accent); }
.idle .blk { fill: none; stroke: var(--border-strong); stroke-width: 1.2; stroke-dasharray: 2 1.5; }
.idle .caret { fill: var(--text-3); }
.running .b0 { animation: tok0 1.8s ease-out infinite; }
.running .b1 { animation: tok1 1.8s ease-out infinite; }
.running .b2 { animation: tok2 1.8s ease-out infinite; }
.running .caret { animation: blink 1s step-end infinite; }
.done .blk { fill: var(--ok); }
.error .blk { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1; }
.error .b2 { fill: var(--fail); stroke: none; }
.mark { fill: none; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes tok0 {
  0% { opacity: 0; transform: translateY(3px) scale(0.6); }
  10%, 82% { opacity: 1; transform: none; }
  94%, 100% { opacity: 0; transform: translateY(3px) scale(0.6); }
}
@keyframes tok1 {
  0%, 22% { opacity: 0; transform: translateY(3px) scale(0.6); }
  32%, 82% { opacity: 1; transform: none; }
  94%, 100% { opacity: 0; transform: translateY(3px) scale(0.6); }
}
@keyframes tok2 {
  0%, 44% { opacity: 0; transform: translateY(3px) scale(0.6); }
  54%, 82% { opacity: 1; transform: none; }
  94%, 100% { opacity: 0; transform: translateY(3px) scale(0.6); }
}
@keyframes blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .running .blk, .running .caret { animation: none; }
}
</style>
