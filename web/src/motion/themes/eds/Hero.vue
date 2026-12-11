<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 척 위의 웨이퍼, 그 위 프로브 카드가 칩을 한 칸씩 옮겨 가며 찍고
// 칩이 양품(초록)·불량(빨강 + 잉크 점)으로 갈린다. 정해진 장식 패턴이며 한 바퀴 돌면 다시 시작한다.
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

// 웨이퍼 좌표 (중심 0,0 / 반지름 58) — 그룹에서 세로로 눌러 비스듬히 보이게 한다
const WR = 58
const inside = (x: number, y: number) =>
  [[x - 5, y - 5], [x + 5, y - 5], [x - 5, y + 5], [x + 5, y + 5]].every(([px, py]) => Math.hypot(px, py) <= WR - 2)
const sq = (x: number, y: number) => `M${x - 5} ${y - 5}h10v10h-10z`

// 이번에 찍는 줄: 가운데 줄의 6칸, 결과는 고정 패턴
const TESTED = [-30, -18, -6, 6, 18, 30]
const RESULT: Array<'ok' | 'fail'> = ['ok', 'ok', 'fail', 'ok', 'ok', 'ok']

const dies = (() => {
  let muted = ''
  let ok = ''
  let fail = ''
  const ink: Array<[number, number]> = []
  for (let j = -3; j <= 3; j++) {
    for (let k = -5; k <= 4; k++) {
      const x = 12 * k + 6
      const y = 12 * j
      if (!inside(x, y)) continue
      if (j === 0 && TESTED.includes(x)) continue
      if (j < 0) {
        // 이미 검사한 줄: 장식용 양품·불량 배치
        if ((k * 7 + j * 3 + 40) % 9 === 0) { fail += sq(x, y); ink.push([x, y]) } else ok += sq(x, y)
      } else muted += sq(x, y)
    }
  }
  return { muted, ok, fail, ink }
})()
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="EDS 검사: 프로브 카드가 웨이퍼의 칩을 차례로 찍어 양품과 불량을 가리는 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 척 (웨이퍼 받침) -->
    <ellipse cx="112" cy="87" rx="72" ry="19" class="chuck-side" />
    <rect x="40" y="80" width="144" height="7" class="chuck-side" />
    <ellipse cx="112" cy="80" rx="72" ry="19" class="chuck-top" />

    <!-- 웨이퍼와 칩 -->
    <g transform="translate(112 79) scale(1 0.3)">
      <circle r="58" class="wafer" />
      <path :d="dies.muted" class="die-muted" />
      <path :d="dies.ok" class="die-ok done" />
      <path :d="dies.fail" class="die-fail done" />
      <circle v-for="([x, y], i) in dies.ink" :key="'ink' + i" :cx="x" :cy="y" r="2.6" class="ink done" />
      <path v-for="x in TESTED" :key="'t' + x" :d="sq(x, 0)" class="die-muted" />
      <g v-for="(x, i) in TESTED" :key="'r' + x" :class="['result', 'rv' + i]">
        <path :d="sq(x, 0)" :class="RESULT[i] === 'ok' ? 'die-ok' : 'die-fail'" />
        <circle v-if="RESULT[i] === 'fail'" :cx="x" cy="0" r="2.6" class="ink" />
      </g>
    </g>

    <!-- 테스트 헤드 + 프로브 카드 + 바늘 -->
    <g class="head">
      <rect x="109" y="6" width="6" height="27" class="arm" />
      <rect x="92" y="32" width="40" height="12" rx="2" class="block" />
      <rect x="84" y="44" width="56" height="6" rx="2" class="card" />
      <g class="needles">
        <path d="M105 50L111 76M119 50L113 76" class="pin" />
        <path d="M110 74.5L112 77.6L114 74.5Z" class="tip" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.chuck-side { fill: var(--border-strong); }
.chuck-top { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1; }
.wafer { fill: var(--surface); stroke: var(--border-strong); stroke-width: 3; }
.die-muted { fill: var(--border); }
.die-ok { fill: var(--ok); }
.die-fail { fill: var(--fail); }
.done { opacity: 0.55; }
.ink { fill: var(--text); }
.arm { fill: var(--border-strong); }
.block { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1.2; }
.card { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.4; }
.pin { fill: none; stroke: var(--accent-ink); stroke-width: 1.3; stroke-linecap: round; }
.tip { fill: var(--accent-ink); }

/* 8.4초 한 바퀴: 6칸을 1.2초씩 찍고, 잠시 멈춘 뒤 처음으로 */
.head { animation: travel 8.4s ease-in-out infinite; }
.needles { animation: tap 8.4s ease-in-out infinite; }
.result { opacity: 0; }
.rv0 { animation: rv0 8.4s linear infinite; }
.rv1 { animation: rv1 8.4s linear infinite; }
.rv2 { animation: rv2 8.4s linear infinite; }
.rv3 { animation: rv3 8.4s linear infinite; }
.rv4 { animation: rv4 8.4s linear infinite; }
.rv5 { animation: rv5 8.4s linear infinite; }

@keyframes travel {
  0%, 14.29% { transform: translateX(-30px); }
  17.3%, 28.57% { transform: translateX(-18px); }
  31.6%, 42.86% { transform: translateX(-6px); }
  45.9%, 57.14% { transform: translateX(6px); }
  60.1%, 71.43% { transform: translateX(18px); }
  74.4%, 92% { transform: translateX(30px); }
  100% { transform: translateX(-30px); }
}
@keyframes tap {
  0%, 5.4% { transform: translateY(0); }
  6.5%, 8.9% { transform: translateY(2.6px); }
  10%, 19.6% { transform: translateY(0); }
  20.8%, 23.2% { transform: translateY(2.6px); }
  24.3%, 33.9% { transform: translateY(0); }
  35.1%, 37.5% { transform: translateY(2.6px); }
  38.6%, 48.2% { transform: translateY(0); }
  49.4%, 51.8% { transform: translateY(2.6px); }
  52.9%, 62.5% { transform: translateY(0); }
  63.6%, 66% { transform: translateY(2.6px); }
  67.1%, 76.8% { transform: translateY(0); }
  77.9%, 80.3% { transform: translateY(2.6px); }
  81.4%, 100% { transform: translateY(0); }
}
@keyframes rv0 { 0%, 8.9% { opacity: 0; } 10%, 92% { opacity: 1; } 97%, 100% { opacity: 0; } }
@keyframes rv1 { 0%, 23.2% { opacity: 0; } 24.3%, 92% { opacity: 1; } 97%, 100% { opacity: 0; } }
@keyframes rv2 { 0%, 37.5% { opacity: 0; } 38.6%, 92% { opacity: 1; } 97%, 100% { opacity: 0; } }
@keyframes rv3 { 0%, 51.8% { opacity: 0; } 52.9%, 92% { opacity: 1; } 97%, 100% { opacity: 0; } }
@keyframes rv4 { 0%, 66% { opacity: 0; } 67.1%, 92% { opacity: 1; } 97%, 100% { opacity: 0; } }
@keyframes rv5 { 0%, 80.3% { opacity: 0; } 81.4%, 92% { opacity: 1; } 97%, 100% { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .head, .needles, .result { animation: none; }
  .head { transform: translateX(30px); }
  .result { opacity: 1; }
}
</style>
