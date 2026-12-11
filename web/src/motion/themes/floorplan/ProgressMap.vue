<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 다이 윗면. 가장자리 IO 패드, VSS·VDD 이중 전원 링, 그 안 코어에 단계마다 매크로 하나.
// 단계 수는 3~10개 — 행 수(1~3)와 블록 폭·높이를 순번으로 정해 겹치지 않게 코어를 채운다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

// 코어(VDD 링 안쪽)와 그 안의 배치 영역
const CORE = { x: 19.5, y: 18.5, w: 101, h: 73 }
const AREA = { x: CORE.x + 2, y: CORE.y + 2, w: CORE.w - 4, h: CORE.h - 4 }
const GAP = 3
const WIDTH_W = [1.35, 0.85, 1.1, 0.75, 1.2, 0.95, 1.4, 0.8, 1.05, 0.9] // 순번별 폭 비율
const HEIGHT_F = [1, 0.82, 1, 0.9, 0.86, 1, 0.88, 1, 0.84, 1] // 순번별 높이 비율 (행 높이 대비)
const ROW_W = [1.25, 1, 0.9] // 행 높이 비율
const TAG: Record<string, string> = {
  lookup: 'ROM', code: 'CPU', log: 'TRACE', db: 'SRAM', server: 'SERDES', search: 'CAM',
  test: 'BIST', llm: 'NPU', delegate: 'IP', report: 'DMA', generic: 'MACRO',
}

// IO 패드 (다이 가장자리 작은 사각형, 한 path)
const pads = [
  ...Array.from({ length: 12 }, (_, i) => 12 + i * 10).map((x) => `M${x} 4.5h4v4h-4zM${x} 101.5h4v4h-4z`),
  ...Array.from({ length: 8 }, (_, i) => 15 + i * 10).map((y) => `M5.5 ${y}h4v4h-4zM130.5 ${y}h4v4h-4z`),
].join('')

function textW(s: string, fs: number) {
  let w = 0
  for (const ch of s) w += (ch.codePointAt(0) ?? 0) > 0x2e80 ? fs : fs * 0.6
  return w
}
function ellipsize(s: string, max: number, fs: number) {
  if (textW(s, fs) <= max) return s
  const chars = [...s]
  while (chars.length > 1 && textW(chars.join('') + '…', fs) > max) chars.pop()
  return chars.join('') + '…'
}
function rowCounts(n: number) {
  const r = n <= 2 ? 1 : n <= 5 ? 2 : 3
  return Array.from({ length: r }, (_, i) => Math.floor(n / r) + (i < n % r ? 1 : 0))
}
const shortOf = (s: { short?: string; title?: string }, i: number) => s.short || s.title || `단계 ${i + 1}`

interface Block {
  key: string; status: string; a2a: boolean; i: number
  x: number; y: number; w: number; h: number
  fs: number; label: string; lx: number; ly: number; tag: string; pins: string
  bx: number; bby: number; br: number; slide: Record<string, string>; active: boolean
}

