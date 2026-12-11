<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 파형 뷰어 창 — 커서가 지나가며 assertion 이 ✓ (하나는 ✕) 로 찍힘
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const T0 = 62
const T1 = 212
// clk: 반주기 5
const clk = (() => {
  let d = `M${T0} 33`
  let hi = false
  for (let x = T0 + 5; x <= T1; x += 5) {
    d += `H${x}`
    if (x < T1) {
      hi = !hi
      d += `V${hi ? 23 : 33}`
    }
  }
  return d
})()
const grid = Array.from({ length: 11 }, (_, k) => T0 + k * 15)
const edges = [87, 112, 137, 162, 187]
const busTop = `M${T0 - 2} 76 L${T0} 71 ` + edges.map((b, k) => `H${b - 2} L${b + 2} ${k % 2 ? 71 : 81}`).join(' ') + ` H${T1 - 2} L${T1} 76`
const busBot = `M${T0 - 2} 76 L${T0} 81 ` + edges.map((b, k) => `H${b - 2} L${b + 2} ${k % 2 ? 81 : 71}`).join(' ') + ` H${T1 - 2} L${T1} 76`
const data = ['00', '3A', '7F', 'C4', '1E', '9B'].map((v, k) => ({ v, x: ([T0, ...edges][k] + [...edges, T1][k]) / 2 }))
const marks = data.slice(1).map((d, k) => ({ x: d.x, fail: k === 2, n: k + 1 }))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="파형 검증: 신호 파형 위로 커서가 지나가며 검사 결과가 통과와 실패로 찍히는 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="10" class="frame" />
    <line x1="4" y1="17" x2="220" y2="17" class="sep" />
    <circle cx="13" cy="10.5" r="2" class="dot" />
    <circle cx="19.5" cy="10.5" r="2" class="dot" />
    <text x="27" y="10.8" class="title">tb_top · wave</text>
    <line x1="58" y1="17" x2="58" y2="108" class="sep" />
    <g class="grid">
      <line v-for="x in grid" :key="x" :x1="x" y1="20" :x2="x" y2="102" />
    </g>

    <g class="names">
      <text x="12" y="28">clk</text>
      <text x="12" y="44">rst_n</text>
      <text x="12" y="60">valid</text>
      <text x="12" y="76">data[7:0]</text>
      <text x="12" y="92" class="dim">assert</text>
    </g>

    <g class="waves">
      <path :d="clk" />
      <path :d="`M${T0} 49H77V39H${T1}`" />
      <path :d="`M${T0} 65H82V55H102V65H112V55H142V65H152V55H182V65H197V55H${T1}`" />
      <path :d="busTop" />
      <path :d="busBot" />
      <path d="M139 71H160M139 81H160" class="bad" />
    </g>
    <g class="hex">
      <text v-for="d in data" :key="d.v" :x="d.x" y="76.3" :class="{ bad: d.v === 'C4' }">{{ d.v }}</text>
    </g>

    <g v-for="m in marks" :key="m.n" :class="['mk', 'm' + m.n, m.fail ? 'fail' : 'ok']">
      <template v-if="m.fail">
        <rect :x="m.x - 5" y="87" width="10" height="10" rx="2" />
        <path :d="`M${m.x - 2.3} 89.7l4.6 4.6m0-4.6l-4.6 4.6`" />
      </template>
      <template v-else>
        <circle :cx="m.x" cy="92" r="5" />
        <path :d="`M${m.x - 2.5} 92.2l1.8 1.9 3.3-3.9`" />
      </template>
    </g>

    <g class="cursor">
      <line :x1="T0" y1="20" :x2="T0" y2="104" />
      <path :d="`M${T0 - 3} 18h6l-3 4z`" />
    </g>
  </svg>
</template>

<style scoped>
text { dominant-baseline: central; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.frame { fill: var(--surface); stroke: var(--border-strong); }
.sep { stroke: var(--border); }
.dot { fill: var(--surface-3); }
.title { font-size: 6.5px; fill: var(--text-3); }
.grid line { stroke: var(--border); stroke-width: 0.5; stroke-dasharray: 1 2.5; }
.names text { font-size: 7.5px; fill: var(--text-2); }
.names .dim { fill: var(--text-3); }
.waves path { fill: none; stroke: var(--ok); stroke-width: 1.3; stroke-linejoin: round; }
.waves path.bad { stroke: var(--fail); stroke-width: 1.8; }
.hex text { font-size: 6.5px; fill: var(--text-2); text-anchor: middle; }
.hex text.bad { fill: var(--fail); font-weight: 700; }
.mk { transform-box: fill-box; transform-origin: center; }
.mk path { fill: none; stroke: var(--surface); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.mk.ok circle { fill: var(--ok); }
.mk.fail rect { fill: var(--fail); }
.cursor line { stroke: var(--accent); stroke-width: 1.2; }
.cursor path { fill: var(--accent); }

/* 7초 주기: 0~88% 커서가 왼쪽 → 오른쪽, 지나간 자리에서 assertion 이 튀어나옴, 96~100% 모두 사라짐 */
.cursor { transform: translateX(150px); animation: sweep 7s linear infinite; }
.m1 { animation: pop1 7s linear infinite; }
.m2 { animation: pop2 7s linear infinite; }
.m3 { animation: pop3 7s linear infinite; }
.m4 { animation: pop4 7s linear infinite; }
.m5 { animation: pop5 7s linear infinite; }
@keyframes sweep {
  0% { transform: translateX(0); opacity: 1; }
  88% { transform: translateX(150px); opacity: 1; }
  96% { transform: translateX(150px); opacity: 1; }
  100% { transform: translateX(150px); opacity: 0; }
}
@keyframes pop1 { 0%, 22% { opacity: 0; transform: scale(0.3); } 24% { opacity: 1; transform: scale(1.2); } 26%, 96% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }
@keyframes pop2 { 0%, 36.7% { opacity: 0; transform: scale(0.3); } 38.7% { opacity: 1; transform: scale(1.2); } 40.7%, 96% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }
@keyframes pop3 { 0%, 51.3% { opacity: 0; transform: scale(0.3); } 53.3% { opacity: 1; transform: scale(1.3); } 56%, 96% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }
@keyframes pop4 { 0%, 66% { opacity: 0; transform: scale(0.3); } 68% { opacity: 1; transform: scale(1.2); } 70%, 96% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }
@keyframes pop5 { 0%, 80.7% { opacity: 0; transform: scale(0.3); } 82.7% { opacity: 1; transform: scale(1.2); } 84.7%, 96% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }
/* 모션 줄이기: 커서는 끝에, assertion 은 모두 보이는 정지 화면 */
@media (prefers-reduced-motion: reduce) {
  .cursor, .mk { animation: none; }
}
</style>
