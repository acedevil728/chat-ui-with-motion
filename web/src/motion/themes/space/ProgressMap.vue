<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 = 행성(다른 Agent 는 정거장). 탐사선이 지금 단계의 행성으로 날아가 궤도를 돈다.
// 단계 수는 3~10개로 다르다 — 위·아래 두 줄로 번갈아 놓고, 개수에 따라 행성 크기·글자 크기를 줄인다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const SIZES = [1, 0.72, 0.88, 0.62, 0.95, 0.7, 0.82, 0.66, 0.9, 0.76] // 행성마다 다른 크기
const STARS = [
  [10, 10], [27, 52], [44, 12], [58, 92], [64, 58], [84, 20], [98, 96], [104, 50],
  [120, 12], [131, 40], [134, 88], [16, 96], [38, 78], [76, 6], [112, 76], [90, 42],
  [8, 64], [126, 62],
]
const TWINKLE = new Set([2, 9, 13])
const ROW_UP = 38
const ROW_DOWN = 74

function textW(s: string, fs: number) {
  let w = 0
  for (const ch of s) w += ch === ' ' ? fs * 0.35 : ch.charCodeAt(0) > 0x2e80 ? fs : fs * 0.6
  return w
}
function fit(s: string, fs: number, max: number) {
  if (textW(s, fs) <= max) return s
  let out = ''
  for (const ch of s) {
    if (textW(out + ch + '…', fs) > max) break
    out += ch
  }
  return out + '…'
}
const shortOf = (s: { short?: string; title?: string; key: string }) => s.short || s.title || s.key

const count = computed(() => props.steps.length)
const base = computed(() => (count.value <= 3 ? 10 : count.value <= 5 ? 8.5 : count.value <= 7 ? 7 : 5.5))
const fs = computed(() => (count.value >= 8 ? 5.5 : 6.5))

const nodes = computed(() => {
  const n = count.value
  const b = base.value
  const margin = b + 11
  const span = 140 - margin * 2
  const dx = n <= 1 ? 140 : span / (n - 1)
  const maxLabel = Math.min(dx * 2 - 1, 46)
  return props.steps.map((s, i) => {
    const x = n <= 1 ? 70 : margin + i * dx
    const up = n <= 1 || i % 2 === 0
    const y = n <= 1 ? 56 : up ? ROW_UP : ROW_DOWN
    const a2a = s.kind === 'delegate' || !!s.agent
    const r = b * SIZES[i % SIZES.length]
    const k = b / 8 // 정거장 그림 배율
    const ext = a2a ? k * 5 : r // 위아래로 차지하는 반지름
    const orbitR = ext + 5
    let label = ''
    let tone = ''
    if (s.status === 'fail') { label = '교신 두절'; tone = 'fail' }
    else if (s.status === 'skipped') { label = '근접 통과'; tone = 'skip' }
    else if (a2a) { label = fit(s.agent?.name || '정거장', fs.value, maxLabel); tone = 'info' }
    const lh = fs.value + 3
    const ly = up ? y - orbitR - 4 - lh / 2 : y + orbitR + 4 + lh / 2
    const lw = textW(label, fs.value) + 5
    const fly = up
      ? `M${x - orbitR} ${y} A${orbitR} ${orbitR} 0 0 1 ${x + orbitR} ${y}`
      : `M${x - orbitR} ${y} A${orbitR} ${orbitR} 0 0 0 ${x + orbitR} ${y}`
    return {
      key: s.key, status: s.status, x, y, up, r, k, ext, orbitR, a2a, label, tone, ly, lw, lh, fly,
      color: `c${(i % 5) + 1}`, ringed: !a2a && i % 4 === 2,
      badge: { x: x + ext * 0.78, y: y - ext * 0.78, r: n >= 8 ? 3.2 : 4 },
    }
  })
})

// 탐사선 위치: 지금 단계 → 없으면 마지막으로 들른 행성 → 첫 행성
const target = computed(() => {
  const list = nodes.value
  if (!list.length) return -1
  let i = list.findIndex((s) => s.key === props.activeStep)
  if (i < 0) i = list.findIndex((s) => s.status === 'running')
  if (i < 0) {
    for (let j = list.length - 1; j >= 0; j--) if (list[j].status !== 'pending' && list[j].status !== 'skipped') { i = j; break }
  }
  return i < 0 ? 0 : i
})
const probe = computed(() => {
  const t = nodes.value[target.value]
  if (!t) return null
  return { x: t.x, y: t.y, orbitR: t.orbitR, orbiting: t.status === 'running' && props.state !== 'error', scale: count.value >= 8 ? 0.8 : 1 }
})

