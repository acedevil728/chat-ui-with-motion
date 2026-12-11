<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 = 로켓 발사 / 완료 = 체크 / 오류 = ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '발사 대기', running: '탐사 중', done: '임무 완료', error: '교신 두절' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <template v-if="state === 'idle' || state === 'running'">
      <line x1="10" y1="37" x2="30" y2="37" class="pad" />
      <g class="rocket">
        <g v-if="state === 'running'" class="flame">
          <path d="M16.6 28 Q20 37 23.4 28 Z" class="flame-out" />
          <path d="M18.3 28 Q20 33 21.7 28 Z" class="flame-in" />
        </g>
        <path d="M15 21 L11 28.5 L15 27.5 Z M25 21 L29 28.5 L25 27.5 Z" class="fin" />
        <path d="M20 4.5 C24 8.5 25 13.5 25 19.5 L25 28 L15 28 L15 19.5 C15 13.5 16 8.5 20 4.5 Z" class="body" />
        <circle cx="20" cy="15.5" r="2.6" class="window" />
      </g>
    </template>
    <template v-else>
      <circle cx="20" cy="20" r="15" class="ring" />
      <path v-if="state === 'done'" d="M13 20.5l5 5 9-10" class="mark ok" />
      <path v-else d="M14 14l12 12M26 14L14 26" class="mark fail" />
    </template>
  </svg>
</template>

<style scoped>
.pad { stroke: var(--border-strong); stroke-width: 2; stroke-linecap: round; }
.body { fill: var(--accent); }
.fin { fill: var(--accent-ink); }
.window { fill: var(--accent-soft); stroke: var(--accent-ink); stroke-width: 1; }
.flame-out { fill: var(--sp-flame); }
.flame-in { fill: var(--sp-flame-core); }
.running .rocket { animation: lift 1.8s ease-in infinite; }
.running .flame { animation: burn 0.7s ease-in-out infinite alternate; }
.ring { fill: none; stroke-width: 3; }
.done .ring { stroke: var(--ok); }
.error .ring { stroke: var(--fail); }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes lift {
  0% { transform: translateY(4px); opacity: 0; }
  20% { transform: translateY(2.5px); opacity: 1; }
  75% { transform: translateY(-4px); opacity: 1; }
  100% { transform: translateY(-9px); opacity: 0; }
}
@keyframes burn { from { opacity: 0.6; } to { opacity: 1; } }
/* 모션 줄이기: 로켓은 발사대 위에 멈추고 불꽃은 켜 둔 채로 */
@media (prefers-reduced-motion: reduce) {
  .running .rocket, .running .flame { animation: none; }
}
</style>
