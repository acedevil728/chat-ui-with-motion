<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 마디 하나에서 가지 둘이 돋고, 한쪽은 쳐내고 다른 쪽이 계속 자란다 (반복).
// 완료 = 체크, 오류 = ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <g v-if="state === 'running' || state === 'idle'" class="tree">
      <path d="M20 34V25" class="stem" />
      <g class="cycle">
        <g class="left">
          <path d="M20 25C20 21 12 21 11 15" pathLength="1" class="br br1" />
          <circle cx="11" cy="15" r="2.4" class="tip tip1" />
        </g>
        <path d="M20 25C20 21 28 21 28 16" pathLength="1" class="br br1" />
        <circle cx="28" cy="16" r="2.4" class="tip tip1" />
        <path d="M28 16C28 12 24 10 23 6.5" pathLength="1" class="br br2" />
        <circle cx="23" cy="6.5" r="2.8" class="tip tip2" />
      </g>
      <circle cx="20" cy="34" r="3" class="seed" />
    </g>
    <template v-else>
      <circle cx="20" cy="20" r="15" class="ring" />
      <path v-if="state === 'done'" d="M13 20.5l5 5 9-10" class="mark" />
      <path v-else d="M14 14l12 12M26 14L14 26" class="mark" />
    </template>
  </svg>
</template>

<style scoped>
.stem { fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-linecap: round; }
.seed { fill: var(--accent); }
.br { fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 1 2; }
.tip { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.6; }
.tip2 { fill: var(--accent); }
.left { opacity: 0.25; }
.idle .tree { opacity: 0.55; }

.running .cycle { animation: cycle 2.8s ease-in-out infinite; }
.running .br1 { animation: grow1 2.8s ease-out infinite; }
.running .tip1 { animation: tip1 2.8s ease-out infinite; }
.running .left { animation: prune 2.8s ease-in-out infinite; }
.running .br2 { animation: grow2 2.8s ease-out infinite; }
.running .tip2 { animation: tip2 2.8s ease-out infinite; }

.ring { fill: none; stroke-width: 3; }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.done .ring, .done .mark { stroke: var(--ok); }
.error .ring, .error .mark { stroke: var(--fail); }

@keyframes cycle { 0%, 86% { opacity: 1; } 96%, 100% { opacity: 0; } }
@keyframes grow1 { 0% { stroke-dashoffset: 1.1; } 24%, 100% { stroke-dashoffset: 0; } }
@keyframes tip1 { 0%, 18% { opacity: 0; } 26%, 100% { opacity: 1; } }
@keyframes prune { 0%, 30% { opacity: 1; } 48%, 100% { opacity: 0.25; } }
@keyframes grow2 { 0%, 40% { stroke-dashoffset: 1.1; } 64%, 100% { stroke-dashoffset: 0; } }
@keyframes tip2 { 0%, 60% { opacity: 0; } 68%, 100% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .running .cycle, .running .br1, .running .tip1, .running .left, .running .br2, .running .tip2 { animation: none; }
}
</style>
