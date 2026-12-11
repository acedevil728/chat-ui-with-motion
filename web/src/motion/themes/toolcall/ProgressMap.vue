<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 호출 기록. 왼쪽 "모델" 블록 → 단계마다 호출 카드 한 줄 → 화살표 → 결과 칩.
// 단계 수 3~10. 5개 이하는 두 줄 카드(호출문 + 이름), 6개부터는 한 줄 카드로 줄인다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId()

const CALLS: Record<string, string> = {
  lookup: 'lookup()', code: 'read_code()', log: 'search_logs()', db: 'db.query()', server: 'check_server()',
  search: 'search()', test: 'run_test()', llm: 'llm.ask()', report: 'write_report()',
}
const CHIP: Record<string, string> = { ok: '결과 ✓', warn: '부분 결과 !', fail: '오류 ✕', skipped: '건너뜀' }

// 글자 폭 어림 (한글 = 글자 크기, 그 밖 = 0.6배) 으로 칸에 맞게 자른다
function textW(s: string, f: number) {
  let w = 0
  for (const ch of s) w += (ch.codePointAt(0) ?? 0) > 0x2e80 ? f : f * 0.6
  return w
}
function fit(s: string, f: number, max: number) {
  if (textW(s, f) <= max) return s
  let out = ''
  for (const ch of s) {
    if (textW(out + ch + '…', f) > max) break
    out += ch
  }
  return out ? out + '…' : ''
}

const LIST_TOP = 3
const LIST_H = 112
const CARD_X = 20
const CARD_W = 78
const CHIP_X = 107
const CHIP_W = 31

const n = computed(() => Math.max(props.steps.length, 1))
const rowH = computed(() => Math.min(32, LIST_H / n.value))
const cardH = computed(() => rowH.value - (rowH.value >= 15 ? 3.5 : 1.8))
const twoLine = computed(() => cardH.value >= 14)
const big = computed(() => cardH.value >= 24)
const listH = computed(() => rowH.value * n.value - (rowH.value - cardH.value))
const listTop = computed(() => LIST_TOP + (LIST_H - listH.value) / 2)

const rows = computed(() =>
  props.steps.map((s, i) => {
    const a2a = s.kind === 'delegate' || !!s.agent
    const top = listTop.value + i * rowH.value
    const h = cardH.value
    const cy = top + h / 2
    const running = s.status === 'running'
    // 두 줄 카드: 1줄 호출문, 2줄 이름표 + (진행 중) 인자 점. 한 줄 카드: 호출문 · 이름표 · 인자 점
    const two = twoLine.value
    const fc = two ? (a2a ? 5.4 : big.value ? 6.8 : 6) : 5.2
    const fl = two ? (big.value ? 6.8 : 6) : 5.2
    const tx = CARD_X + (a2a ? 4.5 : 3)
    const reserve = running ? 13 : 0
    const callReserve = two ? 0 : reserve
    const labelFull = s.short || s.title || s.key
    let call: string
    if (a2a) {
      const name = s.agent?.name || '다른 Agent'
      // 다른 Agent 호출은 이름이 중요하다 → 카드 폭을 다 쓰고, 이름표는 남는 자리에만
      const room = CARD_W - (tx - CARD_X) - 3 - callReserve - textW('agent.call()', fc)
      const nm = fit(name, fc, room)
      call = `agent.call(${nm || '…'})`
    } else {
      call = (s.kind && CALLS[s.kind]) || 'call()'
      if (!two) call = fit(call, fc, CARD_W * 0.62)
    }
    const callW = textW(call, fc)
    let callY: number, labelX: number, labelY: number, labelMax: number
    if (two) {
      callY = cy - fl * 0.25
      labelX = tx
      labelY = cy + fl
      labelMax = CARD_W - (tx - CARD_X) - 3 - reserve
    } else {
      callY = cy + fc * 0.36
      labelX = tx + callW + 3
      labelY = callY
      labelMax = CARD_X + CARD_W - 3 - reserve - labelX
    }
    const label = labelMax > fl ? fit(labelFull, fl, labelMax) : ''
    const dotsY = two ? labelY - fl * 0.32 : cy
    return {
      ...s, a2a, top, h, cy, running, fc, fl, tx, call, callY, label, labelX, labelY, dotsY,
      active: s.key === props.activeStep,
      chip: CHIP[s.status] ?? '',
    }
  }),
)

