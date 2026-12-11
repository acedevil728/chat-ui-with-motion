<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
// 에이전트 루프: 화살표 세 개로 된 고리가 천천히 돌고, 120° 마다 점(생각·도구·관찰)이 차례로 밝아짐
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
const PARTS = [0, 120, 240]
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <g class="ring">
      <g v-for="(a, i) in PARTS" :key="a" :transform="`rotate(${a} 20 20)`">
        <path d="M24.02 7.64A13 13 0 0 1 32.93 21.36" class="arc" />
        <path d="M17.6 4.6L20.4 7L17.6 9.4" transform="rotate(100 20 20)" class="head" />
        <circle cx="20" cy="7" r="2.3" :class="['pt', 'pt' + i]" />
      </g>
    </g>
    <path v-if="state === 'done'" d="M14.5 20.5l3.8 3.8 7.2-8" class="mark ok" />
    <path v-else-if="state === 'error'" d="M15.5 15.5l9 9M24.5 15.5l-9 9" class="mark fail" />
  </svg>
</template>

<style scoped>
.arc, .head { fill: none; stroke: var(--text-3); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.pt { fill: var(--text-3); transform-box: fill-box; transform-origin: center; }
.ring { transform-box: view-box; transform-origin: 20px 20px; }

.running .arc, .running .head { stroke: var(--accent); }
.running .pt { fill: var(--accent); opacity: 0.4; animation: beat 2.4s ease-in-out infinite; }
.running .pt1 { animation-delay: 0.8s; }
.running .pt2 { animation-delay: 1.6s; }
.running .ring { animation: spin 4.8s linear infinite; }

.done .arc, .done .head { stroke: var(--ok); }
.done .pt { fill: var(--ok); }
.error .arc, .error .head { stroke: var(--fail); stroke-dasharray: 3 2.5; }
.error .pt { fill: var(--fail); }

.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }

@keyframes spin { to { transform: rotate(360deg); } }
@keyframes beat { 0%, 100% { opacity: 0.4; transform: scale(0.8); } 20% { opacity: 1; transform: scale(1.3); } 45% { opacity: 0.4; transform: scale(0.8); } }
@media (prefers-reduced-motion: reduce) {
  .running .ring, .running .pt { animation: none; }
  .running .pt { opacity: 1; }
}
</style>
