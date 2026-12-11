<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
// 작은 구름 + 2칸 서버 랙. 진행 중이면 랙 LED 가 천천히 깜박임 (1.2초 주기)
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <path class="cloud" d="M10.5 13 H21.5 A3.5 3.5 0 0 0 22 6.1 A5 5 0 0 0 12.6 5.4 A4 4 0 0 0 10.5 13 Z" />
      <rect x="9" y="15.5" width="14" height="6" rx="1.2" class="unit" />
      <rect x="9" y="22.5" width="14" height="6" rx="1.2" class="unit" />
      <line x1="15" y1="18.5" x2="20.5" y2="18.5" class="slot" />
      <line x1="15" y1="25.5" x2="20.5" y2="25.5" class="slot" />
      <circle cx="12" cy="18.5" r="1.3" class="led l1" />
      <circle cx="12" cy="25.5" r="1.3" class="led l2" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.cloud { fill: var(--surface); stroke: var(--accent); stroke-width: 1.4; stroke-linejoin: round; }
.unit { fill: var(--accent); }
.slot { stroke: var(--accent-soft); stroke-width: 1.2; stroke-linecap: round; }
.led { fill: var(--accent-soft); }
.running .led { fill: var(--ok); animation: blink 1.2s ease-in-out infinite; }
.running .l2 { animation-delay: 0.6s; }
@keyframes blink { 50% { opacity: 0.25; } }
@media (prefers-reduced-motion: reduce) { .running .led { animation: none; } }
</style>
