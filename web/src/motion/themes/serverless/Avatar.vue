<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
// 서버리스: 원 안의 번개, 진행 중이면 고리가 바깥으로 퍼짐
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <circle cx="16" cy="16" r="11" class="ring" />
      <path d="M17.5 6L10 17.5h5.5L14 26l8.5-12.5H17z" class="mark" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.mark { fill: var(--accent); stroke-linejoin: round; }
.ring { fill: none; stroke: var(--accent); stroke-width: 1.6; opacity: 0; transform-origin: 16px 16px; }
.running .ring { animation: wave 1.8s ease-out infinite; }
@keyframes wave {
  0% { transform: scale(0.7); opacity: 0.9; }
  100% { transform: scale(1.3); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .running .ring { animation: none; opacity: 0.8; transform: none; }
}
</style>
