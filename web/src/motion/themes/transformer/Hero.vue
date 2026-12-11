<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 토큰 줄 → 층 3개(잔차 스트림 옆) → 출력 토큰. 신호가 올라가며 층마다 어텐션 호가 그려진다
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const STEP = 1.12 // 층 사이 시간 간격(초)
const layers = [66, 46, 26].map((by, i) => {
  const y = by + 12
  return {
    i,
    by,
    mid: by + 7.5,
    delay: i * STEP,
    arcs: [
      `M88 ${y} Q104 ${y - 16} 120 ${y}`,
      `M104 ${y} Q120 ${y - 16} 136 ${y}`,
      `M88 ${y} Q112 ${y - 20} 136 ${y}`,
    ],
  }
})
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="트랜스포머 층 테마 그림: 토큰에서 올라간 신호가 층을 지나 출력 토큰이 된다" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 잔차 스트림 -->
    <path d="M72 93 H50 V12 H104" class="rail" />

    <!-- 층 -->
    <g v-for="l in layers" :key="l.i" :class="['layer', 'l' + l.i]">
      <path :d="`M50 ${l.mid} H60`" class="tap" />
      <rect x="60" :y="l.by" width="116" height="15" rx="3" class="body" />
      <rect x="60" :y="l.by" width="116" height="15" rx="3" class="on" :style="{ animationDelay: l.delay + 's' }" />
      <circle v-for="k in 3" :key="k" :cx="61 + k * 5" :cy="l.mid" r="1.6" class="head" />
      <path
        v-for="(d, k) in l.arcs"
        :key="'a' + k"
        :d="d"
        pathLength="100"
        class="arc"
        :style="{ animationDelay: l.delay + k * 0.12 + 's' }"
      />
      <rect x="148" :y="l.by + 3" width="22" height="9" rx="2" class="ffn" />
      <text x="159" :y="l.mid" class="ffn-txt">FFN</text>
    </g>

    <!-- 토큰 줄 (임베딩) -->
    <rect v-for="k in 5" :key="'t' + k" :x="52 + k * 20" y="88" width="14" height="10" rx="3" class="tok" />
    <text x="172" y="93" class="cap">임베딩</text>

    <!-- 출력 토큰 -->
    <rect x="104" y="5" width="16" height="13" rx="3" class="out-slot" />
    <g class="out">
      <rect x="104" y="5" width="16" height="13" rx="3" class="out-tok" />
      <path d="M108 11.5 H116" class="out-line" />
    </g>
    <text x="126" y="12" class="cap">출력</text>

    <!-- 신호 -->
    <circle cx="50" cy="93" r="3" class="sig" />
  </svg>
</template>

<style scoped>
text { dominant-baseline: central; }
.frame { fill: var(--surface-2); stroke: var(--border); }
.rail { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linejoin: round; opacity: 0.45; }
.tap { stroke: var(--accent); stroke-width: 1.4; opacity: 0.6; }
.body { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.on { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.6; opacity: 0; animation: on 6s linear infinite; }
.head { fill: var(--accent); }
.arc { fill: none; stroke: var(--accent); stroke-width: 1.4; stroke-linecap: round; stroke-dasharray: 100; stroke-dashoffset: 100; opacity: 0; animation: draw 6s linear infinite; }
.ffn { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 0.8; }
.ffn-txt { font-size: 6px; fill: var(--text-2); text-anchor: middle; font-family: ui-monospace, monospace; }
.tok { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.2; }
.cap { font-size: 8px; fill: var(--text-3); }
.out-slot { fill: none; stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 2 2; }
.out { animation: appear 6s ease-out infinite; opacity: 0; }
.out-tok { fill: var(--accent); }
.out-line { stroke: var(--surface); stroke-width: 1.6; stroke-linecap: round; }
.sig { fill: var(--accent); stroke: var(--surface); stroke-width: 1.2; animation: rise 6s linear infinite; }

@keyframes on {
  0%, 9% { opacity: 0; }
  13%, 27% { opacity: 1; }
  32%, 100% { opacity: 0; }
}
@keyframes draw {
  0%, 10% { stroke-dashoffset: 100; opacity: 0; }
  12% { stroke-dashoffset: 100; opacity: 1; }
  22% { stroke-dashoffset: 0; opacity: 1; }
  27% { stroke-dashoffset: 0; opacity: 1; }
  31%, 100% { stroke-dashoffset: 0; opacity: 0; }
}
@keyframes appear {
  0%, 74% { opacity: 0; transform: translateY(4px); }
  80%, 95% { opacity: 1; transform: translateY(0); }
  100% { opacity: 0; transform: translateY(0); }
}
@keyframes rise {
  0% { transform: translateY(0); opacity: 0; }
  3% { opacity: 1; }
  75% { transform: translateY(-81px); opacity: 1; }
  80%, 100% { transform: translateY(-81px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .on, .arc, .out, .sig { animation: none; }
  .l1 .on { opacity: 1; }
  .l1 .arc { stroke-dashoffset: 0; opacity: 1; }
  .out { opacity: 1; transform: none; }
  .sig { transform: translateY(-39.5px); }
}
</style>
