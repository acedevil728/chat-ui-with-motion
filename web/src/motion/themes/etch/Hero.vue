<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
// 식각 챔버 단면: 위 전극, 플라즈마 구름, 웨이퍼(마스크 패턴). 이온이 떨어지고 트렌치가 깊어지기를 반복.
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const WL = 48
const WR = 176
const OW = 8
const openings = [62, 82, 102, 122, 142, 162].map((cx, i) => ({ l: cx - OW / 2, d: i * 0.35 }))
// 마스크 조각: 구멍 사이
const maskSegs = [WL, ...openings.flatMap((o) => [o.l, o.l + OW]), WR].reduce<{ x: number; w: number }[]>((acc, x, i, a) => {
  if (i % 2 === 0) acc.push({ x, w: a[i + 1] - x })
  return acc
}, [])
// 이온 12개: 구멍마다 2개
const ions = openings.flatMap((o, i) => [
  { x: o.l + 2.5, d: i * 0.27 },
  { x: o.l + 5.5, d: i * 0.27 + 0.8 },
])
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="식각 챔버: 플라즈마 이온이 마스크 구멍으로 떨어져 막에 트렌치를 판다" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <!-- 챔버 벽, 위 전극 -->
    <path d="M26 98V18Q26 12 32 12H192Q198 12 198 18V98" class="wall" />
    <rect x="44" y="16" width="136" height="6" rx="2" class="electrode" />
    <!-- 플라즈마 구름 -->
    <g class="plasma">
      <ellipse cx="112" cy="38" rx="60" ry="10" />
      <ellipse cx="80" cy="40" rx="26" ry="8" />
      <ellipse cx="146" cy="40" rx="28" ry="8" />
    </g>
    <!-- 이온 -->
    <circle v-for="(p, i) in ions" :key="'i' + i" :cx="p.x" cy="48" r="1.5" class="ion" :style="{ animationDelay: p.d + 's' }" />
    <!-- 웨이퍼: 받침 / 기판 / 막 / 마스크 -->
    <rect x="40" y="88" width="144" height="7" rx="2" class="chuck" />
    <rect :x="WL" y="82" :width="WR - WL" height="6" class="sub" />
    <rect :x="WL" y="68" :width="WR - WL" height="14" class="film" />
    <rect v-for="(o, i) in openings" :key="'p' + i" :x="o.l" y="68" :width="OW" height="14" class="pit" :style="{ animationDelay: o.d + 's' }" />
    <rect v-for="(m, i) in maskSegs" :key="'m' + i" :x="m.x" y="64" :width="m.w" height="4" class="mask" />
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.wall { fill: none; stroke: var(--border-strong); stroke-width: 2; }
.electrode { fill: var(--text-3); }
.plasma ellipse { fill: var(--etch-plasma-glow); }
.plasma { opacity: 0.6; animation: glow 4s ease-in-out infinite; }
.ion { fill: var(--etch-plasma); opacity: 0; animation: fall 1.6s linear infinite; }
.chuck { fill: var(--text-3); }
.sub { fill: var(--text-3); opacity: 0.75; }
.film { fill: var(--border-strong); }
.mask { fill: var(--text-2); }
.pit { fill: var(--surface-2); transform-box: fill-box; transform-origin: 50% 0; transform: scaleY(0.05); animation: deepen 4.8s ease-in-out infinite; }
@keyframes glow { 50% { opacity: 1; } }
@keyframes fall {
  0% { transform: translateY(0); opacity: 0; }
  20% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translateY(20px); opacity: 0; }
}
@keyframes deepen {
  0% { transform: scaleY(0.05); }
  70% { transform: scaleY(1); }
  90% { transform: scaleY(1); }
  100% { transform: scaleY(0.05); }
}
@media (prefers-reduced-motion: reduce) {
  .plasma, .ion, .pit { animation: none; }
  .plasma { opacity: 0.7; }
  .ion { opacity: 0.9; transform: translateY(8px); }
  .pit { transform: scaleY(0.7); }
}
</style>
