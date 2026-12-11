<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
// 인스턴스 막대 3개가 엇갈려 천천히 늘었다 줄어듦. 완료·오류는 모서리 배지(✓·✕)로 구분
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <line x1="4" y1="35" x2="31" y2="35" class="floor" />
    <rect x="6" y="10" width="6" height="24" rx="1.5" class="bar b1" />
    <rect x="15" y="10" width="6" height="24" rx="1.5" class="bar b2" />
    <rect x="24" y="10" width="6" height="24" rx="1.5" class="bar b3" />
    <g v-if="state === 'done'" class="badge ok">
      <circle cx="32" cy="10" r="7" />
      <path d="M28.8 10.2l2.2 2.2 4-4.4" />
    </g>
    <g v-else-if="state === 'error'" class="badge fail">
      <circle cx="32" cy="10" r="7" />
      <path d="M29.4 7.4l5.2 5.2M34.6 7.4l-5.2 5.2" />
    </g>
  </svg>
</template>

<style scoped>
.floor { stroke: var(--border-strong); stroke-width: 1.5; stroke-linecap: round; }
.bar { fill: var(--border-strong); transform-box: fill-box; transform-origin: 50% 100%; transform: scaleY(0.5); }
.running .bar { fill: var(--accent); transform: scaleY(0.4); animation: grow 2.4s ease-in-out infinite; }
.running .b2 { animation-delay: 0.4s; }
.running .b3 { animation-delay: 0.8s; }
.done .bar { fill: var(--ok); opacity: 0.55; }
.error .bar { fill: var(--fail); opacity: 0.55; }
.badge circle { stroke: var(--surface); stroke-width: 1.5; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.badge.ok circle { fill: var(--ok); }
.badge.fail circle { fill: var(--fail); }
@keyframes grow { 0%, 100% { transform: scaleY(0.4); } 50% { transform: scaleY(1); } }
@media (prefers-reduced-motion: reduce) {
  .running .bar { animation: none; }
  .running .b1 { transform: scaleY(0.55); }
  .running .b2 { transform: scaleY(0.8); }
  .running .b3 { transform: scaleY(1); }
}
</style>
