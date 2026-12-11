<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 지하철 노선도. 단계 = 역, 열차 = 지금 단계, 겹원 + 가지 노선 = 다른 Agent 로 환승(A2A).
// 마지막 역 뒤에 종착(완료 초록 / 오류 빨강 "운행 중단"). 5단계를 넘으면 오른쪽에서 둥글게 꺾여 2줄로 돈다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

type Step = ProgressMapProps['steps'][number]

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId()

const X0 = 16 // 첫 역 x
const XR = 112 // 2줄일 때 꺾이는 x
const Y1 = 30 // 1줄째 (2줄 배치)
const Y2 = 72 // 2줄째
const YS = 58 // 1줄 배치
const R = (Y2 - Y1) / 2 // 꺾임 반지름
const FONT = 7 // 역 이름 글자 크기 (한글 한 글자 폭 ≈ FONT)
const BACK = 12 // 멈춘 열차가 역 앞에 서는 거리 (역 간격이 좁으면 역과 역 사이 가운데)

const STATUS_KO: Record<string, string> = {
  pending: '도착 전',
  running: '정차 중',
  ok: '통과 완료',
  warn: '주의',
  fail: '운행 중단',
  skipped: '무정차 통과',
}

const shortOf = (s: Step) => s.short || s.title || s.key
const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent
const cut = (t: string, max: number) => (t.length > max ? t.slice(0, Math.max(1, max - 1)) + '…' : t)

interface Slot { x: number; y: number; dir: 1 | -1; above: boolean; dist: number }

const layout = computed(() => {
  const n = props.steps.length
  const total = n + 1 // 역 n개 + 종착
  const two = n > 5
  const slots: Slot[] = []
  let path = ''
  let length = 0
  let spacing = 0
  if (!two) {
    const x1 = 124
    spacing = total > 1 ? (x1 - X0) / (total - 1) : 0
    for (let i = 0; i < total; i++) {
      const x = total > 1 ? X0 + i * spacing : 70
      slots.push({ x, y: YS, dir: 1, above: i % 2 === 0, dist: x - X0 })
    }
    const last = slots[slots.length - 1].x
    path = `M${X0} ${YS}H${last}`
    length = Math.max(last - X0, 1)
  } else {
    const k1 = Math.ceil(total / 2)
    spacing = (XR - X0) / (k1 - 1)
    const turn = Math.PI * R
    for (let i = 0; i < total; i++) {
      if (i < k1) {
        const x = X0 + i * spacing
        slots.push({ x, y: Y1, dir: 1, above: i % 2 === 0, dist: x - X0 })
      } else {
        const j = i - k1
        const x = XR - j * spacing
        slots.push({ x, y: Y2, dir: -1, above: j % 2 === 0, dist: XR - X0 + turn + (XR - x) })
      }
    }
    const last = slots[slots.length - 1].x
    path = `M${X0} ${Y1}H${XR}A${R} ${R} 0 0 1 ${XR} ${Y2}H${last}`
    length = XR - X0 + turn + (XR - last)
  }
  // 역이 적으면 (1줄) 역·열차·글자를 키워 상자가 비어 보이지 않게
  const k = two ? 1 : n <= 3 ? 1.35 : n <= 4 ? 1.2 : 1.1
  const maxChars = Math.min(8, Math.max(2, Math.floor((2 * spacing - 3) / (FONT * k))))
  return { slots, path, length, maxChars, total, spacing, k }
})

function labelPos(slot: Slot, text: string, a2a: boolean, k: number) {
  const w = text.length * FONT * k
  const x = Math.min(138 - w / 2, Math.max(2 + w / 2, slot.x))
  const extra = a2a ? 4 : 0
  const y = slot.above ? slot.y - (10 + extra) * k : slot.y + (15 + extra) * k
  return { x, y }
}

const stations = computed(() => {
  const { slots, maxChars, k } = layout.value
  return props.steps.map((s, i) => {
    const slot = slots[i]
    const a2a = isA2A(s)
    const raw = a2a ? s.agent?.name || '환승' : shortOf(s)
    const text = cut(raw, maxChars)
    const lp = labelPos(slot, text, a2a, k)
    const v = slot.above ? -1 : 1
    return {
      key: s.key,
      status: s.status,
      a2a,
      active: s.key === props.activeStep,
      at: `translate(${slot.x} ${slot.y}) scale(${k})`,
      text,
      lx: lp.x,
      ly: lp.y,
      // 가지 노선: 겹원 바깥에서 이름 쪽으로 짧게
      stub: `M0 ${v * 7.8}V${v * 11.5}`,
      tip: `${shortOf(s)}${a2a ? ` (환승: ${s.agent?.name || '다른 Agent'})` : ''} — ${STATUS_KO[s.status] ?? s.status}`,
    }
  })
})

