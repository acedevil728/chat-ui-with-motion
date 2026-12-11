<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 단계 점(node)의 모양·배치, 진행 막대, @keyframes. 단계 종류는 step.kind (lookup·code·log·db·server·search·test·llm·delegate·report·generic)
// 에이전트 루프: 왼쪽 = 생각·도구·관찰 고리 (표식이 돎, 지금 단계의 정거장이 켜짐, 가운데 = 지금 단계 이름),
// 아래 = A2A 위성 (다른 Agent), 오른쪽 = 회차 목록 (단계 i = i회차, 6개 넘으면 두 줄)
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

type Step = ProgressMapProps['steps'][number]

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const STATIONS = [
  { name: '생각', rot: 0 },
  { name: '도구', rot: 120 },
  { name: '관찰', rot: 240 },
]
const TOOL_KINDS = ['lookup', 'code', 'log', 'db', 'server', 'search', 'test', 'delegate']
const stationOf = (kind?: string) => (kind === 'llm' ? 0 : kind && TOOL_KINDS.includes(kind) ? 1 : 2)
const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent
const cut = (t: string, max: number) => (t.length > max ? t.slice(0, max - 1) + '…' : t)
const nameOf = (s: Step) => String(s.short || s.title || '')
const agentName = (s: Step) => (typeof s.agent === 'string' ? s.agent : s.agent?.name) || ''

const STATUS_KO: Record<string, string> = { pending: '대기', running: '진행 중', ok: '완료', warn: '경고', fail: '실패', skipped: '건너뜀' }
// 상태 표시 모양 (원점 기준): ok ✓, warn !, fail ✕, skipped –
const GLYPH: Record<string, string> = {
  ok: 'M-2.2 0.1L-0.7 1.7L2.3-1.5',
  warn: 'M0-2.4V0.3M0 2.1V2.2',
  fail: 'M-1.8-1.8L1.8 1.8M1.8-1.8L-1.8 1.8',
  skipped: 'M-2 0H2',
}

// 고리 (왼쪽)
const cx = 38
const r = 26
const hasA2A = computed(() => props.steps.some(isA2A))
const cy = computed(() => (hasA2A.value ? 52 : 66))
const at = (rot: number, rad = r) => {
  const a = (rot * Math.PI) / 180
  return { x: cx + rad * Math.sin(a), y: cy.value - rad * Math.cos(a) }
}

const activeIdx = computed(() => {
  const i = props.steps.findIndex((s) => s.key === props.activeStep)
  return i >= 0 ? i : props.steps.findIndex((s) => s.status === 'running')
})
const active = computed(() => (activeIdx.value >= 0 ? props.steps[activeIdx.value] : undefined))
const activeStation = computed(() => (active.value ? stationOf(active.value.kind) : 0))
const litStation = computed(() => (props.state === 'done' ? 2 : props.state === 'running' && active.value ? activeStation.value : -1))

const stations = computed(() =>
  STATIONS.map((st, i) => {
    const p = at(st.rot)
    return { ...st, ...p, lx: p.x + (i === 0 ? 0 : i === 1 ? 3 : -3), ly: i === 0 ? p.y - 9 : p.y + 15, lit: litStation.value === i }
  }),
)
const markerRot = computed(() => STATIONS[activeStation.value].rot)

const center = computed(() => {
  const n = props.steps.length
  if (props.state === 'done') return { top: `${n}회차 끝`, main: '완료' }
  if (props.state === 'error') return { top: active.value ? `${activeIdx.value + 1}회차` : '중단', main: '오류' }
  if (props.state === 'idle') return { top: '대기', main: '준비' }
  if (!active.value) return { top: `${n}회차`, main: '준비 중' }
  return { top: `${activeIdx.value + 1}/${n}회차`, main: cut(nameOf(active.value), 6) }
})

// A2A 위성: 지금 단계가 A2A 면 그것, 아니면 마지막으로 시작한 A2A 단계, 없으면 첫 A2A 단계
const sat = computed(() => {
  const list = props.steps.map((s, i) => ({ s, i })).filter(({ s }) => isA2A(s))
  if (!list.length) return null
  const pick =
    list.find(({ s }) => s.key === active.value?.key) ??
    [...list].reverse().find(({ s }) => s.status !== 'pending') ??
    list[0]
  const y = cy.value + r + 32
  return {
    ...pick.s,
    lap: pick.i + 1,
    y,
    name: cut(agentName(pick.s) || '위임', 9),
    who: agentName(pick.s) ? `${agentName(pick.s)}에` : '다른 에이전트에',
    live: props.state === 'running' && pick.s.status === 'running',
  }
})

