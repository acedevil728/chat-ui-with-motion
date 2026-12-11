<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 칩 안의 스캔 체인. 단계 하나 = 플립플롭(FF) 하나, SI → SO 지그재그 순서.
// 단계 수는 Agent 마다 다르다 (3~10개) — 행 수·간격·크기를 개수에서 계산한다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const LANE = 97 // SO 로 나가는 아래쪽 배선
const TURN = 16 // 줄 끝에서 꺾이는 배선까지 거리
const SO_X = 140
const PINS = [16, 28, 40, 52, 64, 76, 88, 100, 112, 124]

type Pt = [number, number]

// 대략적인 글자 폭으로 잘라 줄임표를 붙인다 (한글은 넓게)
function fit(text: string, maxW: number, fs: number) {
  const w = (ch: string) => (ch.charCodeAt(0) >= 0x1100 ? fs * 0.95 : ch === ' ' || ch === '·' ? fs * 0.32 : fs * 0.58)
  let total = 0
  for (const ch of text) total += w(ch)
  if (total <= maxW) return text
  let out = ''
  let used = w('…')
  for (const ch of text) {
    if (used + w(ch) > maxW) break
    out += ch
    used += w(ch)
  }
  return out.trimEnd() + '…'
}

const shortOf = (s: { short?: string; title?: string }, i: number) => s.short || s.title || `단계 ${i + 1}`

const layout = computed(() => {
  const steps = props.steps
  const n = steps.length
  const rows = n <= 2 ? 1 : n <= 6 ? 2 : 3
  const cols = Math.max(1, Math.ceil(n / rows))
  const k = n <= 4 ? 1.33 : n <= 6 ? 1.15 : 1 // 단계가 적으면 FF 를 크게
  const span = cols === 1 ? 0 : cols === 2 ? 60 : 84
  const x0 = 70 - span / 2
  const pitch = cols > 1 ? span / (cols - 1) : 0
  const rowsY = rows === 1 ? [52] : rows === 2 ? [36, 70] : [26, 54, 82]
  const half = 6 * k
  const turnX = (dir: number) => (dir > 0 ? x0 + span + TURN : x0 - TURN)
  const labelW = Math.min(44, cols > 1 ? pitch - 4 : 60)

  const pts: Pt[] = [[0, rowsY[0]]]
  let running = 0
  const nodes = steps.map((s, i) => {
    const r = Math.floor(i / cols)
    const j = i % cols
    const dir = r % 2 === 0 ? 1 : -1
    const x = x0 + (dir > 0 ? j : cols - 1 - j) * pitch
    const y = rowsY[r]
    if (j === 0 && r > 0) {
      const tx = turnX(-dir)
      pts.push([tx, rowsY[r - 1]], [tx, y])
    }
    pts.push([x, y])
    const a2a = s.kind === 'delegate' || !!s.agent
    const name = s.agent?.name || '외부 IP'

    // 진행 중인 FF 로 들어오는 비트 (최대 3개 FF, FF 당 3개)
    const bits: { gx: number; gy: number; dx: number; dy: number; turn: boolean; one: boolean; delay: string; sx: number; sy: number }[] = []
    if (s.status === 'running' && running < 3) {
      running++
      const endX = x - dir * (half + 2.5)
      let gx: number, gy: number, dx: number, dy: number, turn: boolean
      if (j === 0 && r > 0) {
        gx = turnX(-dir)
        gy = y - 16
        dx = endX - gx
        dy = 16
        turn = true
      } else {
        const avail = i === 0 ? Math.abs(endX) : pitch - 2 * half - 3.5
        const travel = Math.max(6, Math.min(16, avail))
        gx = endX - dir * travel
        gy = y
        dx = dir * travel
        dy = 0
        turn = false
      }
      for (let b = 0; b < 3; b++) {
        const o = [0.2, 0.5, 0.8][b]
        // 모션 줄이기: 경로 위에 고르게 멈춰 둔 위치
        const sx = turn ? (o < 0.6 ? 0 : dx * ((o - 0.6) / 0.4)) : dx * o
        const sy = turn ? (o < 0.6 ? dy * (o / 0.6) : dy) : 0
        bits.push({ gx, gy, dx, dy, turn, one: (i + b) % 2 === 0, delay: `${(-o * 1.2).toFixed(2)}s`, sx, sy })
      }
    }
    return {
      ...s,
      x,
      y,
      dir,
      a2a,
      tag: fit(name, labelW, 6),
      active: s.key === props.activeStep,
      bits,
    }
  })
  if (nodes.length) {
    const last = nodes[nodes.length - 1]
    const ex = last.x + last.dir * TURN
    pts.push([ex, last.y], [ex, LANE], [SO_X, LANE])
  } else {
    pts.push([70, rowsY[0]], [70, LANE], [SO_X, LANE])
  }
  return { nodes, k, half, pts: pts.map((p) => p.join(',')).join(' '), siY: rowsY[0] }
})

