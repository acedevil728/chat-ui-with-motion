<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 선반 위 화분 = 단계. 단계가 5개를 넘으면 선반 두 줄.
// 대기 = 흙만, 진행 = 싹이 자라고 물방울, 완료 = 꽃 + ✓, 주의 = 봉오리·누런 잎 + !, 실패 = 시든 풀 + ✕, 건너뜀 = 빈 점선 화분
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

type Step = ProgressMapProps['steps'][number]
const clip = (s: string, max: number) => {
  const a = Array.from(s)
  return a.length > max ? a.slice(0, max - 1).join('') + '…' : s
}
const nameOf = (s: Step) => s.short || s.title || s.key

const n = computed(() => props.steps.length)
const rows = computed(() => (n.value > 5 ? 2 : 1))
const perRow = computed(() => Math.max(1, Math.ceil(n.value / rows.value)))
const slot = computed(() => 128 / perRow.value)
const scale = computed(() => Math.min(rows.value === 2 ? 1.22 : 1.6, slot.value / 26))
// 한 줄이면 화분 크기에 맞춰 세로 가운데쯤에 선반을 둔다
const shelves = computed(() => (rows.value === 2 ? [52, 100] : [Math.round(60 + 20 * scale.value)]))

const petals = [0, 72, 144, 216, 288].map((a) => {
  const r = (a - 90) * (Math.PI / 180)
  return { x: 3 * Math.cos(r), y: -28 + 3 * Math.sin(r) }
})
const petalClass = ['pa', 'pb', 'pc']

const nodes = computed(() =>
  props.steps.map((s, i) => {
    const r = rows.value === 2 && i >= perRow.value ? 1 : 0
    const idx = r ? i - perRow.value : i
    const inRow = r ? n.value - perRow.value : Math.min(n.value, perRow.value)
    const x = 6 + slot.value * (idx + 0.5) + ((perRow.value - inRow) * slot.value) / 2
    const a2a = s.kind === 'delegate' || !!s.agent
    const fullTag = s.agent?.name || '이웃 정원'
    return {
      ...s,
      num: i + 1,
      a2a,
      fullTag,
      tag: clip(fullTag, 5),
      petal: petalClass[i % 3],
      active: s.key === props.activeStep,
      transform: `translate(${x.toFixed(2)} ${shelves.value[r]}) scale(${scale.value.toFixed(3)})`,
    }
  }),
)

