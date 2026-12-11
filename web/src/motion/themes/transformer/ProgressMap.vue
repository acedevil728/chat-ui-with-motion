<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 하나 = 트랜스포머 층 하나, 아래(임베딩)에서 위(출력)로 쌓인다.
// 옆의 세로선 = 잔차 스트림(신호가 지나간 만큼 강조색). 6단계를 넘으면 탑 두 개(왼쪽 → 오른쪽)로 나눈다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

type Step = ProgressMapProps['steps'][number]

const TOP = 16 // 층 쌓기 영역 위
const BOT = 102 // 층 쌓기 영역 아래
const GAP = 3
const EMB_Y = 108.5 // 임베딩 줄 높이
const OUT_Y = 12 // 출력 표시 아래

function textW(t: string, fs: number) {
  let w = 0
  for (const ch of Array.from(t)) w += ch.charCodeAt(0) > 0x2e80 ? fs : fs * 0.6
  return w
}
function fit(t: string, max: number, fs: number) {
  if (textW(t, fs) <= max) return t
  let out = ''
  for (const ch of Array.from(t)) {
    if (textW(out + ch + '…', fs) > max) break
    out += ch
  }
  return out + '…'
}
const nameOf = (s: Step) => s.short || s.title || s.key
const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent
const passed = (s: Step) => s.status === 'ok' || s.status === 'warn' || s.status === 'skipped'

const layout = computed(() => {
  const steps = props.steps
  const n = steps.length
  const two = n > 6
  const per = Math.max(two ? Math.ceil(n / 2) : n, 1)
  const span = BOT - TOP
  const h = Math.min(24, (span - (per - 1) * GAP) / per)
  const stackH = per * h + (per - 1) * GAP
  const base = two ? BOT : BOT - (span - stackH) / 2 // 가장 아래 층의 바닥
  const towers = two
    ? [
        { rx: 6, bx: 12, w: 54, side: -1 },
        { rx: 134, bx: 74, w: 54, side: 1 },
      ]
    : [{ rx: 10, bx: 18, w: 112, side: -1 }]
  const compact = two
  const failAt = steps.findIndex((s) => s.status === 'fail')
  const reached = (i: number) => passed(steps[i]) && (failAt < 0 || i < failAt)
  let animCount = 0

  const blocks = steps.map((s, i) => {
    const t = two && i >= per ? 1 : 0
    const j = t ? i - per : i
    const tw = towers[t]
    const bx = tw.bx
    const w = tw.w
    const by = base - (j + 1) * h - j * GAP
    const cy = compact ? by + h / 2 - 1 : by + h / 2
    const a2a = isA2A(s)
    const anim = s.status === 'running' && animCount++ < 4
    const fs = compact ? 6.2 : 7
    const lx = a2a ? bx + (compact ? 12 : 14) : bx + (compact ? 14 : 40)
    const maxW = bx + w - (compact ? 11 : 12) - lx
    let text: string
    if (a2a) {
      const nm = s.agent?.name
      const full = `어댑터 · ${nm || '외부 모델'}`
      text = !compact && textW(full, fs) <= maxW ? full : fit(nm || '어댑터', maxW, fs)
    } else text = fit(nameOf(s), maxW, fs)
    const ffnH = Math.min(8, h - 4)
    // 잔차 스트림 조각: 이 층 옆 (아래 간격 포함)
    const segBot = j === 0 ? by + h : by + h + GAP
    let seg = ''
    if (s.status === 'fail' && (failAt === i)) seg = 'fail'
    else if (reached(i)) seg = 'lit'
    else if (s.status === 'running' && (failAt < 0 || i < failAt)) seg = 'live'
    return {
      key: s.key,
      i,
      status: s.status,
      a2a,
      anim,
      active: s.key === props.activeStep,
      bx,
      by,
      w,
      h,
      cy,
      rx: tw.rx,
      side: tw.side,
      lx,
      fs,
      text,
      compact,
      heads: [0, 1, 2].map((k) => ({ x: compact ? bx + 4 + k * 3 : bx + 6 + k * 4, r: compact ? 1.1 : 1.4 })),
      hx: compact ? bx + 7 : bx + 9,
      ffn: compact
        ? { x: bx + 3, y: by + h - 3.4, w: w - 6, h: 1.6 }
        : { x: bx + 18, y: by + (h - ffnH) / 2, w: 18, h: ffnH },
      ffnText: !compact && ffnH >= 7,
      ix: bx + w - 6,
      seg,
      segPath: `M${tw.rx} ${segBot} V${s.status === 'fail' ? by + h / 2 : by}`,
      rise: -(h / 2 + GAP + 2),
      skipArc: `M${tw.rx} ${by + h + 1.5} C${tw.rx + tw.side * 6} ${by + h} ${tw.rx + tw.side * 6} ${by} ${tw.rx} ${by - 1.5}`,
      skipLit: reached(i),
    }
  })

  const t0 = towers[0]
  const lastT = towers[towers.length - 1]
  const first = blocks[0]
  const leftTop = two ? blocks[per - 1] : undefined
  const rightFirst = two ? blocks[per] : undefined
  const top = blocks[n - 1]
  const started = steps.some((s) => s.status !== 'pending')
  const rail = two
    ? `M${t0.bx} ${EMB_Y} H${t0.rx} V${TOP - 3} H70 V${BOT + 3} H${lastT.rx} V${OUT_Y}`
    : `M${t0.bx} ${EMB_Y} H${t0.rx} V${OUT_Y}`
  const leadIn = { d: `M${t0.bx} ${EMB_Y} H${t0.rx} V${first ? first.by + first.h : BOT}`, lit: started }
  const carry =
    two && leftTop && rightFirst
      ? { d: `M${t0.rx} ${leftTop.by} V${TOP - 3} H70 V${BOT + 3} H${lastT.rx} V${rightFirst.by + rightFirst.h}`, lit: reached(per - 1) }
      : undefined
  const leadOut = { d: `M${lastT.rx} ${top ? top.by : TOP} V${OUT_Y}`, lit: n > 0 && failAt < 0 && steps.every(passed) }
  const out = two ? { x: 106, tx: 117 } : { x: 4, tx: 15 }
  return { blocks, rail, leadIn, carry, leadOut, out, embX: t0.bx, two }
})

