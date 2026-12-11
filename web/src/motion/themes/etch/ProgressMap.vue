<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 막 단면 그림, 상태별 트렌치 모양, @keyframes.
// 단면 = 기판 / 막 / 하드마스크. 마스크 구멍 하나 = 단계 하나 (왼쪽 → 오른쪽). 6단계부터는 단면 두 줄.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const X0 = 6
const W = 128
// 줄 하나의 세로 배치 (줄 위쪽 기준 상대 좌표)
type Geo = { name: number; nameFont: number; mark: number; markR: number; maskY: number; maskH: number; filmY: number; filmH: number; subH: number; ionR: number }
const ONE: Geo = { name: 9, nameFont: 6.5, mark: 20, markR: 5, maskY: 31, maskH: 6, filmY: 37, filmH: 44, subH: 10, ionR: 1.4 }
const TWO: Geo = { name: 6.5, nameFont: 5.5, mark: 13.5, markR: 3.6, maskY: 19, maskH: 4, filmY: 23, filmH: 15, subH: 5, ionR: 1.05 }

const isA2A = (s: { kind?: string; agent?: { name?: string } | null }) => s.kind === 'delegate' || !!s.agent
const shortOf = (s: { short?: string; title?: string } | undefined, i: number) => (s?.short || s?.title || `${i + 1}단계`)

// 글자 폭 대략: 한글 1em, 그 외 0.6em
const textW = (t: string, font: number) => [...t].reduce((w, ch) => w + (ch.charCodeAt(0) > 0x2e80 ? 1 : 0.6) * font, 0)
function fit(text: string, maxW: number, font: number) {
  let w = 0
  let out = ''
  for (const ch of text) {
    const cw = (ch.charCodeAt(0) > 0x2e80 ? 1 : 0.6) * font
    if (w + cw > maxW) return out.length ? out.slice(0, -1) + '…' : ''
    w += cw
    out += ch
  }
  return out
}

const rows = computed(() => {
  const steps = props.steps
  const n = steps.length
  const two = n > 5
  const g = two ? TWO : ONE
  const tops = two ? [3, 52] : [4]
  const per = two ? Math.ceil(n / 2) : Math.max(n, 1)
  return tops.map((top, r) => {
    const slice = steps.slice(r * per, (r + 1) * per)
    const k = Math.max(slice.length, 1)
    const pitch = W / k
    const ow = Math.min(18, pitch * 0.46)
    const maskY = top + g.maskY
    const filmY = top + g.filmY
    const cells = slice.map((s, j) => {
      const i = r * per + j
      const cx = X0 + pitch * (j + 0.5)
      const cellL = X0 + pitch * j
      const openL = cx - ow / 2
      const a2a = isA2A(s)
      const name = a2a ? fit(s.agent?.name || '외부', pitch - 5, g.nameFont) : ''
      const nameW = textW(name, g.nameFont) + 4
      const depth = s.status === 'ok' ? 1 : s.status === 'warn' ? 0.5 : s.status === 'fail' ? 0.3 : 0
      const fall = g.maskH + 6 + g.filmH * 0.6
      const ions = s.status === 'running'
        ? [0.25, 0.5, 0.75].map((f, q) => ({ x: openL + ow * f, d: q * 0.4 }))
        : []
      return {
        key: s.key, status: s.status, a2a, name, nameW, cx, cellL, cellR: cellL + pitch, openL, openR: openL + ow, ow,
        depth, fall, ions, active: s.key === props.activeStep, i,
      }
    })
    return { top, g, maskY, filmY, subY: filmY + g.filmH, bottom: filmY + g.filmH + g.subH, cells }
  })
})

function markPath(kind: 'ok' | 'warn' | 'fail', cx: number, y: number, r: number) {
  if (kind === 'ok') return `M${cx - r} ${y} l${r * 0.75} ${r * 0.75} l${r * 1.35} ${-r * 1.45}`
  if (kind === 'fail') return `M${cx - r * 0.8} ${y - r * 0.8} L${cx + r * 0.8} ${y + r * 0.8} M${cx + r * 0.8} ${y - r * 0.8} L${cx - r * 0.8} ${y + r * 0.8}`
  return `M${cx} ${y - r} V${y + r * 0.2} M${cx} ${y + r * 0.9} v0.01`
}

