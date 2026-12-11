<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 산의 지그재그 등산로에 단계마다 이정표 하나 (아래 → 위).
// 등산객이 진행 중 이정표로 걸어가고, 정상 깃발이 전체 완료·오류를 보여 준다. 단계 수 3~10개 어느 쪽이든 길 위에 고르게 놓인다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId()

type Pt = readonly [number, number]
// 지그재그 등산로: 짝수 구간(0·2·4·6)이 이정표를 세우는 비탈길, 홀수 구간은 짧은 꺾임길, 마지막은 정상
const TRAIL: readonly Pt[] = [[26, 102], [114, 94], [108, 80], [34, 74], [42, 61], [94, 55], [86, 43], [58, 38], [64, 26], [70, 19]]
const LEGS = [0, 2, 4, 6]
const EDGE = 6 // 꺾이는 곳 가까이엔 이정표를 두지 않음 (윗길·아랫길 이정표가 겹치지 않게)
const SEG = TRAIL.slice(0, -1).map((a, i) => Math.hypot(TRAIL[i + 1][0] - a[0], TRAIL[i + 1][1] - a[1]))
const CUM = SEG.reduce<number[]>((acc, l) => [...acc, acc[acc.length - 1] + l], [0])
const TOTAL = CUM[CUM.length - 1]
const USABLE = LEGS.map((i) => SEG[i] - 2 * EDGE)
const USABLE_SUM = USABLE.reduce((a, b) => a + b, 0)
const TRAIL_PTS = TRAIL.map((p) => p.join(',')).join(' ')
const SUMMIT = { x: 65, y: 16, dir: 1, s: TOTAL }
const START = { x: 20, y: 102.5, dir: 1, s: 0 }

/** 구간 seg 의 시작에서 t 만큼 간 지점 */
function at(seg: number, t: number) {
  const [ax, ay] = TRAIL[seg]
  const [bx, by] = TRAIL[seg + 1]
  const f = t / SEG[seg]
  const dir = bx >= ax ? 1 : -1
  return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, s: CUM[seg] + t, dir, tilt: (Math.atan2((by - ay) * dir, (bx - ax) * dir) * 180) / Math.PI }
}
/** 이정표 구간만 이어 붙인 길이 u 의 지점 */
function place(u: number) {
  let rem = u
  for (let k = 0; k < LEGS.length; k++) {
    if (rem <= USABLE[k] || k === LEGS.length - 1) {
      const t = EDGE + Math.min(rem, USABLE[k])
      return { ...at(LEGS[k], t), behind: at(LEGS[k], Math.max(t - 10, 0)) }
    }
    rem -= USABLE[k]
  }
  return { ...at(0, EDGE), behind: at(0, 0) }
}

const nameOf = (s: { short?: string; title?: string; key: string }) => s.short || s.title || s.key
const cut = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + '…' : t)

const nodes = computed(() => {
  const n = Math.max(props.steps.length, 1)
  return props.steps.map((s, i) => ({
    key: s.key,
    status: s.status,
    a2a: s.kind === 'delegate' || !!s.agent,
    agentName: s.agent?.name,
    active: s.key === props.activeStep,
    ...place(((i + 0.5) / n) * USABLE_SUM),
  }))
})

type Box = { x: number; y: number; w: number; h: number }
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
// 이정표 밑 작은 글씨: 다른 등반대(사다리) 이름 · 통제. 다른 이정표나 글씨와 겹치면 생략 (상태줄에 나옴)
const tags = computed(() => {
  const posts: Box[] = nodes.value.map((p) => ({ x: p.x - 7, y: p.y - 19, w: 14, h: 12 }))
  const placed: Box[] = []
  const out: { key: string; x: number; y: number; w: number; text: string; kind: 'a2a' | 'fail' }[] = []
  for (const p of nodes.value) {
    const text = p.status === 'fail' ? '통제' : p.a2a ? cut(p.agentName || '합류', 6) : ''
    if (!text) continue
    const w = [...text].reduce((a, c) => a + (c.charCodeAt(0) > 0x2000 ? 5 : 3), 0) + 2
    // 자리 후보: 길 아래 → 팻말 왼쪽 → 팻말 오른쪽
    const spots = [
      { x: p.x - w / 2, y: p.y + 2.2 },
      { x: p.x - 7 - w, y: p.y - 15 },
      { x: p.x + 7, y: p.y - 15 },
    ]
    const box = spots
      .map((c) => ({ ...c, w, h: 6 }))
      .find((b) => b.x >= 1 && b.x + w <= 139 && b.y >= 12 && b.y + b.h <= 111 && !posts.some((o) => hit(o, b)) && !placed.some((o) => hit(o, b)))
    if (!box) continue
    placed.push(box)
    out.push({ key: p.key, x: box.x + w / 2, y: box.y, w, text, kind: p.status === 'fail' ? 'fail' : 'a2a' })
  }
  return out
})

