<script setup lang="ts">
// 개발자 테마 로더: 작은 터미널에 코드가 타이핑되고 커서가 깜박인다 = 프로그램 실행 중.
// done: 초록 체크 줄 / error: 빨간 X 줄 / idle: 프롬프트만
import type { LoaderProps } from '../../types'

withDefaults(defineProps<LoaderProps>(), { size: 34 })
</script>

<template>
  <svg
    class="term"
    :class="state"
    :width="size"
    :height="size"
    viewBox="0 0 44 44"
    role="img"
    :aria-label="state === 'running' ? '실행 중' : state === 'done' ? '완료' : state === 'error' ? '오류' : '대기'"
  >
    <rect x="2" y="4" width="40" height="36" rx="6" class="win" />
    <circle cx="8" cy="9.5" r="1.4" class="dot d1" />
    <circle cx="12.5" cy="9.5" r="1.4" class="dot d2" />
    <circle cx="17" cy="9.5" r="1.4" class="dot d3" />
    <path d="M7 19l3 2.5L7 24" class="prompt" />
    <rect x="12.5" y="20" width="20" height="3" rx="1.5" class="ln l1" />
    <rect x="7" y="27" width="26" height="3" rx="1.5" class="ln l2" />
    <rect x="7" y="33" width="14" height="3" rx="1.5" class="ln l3" />
    <rect x="23" y="32.5" width="3" height="4" class="cursor" />
    <path v-if="state === 'done'" d="M27 34l2.5 2.5 5-5" class="ok" />
    <path v-if="state === 'error'" d="M28 31.5l5 5m0-5l-5 5" class="err" />
  </svg>
</template>

<style scoped>
.term {
  display: block;
  flex: none;
}
.win {
  fill: #111827;
  stroke: #374151;
}
.dot {
  fill: #4b5563;
}
.running .d1 {
  fill: #f87171;
}
.running .d2 {
  fill: #fbbf24;
}
.running .d3 {
  fill: #34d399;
}
.prompt {
  fill: none;
  stroke: var(--accent);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.ln {
  fill: #9ca3af;
  transform-box: fill-box;
  transform-origin: left center;
}
.l1 {
  fill: var(--accent);
}
.cursor {
  fill: #e5e7eb;
  opacity: 0;
}
.running .ln {
  animation: type 2.4s steps(6, end) infinite;
}
.running .l2 {
  animation-delay: 0.4s;
}
.running .l3 {
  animation-delay: 0.8s;
}
.running .cursor,
.idle .cursor {
  animation: blink 0.9s steps(2, start) infinite;
}
.done .l3,
.error .l3 {
  opacity: 0.4;
}
.ok {
  fill: none;
  stroke: #34d399;
  stroke-width: 1.8;
  stroke-linecap: round;
}
.err {
  fill: none;
  stroke: #f87171;
  stroke-width: 1.8;
  stroke-linecap: round;
}
@keyframes type {
  0% {
    transform: scaleX(0);
  }
  45%,
  85% {
    transform: scaleX(1);
  }
  100% {
    transform: scaleX(0);
  }
}
@keyframes blink {
  to {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .running .ln,
  .running .cursor,
  .idle .cursor {
    animation: none;
    transform: none;
    opacity: 1;
  }
}
</style>
