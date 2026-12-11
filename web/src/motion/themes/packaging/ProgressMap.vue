<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 리드 프레임 위 패키지 자리 하나 = 단계 하나. 단계가 6개 이상이면 2줄.
// 대기: 빈 패드 · 진행: 다이가 내려앉고 와이어가 그려짐 · 정상/경고/실패: 몰딩된 패키지 + ✓ / ! / ✕ · 건너뜀: 점선 자리
// A2A(kind 'delegate' 또는 agent 있음): 빗금 + --info 점선 테두리의 '외주(OSAT)' 자리, 아래에 agent.name
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

type Step = ProgressMapProps['steps'][number]

const X0 = 6
const W = 128
const LABEL_FS = 6.5
const STATUS_FS = 8

const isWide = (ch: string) => (ch.codePointAt(0) ?? 0) >= 0x2100
function textWidth(t: string, fs: number) {
  let w = 0
  for (const ch of t) w += isWide(ch) ? fs : fs * 0.6
  return w
}
function fit(t: string, maxPx: number, fs: number): string {
  if (textWidth(t, fs) <= maxPx) return t
  let out = ''
  let w = fs * 0.9 // 말줄임표 자리
  for (const ch of t) {
    const cw = isWide(ch) ? fs : fs * 0.6
    if (w + cw > maxPx) break
    w += cw
    out += ch
  }
  return out.trimEnd() + '…'
}

const isA2A = (s: Step) => s.kind === 'delegate' || !!s.agent
const shortOf = (s: Step, i: number) => s.short || s.title || `${i + 1}단계`
const STATUS_KO: Record<string, string> = {
  pending: '대기', running: '조립 중', ok: '정상', warn: '경고', fail: '실패', skipped: '건너뜀',
}

const layout = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const rows = n > 5 ? 2 : 1
  const cols = Math.ceil(n / rows)
  const cw = W / cols
  const hw = Math.min(cw - 10, rows === 1 ? 32 : 18) / 2
  const hh = rows === 1 ? Math.min(16, Math.max(hw, 11)) : 9
  const cys = rows === 1 ? [50] : [26, 70]
  return { cols, cw, hw, hh, cys }
})

const sites = computed(() => {
  const { cols, cw, hw, hh, cys } = layout.value
  const dd = Math.min(hw, hh) * 0.45
  const br = Math.min(7, Math.max(4.2, Math.min(hw, hh) * 0.55))
  return props.steps.map((s, i) => {
    const r = Math.floor(i / cols)
    const c = i % cols
    const a2a = isA2A(s)
    const raw = a2a ? s.agent?.name || '외주' : cw >= 30 ? shortOf(s, i) : ''
    const lx = hw * 0.6
    return {
      key: s.key,
      status: s.status,
      a2a,
      active: s.key === props.activeStep,
      x: X0 + cw * (c + 0.5),
      y: cys[r],
      label: raw ? fit(raw, cw - 3, LABEL_FS) : '',
      labelY: hh + 14.5,
      leads: [-lx, 0, lx].map((x) => `M${x} ${-hh - 3}V${-hh}M${x} ${hh}V${hh + 3}`).join(''),
      wires: [
        `M${-dd * 0.6} ${-dd}C${-dd * 0.6} ${-hh - 1} ${-lx} ${-hh - 3} ${-lx} ${-hh - 1}`,
        `M0 ${-dd}V${-hh - 1}`,
        `M${dd * 0.6} ${-dd}C${dd * 0.6} ${-hh - 1} ${lx} ${-hh - 3} ${lx} ${-hh - 1}`,
        `M${-dd * 0.6} ${dd}C${-dd * 0.6} ${hh + 1} ${-lx} ${hh + 3} ${-lx} ${hh + 1}`,
        `M0 ${dd}V${hh + 1}`,
        `M${dd * 0.6} ${dd}C${dd * 0.6} ${hh + 1} ${lx} ${hh + 3} ${lx} ${hh + 1}`,
      ],
      crack: `M${hw * 0.4} ${-hh}L${hw * 0.1} ${-hh * 0.55}L${hw * 0.5} ${-hh * 0.3}M${-hw * 0.45} ${hh}L${-hw * 0.15} ${hh * 0.6}`,
      hw,
      hh,
      dd,
      bs: br / 5, // 표시 기호(5 기준) 배율
    }
  })
})

const rails = computed(() => {
  const { cols, cw, hh, cys } = layout.value
  const used = cys.slice(0, Math.ceil(Math.max(props.steps.length, 1) / cols))
  return used.map((cy) => ({
    y: cy - hh - 7,
    h: hh * 2 + 14,
    holes: Array.from({ length: cols + 1 }, (_, c) => X0 + cw * c).flatMap((x) => [
      { x, y: cy - hh - 5 },
      { x, y: cy + hh + 5 },
    ]),
  }))
})

