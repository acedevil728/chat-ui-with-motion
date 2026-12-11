<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 단계 점(node)의 모양·배치, 진행 막대, @keyframes. 단계 종류는 step.kind (lookup·code·log·db·server·search·test·llm·delegate·report·generic)
// 단계 = 토큰 칩. 4개까지 한 줄, 5개부터 두 줄. 진행 중 칩 뒤에 커서, 위로 앞 칩들에 어텐션 호 (오래된 칩일수록 흐리게).
// A2A(위임) 단계 = 도구 호출 토큰: ⟨ ⟩ 괄호 + --info 색 + Agent 이름
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

type Step = ProgressMapProps['steps'][number]

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent
const shortOf = (s: Step): string => s.short || s.title || s.key
const agentOf = (s: Step): string => s.agent?.name || ''

// 글자 폭 어림 (한글 = 글자 크기, 영문·숫자 = 0.58배)
function textW(t: string, fs: number) {
  let w = 0
  for (const ch of t) w += (ch.codePointAt(0) ?? 0) > 0x2e80 ? fs : fs * 0.58
  return w
}
function fit(t: string, fs: number, max: number) {
  if (textW(t, fs) <= max) return t
  let out = ''
  for (const ch of t) {
    if (textW(out + ch, fs) + fs * 0.7 > max) break
    out += ch
  }
  return out + '…'
}

const layout = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const two = n > 4
  const perRow = two ? Math.ceil(n / 2) : n
  const gap = two ? 5 : 8
  const w = Math.min(36, (132 - (perRow - 1) * gap) / perRow)
  return { two, perRow, gap, w, h: two ? 18 : 22, fs: two ? 6.5 : 8, rowY: two ? [32, 74] : [54] }
})

const nodes = computed(() => {
  const L = layout.value
  const n = props.steps.length
  return props.steps.map((s, i) => {
    const row = L.two && i >= L.perRow ? 1 : 0
    const col = row ? i - L.perRow : i
    const inRow = L.two ? (row ? n - L.perRow : L.perRow) : n
    const rowW = inRow * L.w + (inRow - 1) * L.gap
    const x = 70 - rowW / 2 + col * (L.w + L.gap)
    const a2a = isA2A(s)
    return {
      key: s.key,
      status: s.status,
      title: s.title || shortOf(s),
      agent: agentOf(s),
      short: shortOf(s),
      i,
      row,
      x,
      y: L.rowY[row],
      cx: x + L.w / 2,
      a2a,
      active: s.key === props.activeStep,
      label: fit(shortOf(s), L.fs, L.w - (a2a ? 11 : 5)),
      agentLabel: a2a ? fit(agentOf(s) || '위임', 6, L.w + L.gap - 1) : '',
    }
  })
})

const activeIdx = computed(() => nodes.value.findIndex((s) => s.active))
const live = computed(() => props.state === 'running' && activeIdx.value >= 0)
// 호의 출발 칩: 진행 중이면 현재 칩, 완료면 마지막 칩(정지된 흐린 호)
const srcIdx = computed(() => (activeIdx.value >= 0 ? activeIdx.value : props.state === 'done' ? nodes.value.length - 1 : -1))

const arcs = computed(() => {
  const ns = nodes.value
  const L = layout.value
  const a = srcIdx.value
  if (a <= 0) return []
  const A = ns[a]
  return ns.slice(0, a).map((B) => {
    const age = a - 1 - B.i
    let d: string
    if (B.row === A.row) {
      const maxPeak = L.two ? (A.row === 0 ? 25 : 18) : 38
      const peak = Math.min(maxPeak, 7 + Math.abs(A.cx - B.cx) * 0.3)
      d = `M${A.cx} ${A.y} Q${(A.cx + B.cx) / 2} ${A.y - peak * 2} ${B.cx} ${A.y}`
    } else {
      const y2 = B.y + L.h
      d = `M${A.cx} ${A.y} C${A.cx} ${A.y - 12} ${B.cx} ${y2 + 12} ${B.cx} ${y2}`
    }
    return {
      key: B.key,
      d,
      op: Math.max(0.2, 0.95 - age * 0.11),
      style: { animationDelay: `${age * 0.12}s`, strokeWidth: Math.max(0.7, 1.5 - age * 0.1) },
    }
  })
})

