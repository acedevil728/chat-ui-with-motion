<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 클럭 파형. 분석 중 = 파형이 왼쪽으로 흐름 / 완료 = High 로 고정 + 체크 / 오류 = 글리치 + ✕
import { computed, useId } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const uid = useId()
const label = computed(() => ({ idle: '클럭 대기', running: '분석 중 (클럭 동작)', done: '완료', error: '오류 (글리치)' })[props.state])

// 주기 10 의 사각파. 한 주기만큼 왼쪽으로 옮기면 처음과 같은 모양이 되어 끊김 없이 반복된다
const HI = 14
const LO = 26
const wave = 'M4 ' + LO + 'h5V' + HI + 'h5V' + LO + ('h5V' + HI + 'h5V' + LO).repeat(4)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <defs>
      <clipPath :id="uid + '-win'"><rect x="4.5" y="9" width="31" height="22" rx="3" /></clipPath>
    </defs>
    <rect x="3" y="8" width="34" height="24" rx="4" class="frame" />
    <line x1="5" y1="20" x2="35" y2="20" class="mid" />
    <g :clip-path="'url(#' + uid + '-win)'">
      <path v-if="state === 'running'" :d="wave" class="sig wave" />
      <path v-else-if="state === 'done'" d="M4 26h4V14h4V26h4V14H36" class="sig" />
      <template v-else-if="state === 'error'">
        <path d="M4 26h4V14h4V26h3" class="sig" />
        <path d="M15 26l2-10 2 12 2-9 2 7 2-6" class="sig glitch" />
        <path d="M25 20H36" class="sig glitch dash" />
      </template>
      <path v-else d="M4 26H36" class="sig" />
    </g>
    <g v-if="state === 'done'" class="badge ok">
      <circle cx="32" cy="31.5" r="6.5" />
      <path d="M29.2 31.6l2 2 3.8-4" />
    </g>
    <g v-else-if="state === 'error'" class="badge fail">
      <circle cx="32" cy="31.5" r="6.5" />
      <path d="M29.6 29.1l4.8 4.8M34.4 29.1l-4.8 4.8" />
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.2; }
.mid { stroke: var(--border); stroke-width: 0.8; stroke-dasharray: 1.5 2; }
.sig { fill: none; stroke: var(--text-3); stroke-width: 2; stroke-linejoin: miter; stroke-linecap: butt; }
.running .sig { stroke: var(--accent); }
.done .sig { stroke: var(--ok); }
.sig.glitch { stroke: var(--fail); stroke-linejoin: round; }
.sig.dash { stroke-dasharray: 2 2; }
.wave { animation: scroll 0.9s linear infinite; }
.badge circle { stroke: var(--surface); stroke-width: 1.5; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.badge.ok circle { fill: var(--ok); }
.badge.fail circle { fill: var(--fail); }
@keyframes scroll { to { transform: translateX(-10px); } }
@media (prefers-reduced-motion: reduce) { .wave { animation: none; } }
</style>
