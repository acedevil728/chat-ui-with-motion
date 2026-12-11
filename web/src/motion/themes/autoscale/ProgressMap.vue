<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 단계 점(node)의 모양·배치, 진행 막대, @keyframes. 단계 종류는 step.kind (lookup·code·log·db·server·search·test·llm·delegate·report·generic)
// 오토스케일링: 위 분산기 → 점선 → 단계마다 한 칸(인스턴스 묶음).
// 진행 중 = 상자가 늘어나고 트래픽이 흘러감 · 끝남 = 상자 하나에 ✓ ! ✕ · 대기 = 테두리만 · 건너뜀 = 흐린 점선
// A2A(위임) 단계 = 칸 내용만 감싸는 점선 '외부 그룹' 상자 + 위 테두리 이름표(Agent 이름 또는 '외부')
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게

const L = 8 // 칸 영역 왼쪽
const R = 132 // 칸 영역 오른쪽
const BASE = 96 // 상자 바닥선
const LB_Y = 20 // 분산기 아래 끝
const K = 4 // 진행 중 인스턴스 수 (바닥 1 + 늘었다 줄어드는 3)
const H = 13 // 진행 중 인스턴스 높이 — 분산기 아래 띠를 채우도록 키움 (꼭대기 y=38)
const GAP = 2
const TAG_H = 7 // 외부 그룹 이름표 높이

function fit(text: string | undefined, chars: number) {
  const t = text ?? ''
  if (chars < 2) return ''
  return t.length > chars ? t.slice(0, chars - 1) + '…' : t
}

// 외부 그룹 이름표 글자: Agent 이름이 들어가면 이름, 아니면 '외부'
function tagText(name: string | undefined, maxChars: number) {
  if (name && name.length <= maxChars) return name
  if (name && maxChars >= 4) return fit(name, maxChars)
  return '외부'
}

const layout = computed(() => {
  const n = Math.max(props.steps.length, 1)
  const p = (R - L) / n // 칸 간격
  const w = Math.min(p * 0.72, 20) // 상자 폭
  return { n, p, w, s: Math.min(w, 16), showAll: n <= 5 }
})

const nodes = computed(() => {
  const { p, w, s, showAll } = layout.value
  const stackTop = BASE - K * H - (K - 1) * GAP
  return props.steps.map((st, i) => {
    const cx = L + p * (i + 0.5)
    const a2a = st.kind === 'delegate' || !!st.agent
    const running = st.status === 'running'
    const top = running ? stackTop : BASE - s // 칸 내용 꼭대기
    // 외부 그룹: 내용만 감싸는 점선 상자 + 위 테두리에 걸친 이름표
    const gw = Math.min(w + 5, p - 0.8)
    const gy = top - 3.5
    const tag = a2a ? tagText(st.agent?.name, Math.floor((Math.min(p + 2, 44) - 4) / 5)) : ''
    const tw = tag.length * 5 + 4
    return {
      key: st.key,
      status: st.status,
      a2a,
      active: st.key === props.activeStep,
      cx,
      w,
      s,
      grp: { x: cx - gw / 2, y: gy, w: gw, h: BASE + 3 - gy },
      tag,
      tagBox: { x: cx - tw / 2, y: gy - TAG_H / 2, w: tw },
      linkEnd: a2a ? gy - TAG_H / 2 : top - 2,
      label: showAll ? fit(st.short || st.title, Math.floor((p - 2) / 7)) : '',
      stack: Array.from({ length: K }, (_, j) => ({ j, y: BASE - (j + 1) * H - j * GAP, h: H })),
    }
  })
})

const activeNode = computed(() => nodes.value.find((n) => n.active))
const activeStepObj = computed(() => props.steps.find((s) => s.key === props.activeStep))

