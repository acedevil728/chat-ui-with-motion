<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
// 작은 컨텍스트 창. 진행 중이면 안쪽 채움 높이가 천천히 오르내린다.
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <rect x="7" y="8" width="18" height="16" rx="3" class="frame" />
      <line x1="7.5" y1="11.5" x2="24.5" y2="11.5" class="bar-line" />
      <rect x="9" y="13.5" width="14" height="8.5" rx="1.2" class="level" />
      <line x1="10.5" y1="16" x2="19" y2="16" class="text-line" />
      <line x1="10.5" y1="19" x2="16" y2="19" class="text-line" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.frame { fill: var(--surface); stroke: var(--accent); stroke-width: 1.6; }
.bar-line { stroke: var(--accent); stroke-width: 1; }
.level { fill: var(--accent); opacity: 0.35; transform-box: fill-box; transform-origin: 50% 100%; transform: scaleY(0.55); }
.text-line { stroke: var(--accent-ink); stroke-width: 1.3; stroke-linecap: round; }
.running .level { opacity: 0.5; animation: ctx-level 3.2s ease-in-out infinite; }
@keyframes ctx-level {
  0%, 100% { transform: scaleY(0.25); }
  50% { transform: scaleY(1); }
}
@media (prefers-reduced-motion: reduce) { .running .level { animation: none; transform: scaleY(0.75); } }
</style>