const activeIdx = computed(() => {
  const i = props.steps.findIndex((s) => s.key === props.activeStep)
  return i >= 0 ? i : props.steps.findIndex((s) => s.status === 'running')
})
const finishedCount = computed(() => props.steps.filter((s) => s.status === 'ok' || s.status === 'warn').length)

const statusText = computed(() => {
  const st = props.steps
  if (props.state === 'done') {
    const w = st.filter((s) => s.status === 'warn').length
    const f = st.filter((s) => s.status === 'fail').length
    return `완료 · ${finishedCount.value}개 패키지` + (w ? ` !${w}` : '') + (f ? ` ✕${f}` : '')
  }
  if (props.state === 'error') {
    const f = st.findIndex((s) => s.status === 'fail')
    const j = f >= 0 ? f : activeIdx.value
    return `오류 · ${j >= 0 ? shortOf(st[j], j) : '조립 중단'}`
  }
  if (props.state === 'running') {
    const i = activeIdx.value
    if (i < 0) return '조립 준비 중'
    const s = st[i]
    if (isA2A(s)) return `외주 조립 중 · ${s.agent?.name ? s.agent.name + ' · ' : ''}${shortOf(s, i)}`
    return `조립 중 · ${shortOf(s, i)}`
  }
  return `대기 · 패키지 자리 ${st.length}개`
})
const showCount = computed(() => props.state === 'running' || props.state === 'idle')
const statusShown = computed(() => fit(statusText.value, showCount.value ? 94 : 114, STATUS_FS))
const countText = computed(() => `${finishedCount.value}/${props.steps.length}`)
const p = computed(() => (props.state === 'done' ? 1 : Math.min(1, Math.max(0, props.progress || 0))))