const terminus = computed(() => {
  const { slots, k } = layout.value
  const slot = slots[slots.length - 1]
  const text = props.state === 'error' ? '운행 중단' : '종착'
  const lp = labelPos(slot, text, false, k)
  return { at: `translate(${slot.x} ${slot.y}) scale(${k})`, text, lx: lp.x, ly: lp.y }
})

// 열차 위치: 정차 중인 역 / 완료면 종착 앞 / 오류면 멈춘 역 앞 (역과 역 사이) / 대기면 첫 역
const train = computed(() => {
  const { slots, total, spacing, k } = layout.value
  const steps = props.steps
  let idx = steps.findIndex((s) => s.key === props.activeStep)
  if (idx < 0) idx = steps.findIndex((s) => s.status === 'running')
  let stopped = true
  if (props.state === 'idle') stopped = false
  if (props.state === 'done') idx = total - 1
  else if (props.state === 'error') {
    const f = steps.findIndex((s) => s.status === 'fail')
    if (f >= 0) idx = f
    if (idx < 0) {
      const p = steps.findIndex((s) => s.status === 'pending')
      idx = p < 0 ? steps.length - 1 : Math.max(0, p - 1)
    }
  } else if (props.state === 'running' && idx >= 0) stopped = false
  if (idx < 0) idx = 0
  const slot = slots[Math.min(idx, slots.length - 1)]
  const back = stopped ? Math.min(BACK * k, spacing / 2 || BACK) : 0
  const x = slot.x - slot.dir * back
  return { x, y: slot.y, k, dist: Math.max(0, slot.dist - back) }
})

const passed = computed(() => props.steps.filter((s) => s.status !== 'pending' && s.status !== 'running').length)
const activeShort = computed(() => {
  const s = props.steps.find((x) => x.key === props.activeStep) ?? props.steps.find((x) => x.status === 'running')
  return s ? shortOf(s) : ''
})
const failShort = computed(() => {
  const s = props.steps.find((x) => x.status === 'fail') ?? props.steps.find((x) => x.key === props.activeStep)
  return s ? shortOf(s) : ''
})
const status = computed(() => {
  const n = props.steps.length
  let t: string
  if (props.state === 'done') t = `종착 · ${n}개 역`
  else if (props.state === 'error') t = failShort.value ? `운행 중단 · ${failShort.value}` : '운행 중단'
  else if (props.state === 'running') t = activeShort.value ? `운행 중 · ${activeShort.value}` : '운행 중'
  else t = `출발 대기 · ${n}개 역`
  return cut(t, 18)
})
const label = computed(
  () => `지하철 노선도: ${props.steps.length}개 역 중 ${passed.value}개 지남, ${status.value}, 진행 ${Math.round(props.progress * 100)}%`,
)
const dash = computed(() => (props.state === 'done' ? 0 : layout.value.length - Math.min(train.value.dist, layout.value.length)))
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="14" y="121" width="112" height="4" rx="2" /></clipPath>
    </defs>

    <!-- 본선: 남은 구간은 옅게, 지나온 구간은 진하게 -->
    <path :d="layout.path" class="line base" :stroke-width="3.4 * layout.k" />
    <path
      :d="layout.path"
      class="line run"
      :stroke-width="3.4 * layout.k"
      :style="{ strokeDasharray: `${layout.length} ${layout.length}`, strokeDashoffset: dash }"
    />

    <!-- 종착 -->
    <g class="terminus">
      <title>{{ terminus.text }}</title>
      <rect x="-1.8" y="-7" width="3.6" height="14" rx="1.8" class="stopbar" :transform="terminus.at" />
      <text :x="terminus.lx" :y="terminus.ly" class="lbl term" :font-size="FONT * layout.k">{{ terminus.text }}</text>
    </g>

    <!-- 열차 (2량): 역 표시 아래에 그려 정차 역·멈춘 역의 상태 표시가 가려지지 않게 -->
    <g class="train" :style="{ transform: `translate(${train.x}px, ${train.y}px) scale(${train.k})` }">
      <rect x="-7.4" y="-3.2" width="7" height="6.4" rx="1.8" class="car" />
      <rect x="0.4" y="-3.2" width="7" height="6.4" rx="1.8" class="car" />
      <rect x="-5.9" y="-1.5" width="4" height="2" rx="0.6" class="win" />
      <rect x="1.9" y="-1.5" width="4" height="2" rx="0.6" class="win" />
    </g>

    <!-- 역 -->
    <g v-for="s in stations" :key="s.key" :class="['st', s.status, { a2a: s.a2a, active: s.active }]">
      <title>{{ s.tip }}</title>
      <g :transform="s.at">
        <template v-if="s.a2a">
          <path :d="s.stub" class="branch" />
          <circle r="7.6" class="xring" />
        </template>
        <circle v-if="s.status === 'running'" r="7" class="pulse" />
        <circle r="5" class="dot" />
        <path v-if="s.status === 'ok'" d="M-2.4 0.1l1.7 1.8 3.2-3.5" class="glyph" />
        <g v-else-if="s.status === 'warn'">
          <path d="M0 -2.7V0.6" class="glyph" />
          <circle cy="2.4" r="0.8" class="glyph-dot" />
        </g>
        <path v-else-if="s.status === 'fail'" d="M-2 -2l4 4M2 -2l-4 4" class="glyph" />
      </g>
      <text :x="s.lx" :y="s.ly" class="lbl" :font-size="FONT * layout.k">{{ s.text }}</text>
    </g>

    <!-- 상태 한 줄 + 진행 막대 -->
    <g class="status">
      <path v-if="state === 'done'" d="M14 111.5l2.6 2.6 5-5.4" class="sicon ok" />
      <path v-else-if="state === 'error'" d="M14.5 108.5l6 6M20.5 108.5l-6 6" class="sicon fail" />
      <circle v-else cx="17.5" cy="111.5" r="3" class="sicon dotc" />
      <text x="25" y="114.5" class="stext">{{ status }}</text>
    </g>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="14" y="121" width="112" height="4" class="bar-bg" />
      <rect x="14" y="121" width="112" height="4" class="bar" :style="{ transform: `scaleX(${progress})` }" />
    </g>
  </svg>
