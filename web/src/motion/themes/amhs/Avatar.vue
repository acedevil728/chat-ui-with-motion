<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): FOUP 정면 그림. 진행 중이면 위에서 호이스트 그리퍼가 오르내린다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <g class="grip">
        <rect x="15.3" y="2.5" width="1.4" height="4" class="cable" />
        <rect x="11.5" y="6" width="9" height="2" rx="0.8" class="claw" />
      </g>
      <!-- FOUP: 위 손잡이 플랜지 + 몸통 + 도어 -->
      <rect x="12" y="9.5" width="8" height="2" rx="0.8" class="flange" />
      <rect x="14.5" y="11" width="3" height="2" class="flange" />
      <rect x="8.5" y="12.5" width="15" height="12.5" rx="2.4" class="body" />
      <rect x="11" y="15" width="10" height="7.5" rx="1.2" class="door" />
      <line x1="13.5" y1="18.75" x2="18.5" y2="18.75" class="latch" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.flange { fill: var(--accent-ink); }
.body { fill: var(--accent); }
.door { fill: none; stroke: var(--accent-soft); stroke-width: 1.3; }
.latch { stroke: var(--accent-soft); stroke-width: 1.3; stroke-linecap: round; }
.cable { fill: var(--text-2); }
.claw { fill: var(--accent-ink); }
.grip { opacity: 0; }
.running .grip { opacity: 1; animation: bob 1.2s ease-in-out infinite alternate; }
@keyframes bob { from { transform: translateY(-1.5px); } to { transform: translateY(1px); } }
@media (prefers-reduced-motion: reduce) { .running .grip { animation: none; } }
</style>