const counts = computed(() => {
  const s = props.steps
  return {
    n: s.length,
    finished: s.filter((x) => x.status === 'ok' || x.status === 'warn' || x.status === 'fail' || x.status === 'skipped').length,
    trenches: s.filter((x) => x.status === 'ok' || x.status === 'warn').length,
    a2a: s.filter(isA2A).length,
  }
})

const statusText = computed(() => {
  const s = props.steps
  if (props.state === 'error') {
    const i = s.findIndex((x) => x.status === 'fail')
    return `오류 · ${fit(shortOf(s[i], Math.max(i, 0)), 92, 9)}`
  }
  if (props.state === 'done') return `완료 · ${counts.value.trenches}개 트렌치`
  let i = s.findIndex((x) => x.key === props.activeStep)
  if (i < 0) i = s.findIndex((x) => x.status === 'running')
  if (props.state === 'running' && i >= 0) return `식각 중 · ${fit(shortOf(s[i], i), 92, 9)}`
  if (props.state === 'running') return '식각 중'
  return `대기 · ${s.length}단계`
})

const label = computed(() => {
  const c = counts.value
  const ext = c.a2a ? `, 외부 레시피 ${c.a2a}개` : ''
  return `식각 진행 ${Math.round(props.progress * 100)}%, ${c.n}단계 중 ${c.finished}개 끝남${ext}. ${statusText.value}`
})
const pct = computed(() => Math.min(Math.max(props.progress, 0), 1))
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-hatch'" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="3" height="3" class="hatch-bg" />
        <line x1="0.75" y1="0" x2="0.75" y2="3" class="hatch-line" />
      </pattern>
    </defs>

    <g v-for="(row, r) in rows" :key="r">
      <!-- 단면 창 배경, 막, 기판 -->
      <rect :x="X0 - 2" :y="row.top" :width="W + 4" :height="row.bottom - row.top + 1" rx="4" class="window" />
      <rect :x="X0" :y="row.filmY" :width="W" :height="row.g.filmH" class="film" />
      <rect :x="X0" :y="row.subY" :width="W" :height="row.g.subH" class="sub" />

      <g v-for="c in row.cells" :key="c.key" :class="['cell', c.status, { a2a: c.a2a, active: c.active }]">
        <!-- 깎여 나간 부분 (위에서 아래로 깊어짐) -->
        <rect
          v-if="c.status !== 'pending' && c.status !== 'skipped'"
          :x="c.openL" :y="row.filmY" :width="c.ow" :height="row.g.filmH"
          class="pit" :style="c.status === 'running' ? undefined : { transform: `scaleY(${c.depth})` }"
        />
        <!-- 실패: 남은 잔막 -->
        <rect v-if="c.status === 'fail'" :x="c.openL" :y="row.filmY + row.g.filmH * c.depth" :width="c.ow" :height="row.g.filmH * (1 - c.depth)" class="residue" />
        <!-- 트렌치 바닥선 -->
        <line v-if="c.status === 'ok' || c.status === 'warn'" :x1="c.openL" :x2="c.openR" :y1="row.filmY + row.g.filmH * c.depth" :y2="row.filmY + row.g.filmH * c.depth" class="floor" />
        <!-- 하드마스크: 구멍 양옆 -->
        <rect :x="c.cellL" :y="row.maskY" :width="c.openL - c.cellL" :height="row.g.maskH" class="mask" :style="c.a2a ? { fill: `url(#${uid}-hatch)` } : undefined" />
        <rect :x="c.openR" :y="row.maskY" :width="c.cellR - c.openR" :height="row.g.maskH" class="mask" :style="c.a2a ? { fill: `url(#${uid}-hatch)` } : undefined" />
        <!-- 건너뜀: 구멍이 닫힘 -->
        <rect v-if="c.status === 'skipped'" :x="c.openL" :y="row.maskY" :width="c.ow" :height="row.g.maskH" class="closed" />
        <!-- 진행 중: 구멍 테두리 + 플라즈마 이온 -->
        <rect v-if="c.status === 'running'" :x="c.openL - 0.8" :y="row.maskY - 0.8" :width="c.ow + 1.6" :height="row.g.maskH + row.g.filmH + 0.8" rx="1" class="frame" />
        <circle
          v-for="(p, q) in c.ions" :key="q" :cx="p.x" :cy="row.maskY - 6" :r="row.g.ionR" class="ion"
          :style="{ '--fall': c.fall + 'px', animationDelay: p.d + 's' }"
        />
        <!-- 위 표시: 외부 Agent 이름, 상태 기호 -->
        <rect v-if="c.name" :x="c.cx - c.nameW / 2" :y="row.top + row.g.name - row.g.nameFont * 0.95" :width="c.nameW" :height="row.g.nameFont * 1.3" :rx="row.g.nameFont * 0.4" class="tag" />
        <text v-if="c.name" :x="c.cx" :y="row.top + row.g.name" :font-size="row.g.nameFont" class="agent">{{ c.name }}</text>
        <path v-if="c.status === 'ok' || c.status === 'warn' || c.status === 'fail'" :d="markPath(c.status, c.cx, row.top + row.g.mark, row.g.markR)" :stroke-width="row.g.markR * 0.48" class="mark" />
        <circle v-else-if="c.status === 'pending'" :cx="c.cx" :cy="row.top + row.g.mark" :r="row.g.markR * 0.4" class="dot" />
      </g>
    </g>

    <!-- 상태 줄 + 진행 막대 -->
    <text x="6" y="112" class="status">{{ statusText }}</text>
    <text x="134" y="112" class="count">{{ counts.finished }}/{{ counts.n }}</text>
    <rect x="6" y="121" width="128" height="3" rx="1.5" class="bar-bg" />
    <rect x="6" y="121" width="128" height="3" rx="1.5" class="bar" :style="{ transform: `scaleX(${pct})` }" />
  </svg>