const activeIdx = computed(() => {
  let i = props.steps.findIndex((s) => s.key === props.activeStep)
  if (i < 0 && props.state === 'error') i = props.steps.findIndex((s) => s.status === 'fail')
  if (i < 0) i = props.steps.findIndex((s) => s.status === 'running')
  return i
})
const hiker = computed(() => {
  if (props.state === 'done') return SUMMIT
  const p = nodes.value[activeIdx.value]
  return p ? { ...p.behind, dir: p.dir } : START
})
const activeName = computed(() => {
  const s = props.steps[activeIdx.value]
  return s ? cut(nameOf(s), 9) : ''
})
const status = computed(() => {
  if (props.state === 'done') return `정상 · 이정표 ${props.steps.length}개`
  if (props.state === 'error') return activeName.value ? `하산 · ${activeName.value}` : '하산'
  if (props.state === 'running') return activeName.value ? `산행 중 · ${activeName.value}` : '산행 중'
  return '출발 준비'
})
const counter = computed(() => (activeIdx.value >= 0 && props.state !== 'done' ? `이정표 ${activeIdx.value + 1}/${props.steps.length}` : ''))
const label = computed(() => `등산 진행 ${Math.round(props.progress * 100)}%, 이정표 ${props.steps.length}개. ${status.value}`)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="4" y="131" width="132" height="3" rx="1.5" /></clipPath>
    </defs>
    <path d="M0 112V80l20-22 24 26h60l20-32 16 14v46Z" class="range" />
    <path d="M0 112L70 16l70 96Z" class="mount" />
    <path d="M70 16l70 96H96L80 50Z" class="shade" />
    <path d="M70 16l5 6.9-2.4-.9-2.6 2.3-2.4-2.1-2.6 .7Z" class="snow" />
    <polyline :points="TRAIL_PTS" class="trail" />
    <polyline :points="TRAIL_PTS" class="trail-done" :style="{ strokeDasharray: `${TOTAL} ${TOTAL}`, strokeDashoffset: TOTAL - hiker.s }" />

    <g v-for="p in nodes" :key="p.key" :class="['post', p.status, { a2a: p.a2a, active: p.active }]">
      <g :transform="`translate(${p.x} ${p.y}) rotate(${p.tilt})`">
        <g v-if="p.a2a" class="ladder">
          <path d="M-7 -1.7H7M-7 1.7H7M-5.5 -1.7v3.4M-2.7 -1.7v3.4M0 -1.7v3.4M2.7 -1.7v3.4M5.5 -1.7v3.4" />
        </g>
        <path v-if="p.status === 'skipped'" d="M-9 0C-6 7 6 7 9 0" class="detour" />
      </g>
      <line :x1="p.x" :y1="p.y" :x2="p.x" :y2="p.y - 8" class="pole" />
      <g :transform="`translate(${p.x} ${p.y - 12})`">
        <template v-if="p.status === 'warn'">
          <path d="M0 -6.5L6.5 4.5H-6.5Z" class="plate" />
          <path d="M0 -2.6V1.1" class="glyph" />
          <circle cx="0" cy="2.8" r="0.75" class="dot" />
        </template>
        <template v-else>
          <rect x="-5.5" y="-4" width="11" height="8" rx="1.5" class="plate" />
          <path v-if="p.status === 'ok'" d="M-2.6 0l1.8 1.8 3.4-3.6" class="glyph" />
          <path v-else-if="p.status === 'fail'" d="M-2 -2l4 4M2 -2l-4 4" class="glyph" />
        </template>
      </g>
    </g>

    <g v-for="t in tags" :key="t.key" :class="['tag', t.kind]">
      <rect :x="t.x - t.w / 2" :y="t.y" :width="t.w" height="6" rx="1.5" />
      <text :x="t.x" :y="t.y + 4.8" text-anchor="middle">{{ t.text }}</text>
    </g>

    <g class="flag">
      <line x1="70" y1="17" x2="70" y2="4" class="flag-pole" />
      <path d="M70 4.5L80.5 8 70 11.5Z" class="cloth" />
      <path v-if="state === 'error'" d="M72 6.5l3.2 3.2M75.2 6.5L72 9.7" class="cloth-x" />
      <path v-else-if="state === 'done'" d="M71.8 8l1.6 1.6 2.8-3" class="cloth-x" />
    </g>

    <g class="hiker" :style="{ transform: `translate(${hiker.x}px, ${hiker.y}px)` }">
      <g :transform="hiker.dir < 0 ? 'scale(-1 1)' : undefined">
        <g class="bob">
          <line x1="-1" y1="-4.2" x2="-2" y2="0" class="limb" />
          <line x1="1" y1="-4.2" x2="2" y2="0" class="limb" />
          <line x1="3" y1="-7" x2="4.5" y2="0" class="stick" />
          <rect x="-4" y="-8.6" width="2.6" height="4.2" rx="1" class="pack" />
          <rect x="-2" y="-9" width="4" height="5.4" rx="1.5" class="body" />
          <circle cx="0.3" cy="-10.8" r="1.8" class="body" />
        </g>
      </g>
    </g>

    <text v-if="counter" x="4" y="10" class="counter">{{ counter }}</text>

    <path v-if="state === 'done'" d="M4.5 122l2.3 2.3 4.4-4.8" class="status-icon" />
    <path v-else-if="state === 'error'" d="M5 119.5l5 5M10 119.5l-5 5" class="status-icon" />
    <text :x="state === 'done' || state === 'error' ? 14 : 4" y="125" class="status">{{ status }}</text>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="4" y="131" width="132" height="3" class="bar-bg" />
      <rect x="4" y="131" width="132" height="3" class="bar" :style="{ transform: `scaleX(${Math.min(Math.max(progress, 0), 1)})` }" />
    </g>
  </svg>
