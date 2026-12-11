<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 장애 상황판. 왼쪽 위 경광등이 돌고, 경보 → 분류 → 원인 → 조치 → 회고 카드가
// 차례로 채워진 뒤 초록 "해결" 도장이 찍힌다. 10초 반복, 번쩍임 없음.
import { computed, useId } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const uid = useId()
const cards = ['경보', '분류', '원인', '조치', '회고'].map((t, i) => ({ t, i, x: 14 + i * 40 }))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="장애 대응 상황판: 경보부터 회고까지 카드가 채워지고 해결 도장이 찍히는 그림" class="hero">
    <defs>
      <clipPath :id="uid + '-f'"><rect x="4" y="4" width="216" height="104" rx="14" /></clipPath>
    </defs>
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 경광등 빛줄기 (판 안에서만) -->
    <g :clip-path="'url(#' + uid + '-f)'">
      <g transform="translate(26 25)">
        <path d="M0 0L44-17A47 47 0 0 1 44 17Z" class="cone" />
        <circle r="13" class="halo" />
      </g>
    </g>

    <text x="48" y="23" class="title">장애 대응 상황판</text>

    <!-- 타임라인 -->
    <line x1="32" y1="92" x2="192" y2="92" class="rail" />
    <line x1="32" y1="92" x2="192" y2="92" class="lit" />
    <g v-for="c in cards" :key="'s' + c.i">
      <rect :x="c.x" y="44" width="36" height="36" rx="5" class="slot" />
      <circle :cx="c.x + 18" cy="92" r="2.6" class="tick" />
    </g>
    <g v-for="c in cards" :key="c.t" :class="['card', 'c' + c.i, { alarm: c.i === 0 }]">
      <rect :x="c.x" y="44" width="36" height="36" rx="5" class="paper" />
      <path :d="`M${c.x} 52V49a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v3Z`" class="stripe" />
      <text :x="c.x + 18" y="65" class="ct">{{ c.t }}</text>
      <path :d="`M${c.x + 14} 72.5l2.6 2.6 5-5`" class="ck" />
      <circle :cx="c.x + 18" cy="92" r="2.6" class="tick-on" />
    </g>

    <!-- 해결 도장 -->
    <g transform="translate(186 24) rotate(-10)">
      <g class="stamp">
        <rect x="-21" y="-10" width="42" height="20" rx="4" class="stamp-r" />
        <text y="4" class="stamp-t">✓ 해결</text>
      </g>
    </g>

    <!-- 경광등 몸체 -->
    <g transform="translate(26 25)">
      <rect x="-9" y="8" width="18" height="5" rx="1.5" class="base" />
      <path d="M-7 8V0A7 7 0 0 1 7 0V8Z" class="dome" />
      <path d="M-3.5 1a3.5 3.5 0 0 1 3.5-3.5" class="shine" />
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.title { font-size: 9px; font-weight: 700; fill: var(--text-2); }
.cone { fill: var(--incident-beacon-glow); opacity: 0.22; transform-origin: 0 0; animation: sweep 3.2s linear infinite; }
.halo { fill: var(--incident-beacon-glow); opacity: 0.25; animation: glow 4s ease-in-out infinite; }
.base { fill: var(--text-3); }
.dome { fill: var(--incident-beacon); }
.shine { fill: none; stroke: var(--surface); stroke-width: 1.4; stroke-linecap: round; opacity: 0.7; }

.rail { stroke: var(--border-strong); stroke-width: 2; }
.lit { stroke: var(--accent); stroke-width: 2.6; stroke-dasharray: 160; stroke-dashoffset: 0; animation: lit 10s linear infinite; }
.slot { fill: none; stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 3 2.5; }
.tick { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.tick-on { fill: var(--accent); }
.paper { fill: var(--surface); stroke: var(--accent); stroke-width: 1.2; }
.stripe { fill: var(--accent-soft); }
.ct { font-size: 8.5px; font-weight: 700; fill: var(--text); text-anchor: middle; }
.ck { fill: none; stroke: var(--ok); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.alarm .paper { stroke: var(--incident-beacon); }
.alarm .stripe { fill: var(--incident-beacon-soft); }
.alarm .tick-on { fill: var(--incident-beacon); }

.card { animation: 10s ease-out infinite; }
.c0 { animation-name: c0; }
.c1 { animation-name: c1; }
.c2 { animation-name: c2; }
.c3 { animation-name: c3; }
.c4 { animation-name: c4; }

.stamp { transform-box: fill-box; transform-origin: center; animation: stamp 10s ease-out infinite; }
.stamp-r { fill: none; stroke: var(--ok); stroke-width: 2; }
.stamp-t { font-size: 10px; font-weight: 800; fill: var(--ok); text-anchor: middle; }

@keyframes sweep { to { transform: rotate(360deg); } }
@keyframes glow { 50% { opacity: 0.42; } }
@keyframes lit {
  0% { stroke-dashoffset: 160; opacity: 1; }
  54%, 90% { stroke-dashoffset: 0; opacity: 1; }
  96% { stroke-dashoffset: 0; opacity: 0; }
  97%, 100% { stroke-dashoffset: 160; opacity: 0; }
}
@keyframes c0 { 0% { opacity: 0; transform: translateY(4px); } 6%, 90% { opacity: 1; transform: none; } 96%, 100% { opacity: 0; } }
@keyframes c1 { 0%, 12% { opacity: 0; transform: translateY(4px); } 18%, 90% { opacity: 1; transform: none; } 96%, 100% { opacity: 0; } }
@keyframes c2 { 0%, 24% { opacity: 0; transform: translateY(4px); } 30%, 90% { opacity: 1; transform: none; } 96%, 100% { opacity: 0; } }
@keyframes c3 { 0%, 36% { opacity: 0; transform: translateY(4px); } 42%, 90% { opacity: 1; transform: none; } 96%, 100% { opacity: 0; } }
@keyframes c4 { 0%, 48% { opacity: 0; transform: translateY(4px); } 54%, 90% { opacity: 1; transform: none; } 96%, 100% { opacity: 0; } }
@keyframes stamp {
  0%, 60% { opacity: 0; transform: scale(1.5); }
  66%, 90% { opacity: 1; transform: scale(1); }
  96%, 100% { opacity: 0; transform: scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .cone, .halo, .lit, .card, .stamp { animation: none; }
}
</style>
