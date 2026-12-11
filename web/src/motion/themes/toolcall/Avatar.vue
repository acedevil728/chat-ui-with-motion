<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): { } 배지. 진행 중이면 안쪽 점이 차례로 켜진다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <path d="M10.5 8.5c-2 0-2.6 1-2.6 2.6v2.6c0 1.3-.7 2.1-1.9 2.3 1.2.2 1.9 1 1.9 2.3v2.6c0 1.6.6 2.6 2.6 2.6" class="brace" />
      <path d="M21.5 8.5c2 0 2.6 1 2.6 2.6v2.6c0 1.3.7 2.1 1.9 2.3-1.2.2-1.9 1-1.9 2.3v2.6c0 1.6-.6 2.6-2.6 2.6" class="brace" />
      <circle cx="12.6" cy="16" r="1.5" class="dot d1" />
      <circle cx="16" cy="16" r="1.5" class="dot d2" />
      <circle cx="19.4" cy="16" r="1.5" class="dot d3" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.brace { fill: none; stroke: var(--accent); stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.dot { fill: var(--accent); }
.running .dot { opacity: 0.2; animation: lit 1.5s ease-in-out infinite; }
.running .d2 { animation-delay: 0.25s; }
.running .d3 { animation-delay: 0.5s; }
@keyframes lit { 0%, 100% { opacity: 0.2; } 20%, 55% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .running .dot { animation: none; opacity: 1; } }
</style>