</template>

<style scoped>
.range { fill: var(--surface-3); }
.mount { fill: var(--accent-soft); stroke: var(--border-strong); stroke-width: 0.8; stroke-linejoin: round; }
.shade { fill: var(--accent); opacity: 0.1; }
.snow { fill: var(--hiking-snow); }
.trail { fill: none; stroke: var(--text-3); stroke-width: 1.1; stroke-dasharray: 2 1.6; stroke-linejoin: round; }
.trail-done { fill: none; stroke: var(--accent); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; transition: stroke-dashoffset 0.7s ease; }

.pole { stroke: var(--text-3); stroke-width: 1.1; }
.plate { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1; stroke-linejoin: round; }
.glyph { fill: none; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.post.running .plate { fill: var(--accent); stroke: var(--accent); }
.post.running .pole { stroke: var(--accent); }
.post.ok .plate { fill: var(--surface); stroke: var(--ok); }
.post.ok .glyph { stroke: var(--ok); }
.post.warn .plate { fill: var(--warn); stroke: var(--warn); }
.post.warn .glyph { stroke: var(--surface); }
.post.warn .dot { fill: var(--surface); }
.post.fail .plate { fill: var(--fail); stroke: var(--fail); }
.post.fail .glyph { stroke: var(--surface); }
.post.skipped { opacity: 0.5; }
.post.skipped .plate { fill: none; stroke: var(--text-3); stroke-dasharray: 2 1.5; }
.detour { fill: none; stroke: var(--text-3); stroke-width: 1; stroke-dasharray: 1.6 1.4; }
.post.a2a .plate { stroke: var(--info); stroke-width: 1.3; }
.post.a2a.pending .plate { fill: var(--surface); }
.ladder path { fill: none; stroke: var(--info); stroke-width: 0.9; }

.tag rect { fill: var(--surface); opacity: 0.85; }
.tag text { font-size: 5px; font-weight: 600; }
.tag.a2a text { fill: var(--info); }
.tag.fail text { fill: var(--fail); }

.flag-pole { stroke: var(--text-2); stroke-width: 1.1; stroke-linecap: round; }
.cloth { fill: none; stroke: var(--text-2); stroke-width: 1; stroke-linejoin: round; }
.done .cloth { fill: var(--ok); stroke: var(--ok); }
.error .cloth { fill: var(--fail); stroke: var(--fail); }
.cloth-x { fill: none; stroke: var(--surface); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }

.hiker { transition: transform 0.7s ease-in-out; }
.limb { stroke: var(--text); stroke-width: 1.2; stroke-linecap: round; }
.stick { stroke: var(--text-2); stroke-width: 0.8; stroke-linecap: round; }
.pack { fill: var(--accent); }
.body { fill: var(--text); }
.running .bob { animation: bob 0.7s ease-in-out infinite alternate; }

.counter { font-size: 6.5px; fill: var(--text-3); }
.status { font-size: 8.5px; fill: var(--text-2); }
.done .status { fill: var(--ok); }
.error .status { fill: var(--fail); }
.status-icon { fill: none; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.done .status-icon { stroke: var(--ok); }
.error .status-icon { stroke: var(--fail); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }
@keyframes bob { to { transform: translateY(-0.8px); } }
@media (prefers-reduced-motion: reduce) {
  .running .bob { animation: none; }
  .hiker, .trail-done, .bar { transition: none; }
}
</style>
