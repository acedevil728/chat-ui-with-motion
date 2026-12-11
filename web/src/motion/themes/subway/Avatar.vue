<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 전동차 앞모습 (둥근 전조등 2개). 진행 중이면 천천히 흔들리고 전조등이 은은하게 깜빡임
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <line x1="7" y1="26.5" x2="25" y2="26.5" class="rail" />
      <g class="train">
        <rect x="9" y="6.5" width="14" height="17.5" rx="4.5" class="body" />
        <rect x="11" y="9" width="10" height="6" rx="1.6" class="glass" />
        <circle cx="12.8" cy="19.6" r="1.7" class="lamp" />
        <circle cx="19.2" cy="19.6" r="1.7" class="lamp" />
        <line x1="11" y1="24" x2="10" y2="25.8" class="leg" />
        <line x1="21" y1="24" x2="22" y2="25.8" class="leg" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.rail { stroke: var(--accent-ink); stroke-width: 1.4; stroke-linecap: round; opacity: 0.6; }
.body { fill: var(--accent); }
.glass { fill: var(--surface); opacity: 0.9; }
.lamp { fill: var(--surface); }
.leg { stroke: var(--accent); stroke-width: 1.6; stroke-linecap: round; }
.running .train { animation: bob 1.8s ease-in-out infinite; }
.running .lamp { animation: glow 1.8s ease-in-out infinite; }
@keyframes bob { 50% { transform: translateY(-0.9px); } }
@keyframes glow { 50% { opacity: 0.55; } }
@media (prefers-reduced-motion: reduce) { .running .train, .running .lamp { animation: none; } }
</style>
