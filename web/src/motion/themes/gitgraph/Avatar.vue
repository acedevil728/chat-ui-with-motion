<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 브랜치 아이콘 (커밋 점 셋 + 갈라진 곡선). 진행 중이면 브랜치 끝 커밋이 숨 쉰다.
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <path d="M12 11.5V20.5" class="line" />
      <path d="M21 13.5C21 18 12 16.5 12 20" class="line" />
      <circle cx="12" cy="9.5" r="2.4" class="dot" />
      <circle cx="12" cy="22.5" r="2.4" class="dot" />
      <circle cx="21" cy="11" r="3.2" class="halo" />
      <circle cx="21" cy="11" r="2.4" class="dot tip" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.line { fill: none; stroke: var(--accent); stroke-width: 1.8; stroke-linecap: round; }
.dot { fill: var(--accent); }
.halo { fill: none; stroke: var(--accent); stroke-width: 1.2; opacity: 0; transform-box: fill-box; transform-origin: center; }
.tip { transform-box: fill-box; transform-origin: center; }
.running .tip { animation: beat 1.4s ease-in-out infinite; }
.running .halo { animation: ring 1.4s ease-out infinite; }
@keyframes beat { 50% { transform: scale(1.25); } }
@keyframes ring { 0% { transform: scale(0.8); opacity: 0.8; } 100% { transform: scale(1.7); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .running .tip { animation: none; }
  .running .halo { animation: none; opacity: 0.6; }
}
</style>