const nodes = computed(() => {
  const steps = props.steps
  const counts = rowCounts(steps.length)
  const rw = counts.map((_, r) => ROW_W[r] ?? 1)
  const rwSum = rw.reduce((a, b) => a + b, 0)
  const availH = AREA.h - GAP * (counts.length - 1)
  const out: Block[] = []
  let idx = 0
  let y = AREA.y
  for (let r = 0; r < counts.length; r++) {
    const rowH = (availH * rw[r]) / rwSum
    const members = steps.slice(idx, idx + counts[r])
    const ww = members.map((_, k) => WIDTH_W[(idx + k) % WIDTH_W.length])
    const wwSum = ww.reduce((a, b) => a + b, 0)
    const availW = AREA.w - GAP * (members.length - 1)
    let x = AREA.x
    members.forEach((s, k) => {
      const i = idx + k
      const w = (availW * ww[k]) / wwSum
      const h = Math.max(rowH * HEIGHT_F[i % HEIGHT_F.length], Math.min(rowH, 16))
      const by = r % 2 === 0 ? y : y + rowH - h // 짝수 행은 위, 홀수 행은 아래 정렬
      const a2a = s.kind === 'delegate' || !!s.agent
      // 이름표: 맞으면 짧은 이름, 아니면 M번호 (외부 IP 는 Agent 이름 → 짧은 이름 → 'IP')
      const tag = w >= 30 && h >= 26 ? (a2a ? '외부 IP' : TAG[s.kind ?? 'generic'] ?? 'MACRO') : ''
      // 가운데(배지 아래) 자리가 안 되면 배지 왼쪽 자리, 그래도 안 되면 글자를 줄인다 (최소 5)
      const br = w >= 26 && h >= 24 ? 3.4 : 2.7
      const fsMax = Math.max(5, Math.min(7, h * 0.3))
      const cands = a2a
        ? [s.agent?.name ?? '', tag ? '' : '외부 IP', shortOf(s, i), 'IP']
        : [shortOf(s, i), `M${i + 1}`]
      let label = '', fs = fsMax, lx = 0, ly = 0
      pick: for (const c of cands) {
        if (!c) continue
        for (let f = fsMax; f >= 5; f -= 0.5) {
          const yc = Math.max(by + h / 2 + f * 0.36 + 1, by + 2 * br + 2 + f * 0.75)
          if (yc + f * 0.2 <= by + h - 2.2 && textW(c, f) <= w - 4) {
            label = c; fs = f; lx = x + w / 2; ly = yc
            break pick
          }
          const side = w - (2 * br + 6)
          if (textW(c, f) <= side) {
            label = c; fs = f; lx = x + 2 + side / 2; ly = by + h / 2 + f * 0.36
            break pick
          }
        }
      }
      // 진행 중 블록이 들어오는 방향: 코어의 가장 가까운 변 바깥에서
      const dl = x - CORE.x, dr = CORE.x + CORE.w - (x + w), dt = by - CORE.y, db = CORE.y + CORE.h - (by + h)
      const m = Math.min(dl, dr, dt, db)
      let dx = 0, dy = 0
      if (m === dl) dx = Math.max(5, CORE.x - w * 0.6) - x
      else if (m === dr) dx = Math.min(135 - w, CORE.x + CORE.w - w * 0.4) - x
      else if (m === dt) dy = Math.max(3, CORE.y - h * 0.6) - by
      else dy = Math.min(107 - h, CORE.y + CORE.h - h * 0.4) - by
      // 핀 눈금: 아래 변 안쪽으로 짧은 선
      const nPins = Math.min(8, Math.max(2, Math.floor((w - 6) / 5)))
      const pitch = (w - 6) / (nPins - 1)
      const pins = Array.from({ length: nPins }, (_, p) => `M${(x + 3 + p * pitch).toFixed(1)} ${(by + h).toFixed(1)}v-1.8`).join('')
      out.push({
        key: s.key, status: s.status, a2a, i, x, y: by, w, h, fs, label, lx, ly, tag, pins,
        bx: x + w - br - 1.6, bby: by + br + 1.6, br,
        slide: { '--dx': `${dx.toFixed(1)}px`, '--dy': `${dy.toFixed(1)}px` },
        active: s.key === props.activeStep,
      })
      x += w + GAP
    })
    idx += counts[r]
    y += rowH + GAP
  }
  return out
})

const activeStep = computed(() =>
  props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running'),
)
const shortOfKey = (s?: { key: string; short?: string; title?: string }) =>
  s ? shortOf(s, props.steps.findIndex((t) => t.key === s.key)) : ''
