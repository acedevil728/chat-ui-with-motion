<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 단계 점(node)의 모양·배치, 진행 막대, @keyframes. 단계 종류는 step.kind (lookup·code·log·db·server·search·test·llm·delegate·report·generic)
// 서버리스: 이벤트 버스 선에 단계마다 함수 상자가 매달림 (4개 이하 한 줄, 5개 이상 두 줄).
//  대기 = 흐린 상자 + z, 실행 = 버스를 타고 온 이벤트 + 콜드 스타트 고리 + 강조색 채움,
//  끝남 = 다시 잠든 상자 + 상태 배지(✓ ! ✕), 건너뜀 = 점선·흐림, A2A = 점선 화살표로 이어진 작은 함수 + Agent 이름
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const SRC = 8 // 이벤트 원천(버스 시작) x
const X0 = 18 // 상자 배치 시작 x
const W = 118 // 상자 배치 폭

function textWidth(s: string, fs: number) {
  let w = 0
  for (const ch of s) w += ch.charCodeAt(0) > 0x2e80 ? fs : fs * 0.58
  return w
}
function fit(s: string, fs: number, max: number) {
  if (textWidth(s, fs) <= max) return s
  let out = ''
  for (const ch of s) {
    if (textWidth(out + ch + '…', fs) > max) break
    out += ch
  }
  return out + '…'
}

const layout = computed(() => {
  const n = props.steps.length
  const two = n >= 5
  const perRow = Math.max(1, Math.ceil(n / (two ? 2 : 1)))
  const spacing = W / perRow
  return {
    two,
    perRow,
    spacing,
    box: two ? 18 : Math.min(24, spacing - 8),
    rowY: two ? [10, 64] : [22],
    stem: two ? 6 : 10,
    miniW: two ? 12 : 16,
    miniH: two ? 9 : 12,
    gap: two ? 6 : 12,
    fs: two ? 6 : 7,
    badge: two ? 4.6 : 5.6,
    textY: two ? 122 : 112,
    barY: two ? 128 : 122,
  }
})

const nodes = computed(() => {
  const L = layout.value
  return props.steps.map((s, i) => {
    const row = Math.floor(i / L.perRow)
    const col = i % L.perRow
    const cx = X0 + (col + 0.5) * L.spacing
    const busY = L.rowY[row] ?? L.rowY[0]
    const top = busY + L.stem
    const bottom = top + L.box
    const miniTop = bottom + L.gap
    const a2a = s.kind === 'delegate' || !!s.agent
    return {
      ...s,
      cx,
      busY,
      top,
      left: cx - L.box / 2,
      right: cx + L.box / 2,
      bottom,
      miniTop,
      labelY: miniTop + L.miniH + L.fs + 1,
      a2a,
      agentLabel: a2a ? fit(s.agent?.name || s.agent?.id || '위임', L.fs, L.spacing - 2) : '',
      active: s.key === props.activeStep,
      packetStyle: { '--dx': `${SRC - cx}px`, '--dy': `${L.stem}px` },
    }
  })
})

// 줄마다 버스 선: 원천(SRC)에서 그 줄 마지막 상자까지
const buses = computed(() => {
  const L = layout.value
  const out: { y: number; x2: number }[] = []
  for (const s of nodes.value) {
    const b = out.find((o) => o.y === s.busY)
    if (b) b.x2 = Math.max(b.x2, s.cx)
    else out.push({ y: s.busY, x2: s.cx })
  }
  if (!out.length) out.push({ y: L.rowY[0], x2: X0 + W / 2 })
  return out
})
const trunkEnd = computed(() => buses.value[buses.value.length - 1].y)

