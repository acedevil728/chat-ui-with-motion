<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 위의 뿌리 "질문"에서 아래로 자라는 생각의 나무. 단계 하나 = 마디 하나.
// 층마다 최대 1·2·3·4개 (3단계 = 1·2, 7단계 = 1·2·2·2, 10단계 = 1·2·3·4). 막힌 가지(fail·skipped)는 쳐내고 다음 층은 남은 가지에 붙는다.
// 끝나면 뿌리에서 마지막 성공 마디까지의 경로를 굵은 강조선으로 칠한다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

type Step = ProgressMapProps['steps'][number]
interface Node { s: Step; i: number; lv: number; x: number; y: number; sp: number; parent: number; a2a: boolean; active: boolean }

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId()

const CX = 70
const ROOT_Y = 11
const TREE_BOTTOM = 92

const nameOf = (s: Step) => s.short || s.title || s.key
const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent
const isPruned = (st: string) => st === 'fail' || st === 'skipped'
// 대략적인 글자 폭 (한글 = 글자 크기, 영문·숫자 = 0.58배)
const textW = (t: string, fs: number) =>
  [...t].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? fs : c === ' ' ? fs * 0.3 : fs * 0.58), 0)
const clip = (t: string, fs: number, max: number) => {
  if (textW(t, fs) <= max) return t
  let out = ''
  for (const c of t) {
    if (textW(out + c + '…', fs) > max) break
    out += c
  }
  return out + '…'
}
const curve = (px: number, py: number, x: number, y: number) => {
  const my = (py + y) / 2
  return ` C${px} ${my} ${x} ${my} ${x} ${y}`
}

const layout = computed(() => {
  const n = props.steps.length
  let L = 1
  while ((L * (L + 1)) / 2 < n) L++
  // 층 i(1부터)에는 최대 i개. 층마다 1개씩 두고, 남은 것은 가장 적은 층(같으면 아래층)에 하나씩 → 1·2·2·3 처럼 고르게
  const sizes: number[] = Array.from({ length: L }, () => (n > 0 ? 1 : 0))
  for (let left = n - L; left > 0; left--) {
    let pick = -1
    for (let i = L - 1; i >= 0; i--) if (sizes[i] < i + 1 && (pick < 0 || sizes[i] < sizes[pick])) pick = i
    if (pick < 0) break
    sizes[pick]++
  }
  const r = L <= 2 ? 7 : L === 3 ? 6 : 5
  const fs = L <= 2 ? 8 : L === 3 ? 7 : 6.5
  const gap = (TREE_BOTTOM - ROOT_Y) / L
  const list: Node[] = []
  let idx = 0
  sizes.forEach((k, lv) => {
    const sp = Math.min(56, 128 / Math.max(k, 1))
    for (let j = 0; j < k; j++, idx++) {
      const s = props.steps[idx]
      list.push({
        s, i: idx, lv, sp, parent: -1,
        x: CX + (j - (k - 1) / 2) * sp,
        y: ROOT_Y + (lv + 1) * gap,
        a2a: isA2A(s),
        active: s.key === props.activeStep,
      })
    }
  })
  // 부모: 바로 윗층에서 쳐내지 않은 마디 중 가장 가까운 것 (모두 쳐냈으면 윗층 전체 중)
  for (const nd of list) {
    if (nd.lv === 0) continue
    const prev = list.filter((m) => m.lv === nd.lv - 1)
    const good = prev.filter((m) => !isPruned(m.s.status))
    const pool = good.length ? good : prev
    let best = pool[0]
    for (const m of pool) if (Math.abs(m.x - nd.x) < Math.abs(best.x - nd.x)) best = m
    nd.parent = best.i
  }
  return { list, r, fs }
})

const r = computed(() => layout.value.r)
const fs = computed(() => layout.value.fs)
const diamond = computed(() => {
  const d = r.value * 1.3
  return `0 ${-d} ${d} 0 0 ${d} ${-d} 0`
})
const glyph = computed(() => {
  const k = r.value
  return {
    check: `M${-k * 0.48} ${k * 0.02} l${k * 0.32} ${k * 0.34} l${k * 0.6} ${-k * 0.66}`,
    cross: `M${-k * 0.4} ${-k * 0.4} L${k * 0.4} ${k * 0.4} M${k * 0.4} ${-k * 0.4} L${-k * 0.4} ${k * 0.4}`,
    bang: `M0 ${-k * 0.52} L0 ${k * 0.12}`,
    dotY: k * 0.48,
  }
})

