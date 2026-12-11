<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
// 가로 컨텍스트 창 안이 왼쪽부터 조각으로 차오르고(scaleX, 차례로), 다시 비워진다.
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
const segs = [0, 1, 2, 3]
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <rect x="3" y="9" width="34" height="22" rx="4" class="frame" />
    <rect v-for="i in segs" :key="i" :x="6.2 + i * 7.1" y="12" width="6.2" height="16" rx="1.2" :class="['seg', 's' + i]" />
    <line v-if="state === 'idle'" x1="7" y1="13.5" x2="7" y2="26.5" class="caret" />
    <template v-if="state === 'done'">
      <path d="M13 20.5l5 5 9-10" class="halo" />
      <path d="M13 20.5l5 5 9-10" class="mark ok" />
    </template>
    <template v-else-if="state === 'error'">
      <path d="M14 14l12 12M26 14L14 26" class="halo" />
      <path d="M14 14l12 12M26 14L14 26" class="mark fail" />
    </template>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface); stroke: var(--border-strong); stroke-width: 2; }
.seg { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transform: scaleX(0); }
.caret { stroke: var(--text-3); stroke-width: 1.6; stroke-linecap: round; }

.running .frame { stroke: var(--accent); }
.running .seg { animation: ctx-fill 2.4s ease-in-out infinite both; }
.running .s1 { animation-delay: 0.25s; }
.running .s2 { animation-delay: 0.5s; }
.running .s3 { animation-delay: 0.75s; }

/* 완료: 창이 초록으로 가득 + 체크 */
.done .frame { stroke: var(--ok); }
.done .seg { fill: var(--ok); opacity: 0.3; transform: none; }
/* 오류: 반쯤 찬 창이 빨강 + ✕ */
.error .frame { stroke: var(--fail); }
.error .s0, .error .s1 { fill: var(--fail); opacity: 0.3; transform: none; }

.halo { fill: none; stroke: var(--surface); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }

@keyframes ctx-fill {
  0% { transform: scaleX(0); opacity: 1; }
  22% { transform: scaleX(1); opacity: 1; }
  70% { transform: scaleX(1); opacity: 1; }
  88% { transform: scaleX(1); opacity: 0; }
  100% { transform: scaleX(0); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .running .seg { animation: none; }
  .running .s0, .running .s1 { transform: none; }
}
</style>
