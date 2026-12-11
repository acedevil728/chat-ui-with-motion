<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
// 에이전트 루프: 큰 고리(생각·도구·관찰)를 표식이 정거장마다 쉬며 돌고, 바깥 위성 Agent 둘이 가끔 점선으로 이어짐
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const stations = [
  { name: '생각', x: 112, y: 24, lx: 112, ly: 12.5 },
  { name: '도구', x: 139.7, y: 72, lx: 148, ly: 89 },
  { name: '관찰', x: 84.3, y: 72, lx: 76, ly: 89 },
]
const sats = [
  { name: '조사 에이전트', x: 40, y: 38, link: 'M51.6 40.9L79 47.7' },
  { name: '검토 에이전트', x: 184, y: 74, link: 'M172.4 71.1L145 64.3' },
]
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img"
    aria-label="에이전트 루프 테마 그림: 생각, 도구, 관찰을 도는 고리와 가끔 이어지는 다른 에이전트 둘" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 위성 Agent 와 점선 연결 -->
    <g v-for="(s, i) in sats" :key="s.name" :class="['sat', 'sat' + i]">
      <path :d="s.link" class="link" />
      <circle :cx="s.x" :cy="s.y" r="12" class="sat-glow" />
      <circle :cx="s.x" :cy="s.y" r="8" class="sat-body" />
      <circle :cx="s.x" :cy="s.y" r="2.6" class="sat-core" />
      <text :x="s.x" :y="s.y + 22" class="sat-name">{{ s.name }}</text>
    </g>

    <!-- 고리 -->
    <circle cx="112" cy="56" r="32" class="loop" />
    <path v-for="a in [60, 180, 300]" :key="a" d="M-2.4-3.2L1.4 0L-2.4 3.2" class="chev"
      :transform="`rotate(${a} 112 56) translate(112 24)`" />
    <g v-for="(st, i) in stations" :key="st.name" class="station">
      <circle :cx="st.x" :cy="st.y" r="8" :class="['halo', 'halo' + i]" />
      <circle :cx="st.x" :cy="st.y" r="5" class="dot" />
      <text :x="st.lx" :y="st.ly" class="st-name">{{ st.name }}</text>
    </g>
    <g class="marker"><circle cx="112" cy="24" r="4.2" /></g>

    <text x="112" y="55" class="title">에이전트</text>
    <text x="112" y="65" class="sub">생각 → 도구 → 관찰</text>
  </svg>
</template>

<style scoped>
text { font-family: inherit; text-anchor: middle; }
.frame { fill: var(--surface-2); stroke: var(--border); }

.loop { fill: none; stroke: var(--accent); stroke-width: 3; stroke-opacity: 0.4; }
.chev { fill: none; stroke: var(--accent); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.dot { fill: var(--surface); stroke: var(--accent); stroke-width: 2; }
.st-name { font-size: 8px; font-weight: 600; fill: var(--text-2); }
.halo { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1; opacity: 0; transform-box: fill-box; transform-origin: center; animation: halo 7.2s ease-in-out infinite; }
.halo1 { animation-delay: 2.4s; }
.halo2 { animation-delay: 4.8s; }
.marker circle { fill: var(--accent); stroke: var(--surface); stroke-width: 1.6; }
.marker { transform-box: view-box; transform-origin: 112px 56px; animation: lap 7.2s ease-in-out infinite; }
.title { font-size: 9px; font-weight: 700; fill: var(--text); }
.sub { font-size: 5.5px; fill: var(--text-3); }

.link { fill: none; stroke: var(--info); stroke-width: 1.5; stroke-dasharray: 3 3; opacity: 0; animation: link 8s ease-in-out infinite, flow 1.2s linear infinite; }
.sat-glow { fill: none; stroke: var(--info); stroke-width: 1; stroke-dasharray: 2 2.5; opacity: 0.25; animation: glow 8s ease-in-out infinite; }
.sat1 .link, .sat1 .sat-glow { animation-delay: -4s, 0s; }
.sat-body { fill: var(--surface); stroke: var(--info); stroke-width: 1.8; }
.sat-core { fill: var(--info); }
.sat-name { font-size: 7px; font-weight: 600; fill: var(--info); }

@keyframes lap {
  0%, 18% { transform: rotate(0deg); }
  33.3%, 51.3% { transform: rotate(120deg); }
  66.6%, 84.6% { transform: rotate(240deg); }
  100% { transform: rotate(360deg); }
}
@keyframes halo { 0%, 18% { opacity: 1; transform: scale(1.1); } 26%, 100% { opacity: 0; transform: scale(0.8); } }
@keyframes link { 0%, 35% { opacity: 0; } 45%, 75% { opacity: 1; } 85%, 100% { opacity: 0; } }
@keyframes glow { 0%, 35% { opacity: 0.25; } 45%, 75% { opacity: 1; } 85%, 100% { opacity: 0.25; } }
@keyframes flow { to { stroke-dashoffset: -12; } }
@media (prefers-reduced-motion: reduce) {
  .marker, .halo, .link, .sat-glow { animation: none; }
  .halo0 { opacity: 1; }
  .link { opacity: 0.7; }
}
</style>
