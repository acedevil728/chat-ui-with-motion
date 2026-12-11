<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
// 작은 서버 상자 3개. 진행 중이면 세 번째 상자가 천천히 늘었다 줄어듦
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <g class="srv">
        <rect x="6.5" y="10" width="5.5" height="12" rx="1.2" />
        <line x1="8" y1="13" x2="10.5" y2="13" />
      </g>
      <g class="srv">
        <rect x="13.25" y="10" width="5.5" height="12" rx="1.2" />
        <line x1="14.75" y1="13" x2="17.25" y2="13" />
      </g>
      <g class="srv third">
        <rect x="20" y="10" width="5.5" height="12" rx="1.2" />
        <line x1="21.5" y1="13" x2="24" y2="13" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.srv rect { fill: var(--accent); }
.srv line { stroke: var(--accent-soft); stroke-width: 1.4; stroke-linecap: round; }
.third { transform-box: fill-box; transform-origin: 50% 100%; }
.running .third { animation: scale 2.6s ease-in-out infinite; }
@keyframes scale { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.2; transform: scale(0.5); } }
@media (prefers-reduced-motion: reduce) { .running .third { animation: none; } }
</style>
