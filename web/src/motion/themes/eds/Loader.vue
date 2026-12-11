<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 프로브 바늘이 패드를 찍고 접촉 고리가 퍼진다
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '검사 중', done: '검사 완료', error: '검사 오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <!-- 칩과 패드 -->
    <rect x="6" y="28" width="28" height="9" rx="2" class="die" />
    <rect x="15" y="30" width="10" height="4" rx="1" class="pad" />
    <template v-if="state === 'done'">
      <path d="M11 15l6 6 12-12" class="mark ok" />
    </template>
    <template v-else-if="state === 'error'">
      <path d="M13 8l14 14M27 8L13 22" class="mark fail" />
    </template>
    <template v-else>
      <!-- 접촉 고리 -->
      <ellipse cx="20" cy="30" rx="8" ry="2.6" class="ring" />
      <!-- 프로브 카드 + 바늘 -->
      <g class="probe">
        <rect x="11" y="3" width="18" height="5" rx="1.5" class="card" />
        <path d="M20 8V25" class="pin" />
        <path d="M18.2 24.5L20 28.6L21.8 24.5Z" class="tip" />
      </g>
    </template>
  </svg>
</template>

<style scoped>
.die { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.4; }
.pad { fill: var(--border-strong); }
.running .pad { fill: var(--accent); }
.done .die { stroke: var(--ok); stroke-width: 2; }
.done .pad { fill: var(--ok); }
.error .die { stroke: var(--fail); stroke-width: 2; }
.error .pad { fill: var(--fail); }
.card { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.4; }
.pin { stroke: var(--accent-ink); stroke-width: 1.8; stroke-linecap: round; }
.tip { fill: var(--accent-ink); }
.idle .card { fill: var(--surface-2); stroke: var(--border-strong); }
.idle .pin { stroke: var(--text-3); }
.idle .tip { fill: var(--text-3); }
.probe { transform: translateY(-2px); }
.ring { fill: none; stroke: var(--accent); stroke-width: 1.4; opacity: 0; transform-box: fill-box; transform-origin: center; }
.mark { fill: none; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
/* 1.1초에 한 번 접촉 (초당 1회 미만) */
.running .probe { animation: tap 1.1s ease-in-out infinite; }
.running .ring { animation: contact 1.1s ease-out infinite; }
@keyframes tap {
  0%, 35% { transform: translateY(-3px); }
  55%, 70% { transform: translateY(1.4px); }
  100% { transform: translateY(-3px); }
}
@keyframes contact {
  0%, 52% { opacity: 0; transform: scale(0.4); }
  60% { opacity: 1; transform: scale(0.6); }
  100% { opacity: 0; transform: scale(1.25); }
}
@media (prefers-reduced-motion: reduce) {
  .running .probe { animation: none; transform: translateY(1.4px); }
  .running .ring { animation: none; opacity: 1; transform: none; }
}
</style>
