<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류.
// 진행 중: 다이 패드에서 리드까지 금 와이어를 반복해서 긋는다. 완료: 검은 패키지 + ✓, 오류: 금 간 패키지 + ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(
  () => ({ idle: '대기 · 본딩 준비', running: '분석 중 · 와이어 본딩', done: '완료 · 패키지 완성', error: '오류 · 패키지 불량' })[props.state],
)
const finished = computed(() => props.state === 'done' || props.state === 'error')
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <template v-if="!finished">
      <!-- 기판 · 다이 · 리드 -->
      <rect x="3" y="30" width="34" height="3.5" rx="1" class="sub" />
      <rect x="5" y="20" width="12" height="10" rx="1" class="die" />
      <rect x="12.6" y="21.4" width="3" height="3" class="pad" />
      <rect x="25" y="26.5" width="12" height="3.5" rx="0.8" class="lead" />
      <!-- 금 와이어 -->
      <path d="M14.1 22.9 C15 8, 28 7, 30.5 26.5" pathLength="1" class="wire" />
      <!-- 본딩 캐필러리 (끝점이 원점) -->
      <polygon v-if="state === 'running'" points="-2,-9 2,-9 0.6,0 -0.6,0" class="cap" />
    </template>
    <template v-else>
      <!-- 완성 패키지 -->
      <path d="M13 7v3M20 7v3M27 7v3M13 28v3M20 28v3M27 28v3" class="pin" />
      <rect x="7" y="10" width="26" height="18" rx="2" class="body" />
      <circle cx="10.5" cy="13.5" r="1.1" class="dot" />
      <path v-if="state === 'error'" d="M26 10l-3 5 3.5 2.5M12 28l2.5-4" class="crack" />
      <circle cx="20" cy="19" r="6.5" class="badge" />
      <path v-if="state === 'done'" d="M16.8 19.2l2.2 2.2 4.2-4.6" class="mark" />
      <path v-else d="M17.4 16.4l5.2 5.2M22.6 16.4l-5.2 5.2" class="mark" />
    </template>
  </svg>
</template>

<style scoped>
.sub { fill: var(--border-strong); }
.die { fill: var(--pkg-die); stroke: var(--pkg-die-edge); stroke-width: 0.8; }
.pad { fill: var(--pkg-wire); }
.lead { fill: var(--pkg-lead); }
.wire {
  fill: none;
  stroke: var(--border-strong);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 0;
}
.running .wire { stroke: var(--pkg-wire); animation: draw 1.8s ease-in-out infinite; }
.cap { fill: var(--accent); transform: translate(30.5px, 26.5px); }
.running .cap { animation: travel 1.8s ease-in-out infinite; }

.pin { fill: none; stroke: var(--pkg-lead); stroke-width: 1.8; stroke-linecap: round; }
.body { fill: var(--pkg-mold); stroke: var(--pkg-mold-edge); stroke-width: 1; }
.error .body { stroke: var(--fail); stroke-width: 1.4; }
.dot { fill: var(--pkg-mold-edge); }
.crack { fill: none; stroke: var(--fail); stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }
.badge { fill: var(--ok); }
.error .badge { fill: var(--fail); }
.mark { fill: none; stroke: var(--surface); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }

@keyframes draw {
  0% { stroke-dashoffset: 1; opacity: 1; }
  60%, 85% { stroke-dashoffset: 0; opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}
@keyframes travel {
  0% { transform: translate(14.1px, 22.9px); }
  30% { transform: translate(21.5px, 12px); }
  60%, 85% { transform: translate(30.5px, 26.5px); }
  100% { transform: translate(14.1px, 22.9px); }
}
@media (prefers-reduced-motion: reduce) {
  .running .wire, .running .cap { animation: none; }
}
</style>
