<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
// 식각 챔버 돔 + 안쪽 플라즈마 빛 (진행 중이면 천천히 숨쉬듯 밝아짐)
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <ellipse cx="16" cy="16.5" rx="6" ry="3" class="glow" />
      <path d="M6.5 21.5A9.5 9.5 0 0 1 25.5 21.5" class="dome" />
      <rect x="9" y="20.2" width="14" height="2.2" class="wafer" />
      <rect x="6" y="22.4" width="20" height="2.4" rx="0.8" class="chuck" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.dome { fill: none; stroke: var(--accent); stroke-width: 1.8; stroke-linecap: round; }
.wafer { fill: var(--text-2); }
.chuck { fill: var(--accent); }
.glow { fill: var(--etch-plasma); opacity: 0.35; }
.running .glow { animation: glow 2.4s ease-in-out infinite; }
@keyframes glow { 50% { opacity: 0.9; } }
@media (prefers-reduced-motion: reduce) { .running .glow { animation: none; opacity: 0.75; } }
</style>
