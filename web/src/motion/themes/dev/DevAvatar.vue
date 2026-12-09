<script setup lang="ts">
// 개발자 테마 아바타: 터미널 프롬프트 >_ (진행 중이면 커서 깜박임 + 테두리 강조)
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <rect x="1" y="1" width="30" height="30" rx="8" class="bg" />
      <path d="M9 11l5 5-5 5" class="chev" />
      <rect x="16" y="20" width="8" height="2.4" rx="1.2" class="cur" />
    </svg>
  </span>
</template>

<style scoped>
.avatar {
  display: block;
  width: 32px;
  height: 32px;
}
.bg {
  fill: #111827;
  stroke: #374151;
  stroke-width: 1.5;
}
.running .bg {
  stroke: var(--accent);
}
.chev {
  fill: none;
  stroke: var(--accent);
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.cur {
  fill: #e5e7eb;
}
.running .cur {
  animation: blink 0.9s steps(2, start) infinite;
}
@keyframes blink {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .running .cur {
    animation: none;
  }
}
</style>