const status = computed(() => {
  const s = props.steps
  if (props.state === 'error') {
    const f = s.find((x) => x.status === 'fail')
    return { cls: 'err', text: `오류 · ${f ? nameOf(f) : '중단됨'}` }
  }
  if (props.state === 'done') {
    const n = s.filter((x) => x.status === 'ok' || x.status === 'warn').length
    return { cls: 'done', text: `완료 · ${n}층 통과` }
  }
  if (props.state === 'running') {
    const a = s.find((x) => x.key === props.activeStep) ?? s.find((x) => x.status === 'running')
    return { cls: 'run', text: a ? `계산 중 · ${nameOf(a)}` : '계산 중' }
  }
  return { cls: 'idle', text: `대기 · ${s.length}층` }
})
const statusText = computed(() => fit(status.value.text, 122, 7.5))
const pct = computed(() => Math.min(1, Math.max(0, props.progress || 0)))
const label = computed(() => `트랜스포머 층 진행 ${Math.round(pct.value * 100)}%, ${props.steps.length}층. ${status.value.text}`)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-hatch'" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="4" class="hatch-line" />
      </pattern>
      <clipPath v-for="b in layout.blocks.filter((x) => x.anim)" :id="uid + '-c' + b.i" :key="b.key">
        <rect :x="b.bx" :y="b.by" :width="b.w" :height="b.h" rx="2.5" />
      </clipPath>
    </defs>

    <!-- 출력 표시 -->
    <g :class="['out', state]">
      <rect :x="layout.out.x" y="2" width="30" height="10" rx="3" class="out-pill" />
      <rect :x="layout.out.x + 3" y="4.5" width="5" height="5" rx="1" class="out-tok" />
      <text :x="layout.out.tx" y="7.3" class="out-txt">출력</text>
    </g>

    <!-- 잔차 스트림 -->
    <path :d="layout.rail" class="rail" />
    <path v-if="layout.leadIn.lit" :d="layout.leadIn.d" class="seg lit" />
    <path v-if="layout.carry && layout.carry.lit" :d="layout.carry.d" class="seg lit" />
    <path v-if="layout.leadOut.lit" :d="layout.leadOut.d" class="seg lit" />

    <!-- 층 -->
    <g v-for="b in layout.blocks" :key="b.key" :class="['blk', b.status, { a2a: b.a2a, active: b.active, compact: b.compact }]">
      <path v-if="b.seg" :d="b.segPath" :class="['seg', b.seg]" />
      <path v-if="b.status === 'skipped'" :d="b.skipArc" :class="['skip-arc', { lit: b.skipLit }]" />
      <path v-else :d="`M${b.rx} ${b.by + b.h / 2} H${b.side < 0 ? b.bx : b.bx + b.w}`" class="tap" />
      <line v-if="b.status === 'fail'" :x1="b.rx - 2.5" :y1="b.by + b.h / 2" :x2="b.rx + 2.5" :y2="b.by + b.h / 2" class="stop" />
      <circle v-if="b.anim" :cx="b.rx" :cy="b.by + b.h + GAP + 2" r="1.8" class="sig" :style="{ '--rise': b.rise + 'px' }" />

      <rect :x="b.bx" :y="b.by" :width="b.w" :height="b.h" rx="2.5" class="body" />
      <rect v-if="b.a2a" :x="b.bx" :y="b.by" :width="b.w" :height="b.h" rx="2.5" :fill="'url(#' + uid + '-hatch)'" class="hatch" />
      <g v-if="b.anim" :clip-path="'url(#' + uid + '-c' + b.i + ')'">
        <rect :x="b.bx" :y="b.by + b.h" :width="b.w" :height="b.h * 0.5" class="pulse" />
      </g>

      <template v-if="b.a2a">
        <path :d="`M${b.hx - 2.6} ${b.cy} L${b.hx} ${b.cy - 2.6} L${b.hx + 2.6} ${b.cy} L${b.hx} ${b.cy + 2.6} Z`" class="plug" />
      </template>
      <template v-else>
        <circle v-for="(d, k) in b.heads" :key="k" :cx="d.x" :cy="b.cy" :r="d.r" class="head" :style="{ animationDelay: k * 0.3 + 's' }" />
        <rect :x="b.ffn.x" :y="b.ffn.y" :width="b.ffn.w" :height="b.ffn.h" rx="1" class="ffn" />
        <text v-if="b.ffnText" :x="b.ffn.x + b.ffn.w / 2" :y="b.ffn.y + b.ffn.h / 2" class="ffn-txt">FFN</text>
      </template>

      <text :x="b.lx" :y="b.cy" :font-size="b.fs" class="lbl">{{ b.text }}</text>

      <path v-if="b.status === 'ok'" :d="`M${b.ix - 2.6} ${b.cy} l1.8 1.9 l3.4 -3.8`" class="ico" />
      <path v-else-if="b.status === 'fail'" :d="`M${b.ix - 2.2} ${b.cy - 2.2} l4.4 4.4 m0 -4.4 l-4.4 4.4`" class="ico" />
      <template v-else-if="b.status === 'warn'">
        <path :d="`M${b.ix} ${b.cy - 3.2} v3.6`" class="ico" />
        <circle :cx="b.ix" :cy="b.cy + 2.6" r="0.8" class="ico-dot" />
      </template>
    </g>

    <!-- 임베딩 줄 -->
    <g class="emb">
      <rect v-for="k in 5" :key="k" :x="layout.embX + 2 + (k - 1) * 6.5" y="106" width="5" height="5" rx="1" class="tok" />
      <text :x="layout.embX + 37" y="108.8" class="emb-txt">임베딩</text>
    </g>

    <!-- 상태 줄 + 진행 막대 -->
    <g :class="['status', status.cls]">
      <path v-if="status.cls === 'done'" d="M3.5 123.6l1.8 1.9 3.4 -3.8" class="st-ico" />
      <path v-else-if="status.cls === 'err'" d="M4 121.6l3.8 3.8m0 -3.8l-3.8 3.8" class="st-ico" />
      <circle v-else cx="5.9" cy="123.5" r="2" class="st-dot" />
      <text x="12" y="123.6" class="st-txt">{{ statusText }}</text>
    </g>
    <rect x="4" y="131" width="132" height="3" rx="1.5" class="bar-bg" />
    <rect x="4" y="131" width="132" height="3" rx="1.5" class="bar" :style="{ transform: `scaleX(${pct})` }" />
  </svg>
