<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 수사 보드. 단계 하나 = 핀 꽂힌 단서 카드 하나, 빨간 실이 단계 순서대로 카드를 잇는다.
// 단계 수(3~10)에 따라 1~3줄 뱀 모양(지그재그) 격자로 배치 — 모든 위치는 steps.length 로 계산한다.
// 핀 색 = 상태 (대기 회색 · 진행 강조색 · 성공 초록 · 경고 노랑 · 실패 빨강), 실패 카드는 빨간 원("원인" 표시),
// 다른 Agent(A2A, kind === 'delegate' 또는 agent 있음) 단계는 사진(폴라로이드) 카드.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const AREA = { x: 10, y: 10, w: 120, h: 106 } // 카드가 놓이는 보드 영역

const layout = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const rows = n <= 3 ? 1 : n <= 8 ? 2 : 3
  const cols = Math.ceil(n / rows)
  const cellW = AREA.w / cols
  const cellH = AREA.h / rows
  const w = Math.min(cellW * 0.78, 34)
  const h = Math.min(cellH * 0.72, 40)
  const jitter = rows === 1 ? 12 : Math.min(cellH * 0.08, 4)
  const fs = w >= 28 ? 8 : 7
  return { n, rows, cols, cellW, cellH, w, h, jitter, fs, showLabel: n <= 7, maxChars: Math.max(1, Math.floor((w - 3) / fs)) }
})

const cards = computed(() => {
  const L = layout.value
  return props.steps.map((s, i) => {
    const r = Math.floor(i / L.cols)
    const c = r % 2 === 1 ? L.cols - 1 - (i % L.cols) : i % L.cols // 홀수 줄은 오른쪽→왼쪽 (실이 꺾여 내려옴)
    const cx = AREA.x + L.cellW * (c + 0.5)
    const cy = AREA.y + L.cellH * (r + 0.5) + (i % 2 === 0 ? -L.jitter : L.jitter)
    const remote = s.kind === 'delegate' || !!s.agent
    const text = (s.short || s.title || '').slice(0, L.maxChars)
    return {
      ...s,
      row: r,
      px: +cx.toFixed(2),
      py: +(cy - L.h / 2).toFixed(2), // 핀 위치 = 카드 윗변 가운데
      rot: ((i * 5 + 3) % 9) - 4, // -4°~4°, 순서마다 고정
      remote,
      text,
      tip: `${s.title || s.short || s.key}${s.agent ? ` · ${s.agent}` : remote ? ' · 다른 Agent' : ''}`,
      active: s.key === props.activeStep,
    }
  })
})

// 실: 단계 i → i+1. 같은 줄이면 살짝 처진 곡선, 줄이 바뀌면 가장자리 바깥으로 돌아 내려온다.
const segments = computed(() => {
  const cs = cards.value
  const L = layout.value
  const out: { key: string; d: string; shown: boolean }[] = []
  for (let i = 0; i < cs.length - 1; i++) {
    const a = cs[i]
    const b = cs[i + 1]
    let d: string
    if (a.row === b.row) {
      d = `M${a.px} ${a.py} Q${(a.px + b.px) / 2} ${Math.max(a.py, b.py) + 6} ${b.px} ${b.py}`
    } else {
      const dir = a.row % 2 === 0 ? 1 : -1
      d = `M${a.px} ${a.py} Q${a.px + dir * (L.w + 8)} ${(a.py + b.py) / 2} ${b.px} ${b.py}`
    }
    out.push({ key: `${a.key}-${b.key}`, d, shown: b.status !== 'pending' })
  }
  return out
})

const lens = computed(() => {
  if (props.state !== 'running') return null
  const a = cards.value.find((c) => c.active)
  if (!a) return null
  const L = layout.value
  const r = Math.min(Math.max(Math.min(L.w, L.h) * 0.3, 5), 8)
  return { x: +(a.px + L.w * 0.22).toFixed(2), y: +(a.py + L.h * 0.5).toFixed(2), r, k: r * 0.7 }
})