const counts = computed(() => {
  const c = { ok: 0, warn: 0, fail: 0 }
  for (const s of props.steps) if (s.status === 'ok' || s.status === 'warn' || s.status === 'fail') c[s.status]++
  return c
})

const statusText = computed(() => {
  const steps = props.steps
  const n = steps.length
  const activeIdx = steps.findIndex((s) => s.key === props.activeStep)
  const idx = activeIdx >= 0 ? activeIdx : steps.findIndex((s) => s.status === 'running')
  if (props.state === 'done') {
    const { ok, warn, fail } = counts.value
    return `✓ 완료 · 통과 ${ok} · 고장 ${fail}${warn ? ` · 주의 ${warn}` : ''}`
  }
  if (props.state === 'error') {
    const f = steps.findIndex((s) => s.status === 'fail')
    const at = f >= 0 ? f : idx
    return fit(`✕ 오류 · ${at >= 0 ? shortOf(steps[at], at) : '중단됨'}`, 132, 8.5)
  }
  if (props.state === 'running') {
    return fit(`시프트 중 · ${idx >= 0 ? `${idx + 1}/${n} ${shortOf(steps[idx], idx)}` : `${n}단계`}`, 132, 8.5)
  }
  return `대기 · ${n}단계`
})

const pct = computed(() => Math.max(0, Math.min(1, props.progress)))
const bypass = computed(() => {
  const a = layout.value.half + 3
  const h = 12 * layout.value.k
  return `M${-a} 0C${-a} ${-h} ${a} ${-h} ${a} 0`
})
const label = computed(() => `스캔 체인 진행 ${Math.round(pct.value * 100)}%, ${props.steps.length}단계. ${statusText.value}`)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="4" y="128" width="132" height="4" rx="2" /></clipPath>
    </defs>
    <!-- 칩 몸체와 핀 -->
    <g class="pins">
      <line v-for="p in PINS" :key="'t' + p" :x1="p" y1="2" :x2="p" y2="6" />
      <line v-for="p in PINS" :key="'b' + p" :x1="p" y1="104" :x2="p" y2="108" />
    </g>
    <rect x="8" y="6" width="124" height="98" rx="5" class="die" />
    <text x="0" :y="layout.siY - 4" class="pin-label">SI</text>
    <text x="140" :y="LANE - 4" text-anchor="end" class="pin-label">SO</text>
    <!-- 스캔 체인 배선 -->
    <polyline :points="layout.pts" class="wire" />

    <!-- 플립플롭 = 단계 -->
    <g
      v-for="s in layout.nodes"
      :key="s.key"
      :transform="`translate(${s.x} ${s.y})`"
      :class="['ff', s.status, { active: s.active, a2a: s.a2a }]"
    >
      <g v-if="s.a2a" class="wrap">
        <rect :x="-10 * layout.k" :y="-10 * layout.k" :width="20 * layout.k" :height="20 * layout.k" rx="2" />
        <text :y="-10 * layout.k - 2" text-anchor="middle">{{ s.tag }}</text>
      </g>
      <path v-if="s.status === 'skipped'" :d="bypass" class="bypass" />
      <g :transform="`scale(${layout.k})`">
        <rect x="-6" y="-6" width="12" height="12" rx="1.5" class="box" />
        <path v-if="s.status === 'pending' || s.status === 'running' || s.status === 'skipped'" d="M-2.5 6L0 3.4L2.5 6" class="clk" />
        <path v-if="s.status === 'ok'" d="M-3 0.2L-0.9 2.4L3 -2.4" class="mark" />
        <path v-else-if="s.status === 'fail'" d="M-2.6 -2.6L2.6 2.6M2.6 -2.6L-2.6 2.6" class="mark" />
        <g v-else-if="s.status === 'warn'">
          <path d="M0 -3.4V0.6" class="mark" />
          <circle cx="0" cy="2.9" r="1" class="dot" />
        </g>
      </g>
    </g>

    <!-- 진행 중 FF 로 시프트되어 들어가는 비트 -->
    <template v-for="s in layout.nodes" :key="'bits' + s.key">
      <g v-for="(b, bi) in s.bits" :key="bi" :transform="`translate(${b.gx} ${b.gy})`">
        <rect
          x="-1.75"
          y="-1.75"
          width="3.5"
          height="3.5"
          rx="0.8"
          :class="['bit', b.one ? 'one' : 'zero', { turn: b.turn }]"
          :style="{ '--dx': b.dx + 'px', '--dy': b.dy + 'px', '--sx': b.sx + 'px', '--sy': b.sy + 'px', animationDelay: b.delay }"
        />
      </g>
    </template>

    <!-- 상태 줄 + 진행 막대 -->
    <text x="4" y="120" class="status">{{ statusText }}</text>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="4" y="128" width="132" height="4" class="bar-bg" />
      <rect x="4" y="128" width="132" height="4" class="bar" :style="{ transform: `scaleX(${pct})` }" />
    </g>
  </svg>
