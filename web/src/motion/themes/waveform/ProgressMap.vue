<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 파형 뷰어. 단계 하나 = 신호 한 줄, 오른쪽 끝 = assertion 결과.
// 단계 수는 Agent 마다 다르다 (3~10개) — 줄 높이를 단계 수로 나눠 정한다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'
import { useReducedMotion } from '../../shared/reducedMotion'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게
const reduced = useReducedMotion()

type Step = ProgressMapProps['steps'][number]
type Pt = [number, number]

// 배치: 신호 이름 칸 | 파형 칸 (8칸 시간 격자) | assertion 칸
const X0 = 45
const X1 = 125
const CW = (X1 - X0) / 8
const XF = X0 + 5 * CW // 실패 시 빨간 구간 시작
const MX = 131
const RT = 11
const RH = 99
const DRAW = 0.85 // 한 주기 중 그리는 구간 (나머지는 멈춤)
const DUR = '3s'
const PATTERNS = [
  [0, 1, 1, 0, 1, 0, 0, 1],
  [1, 0, 1, 1, 0, 0, 1, 0],
  [0, 0, 1, 0, 1, 1, 0, 1],
  [1, 1, 0, 1, 0, 1, 1, 0],
  [0, 1, 0, 0, 1, 1, 0, 1],
  [1, 0, 0, 1, 1, 0, 1, 0],
]
const HEX = ['3F', 'A0', '1C', 'E7', '5B', '92', '0D', 'C4']
const BUS_KINDS = new Set(['db', 'llm', 'code', 'report'])
const BUS_EDGES = [X0 + 2 * CW, X0 + 4 * CW, X0 + 6 * CW]

