<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 웨이퍼 맵. 단계마다 큰 칩 하나를 뱀 모양 순서로 배치하고,
// 진행 중 칩 위에 프로브 카드가 떠서 바늘로 찍는다. 아래에 상태 문구와 얇은 진행 막대.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

type Step = ProgressMapProps['steps'][number]

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId()

// 웨이퍼 (중심·반지름)
const CX = 70
const CY = 50
const R = 46

// 바탕 칩: 장식용, 정적인 경로 하나
const PITCH = 8
const bgDies = (() => {
  let d = ''
  for (let gy = -6; gy < 6; gy++) {
    for (let gx = -6; gx < 6; gx++) {
      const x = CX + gx * PITCH + 1
      const y = CY + gy * PITCH + 1
      const corners = [[x, y], [x + 6, y], [x, y + 6], [x + 6, y + 6]]
      if (corners.every(([px, py]) => Math.hypot(px - CX, py - CY) <= R - 3)) d += `M${x} ${y}h6v6h-6z`
    }
  }
  return d
})()

// 아래쪽 노치가 있는 웨이퍼 외곽
const wafer = (() => {
  const a = 0.068
  const lx = CX - R * Math.sin(a)
  const rx = CX + R * Math.sin(a)
  const y = CY + R * Math.cos(a)
  return `M${lx.toFixed(2)} ${y.toFixed(2)}A${R} ${R} 0 1 1 ${rx.toFixed(2)} ${y.toFixed(2)}L${CX} ${CY + R - 3.5}Z`
})()

// 한 줄에 몇 개씩: 가운데 줄을 가장 넓게 (원 안에 들어가도록)
function rowsFor(n: number): number[] {
  if (n <= 3) return [n]
  if (n <= 6) return [Math.ceil(n / 2), Math.floor(n / 2)]
  if (n <= 10) {
    const b = Math.floor(n / 3)
    return [b, b + (n % 3), b]
  }
  const rows = Math.ceil(n / 4)
  const out: number[] = []
  let left = n
  for (let i = 0; i < rows; i++) {
    const w = Math.ceil(left / (rows - i))
    out.push(w)
    left -= w
  }
  return out
}

const KIND_KO: Record<string, string> = {
  lookup: '조회', code: '코드', log: '로그', db: 'DB', server: '서버', search: '검색',
  test: '테스트', llm: '추론', delegate: '위임', report: '보고', generic: '처리',
}
const STATUS_KO: Record<string, string> = {
  pending: '대기', running: '검사 중', ok: '양품', warn: '주의', fail: '불량', skipped: '건너뜀',
}

// 글자 폭 어림 (한글은 1em, 나머지 0.6em) 으로 자르기
const isWide = (ch: string) => /[ᄀ-ᇿ　-鿿가-힯＀-￯]/.test(ch)
function measure(text: string, fs: number) {
  let w = 0
  for (const ch of text) w += isWide(ch) ? fs : fs * 0.6
  return w
}
function fit(text: string, maxW: number, fs: number) {
  if (measure(text, fs) <= maxW) return text
  let w = 0
  let out = ''
  for (const ch of text) {
    const cw = isWide(ch) ? fs : fs * 0.6
    if (w + cw > maxW - fs) break
    w += cw
    out += ch
  }
  return out.trimEnd() + '…'
}

const shortOf = (s: Step, i: number) => s.short || s.title || (s.kind && KIND_KO[s.kind]) || `${i + 1}단계`
const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent
const who = (n: { name: string }, sep: string) => (n.name ? `외부 테스터${sep}${n.name}` : '외부 테스터')

const layout = computed(() => {
  const n = props.steps.length
  const rows = rowsFor(Math.max(n, 1))
  let D = 15, dx = 22, dy = 24
  if (rows.length === 1) { D = 20; dx = 32; dy = 0 }
  else if (rows.length === 2) { D = 17; dx = 24; dy = 28 }
  else if (rows.length > 3) { dy = Math.min(20, 72 / (rows.length - 1)); D = Math.max(8, dy - 6); dx = D + 6 }
  return { rows, D, dx, dy }
})

