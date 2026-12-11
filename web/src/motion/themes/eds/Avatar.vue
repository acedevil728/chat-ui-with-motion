<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 패드 위 프로브 바늘 끝, 진행 중이면 천천히 찍는다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <rect x="8" y="21" width="16" height="5" rx="1.2" class="die" />
      <rect x="12.5" y="22.2" width="7" height="2.6" rx="0.8" class="pad" />
      <g class="probe">
        <rect x="10.5" y="5" width="11" height="3.4" rx="1" class="card" />
        <path d="M16 8.4V17.6" class="pin" />
        <path d="M14.7 17.2L16 20.2L17.3 17.2Z" class="tip" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.die { fill: var(--surface); stroke: var(--accent); stroke-width: 1.2; }
.pad { fill: var(--accent); }
.card { fill: var(--accent); }
.pin { stroke: var(--accent-ink); stroke-width: 1.5; stroke-linecap: round; }
.tip { fill: var(--accent-ink); }
.running .probe { animation: tap 1.8s ease-in-out infinite; }
@keyframes tap {
  0%, 40% { transform: translateY(0); }
  58%, 72% { transform: translateY(1.6px); }
  100% { transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) { .running .probe { animation: none; } }
</style>
