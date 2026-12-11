<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 도형으로 만든 카나리 새. 진행 중이면 고개를 까딱인다.
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <path d="M9 23.5H24" class="perch" />
      <path d="M8.8 18L3.8 15.2L4.6 21.2Z" class="tail" />
      <path d="M14 21.5V23.5M17 21.5V23.5" class="leg" />
      <ellipse cx="15" cy="17.5" rx="7.4" ry="5.2" class="body" />
      <path d="M10.5 16.5Q14 14.2 18 16.6Q14.5 20 10.5 16.5Z" class="wing" />
      <g class="head">
        <circle cx="20.5" cy="11.8" r="4.4" class="body" />
        <path d="M24.4 10.6L28 12L24.4 13.4Z" class="beak" />
        <circle cx="21.6" cy="10.9" r="0.95" class="eye" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.body { fill: var(--accent); }
.tail { fill: var(--accent-ink); }
.wing { fill: var(--accent-ink); opacity: 0.45; }
.beak { fill: var(--canary-beak); }
.eye { fill: var(--surface); }
.perch,
.leg { fill: none; stroke: var(--accent-ink); stroke-width: 1.2; stroke-linecap: round; }
.perch { opacity: 0.5; }
.head { transform-origin: 18px 15px; }
.running .head { animation: bob 1.4s ease-in-out infinite; }
@keyframes bob {
  0%, 60%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(14deg) translateY(0.6px); }
}
@media (prefers-reduced-motion: reduce) { .running .head { animation: none; } }
</style>