const nodes = computed(() => {
  const { rows, dx, dy } = layout.value
  const out: Array<Step & { i: number; x: number; y: number; row: number; a2a: boolean; active: boolean; label: string; name: string }> = []
  let i = 0
  rows.forEach((w, r) => {
    const y = CY + (r - (rows.length - 1) / 2) * dy
    for (let j = 0; j < w && i < props.steps.length; j++, i++) {
      const col = r % 2 === 0 ? j : w - 1 - j // 뱀 모양: 홀수 줄은 오른쪽에서 왼쪽
      const s = props.steps[i]
      out.push({
        ...s,
        i,
        row: r,
        x: CX + (col - (w - 1) / 2) * dx,
        y,
        a2a: isA2A(s),
        active: s.key === props.activeStep,
        label: shortOf(s, i),
        name: s.agent?.name || '',
      })
    }
  })
  return out
})

// 단계 순서 경로 (프로브 이동 경로)
const travel = computed(() => nodes.value.map((n) => `${n.x.toFixed(1)},${n.y.toFixed(1)}`).join(' '))

// 이름표: 줄이 2개 이하일 때만 칩 아래에 (줄 사이 여백이 있을 때)
const tags = computed(() => {
  const { rows, dx, D } = layout.value
  if (rows.length > 2) return []
  return nodes.value
    .filter((n) => n.a2a)
    .map((n) => {
      const crowded = nodes.value.some((m) => m !== n && m.a2a && m.row === n.row && Math.abs(m.x - n.x) <= dx + 0.5)
      const w = crowded ? dx - 2 : dx * 2
      const text = fit(n.name || '외부 테스터', w - 6, 6.2)
      const tw = Math.min(w, measure(text, 6.2) + 6)
      const x = Math.min(137 - tw / 2, Math.max(3 + tw / 2, n.x))
      return { key: n.key, x, y: n.y + D / 2 + 3, w: tw, text }
    })
})

const activeNode = computed(
  () => nodes.value.find((n) => n.active) ?? nodes.value.find((n) => n.status === 'running'),
)
const probe = computed(() => (props.state === 'running' ? activeNode.value : undefined))

const passCount = computed(() => props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length)
const failCount = computed(() => props.steps.filter((s) => s.status === 'fail').length)

const status = computed(() => {
  const FS = 9.5
  const W = 130
  if (props.state === 'done') return { head: '완료', rest: ` · 양품 ${passCount.value} · 불량 ${failCount.value}` }
  if (props.state === 'error') {
    const f = nodes.value.find((n) => n.status === 'fail') ?? activeNode.value
    const head = '오류'
    return { head, rest: f ? ' · ' + fit(f.label, W - measure(head + ' · ', FS), FS) : '' }
  }
  if (props.state === 'running') {
    const head = '검사 중'
    const a = activeNode.value
    return { head, rest: a ? ' · ' + fit(a.label, W - measure(head + ' · ', FS), FS) : ' · 준비' }
  }
  return { head: '대기 중', rest: '' }
})

// 외부 테스터 줄: 진행 중 단계가 A2A 이면 그 이름, 이름표를 못 그리는 촘촘한 배치면 이름 목록
const external = computed(() => {
  const a = activeNode.value
  if (props.state === 'running' && a?.a2a) return fit(who(a, ' · '), 130, 7.6)
  if (layout.value.rows.length > 2) {
    const ext = nodes.value.filter((n) => n.a2a)
    const names = [...new Set(ext.map((n) => n.name).filter(Boolean))]
    if (ext.length) return fit(names.length ? `외부 테스터 · ${names.join(', ')}` : `외부 테스터 ${ext.length}단계`, 130, 7.6)
  }
  return ''
})

