<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 단계 점(node)의 모양·배치, 진행 막대, @keyframes. 단계 종류는 step.kind (lookup·code·log·db·server·search·test·llm·delegate·report·generic)
// 컨텍스트 창: "시스템"·"사용자" 고정 블록 뒤에 단계마다 블록 하나가 글처럼 두 줄로 이어 붙는다.
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

type Step = ProgressMapProps['steps'][number]
type Role = 'resp' | 'tool' | 'memo' | 'a2a'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게
const hatchId = `${uid}-hatch`

const ROLE_NAME: Record<Role, string> = { resp: '응답', tool: '도구', memo: '메모', a2a: '위임' }
const TOOL_KINDS = ['lookup', 'code', 'log', 'db', 'server', 'search', 'test']

function roleOf(s: Step): Role {
  if (s.kind === 'delegate' || s.agent) return 'a2a'
  if (s.kind === 'llm' || s.kind === 'report') return 'resp'
  if (s.kind && TOOL_KINDS.includes(s.kind)) return 'tool'
  return 'memo'
}
const shortOf = (s: Step) => s.short || s.title || ''
// agent 는 이름 문자열이거나 {id, name}
const agentName = (s: Step): string => (s.agent ? (typeof s.agent === 'string' ? s.agent : s.agent.name || s.agent.id) : '')

// 글자 폭 어림 (한글 ≈ 글자 크기, 그 밖 ≈ 0.6배) 으로 칸에 맞게 자른다
function fit(text: string, maxW: number, fs: number): string {
  const chars = Array.from(text)
  let w = 0
  for (let i = 0; i < chars.length; i++) {
    const cw = chars[i].charCodeAt(0) > 0x2e80 ? fs : fs * 0.6
    if (w + cw > maxW) return chars.slice(0, Math.max(i - 1, 0)).join('') + '…'
    w += cw
  }
  return text
}

// 창 틀과 블록 배치
const FX = 4, FY = 15, FW = 132, FH = 80, PAD = 4, GAP = 3

const blocks = computed(() => {
  const items: ({ fixed: string } | { step: Step; idx: number })[] = [
    { fixed: '시스템' },
    { fixed: '사용자' },
    ...props.steps.map((step, idx) => ({ step, idx })),
  ]
  const cols = Math.max(3, Math.ceil(items.length / 2))
  const w = (FW - PAD * 2 - GAP * (cols - 1)) / cols
  const h = (FH - PAD * 2 - GAP) / 2
  const wide = w >= 30
  const fs = wide ? 7 : w >= 22 ? 6 : 5.5
  return items.map((it, i) => {
    const x = FX + PAD + (i % cols) * (w + GAP)
    const y = FY + PAD + Math.floor(i / cols) * (h + GAP)
    const base = { x, y, w, h, fs, cx: x + w / 2 }
    if ('fixed' in it) {
      return { ...base, key: `__${i}`, fixed: true, role: 'fixed', status: 'ok', active: false, label: fit(it.fixed, w - 3, fs), sub: '', tip: it.fixed }
    }
    const s = it.step
    const role = roleOf(s)
    const pending = s.status === 'pending'
    const name = role === 'a2a' ? (agentName(s) || '위임') : ROLE_NAME[role]
    const main = pending ? String(it.idx + 1) : role === 'a2a' && wide ? `⇄ ${name}` : name
    const sub = wide ? shortOf(s) : ''
    const subFs = fs - 1.5
    return {
      ...base,
      key: s.key,
      fixed: false,
      role,
      status: s.status,
      active: s.key === props.activeStep,
      label: fit(main, w - 3, fs), // 상태 표시는 칸 위 오른쪽 모서리, 글자는 가운데라 겹치지 않는다
      sub: sub ? fit(sub, w - 4, subFs) : '',
      tip: `${it.idx + 1}. ${role === 'a2a' ? `${name} 위임` : ROLE_NAME[role]} · ${s.title || shortOf(s)}`,
    }
  })
})

const doneCount = computed(() => props.steps.filter((s) => s.status === 'ok' || s.status === 'warn' || s.status === 'skipped').length)
const pct = computed(() => Math.round(Math.min(Math.max(props.progress, 0), 1) * 100))

// 창 아래 한 줄: 지금 단계 / 완료 / 오류
const line = computed(() => {
  if (props.state === 'done') return { tone: 'ok', text: `완료 · 블록 ${props.steps.length}개 추가됨` }
  if (props.state === 'error') {
    const f = props.steps.find((s) => s.status === 'fail')
    return { tone: 'fail', text: `오류 · ${f ? shortOf(f) : '실행 중단'}` }
  }
  const a = props.steps.find((s) => s.key === props.activeStep) ?? props.steps.find((s) => s.status === 'running')
  if (a) {
    const r = roleOf(a)
    const who = r === 'a2a' ? `${agentName(a) || '다른 Agent'}에 위임` : ROLE_NAME[r]
    return { tone: 'run', text: `${who} · ${shortOf(a)}` }
  }
  return { tone: 'idle', text: `대기 중 · 단계 ${props.steps.length}개` }
})
const lineText = computed(() => fit(line.value.text, 120, 8))