const segments = computed(() =>
  nodes.value.slice(1).map((b, i) => {
    const a = nodes.value[i]
    const h = (b.x - a.x) / 2
    return { d: `M${a.x} ${a.y} C${a.x + h} ${a.y} ${b.x - h} ${b.y} ${b.x} ${b.y}`, flown: i + 1 <= target.value && props.state !== 'idle' }
  }),
)

const visited = computed(() => props.steps.filter((s) => s.status !== 'skipped').length)
const statusText = computed(() => {
  const active = props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running')
  if (props.state === 'done') return `임무 완료 · 행성 ${visited.value}개`
  if (props.state === 'error') {
    const failed = props.steps.find((s) => s.status === 'fail') ?? active
    return failed ? `교신 두절 · ${fit(shortOf(failed), 8, 72)}` : '교신 두절'
  }
  if (props.state === 'running') return active ? `탐사 중 · ${fit(shortOf(active), 8, 84)}` : '탐사 중'
  return `발사 대기 · 행성 ${props.steps.length}개`
})
const okCount = computed(() => props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length)
const label = computed(
  () => `우주 탐사 진행 ${Math.round(props.progress * 100)}%, ${props.steps.length}단계 중 ${okCount.value}개 완료. ${statusText.value}` +
    (nodes.value.some((s) => s.a2a) ? '. 정거장은 다른 기관 정거장(다른 Agent)' : ''),
)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="6" y="129" width="128" height="4" rx="2" /></clipPath>
    </defs>

    <!-- 우주 패널 + 정지한 별 -->
    <rect x="2" y="2" width="136" height="104" rx="10" class="panel" />
    <circle v-for="(p, i) in STARS" :key="'s' + i" :cx="p[0]" :cy="p[1]" :r="i % 4 === 0 ? 0.9 : 0.6"
      :class="['star', { tw: TWINKLE.has(i) }]" :style="{ animationDelay: `${i * 0.9}s` }" />

    <!-- 궤적: 지나온 구간은 실선 -->
    <path v-for="(g, i) in segments" :key="'g' + i" :d="g.d" :class="['traj', { flown: g.flown }]" />

    <g v-for="s in nodes" :key="s.key" :class="['body', s.status, s.color, { a2a: s.a2a }]">
      <!-- 근접 통과: 점선 비행 호 -->
      <path v-if="s.status === 'skipped'" :d="s.fly" class="flyby" />
      <!-- 지금 단계: 궤도선 + 강조 고리 -->
      <circle v-if="s.status === 'running'" :cx="s.x" :cy="s.y" :r="s.orbitR" class="orbit-line" />
      <template v-if="s.status === 'running'">
        <circle :cx="s.x" :cy="s.y" :r="s.ext + 2.4" class="halo" />
        <circle :cx="s.x" :cy="s.y" :r="s.ext + 2.4" class="halo-in" />
      </template>

      <!-- 다른 기관 정거장 (A2A) -->
      <g v-if="s.a2a" :transform="`translate(${s.x} ${s.y}) scale(${s.k})`" class="station">
        <line x1="-10" y1="0" x2="10" y2="0" class="truss" vector-effect="non-scaling-stroke" />
        <rect x="-11" y="-4" width="5" height="8" rx="0.6" class="wing" vector-effect="non-scaling-stroke" />
        <rect x="6" y="-4" width="5" height="8" rx="0.6" class="wing" vector-effect="non-scaling-stroke" />
        <rect x="-3.4" y="-3.4" width="6.8" height="6.8" rx="1.6" class="core" vector-effect="non-scaling-stroke" />
        <line x1="0" y1="-3.4" x2="0" y2="-5.4" class="truss" vector-effect="non-scaling-stroke" />
      </g>
      <!-- 행성 -->
      <g v-else :transform="s.ringed ? `rotate(-15 ${s.x} ${s.y})` : undefined">
        <path v-if="s.ringed" :d="`M${s.x - s.r * 1.6} ${s.y} A${s.r * 1.6} ${s.r * 0.45} 0 0 1 ${s.x + s.r * 1.6} ${s.y}`" class="pring" />
        <circle :cx="s.x" :cy="s.y" :r="s.r" class="planet" />
        <path v-if="s.ringed" :d="`M${s.x - s.r * 1.6} ${s.y} A${s.r * 1.6} ${s.r * 0.45} 0 0 0 ${s.x + s.r * 1.6} ${s.y}`" class="pring" />
      </g>

      <!-- 상태 표지 -->
      <g v-if="s.status === 'ok' || s.status === 'warn' || s.status === 'fail'" class="badge">
        <circle :cx="s.badge.x" :cy="s.badge.y" :r="s.badge.r" />
        <path v-if="s.status === 'ok'" :d="`M${s.badge.x - s.badge.r * 0.5} ${s.badge.y + 0.1}l${s.badge.r * 0.35} ${s.badge.r * 0.38} ${s.badge.r * 0.62} -${s.badge.r * 0.8}`" class="glyph" />
        <template v-else-if="s.status === 'warn'">
          <line :x1="s.badge.x" :y1="s.badge.y - s.badge.r * 0.55" :x2="s.badge.x" :y2="s.badge.y + s.badge.r * 0.12" class="glyph" />
          <circle :cx="s.badge.x" :cy="s.badge.y + s.badge.r * 0.5" :r="s.badge.r * 0.13" class="dot" />
        </template>
        <path v-else :d="`M${s.badge.x - s.badge.r * 0.42} ${s.badge.y - s.badge.r * 0.42}l${s.badge.r * 0.84} ${s.badge.r * 0.84}m0 -${s.badge.r * 0.84}l-${s.badge.r * 0.84} ${s.badge.r * 0.84}`" class="glyph" />
      </g>

      <!-- 이름표: 교신 두절 / 근접 통과 / 정거장 이름 -->
      <g v-if="s.label" :class="['tag', s.tone]">
        <rect v-if="s.tone !== 'skip'" :x="s.x - s.lw / 2" :y="s.ly - s.lh / 2" :width="s.lw" :height="s.lh" :rx="s.lh / 2" />
        <text :x="s.x" :y="s.ly" :font-size="fs" text-anchor="middle" dominant-baseline="central">{{ s.label }}</text>
      </g>
    </g>

    <!-- 탐사선: 지금 행성으로 날아가 궤도를 돈다 -->
    <g v-if="probe" class="probe" :style="{ transform: `translate(${probe.x}px, ${probe.y}px)` }">
      <g :class="['spin', { orbiting: probe.orbiting }]">
        <g :transform="`translate(${probe.orbitR} 0) scale(${probe.scale})`">
          <line x1="0" y1="-4.6" x2="0" y2="4.6" class="strut" />
          <rect x="-1.3" y="-5.6" width="2.6" height="3.2" rx="0.4" class="solar" />
          <rect x="-1.3" y="2.4" width="2.6" height="3.2" rx="0.4" class="solar" />
          <circle cx="0" cy="0" r="2" class="hull" />
          <path d="M2 -1.3 Q3.6 0 2 1.3" class="dish" />
        </g>
      </g>
    </g>

    <!-- 상태 줄 + 진행 막대 -->
    <g class="status">
      <path v-if="state === 'done'" d="M5 119.5l2.4 2.4 4.4-5" class="icon ok" />
      <path v-else-if="state === 'error'" d="M5.4 116.6l5 5m0 -5l-5 5" class="icon fail" />
      <circle v-else cx="8" cy="119" r="2.6" class="icon dotc" />
      <text x="15" y="119.2" font-size="8" dominant-baseline="central">{{ statusText }}</text>
    </g>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="6" y="129" width="128" height="4" class="bar-bg" />
      <rect x="6" y="129" width="128" height="4" class="bar" :style="{ transform: `scaleX(${Math.min(Math.max(progress, 0), 1)})` }" />
    </g>
  </svg>