const label = computed(() => {
  const n = props.steps.length
  const head = { idle: '대기 중', running: '검사 중', done: '검사 완료', error: '검사 오류' }[props.state]
  const a = activeNode.value
  const cur = props.state === 'running' && a ? `, 현재 ${a.i + 1}번 ${a.label}${a.a2a ? ` (${who(a, ' ')})` : ''}` : ''
  return `EDS 웨이퍼 맵: ${head}, 진행 ${Math.round(props.progress * 100)}%, ${n}단계 중 양품 ${passCount.value}, 불량 ${failCount.value}${cur}`
})

const barScale = computed(() => `scaleX(${Math.min(1, Math.max(0, props.progress))})`)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-hatch'" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="3" class="hatch" />
      </pattern>
    </defs>

    <!-- 웨이퍼와 장식용 바탕 칩 -->
    <path :d="wafer" class="wafer" />
    <path :d="bgDies" class="bg-die" />
    <polyline v-if="nodes.length > 1" :points="travel" class="travel" />

    <!-- 단계 칩 -->
    <g
      v-for="n in nodes"
      :key="n.key"
      :transform="`translate(${n.x} ${n.y})`"
      :class="['die', n.status, { a2a: n.a2a, active: n.active }]"
    >
      <title>{{ n.i + 1 }}. {{ n.label }} — {{ STATUS_KO[n.status] ?? n.status }}{{ n.a2a ? ' · ' + who(n, ' ') : '' }}</title>
      <rect :x="-layout.D / 2 - 2.5" :y="-layout.D / 2 - 2.5" :width="layout.D + 5" :height="layout.D + 5" rx="2" class="clear" />
      <rect v-if="n.a2a" :x="-layout.D / 2 - 2" :y="-layout.D / 2 - 2" :width="layout.D + 4" :height="layout.D + 4" rx="2.5" class="ext" />
      <rect
        :x="-layout.D / 2"
        :y="-layout.D / 2"
        :width="layout.D"
        :height="layout.D"
        rx="1.5"
        class="body"
        :style="n.status === 'skipped' ? { fill: `url(#${uid}-hatch)` } : undefined"
      />
      <g :transform="`scale(${layout.D / 16})`" class="mark">
        <path v-if="n.status === 'ok'" d="M-4.2 0.3l2.8 2.8 5.6-5.8" />
        <path v-else-if="n.status === 'fail'" d="M-3.4-3.4l6.8 6.8M3.4-3.4l-6.8 6.8" />
        <template v-else-if="n.status === 'warn'">
          <path d="M0-4.6v4.8" />
          <circle cx="0" cy="3.7" r="0.5" />
        </template>
        <rect v-else-if="n.status === 'running'" x="-3" y="-1" width="6" height="4" rx="0.8" class="pad" />
      </g>
      <path
        v-if="n.a2a"
        :d="`M${layout.D / 2 - 6} ${-layout.D / 2}H${layout.D / 2}V${-layout.D / 2 + 6}Z`"
        class="flag"
      />
    </g>

    <!-- 외부 테스터 이름표 -->
    <g v-for="t in tags" :key="'tag-' + t.key" :transform="`translate(${t.x} ${t.y})`" class="tag">
      <rect :x="-t.w / 2" y="0" :width="t.w" height="7.5" rx="3.75" />
      <text x="0" y="5.6" text-anchor="middle">{{ t.text }}</text>
    </g>

    <!-- 프로브 카드: 진행 중 칩 위에 떠서 바늘로 찍는다 -->
    <g v-if="probe" :transform="`translate(${probe.x} ${probe.y})`" class="probe">
      <path
        :d="`M${-layout.D / 2 - 3} ${-1}V${-layout.D / 2 - 3}H${layout.D / 2 + 3}V${-1}`"
        class="card"
      />
      <g class="needle">
        <path :d="`M0 ${-layout.D / 2 - 3}V-2.6`" class="pin-halo" />
        <path :d="`M0 ${-layout.D / 2 - 3}V-2.6`" class="pin" />
        <path d="M-1.5-3.2L0-0.4L1.5-3.2Z" class="tip" />
      </g>
      <circle r="3.4" class="contact" />
    </g>

    <!-- 상태 문구 -->
    <text x="70" y="112" text-anchor="middle" class="status">
      <tspan class="head">{{ status.head }}</tspan><tspan>{{ status.rest }}</tspan>
    </text>
    <text v-if="external" x="70" y="122" text-anchor="middle" class="ext-line">{{ external }}</text>

    <!-- 진행 막대 -->
    <rect x="16" y="128" width="108" height="4" rx="2" class="bar-bg" />
    <rect x="16" y="128" width="108" height="4" rx="2" class="bar" :style="{ transform: barScale }" />
  </svg>
