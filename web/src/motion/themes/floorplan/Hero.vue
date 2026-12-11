<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 다이 윗면. 패드 링 → 전원 링(VSS·VDD) → 매크로가 하나씩 내려앉음 → 전원 메시 → 반복
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

// IO 패드 (다이 가장자리의 작은 사각형, 한 path)
const padTop = Array.from({ length: 20 }, (_, i) => 17 + i * 10)
const padSide = Array.from({ length: 8 }, (_, i) => 19 + i * 10)
const pads = [
  ...padTop.map((x) => `M${x} 7h4v4h-4zM${x} 101h4v4h-4z`),
  ...padSide.map((y) => `M11 ${y}h4v4h-4zM209 ${y}h4v4h-4z`),
].join('')

// 매크로 (코어 안, 겹치지 않음). 순서대로 내려앉는다
const macros = [
  { x: 32, y: 28, w: 46, h: 34, name: 'CPU' },
  { x: 32, y: 65, w: 46, h: 19, name: 'SRAM' },
  { x: 81, y: 28, w: 38, h: 24, name: 'SRAM' },
  { x: 122, y: 28, w: 44, h: 36, name: 'NPU' },
  { x: 169, y: 28, w: 27, h: 18, name: 'PLL' },
  { x: 81, y: 55, w: 38, h: 29, name: 'DSP' },
  { x: 122, y: 67, w: 74, h: 17, name: 'SERDES' },
]
// 전원 메시: 세로 = VDD, 가로 = VSS (매크로 이름을 가로지르지 않게 틈을 지나감)
const vStripes = [79.5, 120.5, 167.5]
const hStripes = [53.5, 64.5]
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="플로어플랜: 다이 위에 패드 링과 전원 링이 그려지고 매크로가 하나씩 자리를 잡은 뒤 전원 메시가 깔림" class="hero">
    <rect x="8" y="4" width="208" height="104" rx="3" class="die" />
    <rect x="13" y="9" width="198" height="94" pathLength="100" class="padline" />
    <path :d="pads" class="pads" />
    <rect x="21" y="17" width="182" height="78" pathLength="100" class="ring vss" />
    <rect x="25" y="21" width="174" height="70" pathLength="100" class="ring vdd" />
    <rect x="29" y="25" width="170" height="62" class="core" />
    <g v-for="(m, i) in macros" :key="i" :class="['macro', 'm' + i]">
      <rect :x="m.x" :y="m.y" :width="m.w" :height="m.h" rx="1" class="body" />
      <circle :cx="m.x + 3" :cy="m.y + 3" r="1.1" class="pin1" />
      <text :x="m.x + m.w / 2" :y="m.y + m.h / 2 + 2.5" class="name">{{ m.name }}</text>
    </g>
    <g class="mesh v">
      <line v-for="x in vStripes" :key="x" :x1="x" y1="21" :x2="x" y2="91" pathLength="100" />
    </g>
    <g class="mesh h">
      <line v-for="y in hStripes" :key="y" x1="25" :y1="y" x2="199" :y2="y" pathLength="100" />
    </g>
  </svg>
</template>

<style scoped>
/* 기본값 = 다 그려진 마지막 장면 (움직임 줄이기에서도 그대로 읽힘) */
.die { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.5; }
.padline { fill: none; stroke: var(--border); stroke-width: 1; stroke-dasharray: 100; stroke-dashoffset: 0; }
.pads { fill: var(--text-3); }
.ring { fill: none; stroke-width: 2; stroke-dasharray: 100; stroke-dashoffset: 0; }
.ring.vss { stroke: var(--text-3); }
.ring.vdd { stroke: var(--accent); }
.core { fill: var(--surface); stroke: var(--border); stroke-width: 0.6; }
.macro .body { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.1; }
.macro .pin1 { fill: var(--accent); }
.macro .name { fill: var(--accent-ink); font-size: 7px; font-weight: 600; text-anchor: middle; letter-spacing: 0.02em; paint-order: stroke; stroke: var(--accent-soft); stroke-width: 2px; stroke-linejoin: round; }
.mesh { fill: none; stroke-width: 1.3; stroke-dasharray: 100; stroke-dashoffset: 0; opacity: 0.6; }
.mesh.v { stroke: var(--accent); }
.mesh.h { stroke: var(--text-3); }

