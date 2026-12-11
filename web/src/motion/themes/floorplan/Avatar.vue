<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 매크로 3개가 놓인 다이. 진행 중이면 매크로 하나가 천천히 자리를 오간다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <rect x="1" y="1" width="30" height="30" rx="8" class="bg" />
      <rect x="6" y="6" width="20" height="20" rx="1.5" class="die" />
      <rect x="9" y="9" width="14" height="14" class="ring" />
      <rect x="10.5" y="10.5" width="5.5" height="11" class="blk big" />
      <rect x="17.5" y="10.5" width="4" height="4.5" class="blk" />
      <rect x="17.5" y="17" width="4" height="4.5" class="blk move" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.die { fill: var(--surface); stroke: var(--accent); stroke-width: 1.4; }
.ring { fill: none; stroke: var(--accent); stroke-width: 0.8; stroke-dasharray: 2 1.5; opacity: 0.6; }
.blk { fill: var(--accent); }
.blk.big { opacity: 0.75; }
.running .blk.move { animation: slide 2.4s ease-in-out infinite alternate; }
@keyframes slide { 0%, 15% { transform: translateX(0); } 85%, 100% { transform: translateX(3px); } }
@media (prefers-reduced-motion: reduce) { .running .blk.move { animation: none; } }
</style>