</template>

<style scoped>
text { dominant-baseline: central; }
/* 출력 · 임베딩 */
.out-pill { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1; }
.out-tok { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 0.8; }
.out-txt { font-size: 6.5px; fill: var(--text-2); }
.out.running .out-pill { stroke: var(--accent); }
.out.done .out-pill { fill: var(--ok); stroke: var(--ok); }
.out.done .out-tok { fill: var(--surface); stroke: none; }
.out.done .out-txt { fill: var(--surface); font-weight: 600; }
.out.error .out-pill { stroke-dasharray: 2 2; }
.out.error .out-txt { fill: var(--text-3); }
.tok { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 0.8; }
.running .tok, .done .tok { fill: var(--accent-soft); stroke: var(--accent); }
.emb-txt { font-size: 6px; fill: var(--text-3); }

/* 잔차 스트림 */
.rail { fill: none; stroke: var(--border-strong); stroke-width: 1.4; stroke-linejoin: round; }
.seg { fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.seg.lit { stroke: var(--accent); }
.seg.live { stroke: var(--accent); opacity: 0.5; }
.seg.fail { stroke: var(--fail); }
.stop { stroke: var(--fail); stroke-width: 2; stroke-linecap: round; }
.tap { stroke: var(--border-strong); stroke-width: 1; }
.blk.ok .tap, .blk.warn .tap, .blk.running .tap { stroke: var(--accent); }
.blk.fail .tap { stroke: var(--fail); }
.skip-arc { fill: none; stroke: var(--border-strong); stroke-width: 1.3; stroke-linecap: round; }
.skip-arc.lit { stroke: var(--accent); }
.sig { fill: var(--accent); stroke: var(--surface); stroke-width: 0.8; animation: rise 1.2s ease-in infinite; }

/* 층: 대기 */
.body { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1; }
.head { fill: var(--border-strong); }
.ffn { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 0.6; }
.ffn-txt { font-size: 5px; fill: var(--text-3); text-anchor: middle; font-family: ui-monospace, monospace; }
.lbl { fill: var(--text-3); }
.ico { fill: none; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
/* 계산 중 */
.blk.running .body { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.6; }
.blk.running .head { fill: var(--accent); animation: head 1.2s ease-in-out infinite; }
.blk.running .ffn { fill: var(--accent); stroke: none; opacity: 0.45; }
.blk.running .ffn-txt { fill: var(--accent-ink); }
.blk.running .lbl { fill: var(--accent-ink); font-weight: 600; }
.pulse { fill: var(--accent); opacity: 0.3; transform-box: fill-box; animation: climb 1.2s ease-in-out infinite; }
/* 완료 */
.blk.ok .body { fill: var(--ok); stroke: var(--ok); }
.blk.ok .head, .blk.fail .head { fill: var(--surface); opacity: 0.85; }
.blk.ok .ffn, .blk.fail .ffn { fill: var(--surface); stroke: none; opacity: 0.4; }
.blk.ok .ffn-txt, .blk.fail .ffn-txt { fill: var(--surface); }
.blk.ok .lbl, .blk.fail .lbl { fill: var(--surface); font-weight: 600; }
.blk.ok .ico, .blk.fail .ico { stroke: var(--surface); }
/* 주의 */
.blk.warn .body { fill: var(--surface); stroke: var(--warn); stroke-width: 1.6; }
.blk.warn .head { fill: var(--warn); }
.blk.warn .lbl { fill: var(--text); }
.blk.warn .ico { stroke: var(--warn); stroke-width: 1.6; }
.blk.warn .ico-dot { fill: var(--warn); }
/* 실패 */
.blk.fail .body { fill: var(--fail); stroke: var(--fail); }
/* 건너뜀 */
.blk.skipped .body { fill: none; stroke-dasharray: 3 2; }
.blk.skipped .head, .blk.skipped .ffn, .blk.skipped .ffn-txt, .blk.skipped .lbl { opacity: 0.55; }
/* A2A: 외부 모델 어댑터 층 */
.hatch-line { stroke: var(--info); stroke-width: 1.2; }
.hatch { opacity: 0.3; stroke: none; }
.blk.a2a .body { fill: var(--surface); stroke: var(--info); stroke-width: 1.3; }
.blk.a2a .plug { fill: var(--info); }
.blk.a2a .lbl { fill: var(--text-2); }
.blk.a2a.running .body { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.6; }
.blk.a2a.running .lbl { fill: var(--accent-ink); font-weight: 600; }
.blk.a2a.ok .body { fill: var(--surface); stroke: var(--ok); stroke-width: 1.6; }
.blk.a2a.ok .lbl, .blk.a2a.fail .lbl { fill: var(--text); }
.blk.a2a.ok .ico { stroke: var(--ok); }
.blk.a2a.fail .body { fill: var(--surface); stroke: var(--fail); stroke-width: 1.8; }
.blk.a2a.fail .ico { stroke: var(--fail); }
.blk.a2a.skipped .body { fill: none; stroke-dasharray: 3 2; }

/* 상태 줄 */
.st-txt { font-size: 7.5px; fill: var(--text-2); }
.st-dot { fill: var(--border-strong); }
.status.run .st-dot { fill: var(--accent); }
.status.run .st-txt { fill: var(--accent-ink); }
.st-ico { fill: none; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.status.done .st-ico { stroke: var(--ok); }
.status.done .st-txt { fill: var(--ok); font-weight: 600; }
.status.err .st-ico { stroke: var(--fail); }
.status.err .st-txt { fill: var(--fail); font-weight: 600; }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes climb {
  0% { transform: translateY(0); opacity: 0; }
  20% { opacity: 0.35; }
  80% { opacity: 0.35; }
  100% { transform: translateY(-300%); opacity: 0; }
}
@keyframes head { 0%, 100% { opacity: 0.25; } 30% { opacity: 1; } 60% { opacity: 0.25; } }
@keyframes rise {
  0% { transform: translateY(0); opacity: 0; }
  25% { opacity: 1; }
  100% { transform: translateY(var(--rise)); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .sig { animation: none; opacity: 0; }
  .blk.running .head { animation: none; opacity: 1; }
  .pulse { animation: none; transform: translateY(-150%); opacity: 0.3; }
  .bar { transition: none; }
}
</style>
