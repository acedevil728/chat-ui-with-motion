<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
// 에이전트 루프: 작은 고리 + 정거장 점 셋, 진행 중이면 점 하나가 고리를 돎
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <circle cx="16" cy="16" r="8.5" class="ring" />
      <path d="M22.36 7.26L22.5 10.54L19.3 9.84" class="arrow" />
      <circle v-for="a in [0, 120, 240]" :key="a" cx="16" cy="7.5" r="1.4" class="st" :transform="`rotate(${a} 16 16)`" />
      <g class="orbit">
        <circle cx="16" cy="7.5" r="2.6" class="dot" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.ring { fill: none; stroke: var(--accent); stroke-width: 1.8; }
.arrow { fill: none; stroke: var(--accent); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.st { fill: var(--accent-ink); }
.dot { fill: var(--accent); stroke: var(--accent-soft); stroke-width: 1.2; }
.orbit { opacity: 0; transform-box: view-box; transform-origin: 16px 16px; transform: rotate(60deg); }
.running .orbit { opacity: 1; animation: spin 2.4s linear infinite; }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .running .orbit { animation: none; } }
</style>