const label = computed(() => {
  const parts = props.steps.map((s, i) => `${i + 1} ${shortOf(s, i)}${isA2A(s) ? '(외주' + (s.agent?.name ? ' ' + s.agent.name : '') + ')' : ''} ${STATUS_KO[s.status] ?? s.status}`)
  return `패키징 진행 ${Math.round(p.value * 100)}%. ${statusText.value}. ${parts.join(', ')}`
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="uid + '-hatch'" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="3.5" class="hatch" />
      </pattern>
    </defs>

    <!-- 리드 프레임 띠 -->
    <g v-for="(r, ri) in rails" :key="'rail' + ri" class="rail">
      <rect :x="X0 - 3" :y="r.y" :width="W + 6" :height="r.h" rx="2" />
      <circle v-for="(h, hi) in r.holes" :key="hi" :cx="h.x" :cy="h.y" r="0.9" class="hole" />
    </g>

    <!-- 패키지 자리 -->
    <g
      v-for="s in sites"
      :key="s.key"
      :class="['site', s.status, { active: s.active, a2a: s.a2a }]"
      :transform="`translate(${s.x} ${s.y})`"
    >
      <rect
        v-if="s.a2a"
        :x="-s.hw - 4"
        :y="-s.hh - 5"
        :width="s.hw * 2 + 8"
        :height="s.hh * 2 + 10"
        rx="2"
        :fill="`url(#${uid}-hatch)`"
        class="osat"
      />
      <path :d="s.leads" class="leads" />

      <template v-if="s.status === 'ok' || s.status === 'warn' || s.status === 'fail'">
        <rect :x="-s.hw" :y="-s.hh" :width="s.hw * 2" :height="s.hh * 2" :rx="s.hw * 0.18" class="mold" />
        <circle :cx="-s.hw * 0.55" :cy="-s.hh * 0.6" :r="Math.max(0.8, s.hw * 0.1)" class="dot" />
        <path v-if="s.status === 'fail'" :d="s.crack" class="crack" />
        <g :transform="`scale(${s.bs})`">
          <circle r="5" class="badge" />
          <path v-if="s.status === 'ok'" d="M-2.4 0.1L-0.7 1.8L2.4-1.6" class="mark" />
          <path v-else-if="s.status === 'warn'" d="M0-2.7V0.5M0 2.3V2.4" class="mark" />
          <path v-else d="M-1.8-1.8L1.8 1.8M1.8-1.8L-1.8 1.8" class="mark" />
        </g>
      </template>
      <template v-else>
        <rect :x="-s.hw" :y="-s.hh" :width="s.hw * 2" :height="s.hh * 2" rx="1.5" class="pad" />
        <rect :x="-s.dd" :y="-s.dd" :width="s.dd * 2" :height="s.dd * 2" class="attach" />
        <g v-if="s.status === 'running'" class="assembly">
          <rect
            :x="-s.dd"
            :y="-s.dd"
            :width="s.dd * 2"
            :height="s.dd * 2"
            rx="0.6"
            class="die"
            :style="{ '--drop': -s.hh + 'px' }"
          />
          <path
            v-for="(w, wi) in s.wires"
            :key="wi"
            :d="w"
            pathLength="1"
            class="wire"
            :style="{ animationDelay: wi * 0.12 + 's' }"
          />
        </g>
      </template>

      <text v-if="s.label" :y="s.labelY" text-anchor="middle" class="label">{{ s.label }}</text>
    </g>

    <!-- 상태 줄 + 진행 막대 -->
    <g class="status-icon" transform="translate(10 113.2)">
      <circle r="4" />
      <path v-if="state === 'done'" d="M-2 0l1.4 1.4 2.6-2.8" />
      <path v-else-if="state === 'error'" d="M-1.5-1.5l3 3M1.5-1.5l-3 3" />
      <path v-else-if="state === 'running'" d="M-2 1.6Q0-3 2 1.6" />
    </g>
    <text x="17" y="116" class="status">{{ statusShown }}</text>
    <text v-if="showCount" x="134" y="116" text-anchor="end" class="count">{{ countText }}</text>
    <rect :x="X0" y="123" :width="W" height="4" rx="2" class="bar-bg" />
    <rect :x="X0" y="123" :width="W" height="4" rx="2" class="bar" :style="{ transform: `scaleX(${p})` }" />
  </svg>
</template>

<style scoped>
.rail rect { fill: var(--surface-2); stroke: var(--border); stroke-width: 0.8; }
.hole { fill: var(--border-strong); }
.hatch { stroke: var(--info); stroke-width: 1; opacity: 0.45; }

.leads { fill: none; stroke: var(--border-strong); stroke-width: 1.2; stroke-linecap: round; }
.pad { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 0.9; }
.attach { fill: var(--surface-2); stroke: var(--border); stroke-width: 0.6; }

/* 진행 중: 다이가 내려앉고 와이어가 그려짐 */
.site.running .pad { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.2; }
.site.running .leads { stroke: var(--accent); }
.die { fill: var(--pkg-die); stroke: var(--pkg-die-edge); stroke-width: 0.6; }
.wire { fill: none; stroke: var(--accent); stroke-width: 0.9; stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: 0; }
.site.running .assembly { animation: settle 2.8s ease-in-out infinite; }
.site.running .die { animation: drop 2.8s ease-out infinite; }
.site.running .wire { animation: bond 2.8s ease-in-out infinite; }

/* 정상 · 경고 · 실패: 몰딩된 검은 패키지 + 표시 */
.ok .leads, .warn .leads, .fail .leads { stroke: var(--pkg-lead); }
.mold { fill: var(--pkg-mold); stroke-width: 1.4; }
.ok .mold { stroke: var(--ok); }
.warn .mold { stroke: var(--warn); }
.fail .mold { stroke: var(--fail); stroke-dasharray: 3 1.2; }
.dot { fill: var(--pkg-mold-edge); }
.crack { fill: none; stroke: var(--fail); stroke-width: 1; stroke-linecap: round; stroke-linejoin: round; }
.ok .badge { fill: var(--ok); }
.warn .badge { fill: var(--warn); }
.fail .badge { fill: var(--fail); }
.mark { fill: none; stroke: var(--surface); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }

/* 건너뜀: 점선 빈 자리, 흐리게 */
.skipped { opacity: 0.5; }
.skipped .pad { fill: none; stroke-dasharray: 2 1.5; }
.skipped .attach { display: none; }
.skipped .leads { stroke-dasharray: 1 1; }

/* 외주(A2A) */
.osat { stroke: var(--info); stroke-width: 1; stroke-dasharray: 3 1.5; }
.label { font-size: 6.5px; fill: var(--text-3); }
.a2a .label { fill: var(--info); font-weight: 600; }
.active .label { fill: var(--text); font-weight: 700; }

.status { font-size: 8px; fill: var(--text-2); font-weight: 600; }
.done .status { fill: var(--ok); }
.error .status { fill: var(--fail); }
.count { font-size: 7px; fill: var(--text-3); }
.status-icon circle { fill: var(--border-strong); }
.running .status-icon circle { fill: var(--accent); }
.done .status-icon circle { fill: var(--ok); }
.error .status-icon circle { fill: var(--fail); }
.status-icon path { fill: none; stroke: var(--surface); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }

.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: left center; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

@keyframes drop {
  0% { transform: translateY(var(--drop)); opacity: 0; }
  12% { opacity: 1; }
  26%, 100% { transform: translateY(0); opacity: 1; }
}
@keyframes bond {
  0%, 30% { stroke-dashoffset: 1; }
  62%, 100% { stroke-dashoffset: 0; }
}
@keyframes settle {
  0%, 88% { opacity: 1; }
  100% { opacity: 0.15; }
}
@media (prefers-reduced-motion: reduce) {
  .site.running .assembly, .site.running .die, .site.running .wire { animation: none; }
  .bar { transition: none; }
}
</style>
