<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 고리 달린 행성. 진행 중이면 작은 위성이 돈다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <g transform="rotate(-20 16 16)">
        <path d="M4.5 16 A11.5 3.4 0 0 1 27.5 16" class="ring" />
        <circle cx="16" cy="16" r="7" class="planet" />
        <path d="M9.6 13.6 Q16 15.4 22.4 13.6" class="band" />
        <path d="M4.5 16 A11.5 3.4 0 0 0 27.5 16" class="ring" />
      </g>
      <g class="moon">
        <circle cx="16" cy="3.6" r="2" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.planet { fill: var(--accent); }
.band { fill: none; stroke: var(--accent-soft); stroke-width: 1.2; stroke-linecap: round; opacity: 0.55; }
.ring { fill: none; stroke: var(--accent-ink); stroke-width: 1.6; stroke-linecap: round; }
.moon { opacity: 0; transform-origin: 16px 16px; }
.moon circle { fill: var(--accent-ink); }
.running .moon { opacity: 1; animation: orbit 3s linear infinite; }
@keyframes orbit { to { transform: rotate(360deg); } }
/* 모션 줄이기: 위성은 오른쪽 위에 멈춰 진행 중임을 보인다 */
@media (prefers-reduced-motion: reduce) {
  .running .moon { animation: none; transform: rotate(45deg); }
}
</style>