const caret = computed(() => {
  const A = nodes.value[activeIdx.value]
  if (!A || A.status !== 'running') return null
  const L = layout.value
  return { x: A.x + L.w + L.gap / 2 - 0.75, y: A.y + 2, h: L.h - 4 }
})

const BADGE: Record<string, string> = {
  ok: 'M-2 0.1l1.3 1.4 2.7-3',
  warn: 'M0 -2.2v2.1M0 2v0.01',
  fail: 'M-1.6 -1.6l3.2 3.2M1.6 -1.6l-3.2 3.2',
}
const bracketL = (x: number, y: number, h: number) => `M${x + 5} ${y + 3.5}L${x + 2.5} ${y + h / 2}L${x + 5} ${y + h - 3.5}`
const bracketR = (x: number, y: number, h: number, w: number) =>
  `M${x + w - 5} ${y + 3.5}L${x + w - 2.5} ${y + h / 2}L${x + w - 5} ${y + h - 3.5}`

const caption = computed(() => {
  const n = props.steps.length
  if (props.state === 'error') {
    const f = nodes.value.find((s) => s.status === 'fail')
    return fit(`오류 · ${f ? f.short + ' 실패' : '중단됨'}`, 8, 104)
  }
  if (props.state === 'done') return `완료 · ${n}단계 생성`
  const A = nodes.value[activeIdx.value]
  if (A) return fit(`${A.a2a ? '⟨' + (A.agent || '위임') + '⟩ ' : ''}${A.short} · ${A.i + 1}/${n}`, 8, 104)
  if (props.state === 'idle') return '대기 중'
  return `생성 중 · ${n}단계`
})
const captionTone = computed(() => {
  if (props.state === 'error') return 'fail'
  if (props.state === 'done') return 'ok'
  return nodes.value[activeIdx.value]?.a2a ? 'a2a' : 'run'
})
const pct = computed(() => Math.round(Math.min(1, Math.max(0, props.progress)) * 100))
const label = computed(() => {
  const A = nodes.value[activeIdx.value]
  const base = `진행 ${pct.value}%, ${props.steps.length}단계`
  if (props.state === 'done') return `${base}, 완료`
  if (props.state === 'error') return `${base}, 오류`
  return A ? `${base}, 지금 ${A.short}${A.a2a ? ` (${A.agent || '다른 Agent'}에 위임)` : ''}` : base
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="4" y="122" width="132" height="4" rx="2" /></clipPath>
    </defs>

    <!-- 어텐션 호: 현재 칩 → 앞 칩들 -->
    <g :class="['arcs', { live }]">
      <g v-for="a in arcs" :key="a.key" :opacity="a.op">
        <path :d="a.d" pathLength="1" :style="a.style" />
      </g>
    </g>

    <!-- 토큰 칩 -->
    <g v-for="s in nodes" :key="s.key" :class="['tok', s.status, { a2a: s.a2a, active: s.active }]">
      <title>{{ s.title }}{{ s.a2a ? ' · ' + (s.agent || '위임') : '' }}</title>
      <rect :x="s.x" :y="s.y" :width="layout.w" :height="layout.h" rx="4" class="chip" />
      <template v-if="s.a2a">
        <path :d="bracketL(s.x, s.y, layout.h)" class="br" />
        <path :d="bracketR(s.x, s.y, layout.h, layout.w)" class="br" />
      </template>
      <text :x="s.cx" :y="s.y + layout.h / 2" :font-size="layout.fs" class="lbl">{{ s.label }}</text>
      <line v-if="s.status === 'skipped'" :x1="s.x + 3" :y1="s.y + layout.h / 2" :x2="s.x + layout.w - 3" :y2="s.y + layout.h / 2" class="strike" />
      <g v-if="BADGE[s.status]" :transform="`translate(${s.x + layout.w - 1.5} ${s.y + 1.5})`" class="badge">
        <circle r="4.2" />
        <path :d="BADGE[s.status]" />
      </g>
      <text v-if="!layout.two && s.agentLabel" :x="s.cx" :y="s.y + layout.h + 9" class="agent">{{ s.agentLabel }}</text>
    </g>

    <rect v-if="caret" :x="caret.x" :y="caret.y" width="1.5" :height="caret.h" rx="0.75" class="caret" />

    <!-- 현재 단계 / 전체 상태 -->
    <g :class="['cap', captionTone]">
      <rect v-if="captionTone === 'run' || captionTone === 'a2a'" x="5" y="105" width="1.6" height="10" rx="0.8" class="cap-ico fillish" />
      <path v-else-if="captionTone === 'ok'" d="M4 110.5l2 2.2 4-4.7" class="cap-ico" />
      <path v-else d="M4.5 107l5 6M9.5 107l-5 6" class="cap-ico" />
      <text x="13" y="110" class="cap-txt">{{ caption }}</text>
      <text x="136" y="110" class="pct">{{ pct }}%</text>
    </g>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="4" y="122" width="132" height="4" class="bar-bg" />
      <rect x="4" y="122" width="132" height="4" class="bar" :style="{ transform: `scaleX(${pct / 100})` }" />
    </g>
  </svg>
</template>

<style scoped>
/* 어텐션 호 */
.arcs path { fill: none; stroke: var(--border-strong); stroke-linecap: round; stroke-dasharray: 1 1; stroke-dashoffset: 0; }
.arcs.live path { stroke: var(--accent); animation: attend 2.6s ease-in-out infinite both; }

/* 칩 기본 */
.chip { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.2; }
.lbl { fill: var(--text-2); text-anchor: middle; dominant-baseline: central; font-weight: 600; }

/* 상태: 대기 = 유령 토큰 */
.tok.pending { opacity: 0.5; }
.tok.pending .chip { fill: none; stroke-dasharray: 3 2; }
.tok.pending .lbl { fill: var(--text-3); }
/* 건너뜀 = 더 흐린 점선 + 가로줄 */
.tok.skipped { opacity: 0.38; }
.tok.skipped .chip { fill: none; stroke-dasharray: 1.5 2; }
.strike { stroke: var(--text-3); stroke-width: 1; }
/* 진행 중 = 강조색 */
.tok.running .chip { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.8; }
.tok.running .lbl { fill: var(--accent-ink); }
/* 완료·경고·실패 = 채운 토큰 + 배지 */
.tok.ok .chip { fill: var(--ok); fill-opacity: 0.2; stroke: var(--ok); }
.tok.warn .chip { fill: var(--warn); fill-opacity: 0.2; stroke: var(--warn); }
.tok.fail .chip { fill: var(--fail); fill-opacity: 0.2; stroke: var(--fail); stroke-width: 1.6; }
.tok.ok .lbl, .tok.warn .lbl, .tok.fail .lbl { fill: var(--text); }
.badge path { fill: none; stroke: var(--surface); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.tok.ok .badge circle { fill: var(--ok); }
.tok.warn .badge circle { fill: var(--warn); }
.tok.fail .badge circle { fill: var(--fail); }

/* A2A = 도구 호출 토큰 (괄호 + info 색) — 테두리 색·배지는 상태를 따른다 */
.tok.a2a .chip { fill: var(--info); fill-opacity: 0.14; }
.tok.a2a.pending .chip, .tok.a2a.skipped .chip { fill: none; stroke: var(--info); }
.tok.a2a .lbl { fill: var(--info); }
.br { fill: none; stroke: var(--info); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.agent { font-size: 6px; fill: var(--info); text-anchor: middle; font-weight: 600; }

/* 커서 */
.caret { fill: var(--accent); animation: blink 1s step-end infinite; }

/* 아래 설명 줄 */
.cap-ico { fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.cap-ico.fillish { stroke: none; fill: var(--accent); }
.cap-txt { font-size: 8px; font-weight: 600; fill: var(--text); dominant-baseline: central; }
.pct { font-size: 7px; fill: var(--text-3); text-anchor: end; dominant-baseline: central; }
.cap.a2a .cap-txt { fill: var(--info); }
.cap.a2a .cap-ico.fillish { fill: var(--info); }
.cap.ok .cap-txt { fill: var(--ok); }
.cap.ok .cap-ico { stroke: var(--ok); }
.cap.fail .cap-txt { fill: var(--fail); }
.cap.fail .cap-ico { stroke: var(--fail); }

/* 진행 막대 */
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes attend {
  0% { stroke-dashoffset: 1; }
  40%, 65% { stroke-dashoffset: 0; }
  100% { stroke-dashoffset: -1; }
}
@keyframes blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .arcs.live path, .caret { animation: none; }
  .bar { transition: none; }
}
</style>
