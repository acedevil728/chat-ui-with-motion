<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
// 그림: 설계도 모눈 위 계획서(+ ~ 줄) → 점선 윤곽 블록들이 차례로 꽉 찬 블록(실제 인프라)이 됨
import { computed, useId } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const uid = useId()

// 블록 배치 (피라미드 모양 인프라). i 가 지연 순서
const blocks = [
  { x: 96, y: 72, w: 34, h: 20 },
  { x: 134, y: 72, w: 34, h: 20 },
  { x: 172, y: 72, w: 34, h: 20 },
  { x: 104, y: 48, w: 26, h: 20 },
  { x: 134, y: 48, w: 34, h: 20 },
  { x: 172, y: 48, w: 26, h: 20 },
  { x: 134, y: 24, w: 34, h: 20 },
].map((b, i) => ({ ...b, i, delay: `${i * 0.7}s` }))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="IaC 적용 테마 그림: 계획서의 점선 블록이 차례로 실제 인프라 블록이 됨" class="hero">
    <defs>
      <pattern :id="uid + '-grid'" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M8 0H0V8" class="grid-line" />
      </pattern>
    </defs>
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <rect x="5" y="5" width="214" height="102" rx="13" :fill="'url(#' + uid + '-grid)'" class="grid" />

    <!-- 계획서 -->
    <path d="M18 18h30l10 10v60H18z" class="sheet" />
    <path d="M48 18v10h10" class="fold" />
    <g class="plan">
      <text x="23" y="40" class="sym add">+</text><path d="M31 37h18" class="pline" />
      <text x="23" y="52" class="sym add">+</text><path d="M31 49h14" class="pline" />
      <text x="23" y="64" class="sym chg">~</text><path d="M31 61h20" class="pline" />
      <text x="23" y="76" class="sym add">+</text><path d="M31 73h12" class="pline" />
    </g>
    <text x="38" y="100" class="caption">계획</text>

    <!-- 화살표 -->
    <path d="M66 56h20M81 51l5 5-5 5" class="arrow" />

    <!-- 블록: 점선 윤곽(계획) 위로 꽉 찬 블록(적용)이 차례로 나타남 -->
    <g v-for="b in blocks" :key="b.i">
      <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" rx="2" class="outline" />
      <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" rx="2" :class="['solid', { early: b.i < 4 }]" :style="{ animationDelay: b.delay }" />
    </g>
    <text x="151" y="103" class="caption">인프라</text>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.grid-line { fill: none; stroke: var(--accent); stroke-width: 0.5; opacity: 0.18; }
.grid { stroke: none; }
.sheet { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.4; stroke-linejoin: round; }
.fold { fill: none; stroke: var(--border-strong); stroke-width: 1.2; stroke-linejoin: round; }
.pline { fill: none; stroke: var(--text-3); stroke-width: 2; stroke-linecap: round; }
.sym { font: 700 10px/1 ui-monospace, monospace; }
.sym.add { fill: var(--ok); }
.sym.chg { fill: var(--accent); }
.caption { fill: var(--text-2); font-size: 9px; text-anchor: middle; font-family: inherit; }
.arrow { fill: none; stroke: var(--text-3); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.outline { fill: none; stroke: var(--accent); stroke-width: 1.3; stroke-dasharray: 4 3; opacity: 0.7; }
.solid { fill: var(--accent); opacity: 0; animation: build 9s ease-in-out infinite; }
@keyframes build {
  0%, 8% { opacity: 0; }
  20%, 70% { opacity: 0.9; }
  85%, 100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .solid { animation: none; }
  .solid.early { opacity: 0.9; }
}
</style>