const checked = computed(() => props.steps.filter((s) => s.status !== 'pending' && s.status !== 'running').length)
const label = computed(() => {
  const st = ({ idle: '대기', running: '추적 중', done: '해결', error: '오류' } as const)[props.state]
  const fails = props.steps.filter((s) => s.status === 'fail').length
  const remote = props.steps.filter((s) => s.kind === 'delegate' || !!s.agent).length
  return (
    `원인 추적 ${st}: 단서 ${props.steps.length}개 중 ${checked.value}개 확인` +
    (fails ? `, 원인 근거 ${fails}개` : '') +
    (remote ? `, 다른 Agent 단서 ${remote}개` : '') +
    `, 진행 ${Math.round(props.progress * 100)}%`
  )
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-dots'" width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="0.7" class="dot" />
        <circle cx="8" cy="8" r="0.5" class="dot" />
      </pattern>
      <clipPath :id="uid + '-bar'"><rect x="12" y="124" width="78" height="4" rx="2" /></clipPath>
    </defs>

    <!-- 보드 -->
    <rect x="4" y="4" width="132" height="132" rx="10" class="board" />
    <rect x="4" y="4" width="132" height="132" rx="10" :fill="'url(#' + uid + '-dots)'" class="board-dots" />

    <!-- 단서 카드 (핀을 축으로 살짝 기울어짐) -->
    <g
      v-for="c in cards"
      :key="c.key"
      :transform="`translate(${c.px} ${c.py}) rotate(${c.rot})`"
      :class="['card', c.status, { active: c.active, remote: c.remote }]"
    >
      <title>{{ c.tip }}</title>
      <g class="body">
        <ellipse v-if="c.status === 'fail'" cx="0" :cy="layout.h / 2" :rx="layout.w / 2 + 4" :ry="layout.h / 2 + 4" class="cause" />
        <rect :x="-layout.w / 2" y="0" :width="layout.w" :height="layout.h" rx="1.5" class="paper" />
        <template v-if="c.remote">
          <!-- 다른 Agent 단서: 사진 카드 (아래 여백 두꺼움, 사람 실루엣) -->
          <rect :x="-layout.w / 2 + 2.5" y="3.5" :width="layout.w - 5" :height="layout.h * 0.55" class="photo" />
          <circle cx="0" :cy="3.5 + layout.h * 0.22" :r="layout.h * 0.1" class="who" />
          <path
            :d="`M${-layout.h * 0.17} ${3.5 + layout.h * 0.55} Q0 ${3.5 + layout.h * 0.3} ${layout.h * 0.17} ${3.5 + layout.h * 0.55}Z`"
            class="who"
          />
        </template>
        <template v-else>
          <line :x1="-layout.w / 2 + 3" y1="7" :x2="layout.w / 2 - 8" y2="7" class="scribble" />
          <line :x1="-layout.w / 2 + 3" y1="11" :x2="layout.w / 2 - 5" y2="11" class="scribble" />
          <line v-if="layout.h > 30" :x1="-layout.w / 2 + 3" y1="15" :x2="layout.w / 2 - 10" y2="15" class="scribble" />
        </template>
        <text
          v-if="layout.showLabel && c.text"
          x="0"
          :y="layout.h - 3.5"
          :font-size="layout.fs"
          text-anchor="middle"
          class="lbl"
        >{{ c.text }}</text>
        <!-- 상태 표시 (정지 화면에서도 구분): 성공 체크 · 경고 삼각형 -->
        <path
          v-if="c.status === 'ok'"
          :d="`M${layout.w / 2 - 6} 4.6l1.5 1.5 3-3.2`"
          class="badge-ok"
        />
        <path
          v-else-if="c.status === 'warn'"
          :d="`M${layout.w / 2 - 4} 2.2L${layout.w / 2 - 1.4} 6.8L${layout.w / 2 - 6.6} 6.8Z`"
          class="badge-warn"
        />
      </g>
    </g>

    <!-- 빨간 실: 다음 단서가 대기에서 벗어나면 이어짐 -->
    <path v-for="s in segments" :key="s.key" :d="s.d" pathLength="1" :class="['yarn', { shown: s.shown }]" />

    <!-- 핀 -->
    <g v-for="c in cards" :key="c.key + '-pin'" :class="['pin', c.status]">
      <circle :cx="c.px" :cy="c.py" r="3" class="head" />
      <circle :cx="c.px - 0.9" :cy="c.py - 0.9" r="0.9" class="shine" />
    </g>

    <!-- 현재 단서를 살피는 돋보기 -->
    <g v-if="lens" :transform="`translate(${lens.x} ${lens.y})`">
      <g class="hover">
        <circle cx="0" cy="0" :r="lens.r" class="lens" />
        <line :x1="lens.k" :y1="lens.k" :x2="lens.k + 5" :y2="lens.k + 5" class="handle" />
      </g>
    </g>

    <!-- 아래: 진행 실타래 + 단서 수 / 도장 -->
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="12" y="124" width="78" height="4" class="bar-bg" />
      <rect x="12" y="124" :width="78 * progress" height="4" class="bar" />
    </g>
    <g v-if="state === 'done' || state === 'error'" transform="translate(113 125.5) rotate(-8)" :class="['stamp', state]">
      <rect x="-15" y="-6.5" width="30" height="13" rx="2" />
      <text x="0" y="0.3" font-size="8" text-anchor="middle" dominant-baseline="middle">{{ state === 'done' ? '해결' : '오류' }}</text>
    </g>
    <text v-else x="129" y="128" font-size="7" text-anchor="end" class="count">단서 {{ checked }}/{{ steps.length }}</text>
  </svg>
</template>

<style scoped>
.board { fill: var(--surface-2); stroke: var(--border); stroke-width: 1; }
.board-dots { stroke: none; }
.dot { fill: var(--text-3); opacity: 0.35; }
.error .board { stroke: var(--fail); stroke-width: 2; }
.done .board { stroke: var(--ok); }

.body { transform-box: fill-box; transform-origin: 50% 0; }
.paper { fill: var(--surface); stroke: var(--border-strong); stroke-width: 0.7; }
.scribble { stroke: var(--border-strong); stroke-width: 1; stroke-linecap: round; opacity: 0.7; }
.photo { fill: var(--surface-3); stroke: var(--border); stroke-width: 0.5; }
.who { fill: var(--info); opacity: 0.85; }
.remote .paper { stroke: var(--info); stroke-width: 1; }
.lbl { fill: var(--text-2); font-family: inherit; font-weight: 600; }

.card.pending { opacity: 0.7; }
.card.running .paper, .card.active .paper { stroke: var(--accent); stroke-width: 1.3; }
.card.skipped { opacity: 0.45; }
.card.skipped .paper { stroke-dasharray: 2 1.5; fill: none; }
.cause { fill: none; stroke: var(--fail); stroke-width: 1.4; }
.badge-ok { fill: none; stroke: var(--ok); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.badge-warn { fill: var(--warn); }

/* 빨간 실 — 테마 고유 물체라 고정색 (라이트·다크 모두 보이는 중간 밝기 빨강) */
.yarn {
  fill: none; stroke: #d6403f; stroke-width: 1.3; stroke-linecap: round;
  stroke-dasharray: 1; stroke-dashoffset: 1;
  transition: stroke-dashoffset 0.7s ease;
}
.yarn.shown { stroke-dashoffset: 0; }

.pin .head { stroke: var(--surface); stroke-width: 0.6; fill: var(--text-3); }
.pin.running .head { fill: var(--accent); }
.pin.ok .head { fill: var(--ok); }
.pin.warn .head { fill: var(--warn); }
.pin.fail .head { fill: var(--fail); }
.pin.skipped { opacity: 0.5; }
.pin .shine { fill: var(--surface); opacity: 0.55; }

.lens { fill: var(--accent-soft); fill-opacity: 0.35; stroke: var(--accent); stroke-width: 1.8; }
.handle { stroke: var(--accent); stroke-width: 2.6; stroke-linecap: round; }
.hover { transform-box: fill-box; transform-origin: center; }

.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transition: width 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }
.count { fill: var(--text-2); font-family: inherit; }
.stamp rect { fill: none; stroke-width: 1.4; }
.stamp text { font-family: inherit; font-weight: 700; }
.stamp.done rect { stroke: var(--ok); }
.stamp.done text { fill: var(--ok); }
.stamp.error rect { stroke: var(--fail); }
.stamp.error text { fill: var(--fail); }

.running .card.active .body { animation: wobble 2.6s ease-in-out infinite; }
.running .hover { animation: hover 3.2s ease-in-out infinite; }
@keyframes wobble {
  0%, 100% { transform: rotate(-2.5deg); }
  50% { transform: rotate(2.5deg); }
}
@keyframes hover {
  0%, 100% { transform: translate(0, 0); }
  25% { transform: translate(2px, -1.5px); }
  50% { transform: translate(0, -2.5px); }
  75% { transform: translate(-2px, -1px); }
}
@media (prefers-reduced-motion: reduce) {
  .running .card.active .body, .running .hover { animation: none; }
  .yarn, .bar { transition: none; }
}
</style>