const label = computed(() => {
  const st = props.state === 'done' ? ', 완료' : props.state === 'error' ? ', 오류' : ''
  return `컨텍스트 윈도우 사용량 ${pct.value}%, ${props.steps.length}단계 중 ${doneCount.value}개 끝남${st}`
})

const BX = 28, BW = 86
const ticks = [0, 0.25, 0.5, 0.75, 1]
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <pattern :id="hatchId" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)">
        <rect width="4" height="4" class="hatch-bg" />
        <line x1="0" y1="0" x2="0" y2="4" class="hatch-line" />
      </pattern>
    </defs>

    <!-- 범례 -->
    <g class="legend">
      <rect x="4" y="4" width="7" height="7" rx="1.5" class="lg resp" />
      <text x="13" y="10.5">응답</text>
      <rect x="35" y="4" width="7" height="7" rx="1.5" class="lg tool" />
      <text x="44" y="10.5">도구</text>
      <rect x="66" y="4" width="7" height="7" rx="1.5" class="lg memo" />
      <text x="75" y="10.5">메모</text>
      <rect x="97" y="4" width="7" height="7" rx="1.5" class="lg a2a" :style="{ fill: `url(#${hatchId})` }" />
      <text x="106" y="10.5">위임</text>
    </g>

    <!-- 컨텍스트 창 -->
    <rect :x="FX" :y="FY" :width="FW" :height="FH" rx="5" class="frame" />

    <g
      v-for="b in blocks"
      :key="b.key"
      :class="['blk', b.role, b.status, { active: b.active, fixed: b.fixed }]"
      :style="{ '--travel': `${b.w - 3}px` }"
    >
      <title>{{ b.tip }}</title>
      <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" rx="2.5" class="slot" />
      <template v-if="b.status !== 'pending'">
        <rect
          :x="b.x" :y="b.y" :width="b.w" :height="b.h" rx="2.5"
          :class="['fill', { grow: b.status === 'running' }]"
          :style="b.role === 'a2a' ? { fill: `url(#${hatchId})` } : undefined"
        />
        <rect v-if="!b.fixed" :x="b.x" :y="b.y + 2" width="2" :height="b.h - 4" class="stripe" />
      </template>
      <line v-if="b.status === 'running'" :x1="b.x + 1.5" :y1="b.y + 4" :x2="b.x + 1.5" :y2="b.y + b.h - 4" class="cursor" />

      <text :x="b.cx" :y="b.sub ? b.y + b.h * 0.47 : b.y + b.h / 2 + b.fs * 0.35" :font-size="b.fs" class="lbl">{{ b.label }}</text>
      <text v-if="b.sub" :x="b.cx" :y="b.y + b.h * 0.47 + b.fs + 1.5" :font-size="b.fs - 1.5" class="sub">{{ b.sub }}</text>

      <!-- 상태 표시: 색 + 모양 -->
      <g v-if="!b.fixed && ['ok', 'warn', 'fail', 'skipped'].includes(b.status)" class="badge">
        <circle :cx="b.x + b.w - 4.6" :cy="b.y + 4.6" r="3.8" />
        <path v-if="b.status === 'ok'" :d="`M${b.x + b.w - 6.4} ${b.y + 4.7}l1.3 1.3 2.4-2.6`" />
        <template v-else-if="b.status === 'warn'">
          <path :d="`M${b.x + b.w - 4.6} ${b.y + 2.6}v2.3`" />
          <circle :cx="b.x + b.w - 4.6" :cy="b.y + 6.7" r="0.55" class="dot" />
        </template>
        <path v-else-if="b.status === 'fail'" :d="`M${b.x + b.w - 6.1} ${b.y + 3.1}l3 3m0-3l-3 3`" />
        <path v-else :d="`M${b.x + b.w - 6.3} ${b.y + 4.6}h3.4`" />
      </g>
      <rect v-if="b.active" :x="b.x" :y="b.y + b.h + 0.7" :width="b.w" height="1.6" rx="0.8" class="underline" />
    </g>

    <!-- 지금 단계 / 완료 / 오류 -->
    <g :class="['now', line.tone]">
      <circle cx="8" cy="105.2" r="4" class="now-dot" />
      <path v-if="line.tone === 'ok'" d="M6.1 105.3l1.3 1.3 2.5-2.7" class="now-mark" />
      <path v-else-if="line.tone === 'fail'" d="M6.5 103.7l3 3m0-3l-3 3" class="now-mark" />
      <path v-else-if="line.tone === 'run'" d="M7 103.4v3.6l2.8-1.8z" class="now-tri" />
      <text x="15" y="108" class="now-text">{{ lineText }}</text>
    </g>

    <!-- 사용량 -->
    <text x="4" y="122" class="use-lbl">사용량</text>
    <rect :x="BX" y="117" :width="BW" height="5" rx="2.5" class="bar-bg" />
    <rect :x="BX" y="117" :width="BW" height="5" rx="2.5" class="bar" :style="{ transform: `scaleX(${pct / 100})` }" />
    <text x="136" y="122" class="use-pct">{{ pct }}%</text>
    <line v-for="t in ticks" :key="t" :x1="BX + BW * t" y1="124.5" :x2="BX + BW * t" y2="127.5" class="tick" />
    <text :x="BX" y="134" class="tick-lbl">0</text>
    <text :x="BX + BW" y="134" class="tick-lbl end">한도</text>
  </svg>