// 회차 목록 (오른쪽): 5개까지 한 줄, 6개부터 두 줄 (위→아래, 왼→오른)
const layout = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const cols = n > 5 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const gap = 3
  const h = Math.min(24, (112 - (rows - 1) * gap) / rows)
  const total = rows * h + (rows - 1) * gap
  const y0 = 22 + (112 - total) / 2
  const w = cols === 1 ? 52 : (52 - gap) / 2
  return { cols, rows, gap, h, w, y0 }
})
const chips = computed(() => {
  const { rows, gap, h, w, y0 } = layout.value
  return props.steps.map((s, i) => {
    const col = Math.floor(i / rows)
    const x = 84 + col * (w + gap)
    const y = y0 + (i % rows) * (h + gap)
    const text = cut(nameOf(s), 5)
    return { ...s, lap: i + 1, x, y, text, a2a: isA2A(s), active: i === activeIdx.value }
  })
})

const label = computed(() => {
  const n = props.steps.length
  const count = (st: string) => props.steps.filter((s) => s.status === st).length
  const head = { idle: '대기', running: '진행 중', done: '모두 완료', error: '오류로 멈춤' }[props.state]
  const now = active.value && props.state === 'running' ? `, 지금 ${activeIdx.value + 1}회차 ${nameOf(active.value)} (${STATIONS[activeStation.value].name})` : ''
  const parts = (['ok', 'warn', 'fail', 'skipped', 'pending'] as const).filter((st) => count(st)).map((st) => `${STATUS_KO[st]} ${count(st)}`)
  const a2a = sat.value ? `, ${sat.value.lap}회차 ${sat.value.who} 위임 ${STATUS_KO[sat.value.status] ?? ''}` : ''
  return `에이전트 루프 ${head}, ${n}회차 중 ${parts.join(' ')}${now}${a2a}, 진행 ${Math.round(props.progress * 100)}%`
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <path :id="uid + '-chev'" d="M-1.8-2.4L1 0L-1.8 2.4" />
    </defs>

    <!-- A2A 위성 -->
    <g v-if="sat" :class="['sat', sat.status, { live: sat.live }]">
      <line :x1="cx" :y1="cy + r + 2" :x2="cx" :y2="sat.y - 11" class="link" />
      <circle :cx="cx" :cy="sat.y" r="10" class="sat-orbit" />
      <g v-if="sat.live" class="sat-spin">
        <circle :cx="cx" :cy="sat.y" r="12" class="ghost" />
        <circle :cx="cx" :cy="sat.y - 10" r="1.8" class="sat-dot" />
      </g>
      <circle :cx="cx" :cy="sat.y" r="7" class="sat-body" />
      <g :transform="`translate(${cx} ${sat.y}) scale(1.25)`" class="glyph">
        <circle v-if="sat.status === 'running' || sat.status === 'pending'" r="1.6" class="glyph-dot" />
        <path v-else :d="GLYPH[sat.status]" />
      </g>
      <text :x="cx" :y="sat.y + 20" class="sat-name">{{ sat.name }}</text>
    </g>

    <!-- 고리 -->
    <circle :cx="cx" :cy="cy" :r="r" class="loop" />
    <use v-for="a in [60, 180, 300]" :key="a" :href="'#' + uid + '-chev'" class="chev"
      :transform="`rotate(${a} ${cx} ${cy}) translate(${cx} ${cy - r})`" />

    <g v-for="(st, i) in stations" :key="st.name" :class="['station', { lit: st.lit, end: state === 'done' && i === 2 }]">
      <circle v-if="st.lit" :cx="st.x" :cy="st.y" r="7.5" class="halo" />
      <circle :cx="st.x" :cy="st.y" r="4.5" class="dot" />
      <path v-if="state === 'done' && i === 2" :transform="`translate(${st.x} ${st.y})`" :d="GLYPH.ok" class="end-check" />
      <text :x="st.lx" :y="st.ly" class="st-name">{{ st.name }}</text>
    </g>

    <g v-if="state !== 'done'" class="marker"
      :style="{ transformOrigin: `${cx}px ${cy}px`, transform: `rotate(${markerRot}deg)` }">
      <circle :cx="cx" :cy="cy - r" r="3.6" />
    </g>

    <!-- 가운데: 지금 단계 -->
    <g v-if="state === 'done' || state === 'error'" :transform="`translate(${cx} ${cy - 7}) scale(1.4)`" class="center-glyph">
      <path :d="state === 'done' ? GLYPH.ok : GLYPH.fail" />
    </g>
    <text v-else :x="cx" :y="cy - 6" class="c-top">{{ center.top }}</text>
    <text :x="cx" :y="cy + (state === 'done' || state === 'error' ? 8 : 5)" class="c-main"
      :textLength="center.main.length >= 5 ? 40 : undefined" lengthAdjust="spacingAndGlyphs">{{ center.main }}</text>

    <!-- 회차 목록 -->
    <text x="84" :y="layout.y0 - 6" class="head">회차</text>
    <text x="136" :y="layout.y0 - 6" class="head count">{{ steps.filter((s) => s.status !== 'pending' && s.status !== 'running').length }}/{{ steps.length }}</text>
    <g v-for="c in chips" :key="c.key" :class="['chip', c.status, { active: c.active, a2a: c.a2a }]">
      <rect :x="c.x" :y="c.y" :width="layout.w" :height="layout.h" rx="4" class="chip-bg" />
      <g :transform="`translate(${c.x + 7.5} ${c.y + layout.h / 2})`" class="glyph">
        <circle r="4.5" class="ring" />
        <circle v-if="c.status === 'running'" r="1.5" class="glyph-dot" />
        <path v-else-if="GLYPH[c.status]" :d="GLYPH[c.status]" />
      </g>
      <template v-if="layout.cols === 1">
        <text :x="c.x + 15" :y="c.y + layout.h / 2 - 2" class="lap">{{ c.lap }}회차{{ c.a2a ? ' 위임' : '' }}</text>
        <text :x="c.x + 15" :y="c.y + layout.h / 2 + 6" class="chip-name"
          :textLength="c.text.length >= 5 ? 33 : undefined" lengthAdjust="spacingAndGlyphs">{{ c.text }}</text>
      </template>
      <text v-else :x="c.x + 17.5" :y="c.y + layout.h / 2 + 2.6" class="lap-num">{{ c.lap }}</text>
      <g v-if="c.a2a" :transform="`translate(${c.x + layout.w - 2} ${c.y + 2})`" class="sat-mark">
        <circle r="3.4" class="sm-ring" />
        <circle r="1.6" class="sm-dot" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
text { font-family: inherit; text-anchor: middle; }

/* 고리 */
.loop { fill: none; stroke: var(--border-strong); stroke-width: 2.4; }
.map.running .loop { stroke: var(--accent); stroke-opacity: 0.45; }
.done .loop { stroke: var(--ok); }
.error .loop { stroke: var(--fail); stroke-dasharray: 5 3; }
.chev { fill: none; stroke: var(--text-3); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.done .chev { stroke: var(--ok); }
.error .chev { stroke: var(--fail); }

.station .dot { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.6; }
.station .st-name { font-size: 7px; fill: var(--text-2); }
.station.lit .dot { fill: var(--accent); stroke: var(--accent); }
.station.lit .st-name { fill: var(--accent); font-weight: 700; }
.station .halo { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 0.8; transform-box: fill-box; transform-origin: center; animation: halo 1.6s ease-in-out infinite; }
.station.end .dot { fill: var(--surface); stroke: var(--ok); stroke-width: 1.8; }
.station.end .halo { fill: none; stroke: var(--ok); animation: none; }
.station.end .st-name { fill: var(--ok); }
.end-check { fill: none; stroke: var(--ok); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }

.marker circle { fill: var(--text-3); stroke: var(--surface); stroke-width: 1.5; }
.marker { transform-box: view-box; }
.map.running .marker circle { fill: var(--accent); }
.map.running .marker { animation: orbit 3.2s linear infinite; }
.error .marker circle { fill: var(--fail); }

.c-top { font-size: 6px; fill: var(--text-3); }
.c-main { font-size: 8px; font-weight: 700; fill: var(--text); }
.done .c-main { fill: var(--ok); }
.error .c-main { fill: var(--fail); }
.center-glyph path { fill: none; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.done .center-glyph path { stroke: var(--ok); }
.error .center-glyph path { stroke: var(--fail); }

/* A2A 위성 */
.link { stroke: var(--info); stroke-width: 1.4; stroke-dasharray: 3 3; }
.sat.pending .link { stroke: var(--border-strong); }
.sat.skipped .link { opacity: 0.4; }
.sat.live .link { animation: flow 0.9s linear infinite; }
.sat-orbit { fill: none; stroke: var(--info); stroke-width: 0.8; stroke-dasharray: 2 2; opacity: 0.6; }
.sat-body { fill: var(--surface); stroke: var(--info); stroke-width: 1.8; }
.sat.skipped .sat-body { stroke-dasharray: 2 2; opacity: 0.55; }
.sat-spin { transform-box: fill-box; transform-origin: center; animation: spin 2.4s linear infinite; }
.ghost { fill: none; stroke: none; }
.sat-dot { fill: var(--info); }
.sat-name { font-size: 7px; font-weight: 600; fill: var(--info); }
.sat.pending .sat-name { fill: var(--text-3); }

/* 상태 모양 (회차 칸·위성 공용) */
.glyph path { fill: none; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.glyph .ring { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.glyph-dot { fill: var(--text-3); }
.chip.ok .glyph path, .sat.ok .glyph path { stroke: var(--ok); }
.chip.ok .glyph .ring { stroke: var(--ok); }
.chip.warn .glyph path, .sat.warn .glyph path { stroke: var(--warn); }
.chip.warn .glyph .ring { stroke: var(--warn); }
.chip.fail .glyph path, .sat.fail .glyph path { stroke: var(--fail); }
.chip.fail .glyph .ring { stroke: var(--fail); }
.chip.skipped .glyph path, .sat.skipped .glyph path { stroke: var(--text-3); }
.chip.skipped .glyph .ring { stroke: var(--text-3); stroke-dasharray: 1.6 1.4; }
.chip.running .glyph .ring { stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 9 4; transform-box: fill-box; transform-origin: center; }
.chip.running .glyph-dot, .sat.running .glyph-dot { fill: var(--accent); }
.map.running .chip.running .ring { animation: spin 1.8s linear infinite; }

/* 회차 칸 */
.head { font-size: 6.5px; font-weight: 700; fill: var(--text-2); text-anchor: start; }
.head.count { text-anchor: end; font-weight: 400; fill: var(--text-3); }
.chip-bg { fill: var(--surface-2); stroke: var(--border); stroke-width: 1; }
.chip.a2a .chip-bg { stroke: var(--info); }
.chip.ok .chip-bg { stroke: var(--ok); stroke-opacity: 0.5; }
.chip.warn .chip-bg { stroke: var(--warn); }
.chip.fail .chip-bg { stroke: var(--fail); stroke-width: 1.4; }
.chip.running .chip-bg { fill: var(--accent-soft); stroke: var(--accent); }
.chip.active .chip-bg { stroke: var(--accent); stroke-width: 1.6; }
.chip.skipped { opacity: 0.55; }
.chip.skipped .chip-bg { stroke-dasharray: 2 2; fill: none; }
.chip.pending .chip-bg { fill: var(--surface); }
.lap { font-size: 5.5px; fill: var(--text-3); text-anchor: start; }
.chip.a2a .lap { fill: var(--info); }
.chip-name { font-size: 7px; fill: var(--text); text-anchor: start; }
.chip.pending .chip-name { fill: var(--text-3); }
.chip.running .chip-name { fill: var(--accent-ink); font-weight: 700; }
.lap-num { font-size: 7.5px; fill: var(--text); }
.chip.pending .lap-num { fill: var(--text-3); }
.chip.running .lap-num { fill: var(--accent-ink); font-weight: 700; }
.sm-ring { fill: var(--surface); stroke: var(--info); stroke-width: 0.8; }
.sm-dot { fill: var(--info); }

@keyframes orbit { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes halo { 0%, 100% { transform: scale(0.85); opacity: 0.55; } 50% { transform: scale(1.15); opacity: 1; } }
@keyframes flow { to { stroke-dashoffset: -12; } }
@media (prefers-reduced-motion: reduce) {
  .map.running .marker, .station .halo, .sat.live .link, .sat-spin, .map.running .chip.running .ring { animation: none; }
}
</style>
