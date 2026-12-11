<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 화살표가 두 갈래로 나뉘고, 점이 새 버전 갈래(아래)로 한 바퀴마다 더 멀리 들어간다.
// 완료: 체크 · 오류: ✕ + 되돌리는 화살표
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '배포 대기', running: '배포 중', done: '배포 완료', error: '오류, 롤백' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <g class="fork">
      <path d="M5 20H17" class="stem" />
      <path d="M17 20L31 10" class="old" />
      <path d="M27.5 9.5L31 10L29.6 13.2" class="old head" />
      <path d="M17 20L31 30" class="new" />
      <path d="M29.6 26.8L31 30L27.5 30.5" class="new head" />
      <circle cx="5" cy="20" r="2.6" class="dot" />
    </g>
    <path v-if="state === 'done'" d="M12 21l5.5 5.5L29 14" class="mark ok" />
    <g v-else-if="state === 'error'" class="mark fail">
      <path d="M14 8l10 10M24 8L14 18" />
      <path d="M30 30H11M15 26l-4 4 4 4" class="back" />
    </g>
  </svg>
</template>

<style scoped>
.stem,
.old,
.new { fill: none; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.stem { stroke: var(--text-3); }
.old { stroke: var(--border-strong); }
.new { stroke: var(--accent); }
.dot { fill: var(--accent); stroke: var(--surface); stroke-width: 1; }
.running .dot { animation: wave 3.6s ease-in-out infinite; }
.done .fork,
.error .fork { opacity: 0.22; }
.done .dot,
.error .dot { opacity: 0; }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
.mark.fail .back { stroke-width: 2.2; }
/* 세 번 왕복: 첫 번째는 갈래의 1/3, 두 번째는 2/3, 세 번째는 끝까지 */
@keyframes wave {
  0% { transform: translate(0, 0); opacity: 0; }
  3% { opacity: 1; }
  12% { transform: translate(12px, 0); }
  24% { transform: translate(16.7px, 3.3px); opacity: 1; }
  31% { transform: translate(16.7px, 3.3px); opacity: 0; }
  33.3% { transform: translate(0, 0); opacity: 0; }
  36% { opacity: 1; }
  45% { transform: translate(12px, 0); }
  57% { transform: translate(21.3px, 6.7px); opacity: 1; }
  64% { transform: translate(21.3px, 6.7px); opacity: 0; }
  66.6% { transform: translate(0, 0); opacity: 0; }
  69% { opacity: 1; }
  78% { transform: translate(12px, 0); }
  91% { transform: translate(26px, 10px); opacity: 1; }
  100% { transform: translate(26px, 10px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  /* 정지 화면: 점이 새 버전 갈래 중간에 머문다 */
  .running .dot { animation: none; transform: translate(19px, 5px); }
}
</style>
