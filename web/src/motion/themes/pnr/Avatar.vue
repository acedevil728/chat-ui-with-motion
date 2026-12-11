<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 네 변에 핀이 달린 칩. 진행 중이면 칩 안 배선 하나가 그려졌다 사라지기를 반복한다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <path
        d="M12.5 7v3M16 7v3M19.5 7v3M12.5 22v3M16 22v3M19.5 22v3M7 12.5h3M7 16h3M7 19.5h3M22 12.5h3M22 16h3M22 19.5h3"
        class="pins"
      />
      <rect x="10" y="10" width="12" height="12" rx="1.6" class="chip" />
      <circle cx="12.4" cy="12.4" r="0.9" class="dot" />
      <path d="M12.6 19.4H16V13.4h3.4" pathLength="1" class="trace" />
      <rect x="15.2" y="18.6" width="1.6" height="1.6" class="via" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.pins { fill: none; stroke: var(--accent); stroke-width: 1.4; stroke-linecap: round; }
.chip { fill: var(--accent); }
.dot { fill: var(--accent-soft); }
.trace { fill: none; stroke: var(--accent-soft); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 0; }
.via { fill: var(--accent-soft); }
.running .trace { animation: route 1.8s ease-in-out infinite; }
@keyframes route {
  0% { stroke-dashoffset: 1; opacity: 1; }
  55% { stroke-dashoffset: 0; opacity: 1; }
  85% { stroke-dashoffset: 0; opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .running .trace { animation: none; } }
</style>
