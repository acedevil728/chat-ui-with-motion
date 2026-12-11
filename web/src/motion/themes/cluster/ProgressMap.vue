<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 단계 점(node)의 모양·배치, 진행 막대, @keyframes. 단계 종류는 step.kind (lookup·code·log·db·server·search·test·llm·delegate·report·generic)
// 클러스터 틀 안에 노드 기둥 2~3개, 단계마다 컨테이너 칸 하나를 노드 순서대로 채운다.
// A2A 단계(kind delegate 또는 agent 있음)는 틀 밖 오른쪽 "외부 API" 구름. 실행 중이면 요청 점선이 흐른다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

type Step = ProgressMapProps['steps'][number]

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

// 상태 표시 (14 단위 상자 기준, 가운데 0,0)
const MARK: Record<string, string> = {
  ok: 'M-3.6 0.2 L-1.2 2.7 L3.6 -2.6',
  warn: 'M0 -3.8 V0.8 M0 3.6 V3.7',
  fail: 'M-3 -3 L3 3 M3 -3 L-3 3',
  skipped: 'M-3.2 0 H3.2',
}
const RUN_ICON: Record<string, string> = {
  done: MARK.ok,
  error: MARK.fail,
  running: 'M0 3.2 V-3.2 M-2.8 -0.4 L0 -3.2 L2.8 -0.4',
  idle: 'M-2.5 0 H2.5',
}
const CLOUD = 'M-9 9 H7 A5 5 0 0 0 8 -0.8 A7 7 0 0 0 -5 -2 A6 6 0 0 0 -9 9 Z'

const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent
const hasMark = (st: string) => st in MARK
const agentName = (s: Step) => (s.agent ? (typeof s.agent === 'string' ? s.agent : s.agent.name) : '')
const stepText = (s: Step) => s.short || s.title || ''

// 글자 폭 대충 재서 자르기 (한글 = 글자 크기, 그 밖 = 0.6배)
function fit(t: string, maxW: number, fs: number): string {
  let w = 0
  let out = ''
  for (const ch of t) {
    const cw = ch.charCodeAt(0) > 0x2e80 ? fs : fs * 0.6
    if (w + cw > maxW) return out + '…'
    w += cw
    out += ch
  }
  return out
}

const L = computed(() => {
  const all = props.steps.map((s, i) => ({ ...s, n: i + 1, active: s.key === props.activeStep }))
  const inner = all.filter((s) => !isA2A(s))
  const extSteps = all.filter(isA2A)
  const hasExt = extSteps.length > 0

  // 클러스터 틀
  const fx = 4
  const fy = 14
  const fw = hasExt ? 92 : 132
  const fh = 94
  const cols = inner.length > 4 ? 3 : 2
  const rows = Math.max(1, Math.ceil(inner.length / cols))
  const gap = 4
  const colW = (fw - 8 - gap * (cols - 1)) / cols
  const nodeTop = fy + 4
  const nodeH = fh - 8
  const nodes = Array.from({ length: cols }, (_, c) => ({
    x: fx + 4 + c * (colW + gap),
    y: nodeTop,
    w: colW,
    h: nodeH,
    label: `노드${c + 1}`,
  }))

  // 컨테이너 칸 (노드 1 위→아래, 그다음 노드 2 …)
  const areaTop = nodeTop + 11
  const areaH = nodeH - 14
  const pitch = Math.min(30, areaH / rows)
  const boxH = Math.min(20, pitch - 6)
  const startY = areaTop + (areaH - pitch * rows) / 2
  const slots = inner.map((s, i) => {
    const nd = nodes[Math.floor(i / rows)]
    const r = i % rows
    const x = nd.x + 3
    const w = nd.w - 6
    const y = startY + r * pitch + (pitch - boxH - 4) / 2
    return { ...s, x, y, w, h: boxH, cx: x + w / 2, cy: y + boxH / 2, k: boxH / 14 }
  })

  // 외부 API 구름
  const extX = 119
  const extTop = 18
  const extH = 86
  const ePitch = Math.min(28, extH / Math.max(extSteps.length, 1))
  const sc = Math.min(1, (ePitch - 2) / 18)
  const eStart = extTop + (extH - ePitch * extSteps.length) / 2
  const ext = extSteps.map((s, j) => ({
    ...s,
    cx: extX,
    cy: eStart + ePitch * (j + 0.5),
    sc,
    who: agentName(s) || '외부 Agent',
    name: sc >= 0.8 ? fit(agentName(s) || '위임', 18, 5.5) : '',
  }))

  return { fx, fy, fw, fh, nodes, slots, ext, extX, portX: fx + fw, portY: fy + fh / 2 }
})

const pct = computed(() => Math.max(0, Math.min(1, props.progress)))

