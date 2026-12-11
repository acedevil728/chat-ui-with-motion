<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 분산 트레이스 폭포 그림. 단계 하나 = 구간(span) 한 줄.
// 왼쪽 좁은 칸은 단계 이름(다른 서비스면 그 이름), 오른쪽은 구간 막대. 막대는 줄이 내려갈수록 오른쪽에서 시작한다.
// 단계 수는 3~10개 — 줄 높이를 개수에 맞춰 나눈다 (적으면 줄이 두꺼워짐).
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const LABEL_X = 3
const LABEL_W = 37
const L = 44 // 막대 영역 왼쪽
const R = 134 // 막대 영역 오른쪽
const TAIL = 26 // 막대 끝 표시(✓ ! ✕)를 둘 자리
const TOP = 15
const BOTTOM = 112
const SPAN = R - TAIL - L
// 장식용 막대 폭 (남은 자리 대비 비율, 정해진 값)
const WIDTHS = [0.92, 0.64, 0.8, 0.56, 0.72, 0.86, 0.6, 0.76, 0.66, 0.82]

function nameOf(s: { short?: string; title?: string; key: string }) {
  return s.short || s.title || s.key
}
// 글자 폭 어림 (한글 1em, 영문 0.58em, 공백 0.32em) 으로 칸에 맞게 자름
function charW(c: string) {
  if (c === ' ') return 0.32
  return /[\x20-\x7e]/.test(c) ? 0.58 : 1
}
// 이름이 칸보다 조금 길면 글자를 6px 까지 줄여 맞춤 (그래도 길면 자름)
function labelFs(text: string, fs: number) {
  const em = [...text].reduce((a, c) => a + charW(c), 0)
  return Math.max(6, Math.min(fs, LABEL_W / em))
}
function fit(text: string, maxW: number, fs: number) {
  const chars = [...text]
  if (chars.reduce((a, c) => a + charW(c), 0) * fs <= maxW) return text
  let w = 0
  let out = ''
  for (const c of chars) {
    if ((w + charW(c) + 1) * fs > maxW) break
    w += charW(c)
    out += c
  }
  return out + '…'
}

const layout = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const rowH = Math.min(26, (BOTTOM - TOP) / n)
  const offset = TOP + ((BOTTOM - TOP) - rowH * n) / 2
  const barH = Math.max(4, Math.min(10, rowH * 0.5))
  const fs = Math.max(6.2, Math.min(7.8, rowH * 0.62))
  const mfs = Math.min(fs, 7.5)
  return { n, rowH, offset, barH, fs, mfs }
})

const rows = computed(() => {
  const { n, rowH, offset, barH, fs } = layout.value
  const out = props.steps.map((s, i) => {
    const a2a = s.kind === 'delegate' || !!s.agent
    const cy = offset + rowH * i + rowH / 2
    // 다른 서비스 구간은 조금 더 안쪽에서 시작 (호출이 건너간 느낌)
    const start = L + (n <= 1 ? 0 : i / (n - 1)) * SPAN * 0.45 + (a2a && i > 0 ? 5 : 0)
    const rem = L + SPAN - start
    const w = Math.max(8, rem * WIDTHS[i % WIDTHS.length])
    const name = a2a ? s.agent?.name || '외부 서비스' : nameOf(s)
    return {
      ...s,
      a2a,
      active: s.key === props.activeStep,
      cy,
      y: cy - barH / 2,
      start,
      w,
      end: start + w,
      text: fit(name, LABEL_W, labelFs(name, fs)),
      fs: labelFs(name, fs),
      link: '',
      linkFrom: null as null | { x: number; y: number },
    }
  })
  // 다른 서비스 구간: 앞 줄 막대에서 내려와 이 줄 막대 시작으로 잇는 연결선
  out.forEach((r, i) => {
    if (!r.a2a || i === 0) return
    const p = out[i - 1]
    const x = p.start - 2
    r.link = `M${x.toFixed(1)} ${p.cy.toFixed(1)}V${r.cy.toFixed(1)}H${(r.start - 1.5).toFixed(1)}`
    r.linkFrom = { x, y: p.cy }
  })
  return out
})

