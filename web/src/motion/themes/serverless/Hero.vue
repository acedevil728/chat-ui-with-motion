<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
// 서버리스: 왼쪽 이벤트 원천에서 점이 선을 따라 함수 상자 5개로 퍼지고, 점이 닿은 상자가 잠깐 켜졌다 꺼짐
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const SX = 46 // 이벤트 원천 오른쪽 끝
const SY = 56
const BX = 162 // 함수 상자 왼쪽 끝
const fns = [14, 35, 56, 77, 98].map((y, i) => ({
  y,
  delay: `${i * 0.9}s`,
  dx: `${SX - BX}px`,
  dy: `${SY - y}px`,
}))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="이벤트가 함수 다섯 개를 차례로 깨우는 서버리스 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <!-- 이벤트 원천 -->
    <circle cx="30" cy="56" r="16" class="source" />
    <path d="M32 44l-9 13h6l-2 11 10-14h-6z" class="bolt" />
    <text x="30" y="86" class="cap">이벤트</text>
    <!-- 선 · 점 · 함수 상자 -->
    <g v-for="f in fns" :key="f.y">
      <line :x1="SX" :y1="SY" :x2="BX" :y2="f.y" class="wire" />
      <rect :x="BX" :y="f.y - 8" width="44" height="16" rx="4" class="fn" />
      <rect :x="BX" :y="f.y - 8" width="44" height="16" rx="4" class="glow" :style="{ animationDelay: f.delay }" />
      <text :x="BX + 8" :y="f.y + 3.5" class="glyph">ƒ</text>
      <text :x="BX + 28" :y="f.y + 3" class="name">함수</text>
      <circle :cx="BX" :cy="f.y" r="2.6" class="dot" :style="{ animationDelay: f.delay, '--dx': f.dx, '--dy': f.dy }" />
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.source { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 2; }
.bolt { fill: var(--accent); }
.cap { fill: var(--text-2); font-size: 9px; text-anchor: middle; }
.wire { stroke: var(--border-strong); stroke-width: 1.2; stroke-dasharray: 3 3; }
.fn { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.glow { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.6; opacity: 0; animation: wake 4.5s ease-in-out infinite; }
.glyph { fill: var(--accent-ink); font-size: 10px; font-style: italic; font-family: Georgia, serif; }
.name { fill: var(--text-2); font-size: 7.5px; text-anchor: middle; }
.dot { fill: var(--accent); opacity: 0; animation: fly 4.5s linear infinite; }
@keyframes fly {
  0% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
  4% { opacity: 1; }
  28% { transform: translate(0, 0); opacity: 1; }
  32%, 100% { transform: translate(0, 0); opacity: 0; }
}
@keyframes wake {
  0%, 26% { opacity: 0; }
  34% { opacity: 1; }
  50% { opacity: 1; }
  64%, 100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .dot { animation: none; opacity: 0; }
  .glow { animation: none; opacity: 0; }
}
</style>