</template>

<style scoped>
.panel { fill: var(--sp-bg); stroke: var(--sp-edge); stroke-width: 1; transition: stroke 0.3s; }
.done .panel { stroke: var(--ok); stroke-width: 1.6; }
.error .panel { stroke: var(--fail); stroke-width: 1.6; }
.star { fill: var(--sp-star); opacity: 0.7; }
.star.tw { animation: twinkle 5s ease-in-out infinite; }

.traj { fill: none; stroke: var(--sp-dim); stroke-width: 0.9; stroke-dasharray: 1.6 2.4; opacity: 0.8; }
.traj.flown { stroke: var(--sp-ink); stroke-dasharray: none; opacity: 0.55; }

/* 행성 색 (테마 고유) */
.c1 { --pl: var(--sp-planet-1); }
.c2 { --pl: var(--sp-planet-2); }
.c3 { --pl: var(--sp-planet-3); }
.c4 { --pl: var(--sp-planet-4); }
.c5 { --pl: var(--sp-planet-5); }
.planet { fill: var(--pl); stroke: none; }
.pring { fill: none; stroke: var(--sp-ring); stroke-width: 1.1; }
/* pending: 윤곽만 */
.pending .planet { fill: var(--sp-bg); stroke: var(--sp-dim); stroke-width: 1.1; }
.pending .pring { stroke: var(--sp-dim); }
/* skipped: 점선 + 흐리게 */
.skipped .planet { fill: var(--sp-bg); stroke: var(--sp-ink); stroke-width: 1; stroke-dasharray: 1.6 1.6; }
.skipped .planet, .skipped .pring, .skipped .station { opacity: 0.55; }
.skipped .pring { stroke: var(--sp-dim); stroke-dasharray: 1.6 1.6; }
.flyby { fill: none; stroke: var(--sp-ink); stroke-width: 0.9; stroke-dasharray: 2 2; opacity: 0.6; }
/* warn / fail: 상태 색 테두리 */
.warn .planet { stroke: var(--warn); stroke-width: 1.3; }
.fail .planet { stroke: var(--fail); stroke-width: 1.3; fill-opacity: 0.5; }
/* running: 강조 고리 (밝은 바탕 + 진한 선 → 라이트·다크 모두 보임) */
.halo { fill: none; stroke: var(--accent-soft); stroke-width: 2.6; }
.halo-in { fill: none; stroke: var(--accent); stroke-width: 1.2; }
.orbit-line { fill: none; stroke: var(--sp-dim); stroke-width: 0.7; stroke-dasharray: 1.2 2; }

