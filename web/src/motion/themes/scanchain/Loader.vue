<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 플립플롭 3개를 비트가 한 칸씩 시프트해 지나감. 완료 ✓ / 오류 ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '스캔 시프트 중', done: '완료', error: '오류' })[props.state])
const FFS = [5, 16, 27]
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <g class="chain">
      <line x1="1" y1="20" x2="39" y2="20" class="wire" />
      <g v-for="x in FFS" :key="x">
        <rect :x="x" y="14.5" width="8" height="11" rx="1.2" class="ff" />
        <path :d="`M${x + 2.3} 25.5L${x + 4} 23.4L${x + 5.7} 25.5`" class="clk" />
      </g>
    </g>
    <template v-if="state === 'running' || state === 'idle'">
      <rect x="7" y="18" width="4" height="4" rx="0.8" class="bit one" />
      <rect v-if="state === 'running'" x="7" y="18" width="4" height="4" rx="0.8" class="bit zero" />
    </template>
    <path v-if="state === 'done'" d="M10.5 20.5l6 6 13-13.5" class="mark ok" />
    <path v-else-if="state === 'error'" d="M12.5 12.5l15 15M27.5 12.5l-15 15" class="mark fail" />
  </svg>
</template>

<style scoped>
.wire { stroke: var(--border-strong); stroke-width: 1.6; }
.ff { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.6; }
.clk { fill: none; stroke: var(--text-3); stroke-width: 1; stroke-linejoin: round; }
.running .ff { stroke: var(--accent); }
.done .chain, .error .chain { opacity: 0.3; }
.bit { stroke-width: 1.2; stroke: var(--accent); }
.bit.one { fill: var(--accent); }
.bit.zero { fill: var(--surface); }
.running .bit { animation: shift 2.4s ease-in-out infinite; }
.running .bit.zero { animation-delay: -1.2s; }
.mark { fill: none; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
/* 클록마다 한 칸씩: FF1 → FF2 → FF3 → 밖으로 */
@keyframes shift {
  0% { transform: translateX(-6px); opacity: 0; }
  10% { transform: translateX(0); opacity: 1; }
  25% { transform: translateX(0); }
  35% { transform: translateX(11px); }
  50% { transform: translateX(11px); }
  60% { transform: translateX(22px); }
  75% { transform: translateX(22px); opacity: 1; }
  90% { transform: translateX(30px); opacity: 0; }
  100% { transform: translateX(30px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .running .bit { animation: none; opacity: 1; }
  .running .bit.one { transform: translateX(11px); }
  .running .bit.zero { transform: translateX(0); }
}
</style>
