<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
// 위쪽 큰 구름에서 컨테이너 상자 8개가 차례로 내려와 아래 서버 랙 3대로 들어가며 사라짐
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const racks = [52, 112, 172].map((cx) => ({ x: cx - 23, cx }))
// 상자: 출발 x (구름 아래), 가는 랙 방향(l·m·r), 지연(초)
const boxes = [
  { x: 96, dir: 'l' }, { x: 106, dir: 'm' }, { x: 122, dir: 'r' }, { x: 100, dir: 'l' },
  { x: 114, dir: 'm' }, { x: 126, dir: 'r' }, { x: 110, dir: 'm' }, { x: 92, dir: 'l' },
].map((b, i) => ({ ...b, delay: `${(i * 0.6).toFixed(1)}s` }))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="구름에서 컨테이너가 서버 랙으로 배포되는 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <!-- 서버 랙 3대 (정지 그림: 이미 들어간 컨테이너 포함) -->
    <g v-for="(r, ri) in racks" :key="r.cx">
      <rect :x="r.x" y="64" width="46" height="40" rx="4" class="rack" />
      <g v-for="u in 3" :key="u">
        <line :x1="r.x" :y1="64 + u * 10" :x2="r.x + 46" :y2="64 + u * 10" class="unit-line" />
        <circle :cx="r.x + 6" :cy="59 + u * 10 + 10" r="1.6" class="led" />
        <rect
          v-for="c in (u + ri) % 3 + 1"
          :key="c"
          :x="r.x + 10 + (c - 1) * 11"
          :y="56 + u * 10 + 10"
          width="9"
          height="6"
          rx="1"
          class="placed"
        />
      </g>
    </g>
    <!-- 내려오는 컨테이너 -->
    <g v-for="(b, i) in boxes" :key="i" :transform="`translate(${b.x} 36)`">
      <rect width="12" height="8" rx="1.5" :class="['box', b.dir]" :style="{ animationDelay: b.delay }" />
    </g>
    <!-- 큰 구름 (상자가 그 뒤에서 나오도록 맨 위에) -->
    <path class="cloud" d="M88 42 H136 A11 11 0 0 0 138 20.2 A16 16 0 0 0 107 16 A17 17 0 0 0 88 42 Z" />
    <path class="cloud-arrow" d="M112 36 V24 M107.5 28.5 L112 24 L116.5 28.5" />
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.rack { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1.2; }
.unit-line { stroke: var(--border-strong); stroke-width: 0.8; }
.led { fill: var(--ok); }
.placed { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 0.8; }
.cloud { fill: var(--surface); stroke: var(--accent); stroke-width: 2.2; stroke-linejoin: round; }
.cloud-arrow { fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.box { fill: var(--accent); opacity: 0; animation: 4.8s ease-in-out infinite; }
.box.l { animation-name: drop-l; }
.box.m { animation-name: drop-m; }
.box.r { animation-name: drop-r; }
@keyframes drop-l {
  0% { transform: translate(0, 0); opacity: 0; }
  12% { opacity: 1; }
  60% { opacity: 1; }
  75%, 100% { transform: translate(-46px, 32px); opacity: 0; }
}
@keyframes drop-m {
  0% { transform: translate(0, 0); opacity: 0; }
  12% { opacity: 1; }
  60% { opacity: 1; }
  75%, 100% { transform: translate(0, 32px); opacity: 0; }
}
@keyframes drop-r {
  0% { transform: translate(0, 0); opacity: 0; }
  12% { opacity: 1; }
  60% { opacity: 1; }
  75%, 100% { transform: translate(46px, 32px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .box { animation: none; opacity: 0; } }
</style>