const activeS = computed(() => props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running'))
const status = computed(() => {
  if (props.state === 'done') {
    const blooms = props.steps.filter((s) => s.status === 'ok').length
    return { cls: 'done', text: `만개 · ${blooms}송이` }
  }
  if (props.state === 'error') {
    const f = props.steps.find((s) => s.status === 'fail') ?? activeS.value
    return { cls: 'error', text: f ? `시듦 · ${clip(nameOf(f), 10)}` : '시듦' }
  }
  if (props.state === 'running') {
    const a = activeS.value
    return { cls: 'running', text: a ? `가꾸는 중 · ${clip(nameOf(a), 9)}` : '가꾸는 중' }
  }
  return { cls: 'idle', text: '씨앗 준비' }
})
const label = computed(() => `진행 ${Math.round(props.progress * 100)}%, ${props.steps.length}단계 화분, ${status.value.text}`)
const pct = computed(() => Math.min(1, Math.max(0, props.progress)))
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="6" y="124" width="128" height="4" rx="2" /></clipPath>
    </defs>

    <!-- 선반 (한 줄일 때는 빈 하늘에 해) -->
    <g v-if="rows === 1" class="sun">
      <circle cx="122" cy="16" r="5.5" />
      <path d="M122 6.5 v-2.5 M122 25.5 v2.5 M112.5 16 h-2.5 M131.5 16 h2.5 M115.3 9.3 l-1.8 -1.8 M128.7 9.3 l1.8 -1.8 M115.3 22.7 l-1.8 1.8 M128.7 22.7 l1.8 1.8" />
    </g>
    <g v-for="y in shelves" :key="y">
      <rect x="3" :y="y" width="134" height="3.5" rx="1" class="shelf" />
      <path :d="`M12 ${y + 3.5} v3 M128 ${y + 3.5} v3`" class="bracket" />
    </g>

    <!-- 화분 = 단계 -->
    <g v-for="s in nodes" :key="s.key" :transform="s.transform" :class="['pot-g', s.status, { active: s.active, a2a: s.a2a }]">
      <title>{{ s.num }}. {{ nameOf(s) }}{{ s.a2a ? ` (${s.fullTag})` : '' }}</title>
      <rect v-if="s.active || s.status === 'running'" x="-10" y="1" width="20" height="1.8" rx="0.9" class="glow" />

      <!-- 건너뜀: 빈 점선 화분 -->
      <template v-if="s.status === 'skipped'">
        <path d="M-9 -12 L9 -12 L6.5 0 L-6.5 0 Z" class="pot-dash" />
        <rect x="-10.5" y="-14.5" width="21" height="3" rx="1" class="pot-dash" />
      </template>
      <template v-else>
        <!-- 식물 (흙 위, 뿌리 y=-15) -->
        <g v-if="s.status === 'running'">
          <g class="sprout">
            <path d="M0 -15 V-26" class="stem" />
            <path d="M0 -19 q-6 -1 -6.5 -5 q5 0 6.5 5" class="leaf" />
            <path d="M0 -22.5 q6 -1 6.5 -5 q-5 0 -6.5 5" class="leaf" />
          </g>
          <ellipse cx="-4" cy="-37" rx="1.1" ry="1.5" class="drop d1" />
          <ellipse cx="1" cy="-38" rx="1.1" ry="1.5" class="drop d2" />
          <ellipse cx="4.5" cy="-36" rx="1.1" ry="1.5" class="drop d3" />
        </g>
        <g v-else-if="s.status === 'ok'">
          <path d="M0 -15 V-27" class="stem" />
          <path d="M0 -18.5 q-6 -1 -6.5 -5 q5 0 6.5 5" class="leaf" />
          <path d="M0 -21.5 q6 -1 6.5 -5 q-5 0 -6.5 5" class="leaf" />
          <circle v-for="(p, k) in petals" :key="k" :cx="p.x" :cy="p.y" r="2.8" :class="['petal', s.petal]" />
          <circle cx="0" cy="-28" r="1.9" class="center" />
          <circle cx="10" cy="-31" r="4.2" class="badge ok" />
          <path d="M8 -31 l1.5 1.5 l2.6 -2.9" class="badge-mark" />
        </g>
        <g v-else-if="s.status === 'warn'">
          <path d="M0 -15 V-25" class="stem" />
          <path d="M0 -18.5 q-6 -1 -6.5 -5 q5 0 6.5 5" class="leaf" />
          <path d="M0 -21 q6 0 7 -3.5 q-5 -1 -7 3.5" class="leaf sick" />
          <ellipse cx="0" cy="-28" rx="2.3" ry="3.4" :class="['petal', s.petal]" />
          <path d="M0 -25 q-2.6 -0.6 -3 -3 M0 -25 q2.6 -0.6 3 -3" class="sepal" />
          <circle cx="10" cy="-31" r="4.2" class="badge warn" />
          <path d="M10 -33.3 V-30.8" class="badge-mark" />
          <circle cx="10" cy="-28.9" r="0.65" class="badge-dot" />
        </g>
        <g v-else-if="s.status === 'fail'">
          <path d="M0 -15 C0 -24 4 -27 8 -23.5" class="stem wilt" />
          <path d="M0 -19 q-5 0.5 -6.5 4.5 q4.5 -0.8 6.5 -4.5" class="leaf wilt-leaf" />
          <ellipse cx="8.2" cy="-21" rx="1.8" ry="2.6" class="leaf wilt-leaf" />
          <ellipse cx="-5" cy="-15.6" rx="1.6" ry="0.8" class="leaf wilt-leaf" />
          <circle cx="10" cy="-31" r="4.2" class="badge fail" />
          <path d="M8.4 -32.6 l3.2 3.2 m0 -3.2 l-3.2 3.2" class="badge-mark" />
        </g>

        <!-- 화분 -->
        <ellipse cx="0" cy="-14.5" rx="8.5" ry="1.9" class="soil" />
        <path d="M-9 -12 L9 -12 L6.5 0 L-6.5 0 Z" class="pot" />
        <rect x="-10.5" y="-14.5" width="21" height="3" rx="1" class="rim" />
      </template>

      <!-- 이웃 정원(A2A) 꼬리표, 아니면 번호 -->
      <g v-if="s.a2a">
        <rect x="-12.5" y="-10.2" width="25" height="8" rx="1.6" class="tag" />
        <text x="0" y="-4.3" class="tag-text">{{ s.tag }}</text>
      </g>
      <text v-else-if="s.status !== 'skipped'" x="0" y="-4" class="num">{{ s.num }}</text>
    </g>

    <!-- 상태 한 줄 + 진행 막대 -->
    <g :class="['status', status.cls]">
      <path v-if="status.cls === 'done'" d="M6.5 114.5 l2.5 2.5 l4.5 -5" class="st-icon" />
      <path v-else-if="status.cls === 'error'" d="M7 111.5 l5 5 m0 -5 l-5 5" class="st-icon" />
      <path v-else-if="status.cls === 'running'" d="M9.5 110 q3.2 4 3.2 5.6 a3.2 3.2 0 0 1 -6.4 0 q0 -1.6 3.2 -5.6 z" class="st-drop" />
      <circle v-else cx="9.5" cy="114.5" r="2.4" class="st-seed" />
      <text x="17" y="117.5" class="st-text">{{ status.text }}</text>
    </g>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="6" y="124" width="128" height="4" class="bar-bg" />
      <rect x="6" y="124" width="128" height="4" class="bar" :style="{ transform: `scaleX(${pct})` }" />
    </g>
  </svg>
</template>

<style scoped>
.sun { fill: var(--gd-sun); stroke: var(--gd-sun); stroke-width: 1.4; stroke-linecap: round; opacity: 0.75; }
.sun circle { stroke: none; }
.shelf { fill: var(--gd-shelf); }
.bracket { stroke: var(--gd-shelf); stroke-width: 2; stroke-linecap: round; }

.pot { fill: var(--gd-pot); }
.rim { fill: var(--gd-pot-rim); }
.soil { fill: var(--gd-soil); }
.num { fill: var(--gd-pot-ink); font-size: 5.5px; font-weight: 700; text-anchor: middle; }
.pending .pot, .pending .rim { opacity: 0.75; }
.pot-dash { fill: none; stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 2 1.6; }
.skipped { opacity: 0.5; }

.stem { fill: none; stroke: var(--gd-stem); stroke-width: 1.3; stroke-linecap: round; }
.stem.wilt { stroke: var(--gd-wilt); }
.leaf { fill: var(--gd-leaf); }
.leaf.sick { fill: var(--gd-leaf-sick); }
.wilt-leaf { fill: var(--gd-wilt); }
.petal.pa { fill: var(--gd-petal-a); }
.petal.pb { fill: var(--gd-petal-b); }
.petal.pc { fill: var(--gd-petal-c); }
.center { fill: var(--gd-center); }
.sepal { fill: none; stroke: var(--gd-stem); stroke-width: 1; stroke-linecap: round; }

.badge.ok { fill: var(--ok); }
.badge.warn { fill: var(--warn); }
.badge.fail { fill: var(--fail); }
.badge-mark { fill: none; stroke: var(--surface); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.badge-dot { fill: var(--surface); }

.glow { fill: var(--accent); }
.sprout { transform-box: fill-box; transform-origin: 50% 100%; animation: grow 2.4s ease-in-out infinite alternate; }
.drop { fill: var(--accent); opacity: 0; animation: fall 1.2s ease-in infinite; }
.d2 { animation-delay: 0.4s; }
.d3 { animation-delay: 0.8s; }

.tag { fill: var(--info); }
.tag-text { fill: var(--surface); font-size: 5.5px; font-weight: 700; text-anchor: middle; }

.st-text { font-size: 8px; font-weight: 600; fill: var(--text-2); }
.running .st-text { fill: var(--accent-ink); }
.done .st-text { fill: var(--ok); }
.error .st-text { fill: var(--fail); }
.st-icon { fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.done .st-icon { stroke: var(--ok); }
.error .st-icon { stroke: var(--fail); }
.st-drop { fill: var(--accent); }
.st-seed { fill: var(--text-3); }

.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.map.done .bar { fill: var(--ok); }
.map.error .bar { fill: var(--fail); }

@keyframes grow { from { transform: scaleY(0.3); } to { transform: scaleY(1); } }
@keyframes fall {
  0% { transform: translateY(0); opacity: 0; }
  25% { opacity: 1; }
  100% { transform: translateY(9px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .sprout { animation: none; }
  .drop { animation: none; opacity: 1; }
  .d2 { transform: translateY(3px); }
  .d3 { transform: translateY(6px); }
  .bar { transition: none; }
}
</style>
