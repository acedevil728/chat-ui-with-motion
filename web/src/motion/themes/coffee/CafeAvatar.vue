<script setup lang="ts">
// 카페 테마 아바타: 위에서 본 라떼 잔 (하트 라떼아트). 진행 중이면 잔 둘레를 강조색 링이 돈다.
import type { AvatarProps } from '../../types'
import LatteTop from './LatteTop.vue'

defineProps<AvatarProps>()

// LatteTop(112 좌표)의 잔 중심 (56, 58) 이 아바타 중심 (16, 16) 에 오도록 크기·위치를 맞춘다
const CUP = 34
const scale = CUP / 112
const cupStyle = { left: `${16 - 56 * scale}px`, top: `${16 - 58 * scale}px` }
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <span class="bg" />
    <LatteTop class="cup" :style="cupStyle" :size="CUP" :saucer="false" />
    <svg class="ring-svg" viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="14.6" class="ring" />
    </svg>
  </span>
</template>

<style scoped>
.avatar {
  position: relative;
  display: block;
  width: 32px;
  height: 32px;
}
.bg {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--text);
}
.cup {
  position: absolute;
}
.ring-svg {
  position: absolute;
  inset: 0;
}
.ring {
  fill: none;
  stroke: var(--accent);
  stroke-width: 1.4;
  stroke-dasharray: 20 72;
  opacity: 0;
  transform-origin: 16px 16px;
}
.running .ring {
  opacity: 1;
  animation: spin 1.4s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .running .ring {
    animation: none;
  }
}
</style>
