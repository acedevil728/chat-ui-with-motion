<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
// 둥근 사각형 안 작은 토큰 3개, 진행 중이면 차례로 켜짐
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
const TOKENS = [6.5, 13.25, 20]
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <rect x="1" y="1" width="30" height="30" rx="8" class="bg" />
      <rect v-for="(x, i) in TOKENS" :key="i" :x="x" y="12" width="5.5" height="8" rx="1.5" :class="['t', 't' + i]" />
      <rect x="26.8" y="11" width="1.3" height="10" rx="0.6" class="caret" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.t { fill: var(--accent); opacity: 0.85; transform-box: fill-box; transform-origin: center; }
.caret { fill: var(--accent); opacity: 0; }
.running .caret { opacity: 1; }
.running .t { opacity: 0.3; animation: light 1.2s ease-in-out infinite; }
.running .t1 { animation-delay: 0.3s; }
.running .t2 { animation-delay: 0.6s; }
@keyframes light {
  0%, 60%, 100% { opacity: 0.3; transform: none; }
  25% { opacity: 1; transform: translateY(-1px); }
}
@media (prefers-reduced-motion: reduce) { .running .t { animation: none; opacity: 1; } }
</style>
