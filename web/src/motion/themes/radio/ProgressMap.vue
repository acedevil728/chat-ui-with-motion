<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 하나 = 중계탑 하나. 신호가 탑에서 탑으로 건너간다.
// 다른 Agent 가 한 단계(kind 'delegate' 또는 agent 있음)는 격자 탑 대신 접시 안테나(기지국)로 그린다.
// 단계 수는 3~10개 — 위치는 모두 steps.length 로 계산한다.
// 6개 이하: 한 줄. 6개 초과: 앞줄(짝수 단계, 밑동 y=FRONT_Y)·뒷줄(홀수 단계, 밑동 y=BACK_Y, 조금 작고 옅게) 두 줄로 지그재그.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const X0 = 16
const X1 = 124
const SINGLE_Y = 106
const FRONT_Y = 114
const BACK_Y = 76
// 탑 하나가 차지하는 폭 (크기 1 기준): 접시 왼쪽 끝 8 + 배지 오른쪽 끝 12.4
const FOOT_W = 20.4
// 탑 높이 (크기 1 기준): 배지 꼭대기까지 36.4
const FOOT_H = 36.4
const count = computed(() => props.steps.length)
const zig = computed(() => count.value > 6)
const scale = computed(() => (count.value <= 4 ? 1.2 : 1))
// 두 줄일 때: 같은 줄 이웃 간격(= 단계 간격 2배)과 두 줄 사이 높이로 크기를 정해 서로 겹치지 않게
const rowScale = computed(() => {
  const gap = (2 * (X1 - X0)) / Math.max(count.value - 1, 1)
  const front = Math.min((gap - 1.5) / FOOT_W, (FRONT_Y - BACK_Y - 2) / FOOT_H, 1)
  return { front, back: front * 0.85 }
})
const pct = computed(() => Math.round(Math.min(Math.max(props.progress, 0), 1) * 100))

const activeIndex = computed(() => {
  let i = props.steps.findIndex((s) => s.key === props.activeStep)
  if (i < 0) i = props.steps.findIndex((s) => s.status === 'running')
  return i
})

const towers = computed(() => {
  const n = count.value
  return props.steps.map((s, i) => {
    const x = n <= 1 ? 70 : X0 + (i * (X1 - X0)) / (n - 1)
    const row = !zig.value ? 'single' : i % 2 === 0 ? 'front' : 'back'
    const y = row === 'single' ? SINGLE_Y : row === 'front' ? FRONT_Y : BACK_Y
    const k = row === 'single' ? scale.value : rowScale.value[row]
    const dish = s.kind === 'delegate' || !!s.agent
    // 신호가 나가는 점: 격자 탑 = 꼭대기, 접시 = 급전부 끝
    const [lx, ly] = dish ? [3.5, -23] : [0, -28]
    const active = i === activeIndex.value
    const errored = props.state === 'error' && active && s.status !== 'fail'
    let badge: 'warn' | 'fail' | 'check' | null = null
    if (s.status === 'fail' || errored) badge = 'fail'
    else if (s.status === 'warn') badge = 'warn'
    else if (props.state === 'done' && i === n - 1) badge = 'check'
    return {
      key: s.key,
      status: s.status,
      row,
      x,
      y,
      dish,
      active,
      errored,
      badge,
      bx: dish ? 8 : 6,
      by: dish ? -26 : -32,
      ex: x + lx * k,
      ey: y + ly * k,
      transform: `translate(${x} ${y}) scale(${k})`,
    }
  })
})

/** 좌우 대칭 전파 호 (중심 cx,cy, 반지름 r) — 상자 중심이 곧 안테나 끝이라 fill-box 로 그 자리에서 커진다 */
function arcs(cx: number, cy: number, r: number) {
  const d = r * 0.707
  const f = (v: number) => v.toFixed(2)
  return (
    `M${f(cx - d)} ${f(cy - d)}A${r} ${r} 0 0 0 ${f(cx - d)} ${f(cy + d)}` +
    `M${f(cx + d)} ${f(cy - d)}A${r} ${r} 0 0 1 ${f(cx + d)} ${f(cy + d)}`
  )
}

