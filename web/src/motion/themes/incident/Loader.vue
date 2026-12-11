<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 경광등 빛줄기가 천천히 돈다 (깜빡임 없음). 완료 = 체크, 오류 = ✕
import { computed, useId } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const uid = useId()
const label = computed(() => ({ idle: '대기', running: '장애 대응 중', done: '해결', error: '미해결' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <defs>
      <clipPath :id="uid + '-c'"><circle cx="20" cy="20" r="19" /></clipPath>
    </defs>
    <template v-if="state === 'done' || state === 'error'">
      <circle cx="20" cy="20" r="15" class="ring" />
      <path v-if="state === 'done'" d="M13 20.5l5 5 9-10" class="mark" />
      <path v-else d="M14 14l12 12M26 14L14 26" class="mark" />
    </template>
    <g v-else>
      <g :clip-path="'url(#' + uid + '-c)'">
        <path d="M20 21L37 13A19 19 0 0 1 37 29Z" class="cone" />
      </g>
      <circle cx="20" cy="22" r="9" class="halo" />
      <rect x="12" y="29" width="16" height="5" rx="1.5" class="base" />
      <path d="M14 29v-7a6 6 0 0 1 12 0v7z" class="dome" />
      <path d="M17 23a3 3 0 0 1 3-3" class="shine" />
    </g>
  </svg>
</template>

<style scoped>
.cone { fill: var(--incident-beacon-glow); opacity: 0; transform-origin: 20px 21px; }
.halo { fill: var(--incident-beacon-glow); opacity: 0; }
.base { fill: var(--text-3); }
.dome { fill: var(--incident-beacon); }
.shine { fill: none; stroke: var(--surface); stroke-width: 1.4; stroke-linecap: round; opacity: 0.7; }
.idle .dome { opacity: 0.55; }
.running .cone { opacity: 0.45; animation: sweep 2.4s linear infinite; }
.running .halo { opacity: 0.25; animation: glow 3.2s ease-in-out infinite; }
.ring { fill: none; stroke-width: 3; }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.done .ring, .done .mark { stroke: var(--ok); }
.error .ring, .error .mark { stroke: var(--fail); }
@keyframes sweep { to { transform: rotate(360deg); } }
@keyframes glow { 50% { opacity: 0.45; } }
@media (prefers-reduced-motion: reduce) {
  .running .cone, .running .halo { animation: none; }
  .running .cone { transform: rotate(-30deg); }
}
</style>
