<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 호출 종. 진행 중에는 천천히 살짝 흔들린다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <g class="bell">
        <circle cx="16" cy="7.8" r="1.5" class="body" />
        <path d="M9 21.5Q10.6 20 10.6 15.6V14.4A5.4 5.4 0 0 1 21.4 14.4V15.6Q21.4 20 23 21.5Z" class="body" />
        <circle cx="16" cy="23.4" r="2" class="body" />
        <path d="M13 14.6a3 3 0 0 1 2.4-2.8" class="shine" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.body { fill: var(--accent); }
.shine { fill: none; stroke: var(--accent-soft); stroke-width: 1.3; stroke-linecap: round; }
.bell { transform-origin: 16px 8px; }
.running .bell { animation: sway 2.4s ease-in-out infinite; }
@keyframes sway { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg); } }
@media (prefers-reduced-motion: reduce) { .running .bell { animation: none; } }
</style>