const links = computed(() =>
  towers.value.slice(1).map((b, j) => {
    const a = towers.value[j]
    let cls = 'wait'
    if (props.state === 'done') cls = 'done'
    else if (b.status === 'fail' || b.errored) cls = 'broken'
    else if (b.status === 'running') cls = 'live'
    else if (b.status !== 'pending') cls = 'done'
    const lerp = (t: number) => [a.ex + (b.ex - a.ex) * t, a.ey + (b.ey - a.ey) * t]
    const [p1x, p1y] = lerp(0.38)
    const [p2x, p2y] = lerp(0.62)
    const [mx, my] = lerp(0.5)
    return {
      key: b.key,
      cls,
      d: `M${a.ex} ${a.ey}L${b.ex} ${b.ey}`,
      // 끊긴 교신: 가운데를 비운 두 토막 + ✕
      dBroken: `M${a.ex} ${a.ey}L${p1x} ${p1y}M${p2x} ${p2y}L${b.ex} ${b.ey}`,
      dX: `M${mx - 2} ${my - 2}l4 4m0 -4l-4 4`,
    }
  }),
)

// 진행 중: 활성 탑의 전파 + 이전 탑에서 날아오는 신호 점
const signal = computed(() => {
  if (props.state !== 'running') return null
  const i = activeIndex.value
  if (i < 0) return null
  const t = towers.value[i]
  const src = i > 0 ? towers.value[i - 1] : { ex: 3, ey: t.ey }
  return {
    waves: [arcs(t.ex, t.ey, 5), arcs(t.ex, t.ey, 9)],
    sx: src.ex,
    sy: src.ey,
    style: { '--dx': `${(t.ex - src.ex).toFixed(2)}px`, '--dy': `${(t.ey - src.ey).toFixed(2)}px` },
  }
})

/** 점들을 수평 접선 곡선으로 잇는 능선 */
function ridge(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]
    const [bx, by] = pts[i]
    const h = (bx - ax) / 2
    d += `C${ax + h} ${ay} ${bx - h} ${by} ${bx} ${by}`
  }
  return d
}

// 언덕: 한 줄이면 탑 밑동을 잇는 선 하나, 두 줄이면 뒷산 능선(뒷줄 탑 자리가 봉우리) + 앞 지면
const hills = computed(() => {
  const t = towers.value
  if (!zig.value) {
    const pts: [number, number][] = t.length
      ? [[4, t[0].y], ...t.map((p) => [p.x, p.y] as [number, number]), [136, t[t.length - 1].y]]
      : [[4, SINGLE_Y], [136, SINGLE_Y]]
    const line = ridge(pts)
    return [{ key: 'single', cls: 'hill', line, fill: line + 'V116H4Z' }]
  }
  const back = t.filter((p) => p.row === 'back')
  const pts: [number, number][] = [[4, BACK_Y + 7]]
  back.forEach((p, i) => {
    if (i > 0) pts.push([(back[i - 1].x + p.x) / 2, BACK_Y + 7])
    pts.push([p.x, BACK_Y])
  })
  pts.push([136, BACK_Y + 7])
  const backLine = ridge(pts)
  const frontLine = `M4 ${FRONT_Y}H136`
  return [
    { key: 'back', cls: 'hill back', line: backLine, fill: backLine + 'V118H4Z' },
    { key: 'front', cls: 'hill front', line: frontLine, fill: frontLine + 'V118H4Z' },
  ]
})

// 뒷줄을 먼저 그려 앞줄이 위에 오게
const towersByDepth = computed(() => [
  ...towers.value.filter((t) => t.row === 'back'),
  ...towers.value.filter((t) => t.row !== 'back'),
])

const clip = (s: string, m: number) => (s.length > m ? s.slice(0, m - 1) + '…' : s)
const activeStepData = computed(() => (activeIndex.value >= 0 ? props.steps[activeIndex.value] : undefined))
const doneCount = computed(() => props.steps.filter((s) => s.status !== 'pending' && s.status !== 'running').length)