const statusText = computed(() => {
  const n = props.steps.length
  const idx = props.steps.findIndex((s) => s.key === props.activeStep)
  const cur = idx >= 0 ? props.steps[idx] : undefined
  if (props.state === 'done') return `배포 완료 · ${n}단계`
  if (props.state === 'error') {
    const f = props.steps.find((s) => s.status === 'fail') ?? cur
    return f ? `배포 실패 · ${fit(stepText(f), 54, 9)}` : '배포 실패'
  }
  if (cur) return `${idx + 1}/${n} ${fit(stepText(cur), 80, 9)}`
  return props.state === 'running' ? '배포 준비 중' : '대기 중'
})

const label = computed(() => {
  const done = props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length
  return `클러스터 배포 진행 ${Math.round(pct.value * 100)}%, ${props.steps.length}단계 중 ${done}단계 끝남. ${statusText.value}`
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="4" y="112" width="132" height="5" rx="2.5" /></clipPath>
    </defs>

    <!-- 머리글 -->
    <text x="6" y="10" class="hdr">클러스터</text>
    <text v-if="L.ext.length" :x="L.extX" y="10" class="hdr ext-hdr" text-anchor="middle">외부 API</text>

    <!-- 클러스터 틀 + 노드 기둥 -->
    <rect :x="L.fx" :y="L.fy" :width="L.fw" :height="L.fh" rx="8" class="frame" />
    <g v-for="nd in L.nodes" :key="nd.label">
      <rect :x="nd.x" :y="nd.y" :width="nd.w" :height="nd.h" rx="4" class="node" />
      <text :x="nd.x + nd.w / 2" :y="nd.y + 8" class="node-label" text-anchor="middle">{{ nd.label }}</text>
    </g>

    <!-- 외부 호출 선 -->
    <g v-if="L.ext.length">
      <line
        v-for="e in L.ext"
        :key="'l' + e.key"
        :x1="L.portX"
        :y1="L.portY"
        :x2="e.cx - 11 * e.sc"
        :y2="e.cy"
        :class="['req', e.status]"
      />
      <circle :cx="L.portX" :cy="L.portY" r="2.6" class="port" />
    </g>

    <!-- 컨테이너 칸 -->
    <g v-for="s in L.slots" :key="s.key" :class="['slot', s.status, { active: s.active }]">
      <title>{{ s.n }}. {{ s.title }}</title>
      <rect v-if="s.active" :x="s.x - 1.8" :y="s.y - 1.8" :width="s.w + 3.6" :height="s.h + 3.6" rx="3" class="halo" />
      <rect :x="s.x" :y="s.y" :width="s.w" :height="s.h" rx="2" class="well" />
      <g v-if="s.status !== 'pending'" class="drop">
        <rect :x="s.x" :y="s.y" :width="s.w" :height="s.h" rx="2" class="box" />
        <line :x1="s.x + 3" :y1="s.y + 2.5" :x2="s.x + 3" :y2="s.y + s.h - 2.5" class="rib" />
        <line :x1="s.x + s.w - 3" :y1="s.y + 2.5" :x2="s.x + s.w - 3" :y2="s.y + s.h - 2.5" class="rib" />
      </g>
      <g v-if="hasMark(s.status)" :transform="`translate(${s.cx} ${s.cy}) scale(${s.k})`">
        <path :d="MARK[s.status]" class="mark" />
      </g>
      <text
        v-else
        :x="s.cx"
        :y="s.cy + s.h * 0.2"
        :font-size="Math.min(8, s.h * 0.58)"
        class="num"
        text-anchor="middle"
      >{{ s.n }}</text>
      <g v-if="s.status === 'running'">
        <rect :x="s.x" :y="s.y + s.h + 2" :width="s.w" height="2" rx="1" class="roll-bg" />
        <rect :x="s.x" :y="s.y + s.h + 2" :width="s.w" height="2" rx="1" class="roll" />
      </g>
    </g>

    <!-- 외부 API 구름 (A2A 단계) -->
    <g
      v-for="e in L.ext"
      :key="e.key"
      :class="['ext', e.status, { active: e.active }]"
      :transform="`translate(${e.cx} ${e.cy}) scale(${e.sc})`"
    >
      <title>{{ e.n }}. {{ e.title }} ({{ e.who }})</title>
      <path :d="CLOUD" class="cloud" />
      <text v-if="e.name" y="5.6" class="ext-name" text-anchor="middle">{{ e.name }}</text>
      <g v-if="hasMark(e.status)" transform="translate(9 -5)">
        <circle r="4.4" class="badge" />
        <path :d="MARK[e.status]" transform="scale(0.62)" class="badge-mark" />
      </g>
    </g>

    <!-- 전체 진행 막대 + 현재 단계 -->
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="4" y="112" width="132" height="5" class="bar-bg" />
      <rect x="4" y="112" :width="132 * pct" height="5" class="bar" />
    </g>
    <g transform="translate(10 128)" class="run-icon">
      <circle r="5.5" />
      <path :d="RUN_ICON[state] || RUN_ICON.idle" transform="scale(0.85)" />
    </g>
    <text x="19" y="131.2" class="status-text">{{ statusText }}</text>
  </svg>
</template>

<style scoped>
.hdr { font-size: 8px; font-weight: 600; fill: var(--text-2); }
.ext-hdr { font-size: 7px; fill: var(--info); }
.frame { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.4; }
.done .frame { stroke: var(--ok); }
.error .frame { stroke: var(--fail); }
.node { fill: var(--surface); stroke: var(--border); }
.node-label { font-size: 6px; fill: var(--text-3); }

/* 컨테이너 칸 */
.well { fill: none; stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 2.5 2; }
.slot:not(.pending) .well { stroke: none; }
.box { stroke-width: 1.2; }
.rib { stroke: var(--surface); stroke-width: 0.8; opacity: 0.45; }
.num { fill: var(--text-3); font-weight: 600; }
.mark { fill: none; stroke: var(--surface); stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.halo { fill: none; stroke: var(--accent); stroke-width: 1.2; }

.slot.running .box { fill: var(--accent-soft); stroke: var(--accent); }
.slot.running .rib { stroke: var(--accent); }
.slot.running .num { fill: var(--accent-ink); }
.slot.running .drop { animation: drop 2s ease-out infinite; }
.roll-bg { fill: var(--surface-3); }
.roll { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transform: scaleX(0.6); animation: roll 2s ease-in-out infinite; }
.ok .box { fill: var(--ok); stroke: var(--ok); }
.warn .box { fill: var(--warn); stroke: var(--warn); }
.fail .box { fill: var(--fail); stroke: var(--fail); }
.skipped .box { fill: var(--surface-3); stroke: var(--border-strong); stroke-dasharray: 2 1.5; }
.skipped .rib { display: none; }
.skipped .mark { stroke: var(--text-3); }
.slot.skipped { opacity: 0.6; }

/* 외부 API 구름 */
.cloud { fill: var(--surface); stroke: var(--info); stroke-width: 1.3; stroke-linejoin: round; }
.ext.pending .cloud { stroke: var(--border-strong); stroke-dasharray: 2.5 2; fill: none; }
.ext.running .cloud { stroke: var(--accent); fill: var(--accent-soft); stroke-width: 1.6; }
.ext.ok .cloud { stroke: var(--ok); }
.ext.warn .cloud { stroke: var(--warn); }
.ext.fail .cloud { stroke: var(--fail); }
.ext.skipped { opacity: 0.5; }
.ext.skipped .cloud { stroke: var(--border-strong); stroke-dasharray: 2 1.5; }
.ext-name { font-size: 5.5px; font-weight: 600; fill: var(--text-2); }
.ext.running .ext-name { fill: var(--accent-ink); }
.ext.pending .ext-name { fill: var(--text-3); }
.badge { fill: var(--text-3); }
.ext.ok .badge { fill: var(--ok); }
.ext.warn .badge { fill: var(--warn); }
.ext.fail .badge { fill: var(--fail); }
.badge-mark { fill: none; stroke: var(--surface); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }

.req { stroke: var(--border-strong); stroke-width: 1; }
.req.pending, .req.skipped { stroke-dasharray: 1 2.5; opacity: 0.5; }
.req.running { stroke: var(--accent); stroke-width: 1.4; stroke-dasharray: 3 3; stroke-dashoffset: 12; animation: flow 0.9s linear infinite; }
.port { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }

/* 전체 진행 */
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transition: width 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }
.run-icon circle { fill: var(--surface-3); }
.run-icon path { fill: none; stroke: var(--text-3); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.running .run-icon circle { fill: var(--accent); }
.done .run-icon circle { fill: var(--ok); }
.error .run-icon circle { fill: var(--fail); }
.running .run-icon path, .done .run-icon path, .error .run-icon path { stroke: var(--surface); }
.status-text { font-size: 9px; font-weight: 600; fill: var(--text); }
.done .status-text { fill: var(--ok); }
.error .status-text { fill: var(--fail); }

@keyframes drop {
  0% { transform: translateY(-9px); opacity: 0; }
  25%, 100% { transform: translateY(0); opacity: 1; }
}
@keyframes roll {
  0%, 25% { transform: scaleX(0); }
  85%, 100% { transform: scaleX(1); }
}
@keyframes flow { to { stroke-dashoffset: 0; } }
@media (prefers-reduced-motion: reduce) {
  .slot.running .drop, .roll, .req.running { animation: none; }
  .bar { transition: none; }
}
</style>