const activeIdx = computed(() => {
  let i = props.steps.findIndex((s) => s.key === props.activeStep)
  if (i < 0) i = props.steps.findIndex((s) => s.status === 'running')
  return i
})
const caption = computed(() => {
  const n = props.steps.length
  if (props.state === 'done') return `완료 · ${n}단계 모두 실행`
  if (props.state === 'error') {
    const f = props.steps.find((s) => s.status === 'fail')
    return fit(`오류 · ${f ? f.short || f.title : '실행 실패'}`, 7.5, 124)
  }
  const i = activeIdx.value
  if (i >= 0) {
    const s = props.steps[i]
    return fit(`${i + 1}/${n} · ${s.short || s.title}`, 7.5, 124)
  }
  return props.state === 'idle' ? '대기 · 이벤트를 기다림' : `0/${n} · 준비`
})
const pct = computed(() => Math.max(0, Math.min(1, props.progress)))
const label = computed(() => {
  const done = props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length
  return `서버리스 진행 맵: ${props.steps.length}단계 중 ${done}단계 끝남, 진행 ${Math.round(pct.value * 100)}%, ${caption.value}`
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state, { two: layout.two }]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="8" :y="layout.barY" width="124" height="5" rx="2.5" /></clipPath>
    </defs>

    <!-- 이벤트 버스 -->
    <line v-if="buses.length > 1" :x1="SRC" :y1="buses[0].y" :x2="SRC" :y2="trunkEnd" class="bus" />
    <line v-for="b in buses" :key="b.y" :x1="SRC" :y1="b.y" :x2="b.x2" :y2="b.y" class="bus" />
    <g class="source">
      <circle :cx="SRC" :cy="buses[0].y" :r="layout.two ? 5 : 6" />
      <path :transform="`translate(${SRC} ${buses[0].y}) scale(${layout.two ? 0.8 : 1})`" d="M0.8 -4L-2.6 0.6h2.2l-0.8 3.6 3.6-4.8h-2.2z" class="src-bolt" />
    </g>

    <!-- 함수 상자 -->
    <g v-for="s in nodes" :key="s.key" :class="['fn', s.status, { active: s.active, a2a: s.a2a }]">
      <line :x1="s.cx" :y1="s.busY" :x2="s.cx" :y2="s.top" class="stem" />

      <template v-if="s.a2a">
        <line :x1="s.cx" :y1="s.bottom" :x2="s.cx" :y2="s.miniTop - 1" class="wire" />
        <path :d="`M${s.cx - 2} ${s.miniTop - 3.5}L${s.cx} ${s.miniTop - 0.8}L${s.cx + 2} ${s.miniTop - 3.5}`" class="head" />
        <rect :x="s.cx - layout.miniW / 2" :y="s.miniTop" :width="layout.miniW" :height="layout.miniH" rx="2" class="mini" />
        <circle :cx="s.cx" :cy="s.miniTop + layout.miniH / 2" r="1.4" class="mini-dot" />
        <text :x="s.cx" :y="s.labelY" :font-size="layout.fs" class="agent">{{ s.agentLabel }}</text>
      </template>

      <rect v-if="s.status === 'running'" :x="s.left" :y="s.top" :width="layout.box" :height="layout.box" rx="4" class="ring" />
      <rect :x="s.left" :y="s.top" :width="layout.box" :height="layout.box" rx="4" class="box" />
      <text :x="s.cx" :y="s.top + layout.box * 0.68" :font-size="layout.box * 0.58" class="glyph">ƒ</text>

      <circle v-if="s.status === 'running'" :cx="s.cx" :cy="s.busY" r="2.4" class="packet" :style="s.packetStyle" />

      <text v-if="s.status === 'pending'" :x="s.right" :y="s.top + 1" :font-size="layout.fs + 1" class="zz">z</text>
      <g v-else-if="s.status === 'ok' || s.status === 'warn' || s.status === 'fail'" :transform="`translate(${s.right - 1} ${s.top + 1}) scale(${layout.badge / 5})`" class="badge">
        <circle r="5" />
        <path v-if="s.status === 'ok'" d="M-2.4 0.2l1.6 1.7 3.2-3.5" />
        <path v-else-if="s.status === 'warn'" d="M0 -2.8V0.6M0 2.6v0.1" />
        <path v-else d="M-2 -2L2 2M2 -2L-2 2" />
      </g>
    </g>

    <!-- 현재 단계 · 진행 막대 -->
    <text x="8" :y="layout.textY" class="caption">{{ caption }}</text>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="8" :y="layout.barY" width="124" height="5" class="bar-bg" />
      <rect x="8" :y="layout.barY" width="124" height="5" class="bar" :style="{ transform: `scaleX(${pct})` }" />
    </g>
  </svg>
</template>

<style scoped>
.bus { stroke: var(--border-strong); stroke-width: 1.6; stroke-linecap: round; }
.source circle { fill: var(--surface-2); stroke: var(--text-3); stroke-width: 1.4; }
.src-bolt { fill: var(--text-3); }
.running .source circle { fill: var(--accent-soft); stroke: var(--accent); }
.running .src-bolt { fill: var(--accent); }
.done .source circle { stroke: var(--ok); }
.done .src-bolt { fill: var(--ok); }
.error .source circle { stroke: var(--fail); }
.error .src-bolt { fill: var(--fail); }

.stem { stroke: var(--border-strong); stroke-width: 1.2; }
.box { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.4; }
.glyph { fill: var(--text-2); text-anchor: middle; font-style: italic; font-family: Georgia, 'Times New Roman', serif; }

/* 대기: 흐리게 잠듦 + z */
.fn.pending .box { stroke: var(--border); }
.fn.pending .box, .fn.pending .glyph, .fn.pending .stem { opacity: 0.55; }
.fn.pending .glyph { fill: var(--text-3); }
.zz { fill: var(--text-3); text-anchor: middle; font-style: italic; font-weight: 600; }

/* 실행: 강조색 채움 + 콜드 스타트 고리 + 이벤트 패킷 */
.fn.running .box { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 2; }
.fn.running .glyph { fill: var(--accent-ink); font-weight: 700; }
.fn.running .stem { stroke: var(--accent); }
.ring { fill: none; stroke: var(--accent); stroke-width: 1.4; opacity: 0; transform-box: fill-box; transform-origin: center; animation: cold 2.4s ease-out infinite; }
.packet { fill: var(--accent); opacity: 0; animation: travel 2.4s ease-in-out infinite; }

/* 끝남: 다시 잠든 상자 + 상태 배지 */
.fn.ok .box { stroke: var(--ok); }
.fn.warn .box { stroke: var(--warn); }
.fn.fail .box { stroke: var(--fail); stroke-width: 1.8; }
.badge circle { stroke: var(--surface); stroke-width: 1; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.fn.ok .badge circle { fill: var(--ok); }
.fn.warn .badge circle { fill: var(--warn); }
.fn.fail .badge circle { fill: var(--fail); }

/* 건너뜀: 점선·흐림 */
.fn.skipped .box { fill: none; stroke: var(--border-strong); stroke-dasharray: 2 2; }
.fn.skipped { opacity: 0.45; }
.fn.skipped .glyph { fill: var(--text-3); }

/* 현재 단계 표시 */
.fn.active .box { stroke-width: 2.2; }

/* A2A: 점선 화살표 → 작은 함수 + Agent 이름 */
.wire { stroke: var(--info); stroke-width: 1.2; stroke-dasharray: 2 2; }
.head { fill: none; stroke: var(--info); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }
.mini { fill: var(--surface); stroke: var(--info); stroke-width: 1.2; stroke-dasharray: 3 1.5; }
.mini-dot { fill: var(--info); }
.agent { fill: var(--info); text-anchor: middle; font-weight: 600; }
.fn.a2a .glyph { fill: var(--info); }
.fn.a2a.running .glyph { fill: var(--accent-ink); }
.fn.a2a.running .wire { stroke: var(--accent); animation: flow 0.8s linear infinite; }
.fn.a2a.running .head, .fn.a2a.running .mini { stroke: var(--accent); }
.fn.a2a.running .mini { fill: var(--accent-soft); }
.fn.a2a.running .mini-dot, .fn.a2a.running .agent { fill: var(--accent); }
.fn.a2a.pending .wire, .fn.a2a.pending .head, .fn.a2a.pending .mini, .fn.a2a.pending .mini-dot, .fn.a2a.pending .agent { opacity: 0.6; }

.caption { fill: var(--text-2); font-size: 7.5px; font-weight: 600; }
.done .caption { fill: var(--ok); }
.error .caption { fill: var(--fail); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes travel {
  0% { transform: translate(var(--dx), 0); opacity: 0; }
  8% { opacity: 1; }
  45% { transform: translate(0, 0); opacity: 1; }
  58% { transform: translate(0, var(--dy)); opacity: 1; }
  64%, 100% { transform: translate(0, var(--dy)); opacity: 0; }
}
@keyframes cold {
  0%, 56% { transform: scale(0.9); opacity: 0; }
  62% { transform: scale(1); opacity: 0.9; }
  100% { transform: scale(1.35); opacity: 0; }
}
@keyframes flow { to { stroke-dashoffset: -8; } }

@media (prefers-reduced-motion: reduce) {
  .ring { animation: none; opacity: 0.6; transform: scale(1.25); }
  .packet { animation: none; opacity: 0; }
  .fn.a2a.running .wire { animation: none; }
  .bar { transition: none; }
}
</style>
