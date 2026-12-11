<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 문서 위의 돋보기. 진행 중이면 렌즈에 반짝임이 지나간다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <rect x="7.5" y="6.5" width="12" height="16" rx="1.6" class="doc" />
      <line x1="10" y1="10.5" x2="17" y2="10.5" class="txt" />
      <line x1="10" y1="13.5" x2="15" y2="13.5" class="txt" />
      <circle cx="19" cy="18.5" r="5.5" class="lens" />
      <line x1="16.2" y1="19.8" x2="19.4" y2="16.6" class="glint" />
      <line x1="23" y1="22.5" x2="26.5" y2="26" class="handle" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.doc { fill: var(--surface); stroke: var(--accent-ink); stroke-width: 1.2; }
.txt { stroke: var(--text-3); stroke-width: 1.2; stroke-linecap: round; }
.lens { fill: var(--accent-soft); fill-opacity: 0.6; stroke: var(--accent); stroke-width: 2; }
.handle { stroke: var(--accent); stroke-width: 2.8; stroke-linecap: round; }
.glint { stroke: var(--surface); stroke-width: 1.5; stroke-linecap: round; opacity: 0; transform-box: fill-box; transform-origin: center; }
.running .glint { opacity: 0.9; animation: glint 1.8s ease-in-out infinite; }
@keyframes glint {
  0% { transform: translate(-2.5px, -2.5px); opacity: 0; }
  40% { opacity: 0.95; }
  80%, 100% { transform: translate(2.5px, 2.5px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .running .glint { animation: none; } }
</style>
