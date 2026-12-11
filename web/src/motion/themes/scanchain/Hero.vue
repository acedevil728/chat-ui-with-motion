<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 스캔 체인 3줄이 있는 칩. 왼쪽 SI 핀에서 비트가 밀려 들어와
// 지그재그 체인을 지나 오른쪽 비교기(✓)로 나감. 움직이는 요소 13개 (비트 12 + ✓)
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const CHAINS = [32, 56, 80]
const FF_X = [60, 84, 108, 132, 156]
const ZIG = [-5, 5, -5, 5, -5]
const PINS = [48, 60, 72, 84, 96, 108, 120, 132, 144, 156, 168]
// 체인 한 줄의 경로 (줄 기준 좌표) — @keyframes travel 과 같은 점
const PATH: [number, number][] = [[6, 0], [36, 0], ...FF_X.map((x, i) => [x, ZIG[i]] as [number, number]), [184, 0], [196, 0]]
const wire = PATH.map((p) => p.join(',')).join(' ')

// 모션 줄이기: 경로 위 비율 위치에 멈춰 둔다
function pointAt(frac: number) {
  const seg = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]))
  let d = frac * seg.reduce((a, b) => a + b, 0)
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) {
      const t = d / seg[i]
      return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * t, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * t]
    }
    d -= seg[i]
  }
  return PATH[PATH.length - 1]
}

const LOOP = 7
const bits = CHAINS.flatMap((cy, c) =>
  [0, 1, 2, 3].map((b) => {
    const frac = (b / 4 + c * 0.09) % 1
    const [sx, sy] = pointAt(Math.min(0.9, Math.max(0.08, frac)))
    return { key: `${c}-${b}`, cy, one: (b + c) % 2 === 0, delay: `${(-frac * LOOP).toFixed(2)}s`, sx, sy }
  }),
)
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="스캔 체인: 비트가 칩 안의 플립플롭 체인을 지나 비교기에서 통과 확인" class="hero">
    <g class="pins">
      <line v-for="p in PINS" :key="'t' + p" :x1="p" y1="7" :x2="p" y2="12" />
      <line v-for="p in PINS" :key="'b' + p" :x1="p" y1="100" :x2="p" y2="105" />
    </g>
    <rect x="36" y="12" width="148" height="88" rx="8" class="die" />

    <g v-for="cy in CHAINS" :key="cy" :transform="`translate(0 ${cy})`">
      <text x="4" y="-3" class="pin-label">SI</text>
      <polyline :points="wire" class="wire" />
      <g v-for="(x, i) in FF_X" :key="x">
        <rect :x="x - 5" :y="ZIG[i] - 4" width="10" height="8" rx="1.2" class="ff" />
        <path :d="`M${x - 2} ${ZIG[i] + 4}L${x} ${ZIG[i] + 2}L${x + 2} ${ZIG[i] + 4}`" class="clk" />
      </g>
    </g>

    <!-- 비교기 -->
    <rect x="196" y="22" width="22" height="68" rx="4" class="cmp" />
    <text x="207" y="18" text-anchor="middle" class="cmp-label">비교</text>
    <g class="verdict">
      <circle cx="207" cy="56" r="7" class="ok-badge" />
      <path d="M203.6 56.2l2.4 2.4 4.2-4.6" class="ok-mark" />
    </g>

    <!-- 시프트되는 비트 -->
    <g v-for="b in bits" :key="b.key" :transform="`translate(0 ${b.cy})`">
      <rect
        x="-2"
        y="-2"
        width="4"
        height="4"
        rx="0.9"
        :class="['bit', b.one ? 'one' : 'zero']"
        :style="{ animationDelay: b.delay, '--sx': b.sx + 'px', '--sy': b.sy + 'px' }"
      />
    </g>
  </svg>
</template>

<style scoped>
.pins line { stroke: var(--border-strong); stroke-width: 2; }
.die { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.4; }
.pin-label { font-size: 7px; font-weight: 700; fill: var(--text-3); }
.wire { fill: none; stroke: var(--accent); stroke-width: 1.3; stroke-linejoin: round; opacity: 0.55; }
.ff { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.clk { fill: none; stroke: var(--text-3); stroke-width: 0.8; }
.cmp { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.4; }
.cmp-label { font-size: 7px; font-weight: 700; fill: var(--text-2); }
.ok-badge { fill: var(--ok); }
.ok-mark { fill: none; stroke: var(--surface); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.verdict { transform-box: fill-box; transform-origin: center; animation: beat 3.5s ease-in-out infinite; }
.bit { stroke: var(--accent); stroke-width: 0.9; opacity: 0; animation: travel 7s linear infinite; }
.bit.one { fill: var(--accent); }
.bit.zero { fill: var(--surface); }
/* PATH 의 점과 같은 위치·비율 (구간 길이 비례) */
@keyframes travel {
  0% { transform: translate(6px, 0); opacity: 0; }
  4% { opacity: 1; }
  15.1% { transform: translate(36px, 0); }
  27.4% { transform: translate(60px, -5px); }
  40.5% { transform: translate(84px, 5px); }
  53.5% { transform: translate(108px, -5px); }
  66.6% { transform: translate(132px, 5px); }
  79.7% { transform: translate(156px, -5px); }
  94% { transform: translate(184px, 0); opacity: 1; }
  100% { transform: translate(196px, 0); opacity: 0; }
}
@keyframes beat { 0%, 70%, 100% { transform: scale(1); } 82% { transform: scale(1.15); } }
@media (prefers-reduced-motion: reduce) {
  .bit { animation: none; opacity: 1; transform: translate(var(--sx), var(--sy)); }
  .verdict { animation: none; }
}
</style>