</template>

<style scoped>
.wafer { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.4; }
.running .wafer { stroke: var(--accent); }
.done .wafer { stroke: var(--ok); stroke-width: 2; }
.error .wafer { stroke: var(--fail); stroke-width: 2; }
.bg-die { fill: var(--border); opacity: 0.7; }
.travel { fill: none; stroke: var(--text-3); stroke-width: 0.8; stroke-dasharray: 1.5 2; opacity: 0.6; }

.clear { fill: var(--surface-2); }
.body { fill: var(--surface); stroke: var(--text-3); stroke-width: 1.3; }
.mark path { fill: none; stroke: var(--surface); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.mark circle { fill: var(--surface); stroke: var(--surface); stroke-width: 1.2; }

.die.running .body { fill: var(--accent); stroke: var(--accent); }
.die.running .pad { fill: var(--accent-soft); }
.die.ok .body { fill: var(--ok); stroke: var(--ok); }
.die.warn .body { fill: var(--warn); stroke: var(--warn); }
.die.fail .body { fill: var(--fail); stroke: var(--fail); }
.die.skipped .body { stroke-dasharray: 2 1.6; stroke: var(--text-3); }
.die.skipped { opacity: 0.6; }
.hatch { stroke: var(--text-3); stroke-width: 0.8; }

/* 외부 테스터 (A2A): 파란 테 + 모서리 깃발 */
.ext { fill: none; stroke: var(--info); stroke-width: 1.3; }
.die.a2a.pending .body { stroke: var(--info); }
.flag { fill: var(--info); stroke: var(--surface); stroke-width: 0.6; }
.tag rect { fill: var(--surface); stroke: var(--info); stroke-width: 0.9; }
.tag text { fill: var(--info); font-size: 6.2px; font-weight: 600; }

/* 프로브 카드 */
.card { fill: none; stroke: var(--accent); stroke-width: 1.4; stroke-linejoin: round; }
.pin-halo { stroke: var(--surface); stroke-width: 2.8; stroke-linecap: round; }
.pin { stroke: var(--accent-ink); stroke-width: 1.2; stroke-linecap: round; }
.tip { fill: var(--accent-ink); stroke: var(--surface); stroke-width: 0.5; }
.contact { fill: none; stroke: var(--surface); stroke-width: 1; opacity: 0; transform-box: fill-box; transform-origin: center; }
.needle { animation: tap 1.4s ease-in-out infinite; }
.contact { animation: contact 1.4s ease-out infinite; }
@keyframes tap {
  0%, 40% { transform: translateY(0); }
  58%, 72% { transform: translateY(2px); }
  100% { transform: translateY(0); }
}
@keyframes contact {
  0%, 56% { opacity: 0; transform: scale(0.5); }
  64% { opacity: 1; transform: scale(0.7); }
  100% { opacity: 0; transform: scale(1.4); }
}

/* 상태 문구·막대 */
.status { font-size: 9.5px; fill: var(--text); }
.status .head { font-weight: 700; fill: var(--text-2); }
.running .status .head { fill: var(--accent); }
.done .status .head { fill: var(--ok); }
.error .status .head { fill: var(--fail); }
.ext-line { font-size: 7.6px; fill: var(--info); font-weight: 600; }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@media (prefers-reduced-motion: reduce) {
  .needle { animation: none; transform: translateY(2px); }
  .contact { animation: none; opacity: 1; transform: none; }
  .bar { transition: none; }
}
</style>