const called = computed(() => props.steps.filter((s) => s.status === 'ok' || s.status === 'warn' || s.status === 'fail').length)
const nameOf = (s?: { short?: string; title?: string; key: string }) => (s ? s.short || s.title || s.key : '')
const status = computed(() => {
  const active = props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running')
  if (props.state === 'done') return `완료 · 호출 ${called.value}회`
  if (props.state === 'error') {
    const bad = props.steps.find((s) => s.status === 'fail') ?? active
    return bad ? `오류 · ${nameOf(bad)}` : '오류'
  }
  if (props.state === 'running') return active ? `호출 중 · ${nameOf(active)}` : '호출 중'
  return `대기 · 단계 ${props.steps.length}개`
})
const statusX = computed(() => (props.state === 'done' || props.state === 'error' ? 11 : 2))
const statusText = computed(() => fit(status.value, 7, 138 - statusX.value))
const p = computed(() => Math.min(1, Math.max(0, props.progress)))
const label = computed(() => `호출 기록 ${props.steps.length}단계, 진행 ${Math.round(p.value * 100)}%, ${status.value}`)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="2" y="131" width="136" height="3.5" rx="1.75" /></clipPath>
    </defs>

    <!-- 모델 블록 -->
    <rect x="2" :y="listTop" width="14" :height="listH" rx="3" class="tc-model" />
    <text x="9" :y="listTop + listH / 2 + 2" class="tc-model-t" text-anchor="middle">모델</text>

    <g v-for="r in rows" :key="r.key" :class="['tc-row', r.status, { a2a: r.a2a, active: r.active }]">
      <line x1="16" :y1="r.cy" :x2="CARD_X" :y2="r.cy" class="tc-bus" />
      <rect :x="CARD_X" :y="r.top" :width="CARD_W" :height="r.h" rx="2.5" class="tc-card" />
      <rect v-if="r.a2a" :x="CARD_X" :y="r.top" width="2.4" :height="r.h" class="tc-stripe" />
      <text :x="r.tx" :y="r.callY" :font-size="r.fc" class="tc-call">{{ r.call }}</text>
      <text v-if="r.label" :x="r.labelX" :y="r.labelY" :font-size="r.fl" class="tc-lbl">{{ r.label }}</text>

      <template v-if="r.running">
        <circle :cx="CARD_X + CARD_W - 11" :cy="r.dotsY" r="1.1" class="tc-arg a1" />
        <circle :cx="CARD_X + CARD_W - 7.5" :cy="r.dotsY" r="1.1" class="tc-arg a2" />
        <circle :cx="CARD_X + CARD_W - 4" :cy="r.dotsY" r="1.1" class="tc-arg a3" />
      </template>

      <!-- 요청 화살표 + 결과 칩 -->
      <g v-if="r.status !== 'pending' && r.status !== 'skipped'" class="tc-req">
        <line :x1="CARD_X + CARD_W + 1" :y1="r.cy" :x2="CHIP_X - 2" :y2="r.cy" class="req-line" />
        <path :d="`M${CHIP_X - 3.6} ${r.cy - 1.8}L${CHIP_X - 1.2} ${r.cy}L${CHIP_X - 3.6} ${r.cy + 1.8}`" class="req-head" />
      </g>
      <rect v-if="r.running" :x="CHIP_X" :y="r.top + 0.5" :width="CHIP_W" :height="r.h - 1" rx="2.5" class="tc-slot" />
      <template v-else-if="r.chip && r.status !== 'skipped'">
        <rect :x="CHIP_X" :y="r.top + 0.5" :width="CHIP_W" :height="r.h - 1" rx="2.5" class="tc-chip" />
        <text :x="CHIP_X + CHIP_W / 2" :y="r.cy + 1.9" :font-size="big ? 6 : 5.2" class="tc-chip-t" text-anchor="middle">{{ r.chip }}</text>
      </template>
      <text v-else-if="r.status === 'skipped'" :x="CHIP_X + CHIP_W / 2" :y="r.cy + 1.9" class="skip-t" text-anchor="middle">건너뜀</text>
    </g>

    <!-- 상태 줄 -->
    <path v-if="state === 'done'" d="M2.5 124l2.4 2.4 4.4-5" class="st-ico ok" />
    <path v-else-if="state === 'error'" d="M3 120.5l5 5M8 120.5l-5 5" class="st-ico fail" />
    <text :x="statusX" y="126" class="tc-status">{{ statusText }}</text>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="2" y="131" width="136" height="3.5" class="tc-bar-bg" />
      <rect x="2" y="131" width="136" height="3.5" class="tc-bar" :style="{ transform: `scaleX(${p})` }" />
    </g>
  </svg>