const headline = computed(() => {
  const s = activeStepData.value
  const name = s ? clip(s.short || s.title || s.key, 10) : ''
  if (props.state === 'done') return '교신 완료'
  if (props.state === 'idle') return '교신 대기'
  if (props.state === 'error') return name || '교신 오류'
  return name || '교신 준비'
})
const subline = computed(() => {
  const n = count.value
  const s = activeStepData.value
  if (props.state === 'done') return `중계탑 ${n}곳 모두 통과`
  if (props.state === 'error') return activeIndex.value >= 0 ? `교신 끊김 · ${activeIndex.value + 1}/${n}번 탑` : '교신 끊김'
  if (props.state === 'idle') return `중계탑 ${n}곳 대기`
  if (s && (s.kind === 'delegate' || s.agent)) return clip(`${s.agent || '다른 Agent'} 기지국과 교신`, 16)
  return `중계 ${Math.max(activeIndex.value + 1, doneCount.value)}/${n}번 탑`
})

const label = computed(() => {
  const st = { idle: '대기', running: '교신 중', done: '완료', error: '오류' }[props.state]
  const s = activeStepData.value
  const cur = s ? `, 현재 ${s.title || s.short || s.key}${s.kind === 'delegate' || s.agent ? ' (다른 Agent)' : ''}` : ''
  return `무전 교신 ${st}, 진행 ${pct.value}%, 중계탑 ${count.value}곳 중 ${doneCount.value}곳 통과${cur}`
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="16" y="123" width="108" height="5" rx="2.5" /></clipPath>
    </defs>

    <!-- 위: 현재 단계와 진행률 -->
    <text x="10" y="16" class="head">{{ headline }}</text>
    <text x="130" y="16" text-anchor="end" class="pct">{{ pct }}%</text>
    <text x="10" y="28" class="sub">{{ subline }}</text>

    <!-- 언덕 -->
    <g v-for="h in hills" :key="h.key" :class="h.cls">
      <path :d="h.fill" class="hill-fill" />
      <path :d="h.line" class="horizon" />
    </g>

    <!-- 탑 사이 교신선 -->
    <g v-for="l in links" :key="'l-' + l.key" :class="['link', l.cls]">
      <template v-if="l.cls === 'broken'">
        <path :d="l.dBroken" />
        <path :d="l.dX" class="cut" />
      </template>
      <path v-else :d="l.d" />
    </g>

    <!-- 중계탑 / 기지국 접시 -->
    <g
      v-for="t in towersByDepth"
      :key="t.key"
      :class="['tower', t.status, t.row, { dish: t.dish, active: t.active, errored: t.errored }]"
      :transform="t.transform"
    >
      <template v-if="t.dish">
        <path d="M-4 0L-1.5 -12.5L1 0M-3 -4H0" class="body" />
        <path d="M-8 -21Q-5 -8 7 -13Z" class="bowl" />
        <path d="M-1.5 -15L3.5 -23" class="body" />
        <circle cx="3.5" cy="-23" r="2" class="tip" />
      </template>
      <template v-else>
        <path d="M0 -26L-5 0M0 -26L5 0M-3.8 -6H3.8M-2.1 -15H2.1M-3.8 -6L2.1 -15M3.8 -6L-2.1 -15M0 -26V-27" class="body" />
        <circle cx="0" cy="-28" r="2.2" class="tip" />
      </template>
      <g v-if="t.badge" :class="['badge', t.badge]" :transform="`translate(${t.bx} ${t.by})`">
        <circle r="4.4" />
        <template v-if="t.badge === 'warn'">
          <path d="M0 -2.4V0.4" />
          <circle cy="2.1" r="0.75" class="dot" />
        </template>
        <path v-else-if="t.badge === 'fail'" d="M-1.8 -1.8l3.6 3.6M1.8 -1.8l-3.6 3.6" />
        <path v-else d="M-2 0.2l1.4 1.5 2.7 -3" />
      </g>
    </g>

    <!-- 활성 탑: 퍼지는 전파 + 날아오는 신호 점 -->
    <g v-if="signal" class="signal">
      <path v-for="(w, i) in signal.waves" :key="'w' + i" :d="w" :class="['wave', 'w' + (i + 1)]" />
      <circle :cx="signal.sx" :cy="signal.sy" r="2.2" class="hop" :style="signal.style" />
    </g>

    <!-- 아래: 진행 막대 -->
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="16" y="123" width="108" height="5" class="bar-bg" />
      <rect x="16" y="123" :width="1.08 * pct" height="5" class="bar" />
    </g>
  </svg>
</template>

<style scoped>
text { font-family: inherit; }
.head { font-size: 10px; font-weight: 600; fill: var(--text); }
.pct { font-size: 10px; font-weight: 600; fill: var(--accent-ink); }
.sub { font-size: 7.5px; fill: var(--text-2); }

.hill-fill { fill: var(--surface-2); }
.horizon { fill: none; stroke: var(--border-strong); stroke-width: 1.2; }
.hill.back .horizon { stroke: var(--border); }
.hill.front .hill-fill { fill: var(--surface-3); }

/* 교신선: 대기 = 옅은 점선, 진행 = 흐르는 점선, 통과 = 실선 강조색, 끊김 = 빨간 토막 + ✕ */
.link path { fill: none; stroke-width: 1.4; stroke-linecap: round; transition: stroke 0.3s ease, opacity 0.3s ease; }
.link.wait path { stroke: var(--border-strong); stroke-dasharray: 2 3; opacity: 0.8; }
.link.live path { stroke: var(--accent); stroke-dasharray: 3 3; }
.running .link.live path { animation: flow 0.9s linear infinite; }
.link.done path { stroke: var(--accent); stroke-width: 1.8; }
.link.broken path { stroke: var(--fail); stroke-width: 1.6; }
.link.broken .cut { stroke-width: 1.4; }

/* 탑 색: --c 하나로 상태를 나타낸다 */
.tower { --c: var(--border-strong); }
.tower.running { --c: var(--accent); }
.tower.ok { --c: var(--ok); }
.tower.warn { --c: var(--warn); }
.tower.fail, .tower.errored { --c: var(--fail); }
.tower.back:not(.active) { opacity: 0.8; } /* 뒷줄은 조금 옅게 (원근) */
.tower.skipped { opacity: 0.45; }
.tower.skipped .body, .tower.skipped .bowl { stroke-dasharray: 2 2; }
.body { fill: none; stroke: var(--c); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.bowl { fill: var(--surface); stroke: var(--c); stroke-width: 1.5; stroke-linejoin: round; }
.dish .bowl { fill: var(--accent-soft); }
.tip { fill: var(--surface); stroke: var(--c); stroke-width: 1.3; }
.tower.running .tip, .tower.ok .tip, .tower.warn .tip, .tower.fail .tip, .tower.errored .tip { fill: var(--c); }

.badge circle { stroke: var(--surface); stroke-width: 1; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.badge .dot { fill: var(--surface); stroke: none; }
.badge.warn > circle:first-child { fill: var(--warn); }
.badge.fail > circle { fill: var(--fail); }
.badge.check > circle { fill: var(--ok); }

.wave { fill: none; stroke: var(--accent); stroke-width: 1.5; stroke-linecap: round; transform-box: fill-box; transform-origin: center; animation: wave 1.6s ease-out infinite both; }
.w2 { animation-delay: 0.8s; }
.hop { fill: var(--accent); stroke: var(--surface); stroke-width: 1; animation: hop 1.6s ease-in-out infinite both; }

.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transition: width 0.4s ease; }
.error .bar { fill: var(--fail); }

@keyframes wave {
  0% { transform: scale(0.5); opacity: 0; }
  25% { opacity: 1; }
  100% { transform: scale(1.2); opacity: 0; }
}
@keyframes hop {
  0% { transform: translate(0, 0); opacity: 0; }
  15% { opacity: 1; }
  80% { opacity: 1; }
  100% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
}
@keyframes flow { to { stroke-dashoffset: -12; } }

@media (prefers-reduced-motion: reduce) {
  .wave, .hop, .running .link.live path { animation: none; }
  .w1 { opacity: 0.9; }
  .w2 { opacity: 0.5; }
  /* 정지 화면: 신호 점은 두 탑 사이 가운데 */
  .hop { transform: translate(calc(var(--dx) * 0.5), calc(var(--dy) * 0.5)); }
  .bar, .link path { transition: none; }
}
</style>
