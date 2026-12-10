<script setup lang="ts">
// 위에서 본 라떼 한 잔 (받침 접시 · 도자기 잔 · 크레마 · 하트 라떼아트). 첫 화면과 아바타가 함께 쓴다.
// steam: 김 표시 (첫 화면용)
import { useId } from 'vue'

withDefaults(defineProps<{ size?: number; steam?: boolean; saucer?: boolean }>(), { size: 112, steam: false, saucer: true })
const u = useId()
const id = (n: string) => `${n}-${u}`
const url = (n: string) => `url(#${id(n)})`
</script>

<template>
  <svg class="latte-top" :width="size" :height="size" viewBox="0 0 112 112" aria-hidden="true">
    <defs>
      <radialGradient :id="id('saucer')" cx="0.45" cy="0.42" r="0.6">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset="0.75" stop-color="#ece8e1" />
        <stop offset="1" stop-color="#cbc5bb" />
      </radialGradient>
      <radialGradient :id="id('cup')" cx="0.42" cy="0.38" r="0.62">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset="0.85" stop-color="#f1ede7" />
        <stop offset="1" stop-color="#d4cec5" />
      </radialGradient>
      <radialGradient :id="id('crema')" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#c8925a" />
        <stop offset="0.72" stop-color="#a8683a" />
        <stop offset="0.92" stop-color="#7b4522" />
        <stop offset="1" stop-color="#5e3218" />
      </radialGradient>
      <radialGradient :id="id('foam')" cx="0.45" cy="0.4" r="0.7">
        <stop offset="0" stop-color="#fffdf8" />
        <stop offset="1" stop-color="#efe2cd" />
      </radialGradient>
      <radialGradient :id="id('shadow')">
        <stop offset="0" stop-color="#000" stop-opacity="0.22" />
        <stop offset="1" stop-color="#000" stop-opacity="0" />
      </radialGradient>
    </defs>
    <template v-if="saucer">
      <ellipse cx="58" cy="62" rx="50" ry="47" :fill="url('shadow')" />
      <circle cx="56" cy="58" r="46" :fill="url('saucer')" class="edge" />
      <circle cx="56" cy="58" r="37" class="saucer-ring" />
    </template>
    <path class="handle" d="M88 50h8a8 8 0 0 1 0 16h-8" />
    <circle cx="56" cy="58" r="33" :fill="url('cup')" class="edge" />
    <circle cx="56" cy="58" r="28" :fill="url('crema')" />
    <path
      d="M56 75.5c-10.5-7-14.6-11.6-14.6-16.9a7.3 7.3 0 0 1 14.6-1.8 7.3 7.3 0 0 1 14.6 1.8c0 5.3-4.1 9.9-14.6 16.9z"
      :fill="url('foam')"
    />
    <path class="pull" d="M56 46v30" />
    <path class="rim-hl" d="M33 44a27 27 0 0 1 14-11" />
    <g v-if="steam" class="steam">
      <path class="wisp w1" d="M47 24q-2-3 0-6t0-6" />
      <path class="wisp w2" d="M57 22q-2-3 0-6t0-6" />
      <path class="wisp w3" d="M66 24q-2-3 0-6t0-6" />
    </g>
  </svg>
</template>

<style scoped>
.latte-top {
  display: block;
  flex: none;
}
.edge {
  stroke: #b9b2a7;
  stroke-width: 0.8;
}
.saucer-ring {
  fill: none;
  stroke: #d8d2c8;
  stroke-width: 0.8;
}
.handle {
  fill: none;
  stroke: #e9e4dc;
  stroke-width: 5;
  stroke-linecap: round;
}
.pull {
  stroke: #efe2cd;
  stroke-width: 1.2;
  stroke-linecap: round;
  opacity: 0.8;
}
.rim-hl {
  fill: none;
  stroke: #fff;
  stroke-width: 2;
  stroke-linecap: round;
  opacity: 0.9;
}
.wisp {
  fill: none;
  stroke: var(--text-3);
  stroke-width: 1.5;
  stroke-linecap: round;
  opacity: 0;
  animation: rise 2.6s ease-in-out infinite;
}
.wisp.w2 {
  animation-delay: 0.7s;
}
.wisp.w3 {
  animation-delay: 1.4s;
}
@keyframes rise {
  0% {
    transform: translateY(3px);
    opacity: 0;
  }
  40% {
    opacity: 0.8;
  }
  100% {
    transform: translateY(-6px);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .wisp {
    animation: none;
    opacity: 0.7;
  }
}
</style>
