<script setup lang="ts">
// 노광 진행 맵: Scanner 슬릿이 지나간 shot에 회로 패턴이 드러난다 (§7.9).
// 같은 die(SVG symbol)를 모든 shot에 반복 사용한다 = 같은 패턴을 반복 노광.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 132 })
const running = computed(() => props.state === 'running')
const failed = computed(() => props.state === 'error')

const N = 8
const PITCH = 17.5
const ORIGIN = 80 - (N * PITCH) / 2
const R = 73
const uid = useId()
const dieId = `die-${uid}`
const clipId = `wafer-${uid}`

interface Shot {
  key: string
  x: number
  y: number
  col: number
  row: number
}

// 웨이퍼 원 안에 들어오는 shot만 (모서리 하나라도 원 안)
const shots: Shot[] = []
for (let row = 0; row < N; row++) {
  for (let col = 0; col < N; col++) {
    const x = ORIGIN + col * PITCH
    const y = ORIGIN + row * PITCH
    const corners = [
      [x, y],
      [x + PITCH, y],
      [x, y + PITCH],
      [x + PITCH, y + PITCH],
    ]
    const inside = corners.filter(([cx, cy]) => Math.hypot(cx! - 80, cy! - 80) < R).length
    if (inside >= 2) shots.push({ key: `${row}-${col}`, x, y, col, row })
  }
}

const p = computed(() => Math.min(1, Math.max(0, props.progress)))
const exposedCols = computed(() => Math.round(p.value * N))
const slitX = computed(() => ORIGIN + exposedCols.value * PITCH - 2)
const showSlit = computed(() => running.value && p.value < 1)
</script>

<template>
  <svg
    class="shotmap"
    :class="{ running, failed }"
    :width="size"
    :height="size"
    viewBox="0 0 160 160"
    role="img"
    :aria-label="`노광 진행 ${Math.round(p * 100)}%`"
  >
    <defs>
      <symbol :id="dieId" viewBox="0 0 17 17">
        <rect width="17" height="17" style="fill: var(--die-bg)" />
        <path
          d="M1.5 3.5h4.5v2.5h3M1.5 8.5h3v4.5h4.5M8.5 1.5v3M12.5 3v4h3M12.5 10v5M3.5 13v2.5M10.5 15.5v-2.5h5"
          style="fill: none; stroke: var(--die-trace); stroke-width: 0.6"
        />
        <rect x="6.2" y="6.2" width="5" height="5" rx="0.4" style="fill: var(--die-core); stroke: var(--die-via); stroke-width: 0.45" />
        <path d="M7.4 7.6h2.6M7.4 8.7h2.6M7.4 9.8h2.6" style="stroke: var(--die-via); stroke-width: 0.3" />
        <circle cx="1.5" cy="3.5" r="0.65" style="fill: var(--die-via)" />
        <circle cx="8.5" cy="1.5" r="0.65" style="fill: var(--die-via)" />
        <circle cx="15.5" cy="7" r="0.65" style="fill: var(--die-via)" />
        <circle cx="12.5" cy="15" r="0.65" style="fill: var(--die-via)" />
        <circle cx="3.5" cy="15.5" r="0.65" style="fill: var(--die-via)" />
      </symbol>
      <clipPath :id="clipId">
        <circle cx="80" cy="80" :r="R" />
      </clipPath>
    </defs>

    <circle cx="80" cy="80" r="76" class="wafer" />
    <g :clip-path="`url(#${clipId})`">
      <g
        v-for="s in shots"
        :key="s.key"
        class="shot"
        :class="{ on: s.col < exposedCols }"
        :style="{ '--d': `${s.row * 35}ms` }"
      >
        <rect :x="s.x + 0.6" :y="s.y + 0.6" :width="PITCH - 1.2" :height="PITCH - 1.2" class="blank" />
        <use :href="`#${dieId}`" :x="s.x + 0.6" :y="s.y + 0.6" :width="PITCH - 1.2" :height="PITCH - 1.2" class="die" />
      </g>
      <g v-if="showSlit" class="slit" :style="{ transform: `translateX(${slitX}px)` }">
        <rect x="-5" y="0" width="14" height="160" class="glow" />
        <rect x="0" y="0" width="4" height="160" class="beam" />
      </g>
    </g>
    <path d="M76 155.5h8" class="notch" />
  </svg>
</template>

<style scoped>
.shotmap {
  display: block;
  flex: none;
}
.wafer {
  fill: var(--wafer);
  stroke: var(--wafer-edge);
  stroke-width: 1.2;
}
.notch {
  stroke: var(--bg);
  stroke-width: 3;
}
.blank {
  fill: var(--surface-3);
  opacity: 0.75;
}
.die {
  clip-path: inset(0 100% 0 0);
  transition: clip-path 0.45s ease-out var(--d, 0ms);
}
.on .die {
  clip-path: inset(0 0 0 0);
}
.failed .on .die {
  filter: grayscale(0.7);
  opacity: 0.7;
}
.slit {
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}
.beam {
  fill: #ef9f27;
}
.glow {
  fill: #ef9f27;
  opacity: 0.18;
}
.running .slit .beam {
  animation: flicker 1.1s ease-in-out infinite;
}
@keyframes flicker {
  50% {
    opacity: 0.7;
  }
}
@media (prefers-reduced-motion: reduce) {
  .die,
  .slit {
    transition: none;
  }
}
</style>
