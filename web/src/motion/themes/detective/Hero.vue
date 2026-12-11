<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 = 2배): 수사 보드 위 단서 카드 5장, 빨간 실이 천천히 이어지고 돋보기가 카드 위를 떠다닌다
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

// 핀 위치(카드 윗변 가운데)와 기울기 — 장식용 고정 배치
const W = 26
const H = 32
const cards = [
  { x: 30, y: 18, rot: -3, pin: 'ok' },
  { x: 72, y: 50, rot: 3, pin: 'ok' },
  { x: 113, y: 16, rot: -2, pin: 'fail' },
  { x: 154, y: 48, rot: 4, pin: 'run', photo: true },
  { x: 194, y: 20, rot: -4, pin: 'wait' },
]
const yarn = cards
  .map((c, i) => (i === 0 ? `M${c.x} ${c.y}` : `Q${(cards[i - 1].x + c.x) / 2} ${Math.max(cards[i - 1].y, c.y) + 8} ${c.x} ${c.y}`))
  .join(' ')
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="원인 추적: 단서 카드를 빨간 실로 잇는 수사 보드" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <g class="dots">
      <circle v-for="k in 12" :key="k" :cx="12 + ((k * 53) % 200)" :cy="12 + ((k * 37) % 88)" r="0.9" />
    </g>

    <g v-for="(c, i) in cards" :key="i" :transform="`translate(${c.x} ${c.y}) rotate(${c.rot})`" class="card">
      <ellipse v-if="c.pin === 'fail'" cx="0" :cy="H / 2" :rx="W / 2 + 5" :ry="H / 2 + 5" class="cause" />
      <rect :x="-W / 2" y="0" :width="W" :height="H" rx="1.5" :class="['paper', { remote: c.photo }]" />
      <template v-if="c.photo">
        <rect :x="-W / 2 + 2.5" y="3.5" :width="W - 5" height="18" class="photo" />
        <circle cx="0" cy="10.5" r="3" class="who" />
        <path d="M-5.5 21.5Q0 13 5.5 21.5Z" class="who" />
      </template>
      <template v-else>
        <line :x1="-W / 2 + 3" y1="8" :x2="W / 2 - 6" y2="8" class="scribble" />
        <line :x1="-W / 2 + 3" y1="13" :x2="W / 2 - 4" y2="13" class="scribble" />
        <line :x1="-W / 2 + 3" y1="18" :x2="W / 2 - 9" y2="18" class="scribble" />
      </template>
    </g>

    <path :d="yarn" pathLength="1" class="yarn" />

    <g v-for="(c, i) in cards" :key="'p' + i" :class="['pin', c.pin]">
      <circle :cx="c.x" :cy="c.y" r="3.2" class="head" />
      <circle :cx="c.x - 1" :cy="c.y - 1" r="1" class="shine" />
    </g>

    <g class="glass">
      <circle cx="40" cy="64" r="11" class="lens" />
      <line x1="47.8" y1="71.8" x2="55" y2="79" class="handle" />
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.dots circle { fill: var(--text-3); opacity: 0.3; }
.paper { fill: var(--surface); stroke: var(--border-strong); stroke-width: 0.8; }
.paper.remote { stroke: var(--info); stroke-width: 1; }
.photo { fill: var(--surface-3); }
.who { fill: var(--info); opacity: 0.85; }
.scribble { stroke: var(--border-strong); stroke-width: 1.2; stroke-linecap: round; opacity: 0.7; }
.cause { fill: none; stroke: var(--fail); stroke-width: 1.5; }

/* 빨간 실 — 테마 고유 물체라 고정색 */
.yarn {
  fill: none; stroke: #d6403f; stroke-width: 1.5; stroke-linecap: round;
  stroke-dasharray: 1; stroke-dashoffset: 0;
  animation: trace 9s ease-in-out infinite;
}
@keyframes trace {
  0% { stroke-dashoffset: 1; opacity: 1; }
  60%, 85% { stroke-dashoffset: 0; opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}

.pin .head { stroke: var(--surface); stroke-width: 0.6; fill: var(--text-3); }
.pin.ok .head { fill: var(--ok); }
.pin.fail .head { fill: var(--fail); }
.pin.run .head { fill: var(--accent); }
.pin .shine { fill: var(--surface); opacity: 0.55; }

.lens { fill: var(--accent-soft); fill-opacity: 0.35; stroke: var(--accent); stroke-width: 2.4; }
.handle { stroke: var(--accent); stroke-width: 3.6; stroke-linecap: round; }
.glass { transform-box: fill-box; transform-origin: center; animation: drift 10s ease-in-out infinite; }
@keyframes drift {
  0%, 100% { transform: translate(0, 0); }
  30% { transform: translate(70px, -30px); }
  55% { transform: translate(112px, -6px); }
  80% { transform: translate(48px, -4px); }
}
@media (prefers-reduced-motion: reduce) {
  .yarn, .glass { animation: none; }
}
</style>
