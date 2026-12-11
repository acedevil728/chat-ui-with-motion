<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 지그재그 스캔 체인이 그려진 칩. 진행 중이면 비트 점이 체인을 따라 이동
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
const PINS = [11.5, 16, 20.5]
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <g class="pins">
        <line v-for="p in PINS" :key="'l' + p" x1="5" :y1="p" x2="8" :y2="p" />
        <line v-for="p in PINS" :key="'r' + p" x1="24" :y1="p" x2="27" :y2="p" />
      </g>
      <rect x="8" y="8" width="16" height="16" rx="2.5" class="chip" />
      <polyline points="11,12 21,12 21,16 11,16 11,20 21,20" class="chain" />
      <circle r="1.9" class="dot" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.pins line { stroke: var(--accent); stroke-width: 1.3; }
.chip { fill: var(--surface); stroke: var(--accent); stroke-width: 1.4; }
.chain { fill: none; stroke: var(--accent); stroke-width: 1.3; stroke-linejoin: round; opacity: 0.7; }
.dot { fill: var(--accent-ink); opacity: 0; transform: translate(11px, 12px); }
.running .dot { opacity: 1; animation: travel 2.2s linear infinite; }
@keyframes travel {
  0% { transform: translate(11px, 12px); }
  26% { transform: translate(21px, 12px); }
  37% { transform: translate(21px, 16px); }
  63% { transform: translate(11px, 16px); }
  74% { transform: translate(11px, 20px); }
  100% { transform: translate(21px, 20px); }
}
@media (prefers-reduced-motion: reduce) { .running .dot { animation: none; transform: translate(16px, 16px); } }
</style>
