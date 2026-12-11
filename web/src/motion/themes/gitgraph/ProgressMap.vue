<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 위→아래로 쌓이는 커밋 그래프. 단계 하나 = 커밋 하나.
// main 줄기(x=38) 위에 커밋, 다른 Agent 단계(kind 'delegate' 또는 agent 있음)는 둘째 줄기(x=62)로 갈라졌다 merge.
// 단계 수(3~10)에 따라 간격·점 크기·글자 표시를 계산한다.
import { computed } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })

const MAIN = 38
const SIDE = 62
const TOP = 20 // main 시작점
const FIRST = 30
const LAST = 116
const END = 131 // merge 지점 (완료 표시)

const STATUS_KO: Record<string, string> = {
  pending: '대기', running: '실행 중', ok: '완료', warn: '경고', fail: '실패', skipped: '건너뜀',
}
const isDone = (st: string) => st === 'ok' || st === 'warn' || st === 'fail' || st === 'skipped'

const n = computed(() => props.steps.length)
const dense = computed(() => n.value > 7)
const r = computed(() => (n.value > 7 ? 4 : n.value > 5 ? 4.8 : 5.5))

const headIndex = computed(() => {
  const i = props.steps.findIndex((s) => s.key === props.activeStep)
  if (i >= 0) return i
  if (props.state === 'error') return props.steps.findIndex((s) => s.status === 'fail')
  if (props.state === 'running') return props.steps.findIndex((s) => s.status === 'running')
  return -1
})

function shortText(t: string, max: number) {
  return t.length > max ? t.slice(0, max - 1) + '…' : t
}

const nodes = computed(() => {
  const count = Math.max(n.value, 1)
  return props.steps.map((s, i) => {
    const a2a = s.kind === 'delegate' || !!s.agent
    const y = count === 1 ? (FIRST + LAST) / 2 : FIRST + (i * (LAST - FIRST)) / (count - 1)
    const head = i === headIndex.value && props.state !== 'done'
    const showLabel = !dense.value || head || s.status === 'fail'
    const raw = s.short || s.title || s.key
    return { ...s, a2a, x: a2a ? SIDE : MAIN, y, head, showLabel, text: shortText(raw, dense.value ? 6 : 8) }
  })
})

// 이어지는 점들: main 시작점 → 단계들 → merge 지점
type Pt = { x: number; y: number; done: boolean; live: boolean }
const seq = computed<Pt[]>(() => [
  { x: MAIN, y: TOP, done: true, live: false },
  ...nodes.value.map((s) => ({ x: s.x, y: s.y, done: isDone(s.status), live: s.status === 'running' })),
  { x: MAIN, y: END, done: props.state === 'done', live: false },
])

function curve(x1: number, y1: number, x2: number, y2: number) {
  const m = (y1 + y2) / 2
  return `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}`
}

// main 줄기는 끝까지 곧게, 브랜치는 갈라짐·이어짐·merge 곡선
const mainSegs = computed(() =>
  seq.value.slice(1).map((b, i) => {
    const a = seq.value[i]
    return { key: 'm' + i, d: `M${MAIN} ${a.y}V${b.y}`, done: b.done, live: b.live && b.x === MAIN }
  }),
)
const sideSegs = computed(() =>
  seq.value.slice(1).flatMap((b, i) => {
    const a = seq.value[i]
    if (a.x === MAIN && b.x === MAIN) return []
    const d = a.x === b.x ? `M${SIDE} ${a.y}V${b.y}` : curve(a.x, a.y, b.x, b.y)
    return [{ key: 's' + i, d, done: b.done, live: b.live }]
  }),
)