</template>

<style scoped>
.tc-model { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1; }
.running .tc-model { stroke: var(--accent); fill: var(--accent-soft); }
.done .tc-model { stroke: var(--ok); }
.error .tc-model { stroke: var(--fail); }
.tc-model-t { font-size: 5.4px; font-weight: 600; fill: var(--text-2); }
.running .tc-model-t { fill: var(--accent-ink); }

.tc-bus { stroke: var(--border); stroke-width: 1; }
.tc-row.running .tc-bus, .tc-row.active .tc-bus { stroke: var(--accent); }
.tc-card { fill: var(--surface); stroke: var(--border-strong); stroke-width: 0.8; }
.tc-call { font-family: ui-monospace, SFMono-Regular, Consolas, Menlo, monospace; fill: var(--text); font-weight: 600; }
.tc-lbl { fill: var(--text-2); }

.tc-row.pending .tc-card { fill: var(--surface-2); stroke: var(--border); }
.tc-row.pending .tc-call, .tc-row.pending .tc-lbl { fill: var(--text-3); }
.tc-row.pending .tc-call { font-weight: 400; }

.tc-row.running .tc-card { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.1; }
.tc-row.running .tc-call { fill: var(--accent-ink); }
.tc-row.running .tc-lbl { fill: var(--accent-ink); }

.tc-row.skipped .tc-card { fill: none; stroke: var(--border-strong); stroke-dasharray: 2 1.6; }
.tc-row.skipped { opacity: 0.5; }
.tc-row.skipped .tc-call, .tc-row.skipped .tc-lbl { fill: var(--text-3); }
.skip-t { font-size: 5px; fill: var(--text-3); }

.tc-row.a2a .tc-call { fill: var(--info); }
.tc-row.a2a .tc-card { stroke: var(--info); }
.tc-row.a2a.pending .tc-card { stroke-dasharray: none; }
.tc-stripe { fill: var(--info); }
.tc-row.pending .tc-stripe { opacity: 0.5; }

.tc-arg { fill: var(--accent); opacity: 0.15; animation: type 1.5s ease-in-out infinite; }
.a2 { animation-delay: 0.2s; }
.a3 { animation-delay: 0.4s; }

.req-line { stroke: var(--border-strong); stroke-width: 0.9; }
.req-head { fill: none; stroke: var(--border-strong); stroke-width: 0.9; stroke-linecap: round; stroke-linejoin: round; }
.tc-row.running .req-line { stroke: var(--accent); stroke-dasharray: 1.6 1.4; animation: flow 0.9s linear infinite; }
.tc-row.running .req-head { stroke: var(--accent); }

.tc-slot { fill: none; stroke: var(--accent); stroke-width: 0.9; stroke-dasharray: 2 1.5; animation: wait 1.4s ease-in-out infinite; }
.tc-chip { stroke-width: 0.9; fill-opacity: 0.14; }
.tc-chip-t { font-weight: 700; }
.tc-row.ok .tc-chip { fill: var(--ok); stroke: var(--ok); }
.tc-row.ok .tc-chip-t { fill: var(--ok); }
.tc-row.warn .tc-chip { fill: var(--warn); stroke: var(--warn); }
.tc-row.warn .tc-chip-t { fill: var(--warn); }
.tc-row.fail .tc-chip { fill: var(--fail); stroke: var(--fail); }
.tc-row.fail .tc-chip-t { fill: var(--fail); }
.tc-row.fail .tc-card { stroke: var(--fail); }

.tc-status { font-size: 7px; font-weight: 600; fill: var(--text-2); }
.running .tc-status { fill: var(--accent-ink); }
.done .tc-status { fill: var(--ok); }
.error .tc-status { fill: var(--fail); }
.st-ico { fill: none; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.st-ico.ok { stroke: var(--ok); }
.st-ico.fail { stroke: var(--fail); }
.tc-bar-bg { fill: var(--surface-3); }
.tc-bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .tc-bar { fill: var(--ok); }
.error .tc-bar { fill: var(--fail); }

@keyframes type { 0% { opacity: 0.15; } 15%, 65% { opacity: 1; } 85%, 100% { opacity: 0.15; } }
@keyframes flow { to { stroke-dashoffset: -6; } }
@keyframes wait { 0%, 100% { opacity: 0.35; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .tc-arg { animation: none; opacity: 1; }
  .tc-row.running .req-line { animation: none; }
  .tc-slot { animation: none; opacity: 1; }
  .tc-bar { transition: none; }
}
</style>