// 맨 아래 상태 줄: 현재 단계 짧은 이름 또는 전체 완료·오류
const statusText = computed(() => {
  if (props.state === 'done') return '모든 단계 완료'
  if (props.state === 'error') {
    const failed = props.steps.find((s) => s.status === 'fail')
    return fit(failed ? `오류: ${failed.short || failed.title}` : '오류로 멈춤', 17)
  }
  if (props.state === 'idle') return '대기 중'
  const a = activeStepObj.value
  if (!a) return '확장 준비 중'
  const name = a.short || a.title
  const who = a.agent?.name || (a.kind === 'delegate' ? '외부' : '')
  return fit(who ? `${who} › ${name}` : `확장 중 › ${name}`, 17)
})

const finished = computed(() => props.steps.filter((s) => s.status === 'ok' || s.status === 'warn' || s.status === 'fail' || s.status === 'skipped').length)
const label = computed(() => `오토스케일 진행 맵, ${props.steps.length}단계 중 ${finished.value}단계 끝남, ${statusText.value}`)
const barStyle = computed(() => ({ transform: `scaleX(${Math.min(Math.max(props.progress, 0), 1)})` }))
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="16" y="127" width="108" height="4" rx="2" /></clipPath>
    </defs>

    <!-- 배선: 분산기 → 각 칸 -->
    <line
      v-for="n in nodes"
      :key="'l' + n.key"
      x1="70"
      :y1="LB_Y"
      :x2="n.cx"
      :y2="n.linkEnd"
      :class="['link', n.status]"
    />

    <!-- 분산기 -->
    <g class="lb">
      <rect x="52" y="6" width="36" height="14" rx="4" />
      <path v-if="state === 'done'" d="M64.5 13.2l3.5 3.3 7-6.8" class="lb-mark" />
      <path v-else-if="state === 'error'" d="M66 9.5l8 7M74 9.5l-8 7" class="lb-mark" />
      <path v-else d="M70 9v4M64 17l6-4 6 4" class="lb-mark" />
    </g>

    <!-- 단계 칸 -->
    <g v-for="n in nodes" :key="n.key" :class="['col', n.status, { a2a: n.a2a, active: n.active }]">
      <rect v-if="n.a2a" :x="n.grp.x" :y="n.grp.y" :width="n.grp.w" :height="n.grp.h" rx="3" class="grp" />

      <!-- 진행 중: 인스턴스가 늘어남 -->
      <template v-if="n.status === 'running'">
        <rect
          v-for="b in n.stack"
          :key="b.j"
          :x="n.cx - n.w / 2"
          :y="b.y"
          :width="n.w"
          :height="b.h"
          rx="1.5"
          :class="['inst', b.j === 0 ? 'base' : 'pop p' + b.j]"
        />
      </template>

      <!-- 끝남·대기·건너뜀: 상자 하나 -->
      <g v-else :transform="`translate(${n.cx} ${BASE - n.s / 2}) scale(${n.s / 16})`">
        <rect x="-8" y="-8" width="16" height="16" rx="3" class="box" />
        <path v-if="n.status === 'ok'" d="M-4.2 0.4l2.8 2.8 5.6-6" class="mark" />
        <template v-else-if="n.status === 'warn'">
          <path d="M0 -4.6v5" class="mark" />
          <circle cx="0" cy="4" r="1.3" class="mark-dot" />
        </template>
        <path v-else-if="n.status === 'fail'" d="M-3.6 -3.6l7.2 7.2M3.6 -3.6l-7.2 7.2" class="mark" />
        <path v-else-if="n.status === 'skipped'" d="M-3.5 0h7" class="mark" />
      </g>

      <!-- 외부 그룹 이름표: 그룹 위 테두리에 걸침 -->
      <g v-if="n.a2a" class="grp-tag">
        <rect :x="n.tagBox.x" :y="n.tagBox.y" :width="n.tagBox.w" :height="TAG_H" rx="2" />
        <text :x="n.cx" :y="n.grp.y + 1.8">{{ n.tag }}</text>
      </g>

      <text v-if="n.label" :x="n.cx" y="112" class="col-label">{{ n.label }}</text>
    </g>

    <!-- 현재 단계 표시 -->
    <path v-if="activeNode" :d="`M${activeNode.cx - 3} 104.5L${activeNode.cx} 100.5L${activeNode.cx + 3} 104.5Z`" class="caret" />

    <text x="70" y="122" class="status">{{ statusText }}</text>

    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="16" y="127" width="108" height="4" class="bar-bg" />
      <rect x="16" y="127" width="108" height="4" class="bar" :style="barStyle" />
    </g>
  </svg>