.padline { animation: padline 9s ease-in-out infinite; }
.pads { animation: pads 9s ease-out infinite; }
.ring.vss { animation: vss 9s ease-in-out infinite; }
.ring.vdd { animation: vdd 9s ease-in-out infinite; }
.mesh.v { animation: meshv 9s ease-in-out infinite; }
.mesh.h { animation: meshh 9s ease-in-out infinite; }
.m0 { animation: drop0 9s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }
.m1 { animation: drop1 9s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }
.m2 { animation: drop2 9s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }
.m3 { animation: drop3 9s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }
.m4 { animation: drop4 9s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }
.m5 { animation: drop5 9s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }
.m6 { animation: drop6 9s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }

@keyframes padline { 0% { stroke-dashoffset: 100; opacity: 1; } 12% { stroke-dashoffset: 0; } 90% { opacity: 1; } 97%, 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes pads { 0%, 6% { opacity: 0; } 14%, 90% { opacity: 1; } 97%, 100% { opacity: 0; } }
@keyframes vss { 0%, 12% { stroke-dashoffset: 100; opacity: 1; } 24% { stroke-dashoffset: 0; } 90% { opacity: 1; } 97%, 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes vdd { 0%, 16% { stroke-dashoffset: 100; opacity: 1; } 28% { stroke-dashoffset: 0; } 90% { opacity: 1; } 97%, 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes meshv { 0%, 68% { stroke-dashoffset: 100; opacity: 0.6; } 78% { stroke-dashoffset: 0; } 90% { opacity: 0.6; } 97%, 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes meshh { 0%, 74% { stroke-dashoffset: 100; opacity: 0.6; } 84% { stroke-dashoffset: 0; } 90% { opacity: 0.6; } 97%, 100% { stroke-dashoffset: 0; opacity: 0; } }
/* 매크로 i: (30 + 5i)% 에 위에서 내려와 (34 + 5i)% 에 자리 잡음 */
@keyframes drop0 { 0%, 30% { transform: translateY(-12px); opacity: 0; } 34%, 90% { transform: translateY(0); opacity: 1; } 97%, 100% { transform: translateY(0); opacity: 0; } }
@keyframes drop1 { 0%, 35% { transform: translateY(-12px); opacity: 0; } 39%, 90% { transform: translateY(0); opacity: 1; } 97%, 100% { transform: translateY(0); opacity: 0; } }
@keyframes drop2 { 0%, 40% { transform: translateY(-12px); opacity: 0; } 44%, 90% { transform: translateY(0); opacity: 1; } 97%, 100% { transform: translateY(0); opacity: 0; } }
@keyframes drop3 { 0%, 45% { transform: translateY(-12px); opacity: 0; } 49%, 90% { transform: translateY(0); opacity: 1; } 97%, 100% { transform: translateY(0); opacity: 0; } }
@keyframes drop4 { 0%, 50% { transform: translateY(-12px); opacity: 0; } 54%, 90% { transform: translateY(0); opacity: 1; } 97%, 100% { transform: translateY(0); opacity: 0; } }
@keyframes drop5 { 0%, 55% { transform: translateY(-12px); opacity: 0; } 59%, 90% { transform: translateY(0); opacity: 1; } 97%, 100% { transform: translateY(0); opacity: 0; } }
@keyframes drop6 { 0%, 60% { transform: translateY(-12px); opacity: 0; } 64%, 90% { transform: translateY(0); opacity: 1; } 97%, 100% { transform: translateY(0); opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .padline, .pads, .ring, .mesh, .macro { animation: none !important; }
}
</style>