/* 정거장 (A2A) */
.station .wing, .station .core { fill: var(--info); stroke: var(--sp-ink); stroke-width: 0.7; }
.station .truss { stroke: var(--sp-ink); stroke-width: 1; }
.pending .station .wing, .pending .station .core, .skipped .station .wing, .skipped .station .core { fill: var(--sp-bg); stroke: var(--sp-ink); }
.pending .station { opacity: 0.7; }
.fail .station { opacity: 0.6; }

.badge circle { stroke: var(--sp-bg); stroke-width: 0.8; }
.ok .badge circle { fill: var(--ok); }
.warn .badge circle { fill: var(--warn); }
.fail .badge circle { fill: var(--fail); }
.badge .glyph { fill: none; stroke: var(--surface); stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }
.badge .dot { fill: var(--surface); stroke: none; }

.tag text { font-weight: 600; }
.tag.fail rect { fill: var(--fail); }
.tag.info rect { fill: var(--info); }
.tag.fail text, .tag.info text { fill: var(--surface); }
.tag.skip text { fill: var(--sp-ink); opacity: 0.7; font-weight: 500; }

/* 탐사선 */
.probe { transition: transform 0.9s ease-in-out; }
.spin { transform: rotate(160deg); }
.spin.orbiting { animation: orbit 4.5s linear infinite; }
.hull { fill: var(--sp-probe); stroke: var(--sp-bg); stroke-width: 0.5; }
.solar { fill: var(--sp-panel); stroke: var(--sp-probe); stroke-width: 0.4; }
.strut { stroke: var(--sp-probe); stroke-width: 0.6; }
.dish { fill: none; stroke: var(--sp-probe); stroke-width: 0.7; }

.status text { fill: var(--text-2); font-weight: 600; }
.done .status text { fill: var(--ok); }
.error .status text { fill: var(--fail); }
.icon { fill: none; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.icon.ok { stroke: var(--ok); }
.icon.fail { stroke: var(--fail); }
.icon.dotc { fill: var(--accent); stroke: var(--accent-soft); stroke-width: 1; }
.idle .icon.dotc { fill: var(--text-3); stroke: none; }

.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes orbit { from { transform: rotate(160deg); } to { transform: rotate(520deg); } }
@keyframes twinkle { 50% { opacity: 0.2; } }
/* 모션 줄이기: 탐사선은 행성 왼쪽에 멈추고, 별·이동·막대 전환도 멈춤 */
@media (prefers-reduced-motion: reduce) {
  .spin.orbiting, .star.tw { animation: none; }
  .probe, .bar { transition: none; }
}
</style>