</template>

<style scoped>
.line { fill: none; stroke: var(--accent); stroke-linecap: round; stroke-linejoin: round; }
.line.base { opacity: 0.3; }
.line.run { transition: stroke-dashoffset 0.9s ease; }

.dot { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.8; }
.st.running .dot { fill: none; stroke: var(--accent); stroke-width: 2.2; }
.st.ok .dot { fill: var(--ok); stroke: var(--ok); }
.st.warn .dot { fill: var(--warn); stroke: var(--warn); }
.st.fail .dot { fill: var(--fail); stroke: var(--fail); }
.st.skipped .dot { fill: var(--surface); stroke: var(--text-3); stroke-dasharray: 2.2 2; }
.st.skipped { opacity: 0.55; }
.glyph { fill: none; stroke: var(--surface); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.glyph-dot { fill: var(--surface); }

.xring { fill: var(--surface); stroke: var(--subway-line2); stroke-width: 1.8; }
.st.running .xring { fill: none; }
.branch { fill: none; stroke: var(--subway-line2); stroke-width: 2.6; stroke-linecap: round; }

.pulse { fill: none; stroke: var(--accent); stroke-width: 1.6; transform-box: fill-box; transform-origin: center; animation: pulse 2.4s ease-out infinite; }
@keyframes pulse {
  0% { transform: scale(0.8); opacity: 0.9; }
  100% { transform: scale(1.5); opacity: 0; }
}

.lbl { fill: var(--text-2); text-anchor: middle; }
.st.pending .lbl { fill: var(--text-3); }
.st.a2a .lbl { fill: var(--subway-line2); font-weight: 600; }
.st.active .lbl { fill: var(--accent-ink); font-weight: 700; }
.st.fail .lbl { fill: var(--fail); }

.stopbar { fill: var(--text-3); }
.lbl.term { fill: var(--text-3); font-weight: 600; }
.done .stopbar { fill: var(--ok); }
.done .lbl.term { fill: var(--ok); }
.error .stopbar { fill: var(--fail); }
.error .lbl.term { fill: var(--fail); }

.train { transition: transform 0.9s ease-in-out; }
.car { fill: var(--surface); stroke: var(--accent-ink); stroke-width: 1.2; }
.win { fill: var(--accent); }
.idle .car { stroke: var(--text-3); }
.idle .win { fill: var(--text-3); }

.sicon { fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.sicon.ok { stroke: var(--ok); }
.sicon.fail { stroke: var(--fail); }
.sicon.dotc { fill: var(--accent); stroke: none; }
.idle .sicon.dotc { fill: none; stroke: var(--text-3); stroke-width: 1.4; }
.stext { font-size: 8.5px; font-weight: 600; fill: var(--text); }
.done .stext { fill: var(--ok); }
.error .stext { fill: var(--fail); }

.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transition: transform 0.5s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@media (prefers-reduced-motion: reduce) {
  .pulse { animation: none; transform: scale(1.15); opacity: 0.6; }
  .train, .line.run, .bar { transition: none; }
}
</style>