</template>

<style scoped>
.pins line { stroke: var(--border-strong); stroke-width: 1.4; }
.die { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.2; }
.done .die { stroke: var(--ok); stroke-width: 1.6; }
.error .die { stroke: var(--fail); stroke-width: 1.6; }
.pin-label { font-size: 6px; font-weight: 700; fill: var(--text-3); }
.wire { fill: none; stroke: var(--text-3); stroke-width: 1.1; stroke-linejoin: round; }

.box { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.clk { fill: none; stroke: var(--text-3); stroke-width: 0.9; stroke-linejoin: round; }
.ff.running .box { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.7; }
.ff.running .clk { stroke: var(--accent); }
.ff.ok .box { fill: var(--ok); stroke: var(--ok); }
.ff.warn .box { fill: var(--warn); stroke: var(--warn); }
.ff.fail .box { fill: var(--fail); stroke: var(--fail); }
.ff.skipped .box { fill: var(--surface-2); stroke: var(--text-3); stroke-dasharray: 2 1.6; }
.ff.skipped { opacity: 0.6; }
.ff.active:not(.running) .box { stroke: var(--text); stroke-width: 1.6; }
.mark { fill: none; stroke: var(--surface); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.dot { fill: var(--surface); }
.bypass { fill: none; stroke: var(--text-3); stroke-width: 1; stroke-dasharray: 2 1.5; }

.wrap rect { fill: var(--info); fill-opacity: 0.08; stroke: var(--info); stroke-width: 1; stroke-dasharray: 2.5 1.8; }
.wrap text { font-size: 6px; font-weight: 700; fill: var(--info); stroke: var(--surface-2); stroke-width: 2.5px; paint-order: stroke; }

.bit { stroke-width: 0.8; animation: shift 1.2s linear infinite; }
.bit.turn { animation-name: shift-turn; }
.bit.one { fill: var(--accent); stroke: var(--accent); }
.bit.zero { fill: var(--surface); stroke: var(--accent); }

.status { font-size: 8.5px; font-weight: 600; fill: var(--text-2); }
.done .status { fill: var(--ok); }
.error .status { fill: var(--fail); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes shift {
  0% { transform: translate(0, 0); opacity: 0; }
  15% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translate(var(--dx), 0); opacity: 0; }
}
@keyframes shift-turn {
  0% { transform: translate(0, 0); opacity: 0; }
  15% { opacity: 1; }
  70% { transform: translate(0, var(--dy)); }
  85% { opacity: 1; }
  100% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .bit { animation: none; opacity: 1; transform: translate(var(--sx), var(--sy)); }
  .bar { transition: none; }
}
</style>
