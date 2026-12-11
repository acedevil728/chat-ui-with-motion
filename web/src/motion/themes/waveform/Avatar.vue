<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 작은 화면 속 사각파, 진행 중이면 커서가 훑고 지나감
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <rect x="1" y="1" width="30" height="30" rx="8" class="bg" />
      <rect x="5" y="7" width="22" height="18" rx="2.5" class="screen" />
      <path d="M7.5 20H11V12H15.5V20H19V12H24.5" class="wave" />
      <line x1="8" y1="9" x2="8" y2="23" class="cursor" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.screen { fill: var(--surface); stroke: var(--accent); stroke-width: 1.2; }
.wave { fill: none; stroke: var(--accent); stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
.cursor { stroke: var(--accent-ink); stroke-width: 1.3; stroke-linecap: round; opacity: 0; }
.running .cursor { opacity: 1; animation: sweep 1.8s linear infinite; }
@keyframes sweep {
  0% { transform: translateX(0); opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { transform: translateX(16px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .running .cursor { animation: none; transform: translateX(8px); } }
</style>