</template>

<style scoped>
.window { fill: var(--surface-2); stroke: var(--border); stroke-width: 0.8; }
.done .window { stroke: var(--ok); }
.error .window { stroke: var(--fail); }
.film { fill: var(--border-strong); }
.sub { fill: var(--text-3); opacity: 0.75; }
.mask { fill: var(--text-2); }
.hatch-bg { fill: var(--surface); }
.hatch-line { stroke: var(--info); stroke-width: 1.3; }
.cell.a2a .mask { stroke: var(--info); stroke-width: 0.6; }
.tag { fill: var(--surface); stroke: var(--info); stroke-width: 0.6; }
.agent { fill: var(--info); text-anchor: middle; font-weight: 600; }
.pit { fill: var(--surface-2); transform-box: fill-box; transform-origin: 50% 0; }
.cell.running .pit { animation: deepen 2.6s ease-in infinite; }
.residue { fill: var(--fail); opacity: 0.85; }
.floor { stroke-width: 1.4; }
.cell.ok .floor { stroke: var(--ok); }
.cell.warn .floor { stroke: var(--warn); }
.mark { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.cell.ok .mark { stroke: var(--ok); }
.cell.warn .mark { stroke: var(--warn); }
.cell.fail .mark { stroke: var(--fail); }
.dot { fill: none; stroke: var(--text-3); stroke-width: 0.8; }
.cell.pending .mask { opacity: 0.55; }
.cell.skipped { opacity: 0.5; }
.closed { fill: var(--surface-3); stroke: var(--text-3); stroke-width: 0.6; stroke-dasharray: 1.5 1; }
.cell.skipped .mask { fill: none; stroke: var(--text-3); stroke-width: 0.6; stroke-dasharray: 1.5 1; }
.frame { fill: none; stroke: var(--accent); stroke-width: 0.9; }
.ion { fill: var(--etch-plasma); opacity: 0; animation: fall 1.2s linear infinite; }
.status { font-size: 9px; font-weight: 600; fill: var(--text); }
.running .status { fill: var(--accent-ink); }
.done .status { fill: var(--ok); }
.error .status { fill: var(--fail); }
.count { font-size: 8px; fill: var(--text-3); text-anchor: end; }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }
@keyframes fall {
  0% { transform: translateY(0); opacity: 0; }
  15% { opacity: 1; }
  80% { opacity: 1; }
  100% { transform: translateY(var(--fall)); opacity: 0; }
}
@keyframes deepen {
  0% { transform: scaleY(0.1); }
  85% { transform: scaleY(0.9); }
  100% { transform: scaleY(0.9); }
}
@media (prefers-reduced-motion: reduce) {
  .ion, .cell.running .pit { animation: none; }
  .ion { opacity: 0.9; transform: translateY(calc(var(--fall) * 0.35)); }
  .cell.running .pit { transform: scaleY(0.5); }
  .bar { transition: none; }
}
</style>