const placed = computed(() => props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length)
const statusText = computed(() => {
  if (props.state === 'done') return `완료 · 매크로 ${placed.value}개`
  if (props.state === 'error') {
    const f = props.steps.find((s) => s.status === 'fail') ?? activeStep.value
    return f ? `오류 · ${shortOfKey(f)}` : '오류'
  }
  if (props.state === 'running') return activeStep.value ? `배치 중 · ${shortOfKey(activeStep.value)}` : '배치 중'
  return `배치 대기 · 매크로 ${props.steps.length}개`
})
const statusShown = computed(() => ellipsize(statusText.value, 118, 8))
const label = computed(
  () => `플로어플랜 진행 ${Math.round(props.progress * 100)}%, 매크로 ${props.steps.length}개 중 ${placed.value}개 배치, ${statusText.value}`,
)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-hatch'" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="3.5" class="hatch-line" />
      </pattern>
    </defs>

    <!-- 다이, IO 패드, VSS·VDD 전원 링, 코어 -->
    <rect x="3" y="2" width="134" height="106" rx="2" class="die" />
    <path :d="pads" class="pads" />
    <rect x="12.5" y="11.5" width="115" height="87" class="ring vss" />
    <rect x="16" y="15" width="108" height="80" class="ring vdd" />
    <rect :x="CORE.x" :y="CORE.y" :width="CORE.w" :height="CORE.h" class="core" />

    <!-- 매크로 = 단계 -->
    <g v-for="s in nodes" :key="s.key" :class="['blk', 'st-' + s.status, { a2a: s.a2a, active: s.active }]">
      <!-- 자리 (대기·진행 중일 때 점선 자리) -->
      <rect :x="s.x" :y="s.y" :width="s.w" :height="s.h" class="slot" />
      <g class="body" :style="s.status === 'running' ? s.slide : undefined">
        <rect v-if="s.status === 'running'" :x="s.x - 2" :y="s.y - 2" :width="s.w + 4" :height="s.h + 4" rx="2" class="halo" />
        <rect :x="s.x" :y="s.y" :width="s.w" :height="s.h" class="fill" />
        <rect v-if="s.a2a" :x="s.x" :y="s.y" :width="s.w" :height="s.h" :fill="'url(#' + uid + '-hatch)'" class="hatch" />
        <rect :x="s.x" :y="s.y" :width="s.w" :height="s.h" class="edge" />
        <path v-if="s.status === 'ok'" :d="s.pins" class="pins" />
        <text v-if="s.tag" :x="s.x + 2.5" :y="s.y + 6" class="tag">{{ s.tag }}</text>
        <text v-if="s.label" :x="s.lx" :y="s.ly" :style="{ fontSize: s.fs + 'px' }" class="name">{{ s.label }}</text>
        <g
          v-if="s.status === 'ok' || s.status === 'warn' || s.status === 'fail' || s.status === 'skipped'"
          :transform="`translate(${s.bx} ${s.bby}) scale(${s.br / 3.2})`"
          class="badge"
        >
          <circle r="3.2" />
          <path v-if="s.status === 'ok'" d="M-1.6 0.1l1.1 1.2 2.2-2.5" />
          <path v-else-if="s.status === 'warn'" d="M0-1.8v1.9M0 1.5v0.1" />
          <path v-else-if="s.status === 'fail'" d="M-1.3-1.3l2.6 2.6M1.3-1.3l-2.6 2.6" />
          <path v-else d="M-1.5 0h3" />
        </g>
      </g>
    </g>

    <!-- 상태 줄 + 진행 막대 -->
    <g class="status" :transform="'translate(8 116.5)'">
      <circle r="3.6" class="sbadge" />
      <path v-if="state === 'done'" d="M-1.7 0.1l1.1 1.2 2.3-2.6" class="smark" />
      <path v-else-if="state === 'error'" d="M-1.3-1.3l2.6 2.6M1.3-1.3l-2.6 2.6" class="smark" />
      <rect v-else x="-1.6" y="-1.6" width="3.2" height="3.2" class="smark sq" />
    </g>
    <text x="15" y="119.3" class="stext">{{ statusShown }}</text>
    <rect x="8" y="127" width="124" height="3.5" rx="1.75" class="bar-bg" />
    <rect x="8" y="127" width="124" height="3.5" rx="1.75" class="bar" :style="{ transform: `scaleX(${Math.max(0, Math.min(1, progress))})` }" />
  </svg>
</template>

<style scoped>
.die { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.2; }
.done .die { stroke: var(--ok); stroke-width: 1.8; }
.error .die { stroke: var(--fail); stroke-width: 1.8; }
.pads { fill: var(--text-3); opacity: 0.75; }
.ring { fill: none; stroke-width: 1.6; }
.ring.vss { stroke: var(--text-3); opacity: 0.7; }
.ring.vdd { stroke: var(--accent); opacity: 0.8; }
.running .ring.vdd { stroke-dasharray: 7 3; animation: march 2.4s linear infinite; }
.core { fill: var(--surface); stroke: var(--border); stroke-width: 0.6; }

/* 매크로 공통 */
.slot { fill: none; stroke: none; }
.fill { fill: var(--surface-3); }
.edge { fill: none; stroke: var(--border-strong); stroke-width: 1; }
.hatch { opacity: 0.55; }
.hatch-line { stroke: var(--info); stroke-width: 1.1; }
.name { fill: var(--text-2); text-anchor: middle; font-weight: 600; }
.tag { fill: var(--text-3); font-size: 4.4px; font-weight: 600; letter-spacing: 0.04em; }
.badge circle { fill: var(--surface); stroke-width: 1.1; }
.badge path { fill: none; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }

/* 대기: 점선 자리만 */
.st-pending .fill { fill: var(--surface); }
.st-pending .edge { stroke-dasharray: 2.5 2; }
.st-pending .name { fill: var(--text-3); font-weight: 500; }
.st-pending .hatch { opacity: 0.25; }

