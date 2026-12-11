<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
// 서버리스: 번개(이벤트)가 천천히 맥박 치고, 완료면 체크, 오류면 ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <circle cx="20" cy="20" r="16" class="disc" />
    <path v-if="state === 'done'" d="M13 20.5l5 5 9-10" class="mark ok" />
    <path v-else-if="state === 'error'" d="M14 14l12 12M26 14L14 26" class="mark fail" />
    <path v-else d="M22 8L12 22h7l-2 10 11-15h-7z" class="bolt" />
  </svg>
</template>

<style scoped>
.disc { fill: var(--surface-2); stroke: var(--border); stroke-width: 2; }
.running .disc { fill: var(--accent-soft); stroke: var(--accent); }
.done .disc { stroke: var(--ok); }
.error .disc { stroke: var(--fail); }
.bolt { fill: var(--text-3); stroke-linejoin: round; transform-box: fill-box; transform-origin: center; }
.running .bolt { fill: var(--accent); animation: pulse 1.8s ease-in-out infinite; }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes pulse {
  0%, 100% { transform: scale(0.88); opacity: 0.65; }
  50% { transform: scale(1.06); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) { .running .bolt { animation: none; } }
</style>
