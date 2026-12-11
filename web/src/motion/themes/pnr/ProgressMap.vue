<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 다이(die) 안 표준 셀 행에 단계마다 셀 하나를 배치하고,
// 끝난 셀까지 맨해튼 배선(가로 = 메탈1 강조색, 세로 = 메탈2 정보색, 꺾이는 곳 = 비아)이 이어진다.
// 단계 수는 Agent 마다 다르다 (3~10개) — 위치는 모두 steps.length 로 계산한다.
// 다른 Agent 가 한 단계(kind === 'delegate' 또는 agent 있음)는 빗금 친 넓은 매크로(IP) 블록으로 그린다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const CORE = { x: 16, y: 16, w: 108, h: 86 }
const PADS = [20, 40, 60, 80, 100, 120]
const STATUS_KO: Record<string, string> = {
  pending: '대기', running: '진행 중', ok: '완료', warn: '경고', fail: 'DRC 위반', skipped: '건너뜀',
}
const STATE_KO: Record<string, string> = { idle: '대기', running: '배선 중', done: '배선 완료', error: '오류' }
const f = (v: number) => Math.round(v * 10) / 10

const grid = computed(() => {
  const n = props.steps.length
  const rows = n <= 2 ? 1 : n <= 6 ? 2 : 3
  const cols = Math.max(1, Math.ceil(n / rows))
  return { n, rows, cols, band: CORE.h / rows, slot: CORE.w / cols }
})

// 셀 배치: 행 우선, 행마다 방향을 바꿔(뱀 모양) 다음 행 첫 셀이 바로 아래에 온다. 열마다 위아래로 살짝 엇갈린다
const cells = computed(() => {
  const { rows, cols, band, slot } = grid.value
  const d = rows === 3 ? 5 : 6
  const cellH = rows === 3 ? 9 : 11
  const macroH = rows === 3 ? 12 : 15
  const cellW = Math.min(16, slot * 0.42)
  const macroW = Math.min(30, slot * 0.78)
  return props.steps.map((s, i) => {
    const r = Math.floor(i / cols)
    const k = i % cols
    const c = r % 2 === 0 ? k : cols - 1 - k
    const macro = s.kind === 'delegate' || !!s.agent
    const w = macro ? macroW : cellW
    const h = macro ? macroH : cellH
    const cx = f(CORE.x + slot * (c + 0.5))
    const cy = f(CORE.y + band * (r + 0.5) + (c % 2 === 0 ? -d : d))
    return {
      ...s, cx, cy, w, h, macro,
      x: f(cx - w / 2), y: f(cy - h / 2), rx: f(cx + w / 2), ty: f(cy - h / 2),
      active: s.key === props.activeStep,
      tip: `${s.title || s.short || s.key} — ${STATUS_KO[s.status] ?? s.status}` +
        (macro ? ` (다른 Agent${s.agent ? ': ' + s.agent : ''})` : ''),
    }
  })
})

interface Wire { key: string; on: boolean; h?: string; v?: string; via?: { x: number; y: number }; fly: string }

// 배선: 앞 셀의 출력 핀에서 가로로 나가 다음 셀 위(아래)에서 꺾여 세로로 들어간다 (L자)
const wires = computed<Wire[]>(() => {
  const list: Wire[] = []
  const cs = cells.value
  if (!cs.length) return list
  const shown = (st: string) => props.state === 'done' || st !== 'pending'
  const first = cs[0]
  list.push({ key: 'io', on: shown(first.status), h: `M6 ${first.cy}H${first.x}`, fly: `M6 ${first.cy}H${first.x}` })
  for (let i = 1; i < cs.length; i++) {
    const p = cs[i - 1]
    const q = cs[i]
    const on = shown(q.status)
    const dx = q.cx - p.cx
    if (Math.abs(dx) < 0.5) {
      const sg = q.cy > p.cy ? 1 : -1
      const v = `M${q.cx} ${f(p.cy + (sg * p.h) / 2)}V${f(q.cy - (sg * q.h) / 2)}`
      list.push({ key: q.key, on, v, fly: v })
      continue
    }
    const dir = Math.sign(dx)
    const x0 = f(p.cx + (dir * p.w) / 2)
    const y0 = p.cy
    const dy = q.cy - y0
    if (Math.abs(dy) <= q.h / 2 + 1) {
      const h = `M${x0} ${y0}H${f(q.cx - (dir * q.w) / 2)}`
      list.push({ key: q.key, on, h, fly: h })
    } else {
      const y1 = f(q.cy - (Math.sign(dy) * q.h) / 2)
      list.push({
        key: q.key, on,
        h: `M${x0} ${y0}H${q.cx}`,
        v: `M${q.cx} ${y0}V${y1}`,
        via: { x: q.cx, y: y0 },
        fly: `M${x0} ${y0}L${q.cx} ${y1}`,
      })
    }
  }
  return list
})