const view = computed(() => {
  const { list, r: rr, fs: f } = layout.value
  return list.map((nd) => {
    const p = nd.parent < 0 ? { x: CX, y: ROOT_Y } : list[nd.parent]
    const max = Math.min(nd.sp - 4, 60)
    const cands = nd.a2a ? [nd.s.agent?.name, '다른 Agent', '의견'] : [nameOf(nd.s)]
    const label = cands.find((c) => !!c && textW(c, f) <= max) ?? null
    const half = nd.a2a ? rr * 1.3 : rr
    return { ...nd, edge: `M${p.x} ${p.y}` + curve(p.x, p.y, nd.x, nd.y), label, ly: nd.y + half + f }
  })
})

// 끝났을 때: 뿌리 → 마지막 성공 마디까지의 경로
const finalPath = computed(() => {
  if (props.state !== 'done') return null
  const { list } = layout.value
  let last = -1
  for (const nd of list) if (nd.s.status === 'ok' || nd.s.status === 'warn') last = nd.i
  if (last < 0) return null
  const chain: Node[] = []
  for (let cur = last; cur >= 0; cur = list[cur].parent) chain.unshift(list[cur])
  let d = `M${CX} ${ROOT_Y}`
  let px = CX
  let py = ROOT_Y
  for (const nd of chain) {
    d += curve(px, py, nd.x, nd.y)
    px = nd.x
    py = nd.y
  }
  return { d, keys: new Set(chain.map((c) => c.s.key)), n: chain.length }
})

const active = computed(
  () => props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running'),
)
const statusText = computed(() => {
  let t: string
  if (props.state === 'done') t = finalPath.value ? `완료 · 경로 ${finalPath.value.n}단계` : '완료'
  else if (props.state === 'error') {
    const f = props.steps.find((s) => s.status === 'fail') ?? active.value
    t = f ? `오류 · ${nameOf(f)}` : '오류'
  } else if (props.state === 'running') t = active.value ? `탐색 중 · ${nameOf(active.value)}` : '탐색 중'
  else t = '대기 중'
  return clip(t, 8, 114)
})
const label = computed(() => `생각의 나무 진행 ${Math.round(props.progress * 100)}%, ${props.steps.length}단계. ${statusText.value}`)
const barStyle = computed(() => ({ transform: `scaleX(${Math.min(Math.max(props.progress, 0), 1)})` }))
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="6" y="126" width="128" height="3" rx="1.5" /></clipPath>
    </defs>

    <!-- 가지 -->
    <path v-for="nd in view" :key="'e' + nd.s.key" :d="nd.edge" pathLength="1"
      :class="['edge', nd.s.status, { active: nd.active }]" />

    <!-- 끝난 뒤 고른 경로 -->
    <path v-if="finalPath" :d="finalPath.d" pathLength="1" class="final" />

    <!-- 뿌리: 질문 -->
    <circle :cx="CX" :cy="ROOT_Y" :r="r + 1.5" class="root" />
    <text :x="CX + r + 5" :y="ROOT_Y + 3" class="lbl root-lbl" :font-size="fs">질문</text>

    <!-- 마디 -->
    <g v-for="nd in view" :key="nd.s.key" :transform="`translate(${nd.x} ${nd.y})`"
      :class="['node', nd.s.status, { active: nd.active, a2a: nd.a2a, onpath: finalPath?.keys.has(nd.s.key) }]">
      <circle v-if="nd.s.status === 'running'" :r="r + 2.5" class="halo" />
      <g class="body">
        <polygon v-if="nd.a2a" :points="diamond" class="shape" />
        <circle v-else :r="r" class="shape" />
        <path v-if="nd.s.status === 'ok'" :d="glyph.check" class="glyph" />
        <path v-else-if="nd.s.status === 'fail'" :d="glyph.cross" class="glyph" />
        <g v-else-if="nd.s.status === 'warn'" class="glyph">
          <path :d="glyph.bang" />
          <circle cx="0" :cy="glyph.dotY" :r="r * 0.15" />
        </g>
      </g>
    </g>

    <!-- 이름표 (들어가는 곳만) -->
    <template v-for="nd in view" :key="'l' + nd.s.key">
      <text v-if="nd.label" :x="nd.x" :y="nd.ly" text-anchor="middle" :font-size="fs"
        :class="['lbl', nd.s.status, { active: nd.active, a2a: nd.a2a, pruned: isPruned(nd.s.status) }]">{{ nd.label }}</text>
    </template>

    <!-- 상태 줄 + 진행 막대 -->
    <g class="status">
      <circle v-if="state === 'running'" cx="10" cy="115.5" r="2.6" class="st-dot" />
      <circle v-else-if="state === 'idle'" cx="10" cy="115.5" r="2.6" class="st-idle" />
      <path v-else-if="state === 'done'" d="M6.6 115.6l2.4 2.4 4.4-4.8" class="st-mark" />
      <path v-else d="M7 112.5l6 6M13 112.5l-6 6" class="st-mark" />
      <text x="17" y="118.5" font-size="8" class="st-text">{{ statusText }}</text>
    </g>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="6" y="126" width="128" height="3" class="bar-bg" />
      <rect x="6" y="126" width="128" height="3" class="bar" :style="barStyle" />
    </g>
  </svg>
