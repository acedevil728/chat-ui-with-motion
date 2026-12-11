<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 가운데 오케스트레이터가 팀 에이전트 다섯에게 차례로 작업 카드를 보내고 결과를 받는다.
// 마지막 차례는 점선 팀 경계 밖 다른 팀 에이전트 (점선 링크). 9초 반복.
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const HX = 88
const HY = 56
const SLOT = 1.5 // 에이전트 하나 차례 (초), 6 차례 = 9초
const agents = [
  { x: 34, y: 56, role: '검색' },
  { x: 65, y: 27, role: '코드' },
  { x: 119, y: 30, role: 'DB' },
  { x: 119, y: 82, role: '테스트' },
  { x: 65, y: 85, role: '리포트' },
].map((a, i) => ({ ...a, i, dx: a.x - HX, dy: a.y - HY }))
const OUT = { x: 196, y: 56, r: 10 }
const outStart = HX + 26
const delay = (i: number) => ({ animationDelay: `${i * SLOT - 9}s` })
const vars = (dx: number, dy: number, i: number) => ({ '--dx': dx + 'px', '--dy': dy + 'px', ...delay(i) })
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="오케스트레이터가 팀 에이전트 다섯과 다른 팀 에이전트 하나에게 차례로 일을 나눠 주고 결과를 모으는 그림" class="hero">
    <rect x="2" y="2" width="220" height="108" rx="14" class="frame" />
    <rect x="10" y="10" width="148" height="92" rx="12" class="team" />
    <text x="16" y="97" class="team-label">우리 팀</text>

    <!-- 링크 -->
    <g v-for="a in agents" :key="'l' + a.i">
      <line :x1="HX" :y1="HY" :x2="a.x" :y2="a.y" class="link" />
      <line :x1="HX" :y1="HY" :x2="a.x" :y2="a.y" class="lit" :style="delay(a.i)" />
    </g>
    <line :x1="outStart" :y1="HY" :x2="OUT.x - OUT.r" :y2="OUT.y" class="link cross" />
    <line :x1="outStart" :y1="HY" :x2="OUT.x - OUT.r" :y2="OUT.y" class="lit cross" :style="delay(5)" />

    <!-- 오케스트레이터 -->
    <rect :x="HX - 26" :y="HY - 8.5" width="52" height="17" rx="5" class="hub" />
    <text :x="HX" :y="HY + 2.4" class="hub-t">오케스트레이터</text>

    <!-- 팀 에이전트 -->
    <g v-for="a in agents" :key="'a' + a.i">
      <circle :cx="a.x" :cy="a.y" r="9" class="agent" />
      <circle :cx="a.x" :cy="a.y" r="9" class="ring" :style="delay(a.i)" />
      <text :x="a.x" :y="a.y + 1.8" :class="['role', { long: a.role.length > 2 }]">{{ a.role }}</text>
    </g>

    <!-- 다른 팀 에이전트 -->
    <circle :cx="OUT.x" :cy="OUT.y" :r="OUT.r" class="agent other" />
    <circle :cx="OUT.x" :cy="OUT.y" :r="OUT.r" class="ring other" :style="delay(5)" />
    <text :x="OUT.x" :y="OUT.y + 1.9" class="role other">외부</text>
    <text :x="OUT.x" :y="OUT.y + OUT.r + 9" class="other-label">다른 팀</text>

    <!-- 작업 카드 / 결과 칩 -->
    <g :transform="`translate(${HX} ${HY})`">
      <template v-for="a in agents" :key="'c' + a.i">
        <g :class="['card', { still: a.i === 1 }]" :style="vars(a.dx, a.dy, a.i)">
          <rect x="-4" y="-3" width="8" height="6" rx="1.2" />
          <path d="M-2.2 -0.8h4.4M-2.2 1.1h2.8" />
        </g>
        <g class="result" :style="vars(a.dx, a.dy, a.i)"><rect x="-3.2" y="-2" width="6.4" height="4" rx="2" /></g>
      </template>
    </g>
    <g :transform="`translate(${outStart} ${HY})`">
      <g class="card cross still" :style="vars(OUT.x - OUT.r - outStart, 0, 5)">
        <rect x="-4" y="-3" width="8" height="6" rx="1.2" />
        <path d="M-2.2 -0.8h4.4M-2.2 1.1h2.8" />
      </g>
      <g class="result" :style="vars(OUT.x - OUT.r - outStart, 0, 5)"><rect x="-3.2" y="-2" width="6.4" height="4" rx="2" /></g>
    </g>
  </svg>
</template>

<style scoped>
text { font-family: inherit; }
.frame { fill: var(--surface-2); stroke: var(--border); }
.team { fill: none; stroke: var(--border-strong); stroke-dasharray: 4 3; }
.team-label { font-size: 7px; fill: var(--text-3); }
.link { stroke: var(--border-strong); stroke-width: 1.2; }
.link.cross { stroke: var(--info); stroke-dasharray: 3 2.5; }
.lit { stroke: var(--accent); stroke-width: 2; opacity: 0; animation: lit 9s ease-in-out infinite; }
.lit.cross { stroke: var(--info); stroke-dasharray: 3 2.5; }
.hub { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.4; }
.hub-t { font-size: 7px; font-weight: 700; fill: var(--accent-ink); text-anchor: middle; }
.agent { fill: var(--surface); stroke: var(--accent); stroke-width: 1.4; }
.agent.other { stroke: var(--info); stroke-width: 1.8; }
.ring { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 2; opacity: 0; animation: ring 9s ease-in-out infinite; }
.ring.other { stroke: var(--info); }
.role { font-size: 6px; font-weight: 600; fill: var(--accent-ink); text-anchor: middle; }
.role.long { font-size: 5px; }
.role.other { fill: var(--info); }
.other-label { font-size: 7px; font-weight: 600; fill: var(--info); text-anchor: middle; }
.card { opacity: 0; animation: go 9s ease-in-out infinite; }
.card rect { fill: var(--accent); }
.card.cross rect { fill: var(--info); }
.card path { fill: none; stroke: var(--surface); stroke-width: 0.8; stroke-linecap: round; }
.result { opacity: 0; animation: back 9s ease-in-out infinite; }
.result rect { fill: var(--ok); stroke: var(--surface); stroke-width: 0.7; }

/* 한 차례 = 9초 중 1.5초(16.7%): 카드 나감 → 에이전트 불 켜짐 → 결과 돌아옴 */
@keyframes go {
  0% { transform: translate(0, 0); opacity: 0; }
  1.5% { opacity: 1; }
  7% { transform: translate(var(--dx), var(--dy)); opacity: 1; }
  8.5%, 100% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
}
@keyframes back {
  0%, 8% { transform: translate(var(--dx), var(--dy)); opacity: 0; }
  9.5% { opacity: 1; }
  15% { transform: translate(0, 0); opacity: 1; }
  16.5%, 100% { transform: translate(0, 0); opacity: 0; }
}
@keyframes lit {
  0% { opacity: 0; }
  2%, 14% { opacity: 1; }
  17%, 100% { opacity: 0; }
}
@keyframes ring {
  0%, 6% { opacity: 0; }
  7.5%, 13% { opacity: 1; }
  16%, 100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .card, .result, .lit, .ring { animation: none; }
  .card.still { opacity: 1; transform: translate(calc(var(--dx) * 0.5), calc(var(--dy) * 0.5)); }
}
</style>
