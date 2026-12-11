<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 다이 레이아웃 — 셀 8개와 IP 매크로 사이에 배선이 천천히 그려지고(9초 주기),
// 아래에는 클럭 파형이 흐른다
import { computed, useId } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const uid = useId()

const CW = 12
const CH = 9
const cells = [
  [30, 22], [60, 32], [92, 22], [124, 32],
  [40, 62], [72, 52], [104, 62], [136, 52],
] as const
const pads = [30, 56, 82, 108, 134, 160, 186]

// 배선 순서: IO → 위 행 → 매크로 → 아래 행 (가로 = 메탈1, 세로 = 메탈2, 꺾임 = 비아)
const routes: { h: string; v?: string; via?: [number, number] }[] = [
  { h: 'M14 22H24' },
  { h: 'M36 22H60', v: 'M60 22V27.5', via: [60, 22] },
  { h: 'M66 32H92', v: 'M92 32V26.5', via: [92, 32] },
  { h: 'M98 22H124', v: 'M124 22V27.5', via: [124, 22] },
  { h: 'M130 32H160' },
  { h: 'M160 52H142' },
  { h: 'M130 52H104', v: 'M104 52V57.5', via: [104, 52] },
  { h: 'M98 62H72', v: 'M72 62V56.5', via: [72, 62] },
  { h: 'M66 52H40', v: 'M40 52V57.5', via: [40, 52] },
]
const STEP = 0.8 // 배선 하나당 시작 간격(초)

// 클럭: 주기 16 사각파를 한 주기씩 왼쪽으로 옮긴다
const clock = 'M14 98' + 'h8V88h8V98'.repeat(15)
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="P&R 레이아웃 테마 그림: 칩 다이 위에 셀 사이 배선이 이어지고 클럭 파형이 흐름" class="hero">
    <defs>
      <pattern :id="uid + '-hatch'" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="3.5" class="hatch-line" />
      </pattern>
      <clipPath :id="uid + '-clk'"><rect x="15" y="85" width="194" height="16" rx="2" /></clipPath>
    </defs>
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 다이 -->
    <g class="pads">
      <rect v-for="p in pads" :key="p" :x="p - 3" y="9" width="6" height="3" />
    </g>
    <rect x="14" y="12" width="196" height="66" rx="4" class="die" />
    <rect x="18" y="15" width="138" height="24" class="row" />
    <rect x="18" y="45" width="138" height="24" class="row alt" />
    <line x1="18" x2="156" y1="15" y2="15" class="rail" />
    <line x1="18" x2="156" y1="39" y2="39" class="rail" />
    <line x1="18" x2="156" y1="45" y2="45" class="rail" />
    <line x1="18" x2="156" y1="69" y2="69" class="rail" />

    <g class="cells">
      <g v-for="([x, y], i) in cells" :key="i">
        <rect :x="x - CW / 2" :y="y - CH / 2" :width="CW" :height="CH" rx="1" class="cell" />
        <rect :x="x - CW / 2 + 1.5" :y="y - CH / 2 + 1.5" width="2" height="2" class="pin" />
      </g>
      <rect x="160" y="22" width="40" height="40" rx="2" class="macro" />
      <rect x="160" y="22" width="40" height="40" rx="2" class="hatch" :fill="'url(#' + uid + '-hatch)'" />
      <text x="180" y="45" class="ip">IP</text>
    </g>

    <g class="routes">
      <g v-for="(r, i) in routes" :key="i">
        <path :d="r.h" pathLength="1" class="wire m1" :style="{ animationDelay: i * STEP + 's' }" />
        <path v-if="r.v" :d="r.v" pathLength="1" class="wire m2" :style="{ animationDelay: i * STEP + 0.45 + 's' }" />
        <rect v-if="r.via" :x="r.via[0] - 1.4" :y="r.via[1] - 1.4" width="2.8" height="2.8" class="via" :style="{ animationDelay: i * STEP + 0.45 + 's' }" />
      </g>
    </g>

    <!-- 클럭 파형 띠 -->
    <rect x="14" y="84" width="196" height="18" rx="3" class="strip" />
    <g :clip-path="'url(#' + uid + '-clk)'">
      <path :d="clock" class="clk" />
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.pads rect { fill: var(--border-strong); }
.die { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.4; }
.row { fill: var(--surface-2); }
.row.alt { fill: var(--surface-3); opacity: 0.6; }
.rail { stroke: var(--border); stroke-width: 0.8; }
.cell { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.2; }
.pin { fill: var(--accent); }
.macro { fill: var(--surface-2); stroke: var(--info); stroke-width: 1.4; }
.hatch-line { stroke: var(--text-3); stroke-width: 0.8; }
.hatch { opacity: 0.55; }
.ip { font-family: inherit; font-size: 9px; font-weight: 700; fill: var(--text-2); text-anchor: middle; }

.wire { fill: none; stroke-width: 1.5; stroke-dasharray: 1; stroke-dashoffset: 1; animation: route 9s ease-in-out infinite both; }
.wire.m1 { stroke: var(--accent); }
.wire.m2 { stroke: var(--info); }
.via { fill: var(--text); opacity: 0; animation: via 9s ease-in-out infinite both; }

.strip { fill: var(--surface-2); stroke: var(--border); stroke-width: 0.8; }
.clk { fill: none; stroke: var(--accent); stroke-width: 1.6; animation: scroll 2.4s linear infinite; }

@keyframes route {
  0% { stroke-dashoffset: 1; opacity: 1; }
  9% { stroke-dashoffset: 0; opacity: 1; }
  80% { stroke-dashoffset: 0; opacity: 1; }
  92% { stroke-dashoffset: 0; opacity: 0; }
  100% { stroke-dashoffset: 1; opacity: 0; }
}
@keyframes via {
  0%, 5% { opacity: 0; }
  9%, 80% { opacity: 0.85; }
  92%, 100% { opacity: 0; }
}
@keyframes scroll { to { transform: translateX(-16px); } }
@media (prefers-reduced-motion: reduce) {
  .wire { animation: none; stroke-dashoffset: 0; }
  .via { animation: none; opacity: 0.85; }
  .clk { animation: none; }
}
</style>
