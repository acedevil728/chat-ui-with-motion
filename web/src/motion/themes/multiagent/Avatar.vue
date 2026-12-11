<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 겹쳐 선 원 셋 = 한 팀. 진행 중이면 하나씩 차례로 살짝 들린다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <circle cx="16" cy="11" r="6.2" class="m back" />
      <circle cx="10.5" cy="19.5" r="6.2" class="m left" />
      <circle cx="21.5" cy="19.5" r="6.2" class="m right" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.m { stroke: var(--accent-soft); stroke-width: 1.4; }
.back { fill: var(--accent-ink); }
.left, .right { fill: var(--accent); }
.running .m { animation: lift 1.5s ease-in-out infinite; }
.running .back { animation-delay: 0.25s; }
.running .right { animation-delay: 0.5s; }
@keyframes lift {
  0%, 55%, 100% { transform: translateY(0); }
  25% { transform: translateY(-2px); }
}
@media (prefers-reduced-motion: reduce) { .running .m { animation: none; } }
</style>