const pct = computed(() => Math.round(Math.min(Math.max(props.progress, 0), 1) * 100))
const label = computed(() => {
  const total = n.value
  const a2a = nodes.value.filter((s) => s.a2a).length
  const hi = headIndex.value
  const head = hi >= 0 ? `, HEAD ${hi + 1}번째 커밋 ${STATUS_KO[props.steps[hi].status] ?? ''}` : ''
  const st = props.state === 'done' ? ', 완료 (merge 됨)' : props.state === 'error' ? ', 오류 (충돌)' : ''
  const side = a2a ? `, 다른 Agent 브랜치 단계 ${a2a}개` : ''
  return `Git 그래프 진행 ${pct.value}%, 커밋 ${total}개${side}${head}${st}`
})
const fs = computed(() => (dense.value ? 7 : 7.5))
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <text :x="MAIN" y="11" text-anchor="middle" font-size="7.5" class="small">main</text>
    <text x="134" y="12" text-anchor="end" class="pct">{{ pct }}%</text>

    <!-- 줄기: 바탕 점선 + 완료되면 위에 실선이 나타남 -->
    <g v-for="g in mainSegs" :key="g.key" :class="['seg', { done: g.done, live: g.live }]">
      <path :d="g.d" class="todo" />
      <path :d="g.d" class="fill" />
    </g>
    <g v-for="g in sideSegs" :key="g.key" :class="['seg', 'side', { done: g.done, live: g.live }]">
      <path :d="g.d" class="todo" />
      <path :d="g.d" class="fill" />
    </g>
    <circle :cx="MAIN" :cy="TOP" r="2.2" class="root" />

    <!-- 커밋 -->
    <g v-for="s in nodes" :key="s.key" :class="['commit', s.status, { a2a: s.a2a, head: s.head }]">
      <circle v-if="s.head && s.status === 'running'" :cx="s.x" :cy="s.y" :r="r + 3" class="halo" />
      <path
        v-if="s.a2a"
        :d="`M${s.x} ${s.y - r * 1.3}L${s.x + r * 1.3} ${s.y}L${s.x} ${s.y + r * 1.3}L${s.x - r * 1.3} ${s.y}Z`"
        class="dot"
      />
      <circle v-else :cx="s.x" :cy="s.y" :r="r" class="dot" />
      <path v-if="s.status === 'warn'" :d="`M${s.x} ${s.y - r * 0.55}V${s.y + r * 0.1}M${s.x} ${s.y + r * 0.5}v0.01`" class="glyph" />
      <path
        v-else-if="s.status === 'fail'"
        :d="`M${s.x - r * 0.42} ${s.y - r * 0.42}l${r * 0.84} ${r * 0.84}M${s.x + r * 0.42} ${s.y - r * 0.42}l${-r * 0.84} ${r * 0.84}`"
        class="glyph"
      />
      <text v-if="s.showLabel" x="74" :y="s.y + 2.6" :font-size="fs" class="small">{{ s.text }}</text>
    </g>

    <!-- HEAD 표시 -->
    <template v-for="s in nodes" :key="'h' + s.key">
      <g v-if="s.head" :class="['headtag', state]">
        <path :d="`M30 ${s.y}H${s.x - r - 1}`" class="tagline" />
        <rect x="3" :y="s.y - 5.5" width="27" height="11" rx="3" class="chip" />
        <text x="16.5" :y="s.y + 2.6" text-anchor="middle" class="chiptext">HEAD</text>
      </g>
    </template>

    <!-- 완료: 마지막 merge 표시 -->
    <g v-if="state === 'done'" class="merged">
      <circle :cx="MAIN" :cy="END" r="6" class="mdot" />
      <path :d="`M${MAIN - 3} ${END}l2 2 4-4.2`" class="mglyph" />
      <text x="48" :y="END + 2.6" font-size="7.5" class="small">merge 완료</text>
    </g>
    <circle v-else :cx="MAIN" :cy="END" r="2.2" class="tail" />
  </svg>
</template>

<style scoped>
.small { fill: var(--text-2); font-family: inherit; }
.pct { font-size: 10px; font-weight: 600; fill: var(--text-2); font-family: inherit; }

/* 줄기 */
.seg path { fill: none; stroke-width: 2; stroke-linecap: round; }
.seg .todo { stroke: var(--border-strong); stroke-dasharray: 2 3; }
.seg .fill { stroke: var(--accent); opacity: 0; transition: opacity 0.4s ease; }
.seg.done .fill { opacity: 1; }
.seg.done .todo { opacity: 0; }
.seg.live .todo { stroke: var(--accent); }
.running .seg.live .todo { animation: flow 0.9s linear infinite; }
/* 다른 Agent 브랜치: 정보색 줄기 */
.seg.side .fill { stroke: var(--info); }
.seg.side.live .todo { stroke: var(--info); }
.root, .tail { fill: var(--border-strong); }

/* 커밋 모양: 상태마다 색 + 모양 */
.dot { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.6; stroke-linejoin: round; }
.commit.running .dot { fill: var(--accent); stroke: var(--accent); }
.commit.ok .dot { fill: var(--ok); stroke: var(--ok); }
.commit.warn .dot { fill: var(--warn); stroke: var(--warn); }
.commit.fail .dot { fill: var(--fail); stroke: var(--fail); }
.commit.skipped .dot { stroke-dasharray: 2 2; opacity: 0.7; }
/* 다른 Agent 단계: 마름모 + 정보색 테두리 */
.commit.a2a .dot { stroke: var(--info); }
.commit.a2a.running .dot { fill: var(--info); }
.commit.a2a.skipped .dot { stroke: var(--info); }
.glyph { fill: none; stroke: var(--surface); stroke-width: 1.5; stroke-linecap: round; }
.halo { fill: none; stroke: var(--accent); stroke-width: 1.2; opacity: 0.5; transform-box: fill-box; transform-origin: center; }
.commit.a2a .halo { stroke: var(--info); }
.map.running .commit.head.running .halo { animation: halo 1.6s ease-out infinite; }

/* HEAD 칩 */
.tagline { stroke: var(--accent); stroke-width: 1; stroke-dasharray: 1.5 1.5; }
.chip { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1; }
.chiptext { font-size: 7px; font-weight: 700; fill: var(--accent-ink); font-family: inherit; letter-spacing: 0.2px; }
.headtag.running { animation: breathe 2.4s ease-in-out infinite; }
.headtag.error .chip { fill: var(--fail); stroke: var(--fail); }
.headtag.error .chiptext { fill: var(--surface); }
.headtag.error .tagline { stroke: var(--fail); }

/* 완료 merge */
.mdot { fill: var(--ok); stroke: var(--surface); stroke-width: 1.2; }
.mglyph { fill: none; stroke: var(--surface); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }

@keyframes flow { to { stroke-dashoffset: -10; } }
@keyframes halo { 0% { transform: scale(0.7); opacity: 0.7; } 100% { transform: scale(1.35); opacity: 0; } }
@keyframes breathe { 50% { opacity: 0.6; } }
@media (prefers-reduced-motion: reduce) {
  .running .seg.live .todo, .map.running .commit.head.running .halo, .headtag.running { animation: none; }
  .seg .fill { transition: none; }
}
</style>
