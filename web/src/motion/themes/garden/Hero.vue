<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 꽃밭에서 꽃 여섯 송이가 차례로 자라 피고, 물뿌리개와 해가 있다
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const CYCLE = 8 // 초. 꽃 i 는 0.7초씩 늦게 자란다 (음수 지연으로 첫 장면부터 진행 중)
const heights = [30, 36, 28, 34, 31, 33]
const petalClass = ['pa', 'pb', 'pc']
const flowers = heights.map((h, i) => ({
  x: 66 + i * 27,
  h,
  cls: petalClass[i % 3],
  delay: `${(0.7 * i - CYCLE).toFixed(1)}s`,
}))
const petals = [0, 72, 144, 216, 288].map((a) => {
  const r = (a - 90) * (Math.PI / 180)
  return { x: 4.2 * Math.cos(r), y: 4.2 * Math.sin(r) }
})
const rays = [0, 45, 90, 135, 180, 225, 270, 315]
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="꽃밭에서 꽃이 차례로 자라 피는 정원 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 해 -->
    <g class="rays">
      <path v-for="a in rays" :key="a" d="M198 12 V8" :transform="`rotate(${a} 198 24)`" class="ray" />
    </g>
    <circle cx="198" cy="24" r="7.5" class="sun" />

    <!-- 꽃밭 흙 -->
    <path d="M4 86 H220 V94 a14 14 0 0 1 -14 14 H18 a14 14 0 0 1 -14 -14 Z" class="bed" />
    <path d="M14 86 q2 -5 4 0 M30 86 q2 -4 4 0 M120 86 q2 -4 4 0 M206 86 q2 -5 4 0" class="grass" />

    <!-- 꽃 여섯 송이 -->
    <g v-for="(f, i) in flowers" :key="i" :transform="`translate(${f.x} 86)`">
      <g class="stem-g" :style="{ animationDelay: f.delay }">
        <path :d="`M0 0 V${-f.h}`" class="stem" />
        <path :d="`M0 ${-f.h * 0.35} q-7 -1 -8 -6 q6 0 8 6`" class="leaf" />
        <path :d="`M0 ${-f.h * 0.6} q7 -1 8 -6 q-6 0 -8 6`" class="leaf" />
      </g>
      <g :transform="`translate(0 ${-f.h})`">
        <g class="head" :style="{ animationDelay: f.delay }">
          <circle v-for="(p, k) in petals" :key="k" :cx="p.x" :cy="p.y" r="3.8" :class="['petal', f.cls]" />
          <circle r="2.6" class="center" />
        </g>
      </g>
    </g>

    <!-- 물뿌리개: 첫 꽃 위에서 물을 준다 -->
    <g transform="translate(8.6 12) scale(1.4)">
      <g class="can">
        <path d="M18 19 L30 13" class="spout" />
        <rect x="28.9" y="11.2" width="3" height="5" rx="1" transform="rotate(-27 30.4 13.7)" class="rose" />
        <path d="M6 13 q-5 2.5 0 7" class="handle" />
        <path d="M5 10 h14 v12 a2 2 0 0 1 -2 2 h-10 a2 2 0 0 1 -2 -2 z" class="body" />
        <path d="M8 10 q4 -5 8 0" class="handle" />
      </g>
    </g>
    <ellipse cx="48.5" cy="50" rx="1.4" ry="2" class="drop d1" />
    <ellipse cx="52.5" cy="49" rx="1.4" ry="2" class="drop d2" />
    <ellipse cx="50.5" cy="51" rx="1.4" ry="2" class="drop d3" />
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.sun { fill: var(--gd-sun); }
.ray { stroke: var(--gd-sun); stroke-width: 1.8; stroke-linecap: round; }
.rays { transform-origin: 198px 24px; animation: spin 24s linear infinite; }
.bed { fill: var(--gd-bed); }
.grass { fill: none; stroke: var(--gd-leaf); stroke-width: 1.4; stroke-linecap: round; }

.stem { fill: none; stroke: var(--gd-stem); stroke-width: 1.8; stroke-linecap: round; }
.leaf { fill: var(--gd-leaf); }
.petal.pa { fill: var(--gd-petal-a); }
.petal.pb { fill: var(--gd-petal-b); }
.petal.pc { fill: var(--gd-petal-c); }
.center { fill: var(--gd-center); }
.stem-g { transform-box: fill-box; transform-origin: 50% 100%; animation: grow 8s ease-in-out infinite; }
.head { transform-box: fill-box; transform-origin: center; animation: bloom 8s ease-out infinite; }

.can { transform-origin: 11px 17px; transform: rotate(34deg); animation: tilt 3s ease-in-out infinite; }
.body, .rose { fill: var(--gd-can); }
.handle { fill: none; stroke: var(--gd-can); stroke-width: 2; stroke-linecap: round; }
.spout { fill: none; stroke: var(--gd-can); stroke-width: 2.4; stroke-linecap: round; }
.drop { fill: var(--gd-water); opacity: 0; animation: fall 1.5s ease-in infinite; }
.d2 { animation-delay: 0.5s; }
.d3 { animation-delay: 1s; }

@keyframes grow {
  0% { transform: scaleY(0.04); }
  14%, 84% { transform: scaleY(1); }
  94%, 100% { transform: scaleY(0.04); }
}
@keyframes bloom {
  0%, 12% { transform: scale(0.05); opacity: 0; }
  22%, 82% { transform: scale(1); opacity: 1; }
  90%, 100% { transform: scale(0.05); opacity: 0; }
}
@keyframes tilt { 0%, 100% { transform: rotate(28deg); } 50% { transform: rotate(40deg); } }
@keyframes fall {
  0% { transform: translateY(0); opacity: 0; }
  20% { opacity: 1; }
  100% { transform: translateY(16px); opacity: 0; }
}
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .rays, .stem-g, .head, .can { animation: none; }
  .drop { animation: none; opacity: 1; }
  .d2 { transform: translateY(6px); }
  .d3 { transform: translateY(12px); }
}
</style>