const pct = computed(() => Math.round(Math.min(1, Math.max(0, props.progress)) * 100))
const active = computed(() => props.steps.find((s) => s.key === props.activeStep))
const stripText = computed(() => {
  if (props.state === 'done') return '배선 완료'
  const s = active.value
  if (s) {
    const t = s.short || s.title || s.key
    return t.length > 8 ? t.slice(0, 8) + '…' : t
  }
  return { idle: '배치 대기', running: '배선 중', done: '배선 완료', error: 'DRC 위반' }[props.state]
})
const label = computed(() => {
  const n = props.steps.length
  const fin = props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length
  const fail = props.steps.filter((s) => s.status === 'fail').length
  const ext = cells.value.filter((c) => c.macro).length
  const a = active.value
  return `P&R 레이아웃 ${STATE_KO[props.state]}, 진행 ${pct.value}%, ${n}단계 중 ${fin}단계 끝남` +
    (fail ? `, DRC 위반 ${fail}개` : '') +
    (ext ? `, 다른 Agent 단계 ${ext}개` : '') +
    (a && props.state !== 'done' ? `, 현재 ${a.title || a.short || a.key}` : '')
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-hatch'" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="3" class="hatch-line" />
      </pattern>
    </defs>

    <!-- IO 패드 -->
    <g class="pads">
      <template v-for="p in PADS" :key="p">
        <rect :x="p - 2.5" y="2.5" width="5" height="3.5" />
        <rect :x="p - 2.5" y="134" width="5" height="3.5" />
        <rect x="2.5" :y="p - 2.5" width="3.5" height="5" />
        <rect x="134" :y="p - 2.5" width="3.5" height="5" />
      </template>
    </g>
    <rect x="6" y="6" width="128" height="128" rx="6" class="die" />

    <!-- 표준 셀 행 (전원 레일 사이 줄무늬) -->
    <g class="rows">
      <template v-for="r in grid.rows" :key="r">
        <rect :x="CORE.x" :y="CORE.y + grid.band * (r - 1) + 1.5" :width="CORE.w" :height="grid.band - 3" :class="['row', { alt: r % 2 === 0 }]" />
        <line :x1="CORE.x" :x2="CORE.x + CORE.w" :y1="CORE.y + grid.band * (r - 1) + 1.5" :y2="CORE.y + grid.band * (r - 1) + 1.5" class="rail" />
      </template>
      <line :x1="CORE.x" :x2="CORE.x + CORE.w" :y1="CORE.y + CORE.h - 1.5" :y2="CORE.y + CORE.h - 1.5" class="rail" />
    </g>

    <!-- 셀 -->
    <g v-for="s in cells" :key="s.key" :class="['cell', s.status, { macro: s.macro, active: s.active }]">
      <title>{{ s.tip }}</title>
      <g class="shape">
        <rect class="body" :x="s.x" :y="s.y" :width="s.w" :height="s.h" rx="1" />
        <rect v-if="s.macro" class="hatch" :x="s.x" :y="s.y" :width="s.w" :height="s.h" rx="1" :fill="'url(#' + uid + '-hatch)'" />
      </g>
      <text v-if="s.macro" class="ip" :x="s.cx" :y="s.cy + 2.5">IP</text>
      <path v-else-if="s.status === 'ok'" class="tick" :d="`M${s.cx - 2.4} ${s.cy}l1.6 1.6 3.2-3.4`" />
      <rect v-else class="pin" :x="s.x + 1.6" :y="s.y + 1.6" width="2" height="2" />
      <path v-if="s.status === 'warn'" class="mk warn" :d="`M${s.rx} ${s.ty - 4.2}l3.6 6.2h-7.2z`" />
      <g v-else-if="s.status === 'fail'" class="mk fail">
        <circle :cx="s.rx" :cy="s.ty" r="3.5" />
        <path :d="`M${s.rx - 1.5} ${s.ty - 1.5}l3 3m0-3l-3 3`" />
      </g>
    </g>

    <!-- 배선: 아직 안 이어진 곳은 점선 연결선(ratsnest), 셀이 시작되면 stroke-dashoffset 으로 그려진다 -->
    <g v-for="w in wires" :key="w.key" :class="['net', { on: w.on }]">
      <path v-if="!w.on" :d="w.fly" class="fly" />
      <path v-if="w.h" :d="w.h" pathLength="1" class="wire m1" />
      <path v-if="w.v" :d="w.v" pathLength="1" :class="['wire', 'm2', { late: !!w.h }]" />
      <rect v-if="w.via" :x="w.via.x - 1.3" :y="w.via.y - 1.3" width="2.6" height="2.6" class="via" />
    </g>

    <!-- 아래 띠: 현재 단계 + 진행률 -->
    <rect x="14" y="107" width="112" height="15" rx="3" class="strip" />
    <text x="19" y="117.6" class="txt">{{ stripText }}</text>
    <text x="121" y="117.6" class="txt pct" text-anchor="end">{{ pct }}%</text>
    <rect x="14" y="125" width="112" height="2.5" rx="1.25" class="bar-bg" />
    <rect x="14" y="125" :width="112 * Math.min(1, Math.max(0, progress))" height="2.5" rx="1.25" class="bar" />

    <g v-if="state === 'done'" class="badge ok">
      <circle cx="129" cy="11" r="6" />
      <path d="M126.4 11.1l1.8 1.8 3.4-3.6" />
    </g>
    <g v-else-if="state === 'error'" class="badge fail">
      <circle cx="129" cy="11" r="6" />
      <path d="M126.9 8.9l4.2 4.2M131.1 8.9l-4.2 4.2" />
    </g>
  </svg>
</template>

<style scoped>
.pads rect { fill: var(--border-strong); }
.die { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.5; }
.error .die { stroke: var(--fail); stroke-width: 2.2; }
.row { fill: var(--surface-2); }
.row.alt { fill: var(--surface-3); opacity: 0.6; }
.rail { stroke: var(--border); stroke-width: 0.8; }

.cell .body { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.cell .shape { transform-box: fill-box; transform-origin: center; }
.cell .pin { fill: var(--text-3); }
.cell.running .body { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.6; }
.cell.running .pin { fill: var(--accent); }
.cell.running .shape { animation: pulse 1.6s ease-in-out infinite; }
.cell.ok .body { fill: color-mix(in srgb, var(--ok) 30%, var(--surface)); stroke: var(--ok); }
.cell.warn .body { fill: color-mix(in srgb, var(--warn) 35%, var(--surface)); stroke: var(--warn); }
.cell.fail .body { fill: var(--surface); stroke: var(--fail); stroke-width: 1.8; }
.cell.skipped { opacity: 0.45; }
.cell.skipped .body { stroke-dasharray: 2 1.6; }
.cell.macro .body { stroke-width: 1.5; }
.hatch-line { stroke: var(--text-3); stroke-width: 0.8; }
.hatch { opacity: 0.55; }
.ip { font-family: inherit; font-size: 7px; font-weight: 700; fill: var(--text-2); text-anchor: middle; }
.tick { fill: none; stroke: var(--ok); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.mk.warn { fill: var(--warn); stroke: var(--surface); stroke-width: 0.8; stroke-linejoin: round; }
.mk.fail circle { fill: var(--fail); stroke: var(--surface); stroke-width: 0.8; }
.mk.fail path { fill: none; stroke: var(--surface); stroke-width: 1.1; stroke-linecap: round; }

.fly { fill: none; stroke: var(--text-3); stroke-width: 0.6; stroke-dasharray: 1.2 1.8; opacity: 0.7; }
.wire { fill: none; stroke-width: 1.3; stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 0.45s ease; }
.wire.m1 { stroke: var(--accent); }
.wire.m2 { stroke: var(--info); }
.on .wire { stroke-dashoffset: 0; }
.on .wire.late { transition-delay: 0.4s; }
.via { fill: var(--text); opacity: 0; transition: opacity 0.2s ease 0.4s; }
.on .via { opacity: 0.85; }

.strip { fill: var(--surface-2); stroke: var(--border); stroke-width: 0.8; }
.txt { font-family: inherit; font-size: 8px; fill: var(--text-2); }
.pct { font-weight: 700; }
.error .pct { fill: var(--fail); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transition: width 0.4s ease; }
.error .bar { fill: var(--fail); }
.done .bar { fill: var(--ok); }

.badge circle { stroke: var(--surface); stroke-width: 1.4; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.badge.ok circle { fill: var(--ok); }
.badge.fail circle { fill: var(--fail); }

@keyframes pulse { 50% { transform: scale(1.12); } }
@media (prefers-reduced-motion: reduce) {
  .cell.running .shape { animation: none; }
  .wire, .via, .bar { transition: none; }
}
</style>
