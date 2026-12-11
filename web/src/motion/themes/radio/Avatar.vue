<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 무전기. 진행 중이면 안테나 옆으로 전파가 퍼진다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <!-- 무전기: 안테나 + 몸체 + 스피커 구멍 + 버튼 -->
      <rect x="15.6" y="5.5" width="2" height="7" rx="1" class="body" />
      <rect x="10.5" y="11" width="10" height="15.5" rx="2.4" class="body" />
      <path d="M13 15H18M13 17.4H18M13 19.8H18" class="grille" />
      <circle cx="15.5" cy="23.2" r="1.3" class="button" />
      <!-- 전파 (안테나 끝 16.6,6.5 기준 오른쪽) -->
      <path d="M19.78 3.32A4.5 4.5 0 0 1 19.78 9.68" class="wave w1" />
      <path d="M21.55 1.55A7 7 0 0 1 21.55 11.45" class="wave w2" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.body { fill: var(--accent); }
.grille { stroke: var(--accent-soft); stroke-width: 1.2; stroke-linecap: round; }
.button { fill: var(--accent-soft); }
.wave { fill: none; stroke: var(--accent); stroke-width: 1.6; stroke-linecap: round; opacity: 0; transform-box: view-box; transform-origin: 16.6px 6.5px; }
.running .wave { animation: wave 1.6s ease-out infinite both; }
.running .w2 { animation-delay: 0.8s; }
@keyframes wave {
  0% { transform: scale(0.6); opacity: 0; }
  30% { opacity: 1; }
  100% { transform: scale(1.15); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .running .wave { animation: none; opacity: 0.9; }
  .running .w2 { opacity: 0.5; }
}
</style>