function checkPath(x: number, cy: number, s: number) {
  return `M${x} ${cy}l${s * 0.35} ${s * 0.38}l${s * 0.65} ${-s * 0.76}`
}

const ticks = Array.from({ length: 10 }, (_, k) => ({ x: L + k * 10, major: k % 5 === 0 }))

const current = computed(() => {
  const s =
    props.steps.find((x) => x.key === props.activeStep) ??
    props.steps.find((x) => x.status === 'running') ??
    props.steps.find((x) => x.status === 'fail')
  return s ? nameOf(s) : ''
})
const statusText = computed(() => {
  if (props.state === 'done') return `✓ 완료 · 구간 ${props.steps.length}개`
  if (props.state === 'error') {
    const f = props.steps.find((x) => x.status === 'fail')
    return `✕ 오류 · ${f ? nameOf(f) : current.value}`
  }
  if (props.state === 'running') return `추적 중 · ${current.value}`
  return '대기 중'
})
const statusFit = computed(() => fit(statusText.value, 134, 8))
const label = computed(() => `분산 추적 구간 ${props.steps.length}개, 진행 ${Math.round(props.progress * 100)}%. ${statusText.value.replace(/^[✓✕] /, '')}`)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="3" y="130" width="134" height="3" rx="1.5" /></clipPath>
      <pattern :id="uid + '-slow'" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="4" height="4" class="slow-bg" />
        <line x1="0" y1="0" x2="0" y2="4" class="slow-line" />
      </pattern>
    </defs>

    <!-- 시간 눈금 (숫자 없음) -->
    <line :x1="L" y1="10" :x2="R" y2="10" class="ruler" />
    <line v-for="t in ticks" :key="t.x" :x1="t.x" :y1="t.major ? 6 : 7.8" :x2="t.x" y2="10" class="ruler" />

    <g v-for="r in rows" :key="r.key" :class="['row', r.status, { active: r.active, a2a: r.a2a }]">
      <rect v-if="r.active" x="1" :y="r.cy - layout.rowH / 2 + 0.5" width="138" :height="layout.rowH - 1" rx="2" class="band" />
      <text :x="LABEL_X" :y="r.cy" :style="{ fontSize: r.fs + 'px' }" class="name">{{ r.text }}</text>
      <template v-if="r.linkFrom">
        <path :d="r.link" class="link" />
        <circle :cx="r.linkFrom.x" :cy="r.linkFrom.y" r="1.3" class="link-dot" />
        <path :d="`M${r.start - 3.5} ${r.cy - 1.6}l2 1.6l-2 1.6`" class="link-head" />
      </template>

      <!-- 대기: 흐린 윤곽 -->
      <rect v-if="r.status === 'pending'" :x="r.start" :y="r.y" :width="r.w" :height="layout.barH" rx="1.5" class="ghost" />

      <!-- 건너뜀: 가는 점선 -->
      <line v-else-if="r.status === 'skipped'" :x1="r.start" :y1="r.cy" :x2="r.end" :y2="r.cy" class="skip" />

      <!-- 진행 중: 막대가 시작점에서 자라고 앞 끝이 깜박임 -->
      <g v-else-if="r.status === 'running'">
        <rect :x="r.start" :y="r.y" :width="r.w" :height="layout.barH" rx="1.5" class="track" />
        <rect :x="r.start" :y="r.y" :width="r.w" :height="layout.barH" rx="1.5" class="fill grow" />
        <g class="edge-move" :style="{ '--w': r.w + 'px' }">
          <rect :x="r.end - 1.5" :y="r.y - 1.5" width="2.4" :height="layout.barH + 3" rx="1" class="edge" />
        </g>
      </g>

      <!-- 완료: 꽉 찬 막대 + ✓ -->
      <g v-else-if="r.status === 'ok'">
        <rect :x="r.start" :y="r.y" :width="r.w" :height="layout.barH" rx="1.5" class="fill" />
        <path :d="checkPath(r.end + 3, r.cy, Math.min(layout.barH + 1, 7))" class="check" />
      </g>

      <!-- 느림: 줄무늬 꼬리 + ! 느림 -->
      <g v-else-if="r.status === 'warn'">
        <rect :x="r.start" :y="r.y" :width="r.w * 0.62" :height="layout.barH" rx="1.5" class="fill" />
        <rect :x="r.start + r.w * 0.62" :y="r.y" :width="r.w * 0.38" :height="layout.barH" :fill="'url(#' + uid + '-slow)'" class="tail" />
        <text :x="r.end + 3" :y="r.cy" :style="{ fontSize: layout.mfs + 'px' }" class="mark">! 느림</text>
      </g>

      <!-- 실패: 빨간 오류 구간 + ✕ -->
      <g v-else-if="r.status === 'fail'">
        <rect :x="r.start" :y="r.y" :width="r.w" :height="layout.barH" rx="1.5" class="fill" />
        <text :x="r.end + 3" :y="r.cy" :style="{ fontSize: layout.mfs + 'px' }" class="mark">✕ 오류</text>
      </g>
    </g>

    <!-- 상태 한 줄 + 진행 막대 -->
    <text x="3" y="123" class="status">{{ statusFit }}</text>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="3" y="130" width="134" height="3" class="bar-bg" />
      <rect x="3" y="130" width="134" height="3" class="bar" :style="{ transform: `scaleX(${progress})` }" />
    </g>
  </svg>
