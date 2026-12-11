<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
// 그림: 설계도 모눈 위의 블록 하나. 진행 중이면 블록 윤곽 점선이 흐름
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <rect x="1" y="1" width="30" height="30" rx="7" class="bg" />
      <path d="M8 2v28M16 2v28M24 2v28M2 8h28M2 16h28M2 24h28" class="grid" />
      <rect x="10" y="10" width="12" height="12" rx="1.5" class="fill" />
      <rect x="10" y="10" width="12" height="12" rx="1.5" class="edge" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.grid { fill: none; stroke: var(--accent); stroke-width: 0.6; opacity: 0.3; }
.fill { fill: var(--accent); transition: opacity 0.3s ease; }
.edge { fill: none; stroke: var(--accent); stroke-width: 1.8; stroke-dasharray: 3 2; opacity: 0; }
.running .fill { opacity: 0.3; }
.running .edge { opacity: 1; animation: march 1s linear infinite; }
@keyframes march { to { stroke-dashoffset: -10; } }
@media (prefers-reduced-motion: reduce) { .running .edge { animation: none; } .fill { transition: none; } }
</style>
