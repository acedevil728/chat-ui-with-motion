<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 핀 달린 작은 칩 패키지. 진행 중이면 핀이 한 바퀴 차례로 (느리게) 켜진다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()

// 핀 8개: 왼쪽 위→아래, 오른쪽 아래→위 (한 바퀴 순서)
const pins = [
  { x: 6.5, y: 11 }, { x: 6.5, y: 14 }, { x: 6.5, y: 17 }, { x: 6.5, y: 20 },
  { x: 22, y: 20 }, { x: 22, y: 17 }, { x: 22, y: 14 }, { x: 22, y: 11 },
]
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <rect v-for="(p, i) in pins" :key="'p' + i" :x="p.x" :y="p.y" width="3.5" height="1.8" rx="0.5" class="pin" />
      <rect
        v-for="(p, i) in pins"
        :key="'l' + i"
        :x="p.x"
        :y="p.y"
        width="3.5"
        height="1.8"
        rx="0.5"
        class="lit"
        :style="{ animationDelay: i * 0.45 + 's' }"
      />
      <rect x="10" y="8.5" width="12" height="15" rx="1.5" class="body" />
      <circle cx="12.6" cy="11.2" r="1" class="dot" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.pin { fill: var(--pkg-lead); }
.lit { fill: var(--accent); opacity: 0; }
.running .lit { animation: light 3.6s ease-in-out infinite; }
.body { fill: var(--pkg-mold); stroke: var(--pkg-mold-edge); stroke-width: 0.8; }
.dot { fill: var(--pkg-mold-edge); }
@keyframes light {
  0% { opacity: 0; }
  6%, 16% { opacity: 1; }
  28%, 100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .running .lit { animation: none; opacity: 1; }
}
</style>
