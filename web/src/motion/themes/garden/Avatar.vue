<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 작은 화분의 꽃. 진행 중이면 천천히 흔들린다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
const petals = [0, 72, 144, 216, 288].map((a) => {
  const r = (a - 90) * (Math.PI / 180)
  return { x: 16 + 3.6 * Math.cos(r), y: 10.5 + 3.6 * Math.sin(r) }
})
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <g class="plant">
        <path d="M16 22 V12" class="stem" />
        <path d="M16 18.5 q-5 -0.5 -5.5 -4 q4.5 0 5.5 4" class="leaf" />
        <path d="M16 16.5 q5 -0.5 5.5 -4 q-4.5 0 -5.5 4" class="leaf" />
        <circle v-for="(p, i) in petals" :key="i" :cx="p.x" :cy="p.y" r="2.9" class="petal" />
        <circle cx="16" cy="10.5" r="2" class="center" />
      </g>
      <path d="M10.5 24 h11 l-1.6 5.6 h-7.8 z" class="pot" />
      <rect x="9.6" y="21.4" width="12.8" height="2.8" rx="1" class="rim" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.stem { fill: none; stroke: var(--gd-stem); stroke-width: 1.4; stroke-linecap: round; }
.leaf { fill: var(--gd-leaf); }
.petal { fill: var(--accent); }
.center { fill: var(--gd-center); }
.pot { fill: var(--gd-pot); }
.rim { fill: var(--gd-pot-rim); }
.plant { transform-origin: 16px 22px; }
.running .plant { animation: sway 2.8s ease-in-out infinite; }
@keyframes sway { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }
@media (prefers-reduced-motion: reduce) { .running .plant { animation: none; } }
</style>
