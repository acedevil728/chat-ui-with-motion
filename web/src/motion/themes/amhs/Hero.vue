<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): Fab 베이 — 천장 레일을 따라 OHT 가 천천히 오가며 가운데 장비에 FOUP 을 내려놓는다
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const tools = [52, 112, 172]
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="Fab 베이: 천장 레일의 OHT 가 장비로 FOUP 을 나르는 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <!-- 천장 레일 -->
    <line v-for="x in [34, 112, 190]" :key="'h' + x" :x1="x" y1="5" :x2="x" y2="12" class="hanger" />
    <rect x="10" y="12" width="204" height="4" rx="2" class="rail" />
    <!-- 바닥 + 장비 3대 -->
    <line x1="10" y1="96" x2="214" y2="96" class="floor" />
    <g v-for="(x, i) in tools" :key="'t' + x" :transform="`translate(${x} 0)`" class="tool">
      <rect x="6" y="52" width="13" height="18" rx="1.5" class="cab" />
      <rect x="-20" y="70" width="40" height="26" rx="2" class="cab" />
      <rect x="-10" y="68" width="20" height="2.5" rx="1" class="port" />
      <rect x="-14" y="76" width="22" height="3" rx="1" class="slot" />
      <rect x="-14" y="82" width="14" height="3" rx="1" class="slot" />
      <circle cx="12.5" cy="58" r="2.2" :class="['lamp', ['l-ok', 'l-run', 'l-ok'][i]]" />
    </g>
    <!-- OHT 차량 (기준 위치 = 첫 장비) -->
    <g class="veh">
      <rect x="48" y="16" width="8" height="2.5" class="trolley" />
      <rect x="51.25" y="26" width="1.5" height="3" class="belt" />
      <rect x="42" y="18" width="20" height="9" rx="2.5" class="body" />
      <rect x="46" y="20.5" width="12" height="3" rx="1" class="win" />
      <g class="foup-g">
        <rect x="48" y="27.4" width="8" height="1.8" rx="0.6" class="flange" />
        <rect x="45" y="29" width="14" height="12" rx="2" class="foup" />
        <rect x="47.5" y="31.5" width="9" height="7" rx="1" class="door" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.hanger { stroke: var(--border-strong); stroke-width: 1.5; }
.rail { fill: var(--border-strong); }
.floor { stroke: var(--border-strong); stroke-width: 1.5; stroke-dasharray: 4 3; }
.cab { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1.2; }
.port { fill: var(--text-3); }
.slot { fill: var(--border); }
.lamp.l-ok { fill: var(--ok); }
.lamp.l-run { fill: var(--accent); }
.trolley { fill: var(--text-2); }
.belt { fill: var(--text-2); transform-box: fill-box; transform-origin: top center; }
.body { fill: var(--accent); }
.win { fill: var(--accent-soft); }
.flange { fill: var(--accent-ink); }
.foup { fill: var(--surface); stroke: var(--accent-ink); stroke-width: 1.5; }
.door { fill: none; stroke: var(--accent); stroke-width: 1; }

.veh { animation: travel 10s ease-in-out infinite; }
.belt { animation: belt 10s ease-in-out infinite; }
.foup-g { animation: lower 10s ease-in-out infinite; }

/* 첫 장비(52) → 가운데(112)에서 FOUP 내림·올림 → 셋째(172) → 처음으로 */
@keyframes travel {
  0%, 10% { transform: translateX(0); }
  28%, 60% { transform: translateX(60px); }
  78%, 86% { transform: translateX(120px); }
  100% { transform: translateX(0); }
}
@keyframes lower {
  0%, 32% { transform: translateY(0); }
  42%, 48% { transform: translateY(27px); }
  56%, 100% { transform: translateY(0); }
}
@keyframes belt {
  0%, 32% { transform: scaleY(1); }
  42%, 48% { transform: scaleY(10); }
  56%, 100% { transform: scaleY(1); }
}
@media (prefers-reduced-motion: reduce) {
  .veh, .belt, .foup-g { animation: none; }
  .veh { transform: translateX(60px); }
  .foup-g { transform: translateY(27px); }
  .belt { transform: scaleY(10); }
}
</style>