</template>

<style scoped>
/* 가지 */
.edge { fill: none; stroke: var(--border-strong); stroke-width: 1.1; }
.edge.ok, .edge.warn { stroke: var(--text-3); stroke-width: 1.5; }
.edge.running { stroke: var(--accent); stroke-width: 1.8; stroke-dasharray: 1 2; animation: draw 0.9s ease-out both; }
.edge.fail { stroke: var(--text-3); stroke-dasharray: 0.06 0.05; opacity: 0.6; }
.edge.skipped { stroke: var(--border-strong); stroke-dasharray: 0.04 0.06; opacity: 0.45; }
.final { fill: none; stroke: var(--accent); stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1 2; animation: draw 1.1s ease-out both; }

/* 뿌리 */
.root { fill: var(--accent); stroke: var(--surface); stroke-width: 1.5; }
.error .root { fill: var(--fail); }

/* 마디 */
.shape { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.body { transform-box: fill-box; transform-origin: center; }
.glyph { fill: none; stroke: var(--surface); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.glyph circle { fill: var(--surface); stroke-width: 1.2; }
.node.pending .shape { fill: var(--surface); stroke: var(--border-strong); }
.node.running .shape { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.8; }
.node.running.active .body { animation: pulse 1.2s ease-in-out infinite; }
.halo { fill: none; stroke: var(--accent); stroke-width: 1.2; transform-box: fill-box; transform-origin: center; animation: ring 1.6s ease-out infinite; }
.node.ok .shape { fill: var(--ok); stroke: var(--ok); }
.node.warn .shape { fill: var(--warn); stroke: var(--warn); }
.node.fail .shape { fill: var(--surface); stroke: var(--fail); stroke-width: 1.4; }
.node.fail .glyph { stroke: var(--fail); }
.node.skipped { opacity: 0.45; }
.node.skipped .shape { fill: none; stroke: var(--text-3); stroke-dasharray: 2 1.6; }
/* A2A: 마름모, --info */
.node.a2a.pending .shape { stroke: var(--info); stroke-width: 1.4; }
.node.a2a.ok .shape { fill: var(--info); stroke: var(--info); }
.node.a2a.warn .shape, .node.a2a.fail .shape { stroke-width: 1.6; }
.node.onpath .shape { stroke: var(--accent); stroke-width: 2; }

/* 이름표 */
.lbl { fill: var(--text-2); paint-order: stroke; stroke: var(--surface); stroke-width: 2.4; stroke-linejoin: round; }
.lbl.pending { fill: var(--text-3); }
.lbl.pruned { fill: var(--text-3); opacity: 0.75; }
.lbl.a2a { fill: var(--info); }
.lbl.active { fill: var(--accent-ink); font-weight: 700; }
.root-lbl { fill: var(--text-2); font-weight: 700; }

/* 상태 줄 */
.st-text { fill: var(--accent-ink); font-weight: 600; }
.idle .st-text { fill: var(--text-3); }
.done .st-text { fill: var(--ok); }
.error .st-text { fill: var(--fail); }
.st-dot { fill: var(--accent); animation: blink 1.4s ease-in-out infinite; }
.st-idle { fill: none; stroke: var(--text-3); stroke-width: 1.2; }
.st-mark { fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.done .st-mark { stroke: var(--ok); }
.error .st-mark { stroke: var(--fail); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-origin: 6px 0; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes draw { from { stroke-dashoffset: 1.1; } to { stroke-dashoffset: 0; } }
@keyframes pulse { 50% { transform: scale(1.22); } }
@keyframes ring { 0% { transform: scale(0.8); opacity: 0.7; } 100% { transform: scale(1.5); opacity: 0; } }
@keyframes blink { 50% { opacity: 0.3; } }
@media (prefers-reduced-motion: reduce) {
  .edge.running, .final, .node.running.active .body, .st-dot { animation: none; }
  .halo { animation: none; opacity: 0.5; }
  .bar { transition: none; }
}
</style>