/* 진행 중: 강조색 + 코어 밖에서 미끄러져 들어옴 + 후광 */
.st-running .slot { stroke: var(--accent); stroke-width: 0.8; stroke-dasharray: 2 2; }
.st-running .fill { fill: var(--accent-soft); }
.st-running .edge { stroke: var(--accent); stroke-width: 1.4; }
.st-running .name { fill: var(--accent-ink); }
.halo { fill: none; stroke: var(--accent); stroke-width: 1.2; opacity: 0.6; }
.st-running .body { animation: slide-in 2.6s cubic-bezier(0.3, 0.7, 0.4, 1) infinite; }
.st-running .halo { animation: halo 1.6s ease-in-out infinite; }

/* 완료: 단단한 블록 + ✓ + 핀 눈금 */
.st-ok .fill { fill: color-mix(in srgb, var(--ok) 16%, var(--surface)); }
.st-ok .edge { stroke: var(--ok); stroke-width: 1.2; }
.st-ok .name { fill: var(--text); }
.pins { fill: none; stroke: var(--ok); stroke-width: 0.8; }
.st-ok .badge circle { stroke: var(--ok); }
.st-ok .badge path { stroke: var(--ok); }

/* 경고: ! */
.st-warn .fill { fill: color-mix(in srgb, var(--warn) 18%, var(--surface)); }
.st-warn .edge { stroke: var(--warn); stroke-width: 1.2; }
.st-warn .name { fill: var(--text); }
.st-warn .badge circle { stroke: var(--warn); }
.st-warn .badge path { stroke: var(--warn); stroke-width: 1.3; }

/* 실패: 빨간 테두리 + ✕ (배치 위반) */
.st-fail .fill { fill: color-mix(in srgb, var(--fail) 12%, var(--surface)); }
.st-fail .edge { stroke: var(--fail); stroke-width: 1.7; }
.st-fail .name { fill: var(--fail); }
.st-fail .badge circle { stroke: var(--fail); }
.st-fail .badge path { stroke: var(--fail); stroke-width: 1.3; }

/* 건너뜀: 비어 있는 흐린 점선 자리 + – */
.st-skipped { opacity: 0.45; }
.st-skipped .fill { fill: none; }
.st-skipped .edge { stroke: var(--text-3); stroke-dasharray: 1 1.6; }
.st-skipped .name { fill: var(--text-3); font-weight: 400; }
.st-skipped .hatch { opacity: 0.15; }
.st-skipped .badge circle { stroke: var(--text-3); }
.st-skipped .badge path { stroke: var(--text-3); }

/* 외부 IP (A2A 위임): 빗금 + 정보색 테두리 + Agent 이름 */
.a2a .fill { fill: color-mix(in srgb, var(--info) 10%, var(--surface)); }
.a2a .edge { stroke: var(--info); }
.a2a .name { fill: var(--info); paint-order: stroke; stroke: var(--surface); stroke-width: 2px; stroke-linejoin: round; }
.a2a .tag { fill: var(--info); }
.a2a.st-fail .edge { stroke: var(--fail); }
.a2a.st-running .edge { stroke: var(--accent); }
.a2a.st-skipped .fill { fill: none; }

.blk.active .edge { stroke-width: 1.8; }

/* 상태 줄 */
.sbadge { fill: var(--surface); stroke: var(--accent); stroke-width: 1.1; }
.smark { fill: none; stroke: var(--accent); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.smark.sq { fill: var(--accent); stroke: none; }
.idle .sbadge { stroke: var(--text-3); }
.idle .smark.sq { fill: var(--text-3); }
.done .sbadge, .done .smark { stroke: var(--ok); }
.error .sbadge, .error .smark { stroke: var(--fail); }
.stext { fill: var(--text-2); font-size: 8px; font-weight: 600; }
.done .stext { fill: var(--ok); }
.error .stext { fill: var(--fail); }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes slide-in {
  0% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
  38% { transform: translate(0, 0); opacity: 1; }
  86% { transform: translate(0, 0); opacity: 1; }
  100% { transform: translate(0, 0); opacity: 0.35; }
}
@keyframes halo { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.9; } }
@keyframes march { to { stroke-dashoffset: -20; } }
@media (prefers-reduced-motion: reduce) {
  .st-running .body, .st-running .halo, .running .ring.vdd { animation: none; }
  .bar { transition: none; }
}
</style>
