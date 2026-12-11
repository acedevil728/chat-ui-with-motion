<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
// 왼쪽 회색 프롬프트 토큰, 오른쪽 출력 토큰이 하나씩 생기며 프롬프트 토큰으로 어텐션 호를 그림 (7초 반복)
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const PROMPT = [14, 38, 62, 86] // 토큰 왼쪽 x (폭 20)
const OUTPUT = [122, 146, 170, 194]
const TARGETS = [[0, 3, 1], [1, 0, 2], [3, 2, 0], [2, 1, 3]] // 출력 토큰마다 바라보는 프롬프트 토큰 (센 순)
const WEIGHT = [0.95, 0.6, 0.35]
const arcs = TARGETS.flatMap((ts, k) =>
  ts.map((j, r) => {
    const from = OUTPUT[k] + 10
    const to = PROMPT[j] + 10
    const peak = Math.min(50, 14 + (from - to) * 0.27)
    return {
      key: `${k}-${j}`,
      d: `M${from} 66 Q${(from + to) / 2} ${66 - 2 * peak} ${to} 66`,
      style: { animationDelay: `${0.65 + 1.3 * k + 0.1 * r}s`, opacity: WEIGHT[r], strokeWidth: 1.8 - r * 0.4 },
    }
  }),
)
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="토큰 생성 테마 그림: 출력 토큰이 하나씩 생기며 프롬프트 토큰을 바라봄" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <line x1="112" y1="62" x2="112" y2="84" class="divider" />
    <g class="arcs">
      <path v-for="a in arcs" :key="a.key" :d="a.d" pathLength="1" :style="a.style" />
    </g>
    <g v-for="(x, j) in PROMPT" :key="'p' + j" class="tok prompt">
      <rect :x="x" y="66" width="20" height="14" rx="3" />
      <line :x1="x + 5" y1="73" :x2="x + 15 - (j % 2) * 3" y2="73" />
    </g>
    <g v-for="(x, k) in OUTPUT" :key="'o' + k" :class="['tok', 'out', 'o' + k]">
      <rect :x="x" y="66" width="20" height="14" rx="3" />
      <line :x1="x + 5" y1="73" :x2="x + 15 - (k % 2) * 3" y2="73" />
    </g>
    <g class="caret-move">
      <rect x="119.5" y="65" width="1.8" height="16" rx="0.9" class="caret" />
    </g>
    <text x="60" y="97" class="cap">프롬프트</text>
    <text x="168" y="97" class="cap">출력</text>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.divider { stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 2 3; }
.arcs path { fill: none; stroke: var(--accent); stroke-linecap: round; stroke-dasharray: 1 1; stroke-dashoffset: 0; animation: attend 7s ease-in-out infinite both; }
.tok rect { stroke-width: 1.2; }
.tok line { stroke-width: 2; stroke-linecap: round; }
.prompt rect { fill: var(--surface-3); stroke: var(--border-strong); }
.prompt line { stroke: var(--text-3); }
.out { transform-box: fill-box; transform-origin: center; }
.out rect { fill: var(--accent-soft); stroke: var(--accent); }
.out line { stroke: var(--accent-ink); }
.o0 { animation: out0 7s ease-out infinite; }
.o1 { animation: out1 7s ease-out infinite; }
.o2 { animation: out2 7s ease-out infinite; }
.o3 { animation: out3 7s ease-out infinite; }
.caret { fill: var(--accent); animation: blink 1s step-end infinite; }
.caret-move { animation: caret-move 7s linear infinite; }
.cap { font-size: 9px; fill: var(--text-3); text-anchor: middle; }
@keyframes attend {
  0% { stroke-dashoffset: 1; }
  7%, 14% { stroke-dashoffset: 0; }
  22%, 100% { stroke-dashoffset: -1; }
}
@keyframes out0 { 0%, 7% { opacity: 0; transform: translateY(4px); } 11%, 87% { opacity: 1; transform: none; } 93%, 100% { opacity: 0; transform: translateY(4px); } }
@keyframes out1 { 0%, 26% { opacity: 0; transform: translateY(4px); } 30%, 87% { opacity: 1; transform: none; } 93%, 100% { opacity: 0; transform: translateY(4px); } }
@keyframes out2 { 0%, 44% { opacity: 0; transform: translateY(4px); } 48%, 87% { opacity: 1; transform: none; } 93%, 100% { opacity: 0; transform: translateY(4px); } }
@keyframes out3 { 0%, 63% { opacity: 0; transform: translateY(4px); } 67%, 87% { opacity: 1; transform: none; } 93%, 100% { opacity: 0; transform: translateY(4px); } }
@keyframes caret-move {
  0%, 10% { transform: translateX(0); }
  11%, 29% { transform: translateX(24px); }
  30%, 47% { transform: translateX(48px); }
  48%, 66% { transform: translateX(72px); }
  67%, 92% { transform: translateX(96px); }
  93%, 100% { transform: translateX(0); }
}
@keyframes blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .arcs path, .o0, .o1, .o2, .o3, .caret { animation: none; }
  .caret-move { animation: none; transform: translateX(96px); }
}
</style>