</template>

<style scoped>
text { font-family: inherit; text-anchor: middle; }

/* 분산기 */
.lb rect { fill: var(--surface); stroke: var(--accent); stroke-width: 1.5; }
.lb-mark { fill: none; stroke: var(--accent); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.done .lb rect { fill: var(--ok); stroke: var(--ok); }
.error .lb rect { fill: var(--fail); stroke: var(--fail); }
.done .lb-mark, .error .lb-mark { stroke: var(--surface); stroke-width: 2; }

/* 배선 */
.link { stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 2 3; fill: none; }
.link.pending, .link.skipped { stroke: var(--border); }
.link.running { stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 3 3; animation: flow 0.9s linear infinite; }

/* 외부 그룹 (A2A) */
.grp { fill: none; stroke: var(--info); stroke-width: 1; stroke-dasharray: 3 2; }
.grp-tag rect { fill: var(--info); }
.grp-tag text { fill: var(--surface); font-size: 5px; font-weight: 700; }
.a2a.skipped .grp, .a2a.skipped .grp-tag { opacity: 0.5; }

/* 진행 중 인스턴스 */
.inst { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.2; transform-box: fill-box; transform-origin: 50% 100%; }
.inst.base { fill: var(--accent); }
.p1 { animation: pop1 3.6s ease-in-out infinite; }
.p2 { animation: pop2 3.6s ease-in-out infinite; }
.p3 { animation: pop3 3.6s ease-in-out infinite; }

/* 상자 하나 */
.box { stroke-width: 2; }
.mark { fill: none; stroke: var(--surface); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.mark-dot { fill: var(--surface); }
.pending .box { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.5; }
.ok .box { fill: var(--ok); stroke: var(--ok); }
.warn .box { fill: var(--warn); stroke: var(--warn); }
.fail .box { fill: var(--fail); stroke: var(--fail); }
.skipped .box { fill: none; stroke: var(--text-3); stroke-width: 1.5; stroke-dasharray: 3 2.5; opacity: 0.55; }
.skipped .mark { stroke: var(--text-3); opacity: 0.55; }

/* 글자 */
.col-label { fill: var(--text-3); font-size: 7px; }
.col.active .col-label { fill: var(--accent-ink); font-weight: 700; }
.col.fail .col-label { fill: var(--fail); }
.caret { fill: var(--accent); }
.status { fill: var(--accent-ink); font-size: 8px; font-weight: 600; }
.done .status { fill: var(--ok); }
.error .status { fill: var(--fail); }
.idle .status { fill: var(--text-3); font-weight: 400; }

/* 전체 진행 막대 */
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transform-box: fill-box; transform-origin: 0 50%; transition: transform 0.4s ease; }
.done .bar { fill: var(--ok); }
.error .bar { fill: var(--fail); }

/* 끝났거나 멈추면 움직임 정지 */
.done .link.running, .error .link.running, .done .pop, .error .pop { animation: none; }

@keyframes flow { to { stroke-dashoffset: -12; } }
/* 위 상자가 나중에 들어오고 먼저 나감 */
@keyframes pop1 { 0%, 5% { opacity: 0; transform: scale(0.3); } 15%, 80% { opacity: 1; transform: scale(1); } 90%, 100% { opacity: 0; transform: scale(0.3); } }
@keyframes pop2 { 0%, 15% { opacity: 0; transform: scale(0.3); } 25%, 70% { opacity: 1; transform: scale(1); } 80%, 100% { opacity: 0; transform: scale(0.3); } }
@keyframes pop3 { 0%, 25% { opacity: 0; transform: scale(0.3); } 35%, 60% { opacity: 1; transform: scale(1); } 70%, 100% { opacity: 0; transform: scale(0.3); } }

@media (prefers-reduced-motion: reduce) {
  .link.running, .pop { animation: none; }
  .bar { transition: none; }
}
</style>
