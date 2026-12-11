<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 해가 걸린 봉우리. 진행 중이면 해가 천천히 살짝 떠올랐다 내려앉음
import { useId } from 'vue'
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
const uid = useId()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <defs>
        <clipPath :id="uid + '-c'"><circle cx="16" cy="16" r="15" /></clipPath>
      </defs>
      <circle cx="16" cy="16" r="15" class="bg" />
      <g :clip-path="'url(#' + uid + '-c)'">
        <circle cx="21.5" cy="12" r="4" class="sun" />
        <path d="M-2 32L12 13.5l3.5 4.5 3-3.5L34 32Z" class="peak" />
        <path d="M12 13.5l2.3 3-1.5-.7-1.3 1.1-1.5-.4Z" class="snow" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.sun { fill: var(--hiking-sun); }
.peak { fill: var(--accent); }
.snow { fill: var(--hiking-snow); }
.running .sun { animation: rise 4.5s ease-in-out infinite; }
@keyframes rise {
  0%, 100% { transform: translateY(0); }
  45%, 60% { transform: translateY(-2.5px); }
}
@media (prefers-reduced-motion: reduce) { .running .sun { animation: none; } }
</style>
