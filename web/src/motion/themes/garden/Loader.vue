<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 물뿌리개가 기울어 물방울이 떨어진다
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '물 주는 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <template v-if="state === 'done'">
      <circle cx="20" cy="20" r="15" class="ring ok" />
      <path d="M13 20.5l5 5 9-10" class="mark ok" />
    </template>
    <template v-else-if="state === 'error'">
      <circle cx="20" cy="20" r="15" class="ring fail" />
      <path d="M14 14l12 12M26 14L14 26" class="mark fail" />
    </template>
    <template v-else>
      <!-- 물뿌리개: (11,17) 을 축으로 기울인다 -->
      <g class="can">
        <path d="M18 19 L30 13" class="spout" />
        <rect x="28.9" y="11.2" width="3" height="5" rx="1" transform="rotate(-27 30.4 13.7)" class="rose" />
        <path d="M6 13 q-5 2.5 0 7" class="handle" />
        <path d="M5 10 h14 v12 a2 2 0 0 1 -2 2 h-10 a2 2 0 0 1 -2 -2 z" class="body" />
        <path d="M8 10 q4 -5 8 0" class="handle" />
      </g>
      <g v-if="state === 'running'" class="drops">
        <ellipse cx="28.5" cy="27" rx="1.3" ry="1.8" class="drop d1" />
        <ellipse cx="31.5" cy="26" rx="1.3" ry="1.8" class="drop d2" />
        <ellipse cx="30" cy="28" rx="1.3" ry="1.8" class="drop d3" />
      </g>
      <path d="M22 36.5 h16" class="ground" />
    </template>
  </svg>
</template>

<style scoped>
.ring { fill: none; stroke-width: 2.4; }
.ring.ok { stroke: var(--ok); }
.ring.fail { stroke: var(--fail); }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }

.can { transform-origin: 11px 17px; }
.running .can { transform: rotate(34deg); animation: tilt 2s ease-in-out infinite; }
.body { fill: var(--gd-can); }
.handle { fill: none; stroke: var(--gd-can); stroke-width: 2; stroke-linecap: round; }
.spout { fill: none; stroke: var(--gd-can); stroke-width: 2.4; stroke-linecap: round; }
.rose { fill: var(--gd-can); }
.idle .can { opacity: 0.6; }
.ground { stroke: var(--border-strong); stroke-width: 1.6; stroke-linecap: round; }

.drop { fill: var(--accent); opacity: 0; animation: fall 1.2s ease-in infinite; }
.d2 { animation-delay: 0.4s; }
.d3 { animation-delay: 0.8s; }

@keyframes tilt { 0%, 100% { transform: rotate(28deg); } 50% { transform: rotate(40deg); } }
@keyframes fall {
  0% { transform: translateY(0); opacity: 0; }
  20% { opacity: 1; }
  100% { transform: translateY(8px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .running .can { animation: none; }
  .drop { animation: none; opacity: 1; }
  .d2 { transform: translateY(3px); }
  .d3 { transform: translateY(6px); }
}
</style>
