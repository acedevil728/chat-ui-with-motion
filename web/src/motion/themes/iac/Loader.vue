<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
// 그림: 코드 파일(페이지)에서 네모 블록이 밀려 나와 점선 윤곽 → 꽉 찬 블록이 됨
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <!-- 블록: 페이지 뒤에서 오른쪽으로 밀려 나옴 -->
    <g class="block">
      <rect x="23" y="14" width="13" height="13" rx="1.5" class="outline" />
      <rect x="23" y="14" width="13" height="13" rx="1.5" class="solid" />
      <path v-if="state === 'done'" d="M26 20.6l2.4 2.4 4.6-5" class="mark" />
      <path v-else-if="state === 'error'" d="M26.3 17.3l6.4 6.4M32.7 17.3l-6.4 6.4" class="mark" />
    </g>
    <!-- 코드 파일 -->
    <path d="M4 5h11l5 5v25H4z" class="page" />
    <path d="M15 5v5h5" class="fold" />
    <path d="M7.5 15h6M7.5 19.5h9M9.5 24h6M7.5 28.5h5" class="code" />
  </svg>
</template>

<style scoped>
.page { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.6; stroke-linejoin: round; }
.fold { fill: none; stroke: var(--border-strong); stroke-width: 1.4; stroke-linejoin: round; }
.code { fill: none; stroke: var(--text-3); stroke-width: 1.6; stroke-linecap: round; }
.outline { fill: none; stroke: var(--accent); stroke-width: 1.6; stroke-dasharray: 3 2; }
.solid { fill: var(--accent); opacity: 0; }
.mark { fill: none; stroke: var(--surface); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }

/* 진행 중: 페이지 뒤에서 밀려 나온 뒤 꽉 참 (1.8초 주기) */
.running .block { animation: slide 1.8s ease-in-out infinite; }
.running .solid { animation: fill 1.8s ease-in-out infinite; }
/* 완료: 초록 블록 + 체크 / 오류: 빨간 블록 + ✕ */
.done .solid { opacity: 1; fill: var(--ok); }
.done .outline { stroke: var(--ok); stroke-dasharray: none; }
.error .solid { opacity: 1; fill: var(--fail); }
.error .outline { stroke: var(--fail); stroke-dasharray: none; }
.idle .outline { stroke: var(--text-3); }

@keyframes slide {
  0% { transform: translateX(-12px); opacity: 0; }
  35% { transform: translateX(0); opacity: 1; }
  85% { transform: translateX(0); opacity: 1; }
  100% { transform: translateX(0); opacity: 0; }
}
@keyframes fill {
  0%, 40% { opacity: 0; }
  65%, 100% { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .running .block { animation: none; }
  .running .solid { animation: none; opacity: 0.45; }
}
</style>
