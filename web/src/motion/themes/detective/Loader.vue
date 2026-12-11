<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 로그 줄 세 개 위를 돋보기가 좌우로 훑는다. 완료 = 렌즈 안 초록 체크, 오류 = 렌즈 안 빨간 X
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '로그 분석 중', done: '원인 확인 완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <g class="logs">
      <line x1="5" y1="11" x2="31" y2="11" />
      <line x1="5" y1="20" x2="25" y2="20" class="hit" />
      <line x1="5" y1="29" x2="28" y2="29" />
    </g>
    <g class="sweep">
      <circle cx="18" cy="18" r="7.5" class="lens" />
      <line x1="23.4" y1="23.4" x2="29.5" y2="29.5" class="handle" />
      <path v-if="state === 'done'" d="M14.6 18.3l2.4 2.4 4.6-5" class="mark ok" />
      <path v-else-if="state === 'error'" d="M15.3 15.3l5.4 5.4M20.7 15.3l-5.4 5.4" class="mark fail" />
    </g>
  </svg>
</template>

<style scoped>
.logs line { stroke: var(--text-3); stroke-width: 2.6; stroke-linecap: round; opacity: 0.7; }
.running .logs .hit { stroke: var(--accent); opacity: 1; }
.done .logs .hit { stroke: var(--ok); opacity: 1; }
.error .logs .hit { stroke: var(--fail); opacity: 1; }

.lens { fill: var(--surface); fill-opacity: 0.85; stroke: var(--accent); stroke-width: 2.4; }
.handle { stroke: var(--accent); stroke-width: 3.4; stroke-linecap: round; }
.running .lens { fill: var(--accent-soft); fill-opacity: 0.55; }
.done .lens { stroke: var(--ok); }
.done .handle { stroke: var(--ok); }
.error .lens { stroke: var(--fail); }
.error .handle { stroke: var(--fail); }
.idle .lens, .idle .handle { stroke: var(--text-3); }
.idle { opacity: 0.65; }

.mark { fill: none; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }

.sweep { transform-box: fill-box; transform-origin: center; }
.running .sweep { animation: sweep 2.4s ease-in-out infinite; }
@keyframes sweep {
  0%, 100% { transform: translateX(-7px); }
  50% { transform: translateX(7px); }
}
@media (prefers-reduced-motion: reduce) { .running .sweep { animation: none; } }
</style>