</template>

<style scoped>
.ruler { stroke: var(--border); stroke-width: 1; }
.band { fill: var(--accent-soft); }
.name { fill: var(--text-2); dominant-baseline: central; }
.row.active .name { fill: var(--accent-ink); font-weight: 600; }
.row.pending .name { fill: var(--text-3); }
.row.skipped .name { fill: var(--text-3); opacity: 0.7; }
.row.a2a .name { fill: var(--info); font-weight: 600; }
.link { fill: none; stroke: var(--info); stroke-width: 1; stroke-dasharray: 1.6 1.4; }
.link-dot { fill: var(--info); }
.link-head { fill: none; stroke: var(--info); stroke-width: 1; stroke-linecap: round; stroke-linejoin: round; }

.ghost { fill: none; stroke: var(--border-strong); stroke-width: 1; opacity: 0.75; }
.a2a .ghost { stroke: var(--info); opacity: 0.5; }
.skip { stroke: var(--text-3); stroke-width: 1.2; stroke-dasharray: 2.5 2; opacity: 0.55; }

.fill { fill: var(--accent); }
.a2a .fill { fill: var(--info); }
.ok .fill { fill: var(--ok); }
.a2a.ok .fill { fill: var(--info); }
.warn .fill { fill: var(--warn); }
.fail .fill { fill: var(--fail); }
.tail { stroke: var(--warn); stroke-width: 0.8; }
.slow-bg { fill: var(--surface); }
.slow-line { stroke: var(--warn); stroke-width: 2; }

.track { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 0.6; stroke-opacity: 0.5; }
.a2a .track { stroke: var(--info); }
.grow { transform-box: fill-box; transform-origin: left center; transform: scaleX(0.6); animation: grow 2.4s ease-out infinite; }
.edge-move { transform: translateX(calc(var(--w) * -0.4)); animation: edge-move 2.4s ease-out infinite; }
.edge { fill: var(--accent-ink); animation: pulse 1.2s ease-in-out infinite; }
.a2a .edge { fill: var(--info); }

.check { fill: none; stroke: var(--ok); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.mark { dominant-baseline: central; font-weight: 700; }
.warn .mark { fill: var(--warn); }
.fail .mark { fill: var(--fail); }

.status { fill: var(--text-2); font-size: 8px; }
.running .status { fill: var(--accent-ink); }
.done .status { fill: var(--ok); font-weight: 600; }
.error .status { fill: var(--fail); font-weight: 600; }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes grow { 0% { transform: scaleX(0.06); } 80%, 100% { transform: scaleX(1); } }
@keyframes edge-move { 0% { transform: translateX(calc(var(--w) * -0.94)); } 80%, 100% { transform: translateX(0); } }
@keyframes pulse { 50% { opacity: 0.3; } }
@media (prefers-reduced-motion: reduce) {
  .grow, .edge-move, .edge { animation: none; }
  .bar { transition: none; }
}
</style>