const rd = (v: number) => Math.round(v * 100) / 100
const toPath = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${rd(p[0])} ${rd(p[1])}`).join(' ')
const dedupe = (pts: Pt[]) => pts.filter((p, i) => !i || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1])
const segLen = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1])
function cumulative(pts: Pt[]) {
  const c = [0]
  for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + segLen(pts[i - 1], pts[i]))
  return c
}
function xAt(pts: Pt[], frac: number) {
  const c = cumulative(pts)
  const target = c[c.length - 1] * frac
  for (let i = 1; i < pts.length; i++) {
    if (c[i] >= target) {
      const t = c[i] === c[i - 1] ? 0 : (target - c[i - 1]) / (c[i] - c[i - 1])
      return pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t
    }
  }
  return pts[pts.length - 1][0]
}

/** 디지털 신호: 칸마다 0/1, glitch 면 4번째 칸에 짧은 튐 */
function digital(bits: number[], xa: number, xb: number, hi: number, lo: number, glitch = false): Pt[] {
  const lv = (b: number) => (b ? hi : lo)
  const pts: Pt[] = []
  for (let k = 0; k < 8; k++) {
    const c0 = X0 + k * CW
    if (c0 + CW <= xa || c0 >= xb) continue
    const y = lv(bits[k])
    const sx = Math.max(c0, xa)
    if (!pts.length) pts.push([sx, y])
    else {
      const ly = pts[pts.length - 1][1]
      pts.push([sx, ly])
      if (ly !== y) pts.push([sx, y])
    }
    if (glitch && k === 4) {
      const g = c0 + CW * 0.45
      const o = y === hi ? lo : hi
      pts.push([g, y], [g, o], [g + 1.6, o], [g + 1.6, y])
    }
  }
  pts.push([xb, pts[pts.length - 1][1]])
  return dedupe(pts)
}

/** 버스(육각형 구간): 위·아래 선 두 개가 경계에서 엇갈린다 */
function bus(xa: number, xb: number, yt: number, yb: number, top: boolean, extra: number[] = []): Pt[] {
  const s = 1.5
  const edges = [...BUS_EDGES, ...extra].filter((b) => b > xa + s && b < xb - s).sort((a, b) => a - b)
  let y = top ? yt : yb
  const pts: Pt[] = [[xa, y]]
  for (const b of edges) {
    pts.push([b - s, y])
    y = y === yt ? yb : yt
    pts.push([b + s, y])
  }
  pts.push([xb, y])
  return dedupe(pts)
}

const textW = (s: string, f: number) => [...s].reduce((w, ch) => w + (ch.charCodeAt(0) > 0x2e80 ? f : f * 0.6), 0)
function fit(s: string, f: number, w: number) {
  if (textW(s, f) <= w) return s
  const chars = [...s]
  while (chars.length > 1 && textW(chars.join('') + '…', f) > w) chars.pop()
  return chars.join('') + '…'
}

const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent

const rows = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const h = Math.min(30, RH / n)
  const top = RT + (RH - h * n) / 2
  const amp = Math.min(h * 0.3, 8)
  const f = Math.max(5.8, Math.min(8.5, h * 0.62))
  return props.steps.map((s, i) => {
    const y0 = top + i * h
    const ym = y0 + h / 2
    const hi = ym - amp
    const lo = ym + amp
    const a2a = isA2A(s)
    const isBus = BUS_KINDS.has(s.kind ?? '')
    const fail = s.status === 'fail'
    const glitch = s.status === 'warn'
    const end = fail ? XF : X1
    const bits = PATTERNS[i % PATTERNS.length]
    const extra = glitch ? [X0 + 3 * CW, X0 + 3 * CW + 3] : []
    const lines = isBus ? [bus(X0, end, hi, lo, true, extra), bus(X0, end, hi, lo, false, extra)] : [digital(bits, X0, end, hi, lo, glitch)]
    const red = !fail ? [] : isBus ? [bus(XF, X1, hi, lo, true), bus(XF, X1, hi, lo, false)] : [digital(bits, XF, X1, hi, lo)]
    const cum = cumulative(lines[0])
    const len = cum[cum.length - 1]
    const name = s.short || s.title || `S${i + 1}`
    const tagF = Math.max(5.2, Math.min(6.5, h * 0.55))
    const agentName = fit(s.agent?.name || 'A2A', tagF, 30)
    const showHex = isBus && h >= 16 && ['ok', 'warn', 'fail'].includes(s.status)
    const bounds = [X0, ...BUS_EDGES, X1]
    // 값 글자는 glitch(2번째 구간)·꼬리표(1번째 구간)와 겹치지 않게 뺀다
    const hex = showHex
      ? bounds
          .slice(0, -1)
          .map((b, k) => ({ k, x: (b + bounds[k + 1]) / 2, v: HEX[(i * 3 + k) % HEX.length] }))
          .filter((t) => t.x < end - 6 && !(glitch && t.k === 1) && !(a2a && t.k === 0))
      : []
    return {
      key: s.key,
      status: s.status,
      active: s.key === props.activeStep,
      a2a,
      isBus,
      y0,
      ym,
      h,
      amp,
      f,
      name,
      label: fit(name, f, a2a ? 31 : 34),
      agentName,
      tagF,
      tagW: textW(agentName, tagF) + 4,
      tagH: Math.min(h - 1.5, tagF + 3),
      paths: lines.map(toPath),
      redPaths: red.map(toPath),
      pts: lines[0],
      cum,
      len: rd(len),
      hex,
      hexF: Math.min(6.5, amp * 1.3),
      mr: Math.min(h * 0.38, 5),
    }
  })
})

type Row = (typeof rows.value)[number]

const runningRow = computed(() => rows.value.find((r) => r.status === 'running' && r.active) ?? rows.value.find((r) => r.status === 'running'))
const animate = computed(() => !!runningRow.value && !reduced.value)

/** 커서: 실행 중인 줄의 그려지는 끝을 따라감 */
const cursor = computed(() => {
  const r = runningRow.value
  if (r) {
    const vals = r.pts.map((p) => `${rd(p[0])} 0`)
    const times = r.cum.map((c) => (r.len ? Math.min(1, (DRAW * c) / r.len) : 0).toFixed(4))
    return { x: xAt(r.pts, 0.6), values: [...vals, vals[vals.length - 1]].join(';'), keyTimes: [...times, '1'].join(';') }
  }
  const failed = rows.value.some((row) => row.status === 'fail')
  const x = props.state === 'idle' ? X0 : props.state === 'error' && failed ? XF : X1
  return { x, values: '', keyTimes: '' }
})

const dashValues = (r: Row) => `${r.len};0;0`
const dashKeyTimes = `0;${DRAW};1`

const counts = computed(() => {
  const c = { pass: 0, fail: 0 }
  for (const s of props.steps) {
    if (s.status === 'ok' || s.status === 'warn') c.pass++
    if (s.status === 'fail') c.fail++
  }
  return c
})
const statusText = computed(() => {
  const short = (r?: Row) => (r ? fit(r.name, 7.5, 40) : '')
  const active = rows.value.find((r) => r.active) ?? runningRow.value
  if (props.state === 'running') return active ? `시뮬레이션 중 · ${short(active)}` : '시뮬레이션 중'
  if (props.state === 'done') return `완료 · 통과 ${counts.value.pass} · 실패 ${counts.value.fail}`
  if (props.state === 'error') {
    const r = rows.value.find((row) => row.status === 'fail') ?? active
    return r ? `오류 · ${short(r)}` : '오류'
  }
  return `대기 · 신호 ${props.steps.length}개`
})
const pct = computed(() => Math.round(Math.max(0, Math.min(1, props.progress)) * 100))
const statusWord: Record<string, string> = { pending: '대기', running: '진행 중', ok: '통과', warn: '경고', fail: '실패', skipped: '건너뜀' }
const label = computed(
  () =>
    `파형 검증 ${statusText.value}, 진행 ${pct.value}%. ` +
    rows.value.map((r) => `${r.name}${r.a2a ? `(${r.agentName})` : ''} ${statusWord[r.status] ?? r.status}`).join(', '),
)
const grid = Array.from({ length: 9 }, (_, k) => X0 + k * CW)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-hatch'" patternUnits="userSpaceOnUse" width="4" height="4">
        <path d="M-1 1l2-2M0 4l4-4M3 5l2-2" class="hatch" />
      </pattern>
    </defs>

    <!-- 뷰어 창: 이름 칸 + 시간 격자 -->
    <rect x="2" y="2" width="136" height="110" rx="4" class="frame" />
    <line x1="41" y1="3" x2="41" y2="111" class="divider" />
    <g class="grid">
      <line v-for="x in grid" :key="'g' + x" :x1="x" y1="9" :x2="x" y2="110" />
    </g>
    <g class="ruler">
      <line v-for="x in grid" :key="'t' + x" :x1="x" y1="4" :x2="x" y2="7.5" />
    </g>

    <g v-for="r in rows" :key="r.key" :class="['row', r.status, { active: r.active, a2a: r.a2a }]">
      <rect v-if="r.active" x="3" :y="r.y0" width="134" :height="r.h" class="hl" />
      <rect v-if="r.a2a" x="3.5" :y="r.ym - r.h * 0.32" width="1.8" :height="r.h * 0.64" rx="0.9" class="port" />
      <text :x="r.a2a ? 7.5 : 5" :y="r.ym" :font-size="r.f" class="name">{{ r.label }}</text>

      <!-- 대기: 납작한 점선 -->
      <line v-if="r.status === 'pending'" :x1="X0" :y1="r.ym" :x2="X1" :y2="r.ym" class="flat" />

      <!-- 건너뜀: X 상태 띠 (빗금) -->
      <g v-else-if="r.status === 'skipped'" class="xband">
        <path
          :d="`M${X0} ${r.ym} L${X0 + 2} ${r.ym - r.amp} H${X1 - 2} L${X1} ${r.ym} L${X1 - 2} ${r.ym + r.amp} H${X0 + 2} Z`"
          :fill="'url(#' + uid + '-hatch)'"
        />
        <text v-if="r.h >= 16" :x="(X0 + X1) / 2" :y="r.ym" :font-size="r.hexF" class="xval">X</text>
      </g>

      <!-- 실행 중: 획을 그려 나감 -->
      <g v-else-if="r.status === 'running'" class="trace">
        <path
          v-for="(d, k) in r.paths"
          :key="k"
          :d="d"
          :stroke-dasharray="r.len + ' ' + (r.len + 4)"
          :stroke-dashoffset="animate ? r.len : rd(r.len * 0.4)"
        >
          <animate
            v-if="animate"
            :key="r.key + '-d'"
            attributeName="stroke-dashoffset"
            :values="dashValues(r)"
            :keyTimes="dashKeyTimes"
            :dur="DUR"
            begin="0s"
            repeatCount="indefinite"
          />
        </path>
      </g>

      <!-- 끝난 신호 -->
      <g v-else class="trace">
        <path v-for="(d, k) in r.paths" :key="k" :d="d" />
        <path v-for="(d, k) in r.redPaths" :key="'r' + k" :d="d" class="red" />
        <text v-for="t in r.hex" :key="t.x" :x="t.x" :y="r.ym" :font-size="r.hexF" class="hex">{{ t.v }}</text>
      </g>

      <!-- 다른 Agent 에서 온 신호: 포트 꼬리표 -->
      <g v-if="r.a2a" class="tag">
        <rect :x="X0 + 1" :y="r.ym - r.tagH / 2" :width="r.tagW" :height="r.tagH" rx="1.5" />
        <text :x="X0 + 3" :y="r.ym" :font-size="r.tagF">{{ r.agentName }}</text>
      </g>

      <!-- assertion 표시 -->
      <g v-if="r.status === 'ok'" class="mk ok">
        <circle :cx="MX" :cy="r.ym" :r="r.mr" />
        <path :d="`M${MX - r.mr * 0.5} ${r.ym} l${r.mr * 0.35} ${r.mr * 0.38} l${r.mr * 0.62} -${r.mr * 0.78}`" />
      </g>
      <g v-else-if="r.status === 'warn'" class="mk warn">
        <path :d="`M${MX} ${r.ym - r.mr * 1.05} L${MX + r.mr * 1.05} ${r.ym + r.mr * 0.85} H${MX - r.mr * 1.05} Z`" class="body" />
        <path :d="`M${MX} ${r.ym - r.mr * 0.4} v${r.mr * 0.6} M${MX} ${r.ym + r.mr * 0.5} v0.1`" />
      </g>
      <g v-else-if="r.status === 'fail'" class="mk fail">
        <rect :x="MX - r.mr" :y="r.ym - r.mr" :width="r.mr * 2" :height="r.mr * 2" rx="1.2" />
        <path :d="`M${MX - r.mr * 0.45} ${r.ym - r.mr * 0.45} l${r.mr * 0.9} ${r.mr * 0.9} m0 -${r.mr * 0.9} l-${r.mr * 0.9} ${r.mr * 0.9}`" />
      </g>
    </g>

    <!-- 시간 커서 -->
    <g class="cursor" :transform="`translate(${rd(cursor.x)} 0)`">
      <animateTransform
        v-if="animate && runningRow"
        :key="runningRow.key + '-c'"
        attributeName="transform"
        type="translate"
        :values="cursor.values"
        :keyTimes="cursor.keyTimes"
        :dur="DUR"
        begin="0s"
        repeatCount="indefinite"
      />
      <line x1="0" y1="8" x2="0" y2="111" />
      <path d="M-2.5 3h5l-2.5 4z" />
    </g>

    <!-- 상태 줄 + 진행 막대 -->
    <g class="status">
      <circle v-if="state === 'running'" cx="7" cy="120.5" r="2.4" class="dot" />
      <g v-else-if="state === 'done'" class="st ok">
        <circle cx="7" cy="120.5" r="3.4" />
        <path d="M5.4 120.6l1.1 1.2 2.1-2.5" />
      </g>
      <g v-else-if="state === 'error'" class="st fail">
        <rect x="3.6" y="117.1" width="6.8" height="6.8" rx="1" />
        <path d="M5.6 119.1l2.8 2.8m0-2.8l-2.8 2.8" />
      </g>
      <circle v-else cx="7" cy="120.5" r="2.4" class="dot idle" />
      <text x="13" y="120.8" class="line">{{ statusText }}</text>
      <text x="137" y="120.8" class="pct">{{ pct }}%</text>
    </g>
    <rect x="3" y="128" width="134" height="4" rx="2" class="bar-bg" />
    <rect x="3" y="128" width="134" height="4" rx="2" class="bar" :style="{ transform: `scaleX(${pct / 100})` }" />
  </svg>
</template>

<style scoped>
text { dominant-baseline: central; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.frame { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1; }
.done .frame { stroke: var(--ok); }
.error .frame { stroke: var(--fail); }
.divider { stroke: var(--border); stroke-width: 0.8; }
.grid line { stroke: var(--border); stroke-width: 0.4; stroke-dasharray: 1 2; }
.ruler line { stroke: var(--text-3); stroke-width: 0.6; }

.hl { fill: var(--accent-soft); opacity: 0.7; }
.name { fill: var(--text-2); }
.row.active .name { fill: var(--text); font-weight: 700; }
.row.pending .name, .row.skipped .name { fill: var(--text-3); }
.row.a2a .name { fill: var(--info); }
.port { fill: var(--info); }

.flat { stroke: var(--text-3); stroke-width: 1; stroke-dasharray: 2 2.5; opacity: 0.8; }
.hatch { stroke: var(--text-3); stroke-width: 0.6; }
.xband path { stroke: var(--text-3); stroke-width: 0.7; stroke-dasharray: 2 1.5; opacity: 0.6; }
.xval { fill: var(--text-3); text-anchor: middle; }

.trace path { fill: none; stroke-width: 1.2; stroke-linejoin: round; stroke-linecap: round; }
.running .trace path { stroke: var(--accent); stroke-width: 1.5; }
.ok .trace path { stroke: var(--ok); }
.warn .trace path { stroke: var(--warn); }
.fail .trace path { stroke: var(--text-2); }
.a2a .trace path { stroke: var(--info); }
.a2a.running .trace path { stroke-width: 1.5; }
.trace path.red { stroke: var(--fail); stroke-width: 2; }
.hex { fill: var(--text-2); text-anchor: middle; }

.tag rect { fill: var(--surface); stroke: var(--info); stroke-width: 0.7; }
.tag text { fill: var(--info); font-weight: 600; }
.pending .tag, .skipped .tag { opacity: 0.6; }

.mk path { fill: none; stroke: var(--surface); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.mk.ok circle { fill: var(--ok); }
.mk.warn .body { fill: var(--warn); stroke: var(--warn); stroke-width: 0.6; }
.mk.fail rect { fill: var(--fail); }

.cursor line { stroke: var(--accent); stroke-width: 1; opacity: 0.85; }
.cursor path { fill: var(--accent); }
.idle .cursor { opacity: 0.5; }
.done .cursor line, .done .cursor path { opacity: 0.4; }

.line { font-size: 7.5px; fill: var(--text-2); font-family: inherit; }
.done .line { fill: var(--ok); font-weight: 600; }
.error .line { fill: var(--fail); font-weight: 600; }
.pct { font-size: 7px; fill: var(--text-3); text-anchor: end; }
.dot { fill: var(--accent); animation: blink 1.6s ease-in-out infinite; }
.dot.idle { fill: var(--text-3); animation: none; }
.st circle { fill: var(--ok); }
.st rect { fill: var(--fail); }
.st path { fill: none; stroke: var(--surface); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }

.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes blink { 50% { opacity: 0.3; } }
@media (prefers-reduced-motion: reduce) {
  .dot { animation: none; }
  .bar { transition: none; }
}
</style>