</template>

<style scoped>
text { font-family: inherit; }
.legend text { font-size: 6.5px; fill: var(--text-2); }
.lg { stroke-width: 0.8; }
.lg.resp { fill: var(--accent); stroke: var(--accent); }
.lg.tool { fill: var(--info); stroke: var(--info); }
.lg.memo { fill: var(--text-3); stroke: var(--text-3); }
.lg.a2a { stroke: var(--text-2); }
.hatch-bg { fill: var(--surface-2); }
.hatch-line { stroke: var(--text-2); stroke-width: 1.4; }

.frame { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.done .frame { stroke: var(--ok); stroke-width: 1.8; }
.error .frame { stroke: var(--fail); stroke-width: 1.8; }

/* 역할 색 */
.blk { --rc: var(--text-3); }
.blk.resp { --rc: var(--accent); }
.blk.tool { --rc: var(--info); }
.blk.memo { --rc: var(--text-3); }
.blk.a2a { --rc: var(--text-2); }

.slot { fill: none; stroke: var(--rc); stroke-width: 1; }
.fill { fill: var(--rc); fill-opacity: 0.2; }
.a2a .fill { fill-opacity: 1; }
.stripe { fill: var(--rc); }
.lbl { text-anchor: middle; fill: var(--text); font-weight: 600; }
.sub { text-anchor: middle; fill: var(--text-2); }

/* 고정 블록 (시스템·사용자) */
.fixed .slot { stroke: var(--border-strong); }
.fixed .fill { fill: var(--surface-3); fill-opacity: 1; }
.fixed .lbl { fill: var(--text-2); font-weight: 500; }

/* 대기: 빈 점선 칸 */
.pending .slot { stroke: var(--border-strong); stroke-dasharray: 2.5 2; }
.pending .lbl { fill: var(--text-3); font-weight: 500; }
.pending .sub { fill: var(--text-3); }

/* 건너뜀: 점선 + 흐리게 */
.skipped { opacity: 0.5; }
.skipped .slot { stroke-dasharray: 2.5 2; }
.skipped .fill { fill-opacity: 0.08; }
.skipped .lbl { text-decoration: line-through; }

/* 진행 중: 강조색 테두리 + 왼쪽부터 자라는 채움 + 움직이는 커서 */
.running .slot { stroke: var(--accent); stroke-width: 1.6; }
.grow { transform-box: fill-box; transform-origin: 0 50%; transform: scaleX(0.6); animation: ctx-grow 2s ease-out infinite; }
.cursor { stroke: var(--accent); stroke-width: 1.6; stroke-linecap: round; transform: translateX(calc(var(--travel) * 0.6)); animation: ctx-cursor 2s ease-out infinite; }

.warn .slot { stroke: var(--warn); stroke-width: 1.4; }
.fail .slot { stroke: var(--fail); stroke-width: 1.6; }

.badge circle { stroke: var(--surface); stroke-width: 0.8; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }
.badge .dot { fill: var(--surface); stroke: none; }
.ok .badge circle { fill: var(--ok); }
.warn .badge circle { fill: var(--warn); }
.fail .badge circle { fill: var(--fail); }
.skipped .badge circle { fill: var(--surface); stroke: var(--text-3); }
.skipped .badge path { stroke: var(--text-3); }

.underline { fill: var(--accent); }

.now-text { font-size: 8px; fill: var(--text); font-weight: 600; }
.now-dot { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1; }
.now.run .now-dot { fill: var(--accent-soft); stroke: var(--accent); }
.now.ok .now-dot { fill: var(--ok); stroke: var(--ok); }
.now.fail .now-dot { fill: var(--fail); stroke: var(--fail); }
.now-mark { fill: none; stroke: var(--surface); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.now-tri { fill: var(--accent); }
.now.ok .now-text { fill: var(--ok); }
.now.fail .now-text { fill: var(--fail); }
.now.idle .now-text { fill: var(--text-2); font-weight: 500; }

.use-lbl { font-size: 6.5px; fill: var(--text-2); }
.use-pct { font-size: 7px; fill: var(--text-2); text-anchor: end; font-variant-numeric: tabular-nums; }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }
.tick { stroke: var(--border-strong); stroke-width: 0.8; }
.tick-lbl { font-size: 5.5px; fill: var(--text-3); }
.tick-lbl.end { text-anchor: end; }

@keyframes ctx-grow {
  0% { transform: scaleX(0.08); }
  85%, 100% { transform: scaleX(1); }
}
@keyframes ctx-cursor {
  0% { transform: translateX(calc(var(--travel) * 0.08)); }
  85%, 100% { transform: translateX(var(--travel)); }
}
@media (prefers-reduced-motion: reduce) {
  .grow, .cursor { animation: none; }
  .bar { transition: none; }
}
</style>
