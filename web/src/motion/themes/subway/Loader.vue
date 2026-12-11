<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 지하 터널을 지나 역에 도착하는 열차를 2.5D 장면 2개로 보여 줌.
//   ① 터널 안 정면: 터널 고리가 소실점으로 모이고 열차 앞모습이 다가옴
//   ② 비스듬한 옆: 열차(둥근 직육면체)가 터널 입구에서 빠져나와 승강장에 서고, 문이 열리고 사람이 내림
// 6초 한 바퀴, 장면은 서서히 바뀜(깜빡임 없음).
// 대기 = ① 정지(멀리 있는 열차), 완료 = ② 마지막 장면(문 열림·하차) + ✓, 오류 = ① 터널에 멈춤 + ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '출발 대기', running: '운행 중', done: '종착 도착', error: '운행 중단' })[props.state])

/** 소실점(터널 안쪽)을 중심으로 줄인 터널 고리 */
const RINGS = [0.68, 0.44, 0.24]
const ring = (k: number) => `translate(20 19) scale(${k}) translate(-20 -19)`

/** 옆모습 열차의 문 두 개 (x = 문 왼쪽 끝). 문마다 한 사람이 내림 */
const DOORS = [
  { x: 17, step: -1.2 },
  { x: 25, step: 1.4 },
]
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <!-- ① 터널 안 정면 -->
    <g class="scene s1">
      <path d="M4 37V18a16 16 0 0 1 32 0v19z" class="tunnel" />
      <path v-for="k in RINGS" :key="k" d="M4 37V18a16 16 0 0 1 32 0v19" :transform="ring(k)" class="ring" />
      <circle cx="20" cy="19" r="2.2" class="depth" />
      <path d="M12 37 19 21M28 37 21 21" class="rail" />
      <g class="t1">
        <rect x="12" y="16.5" width="16" height="17.5" rx="5" class="car" />
        <rect x="14.5" y="19.5" width="11" height="6" rx="2" class="win" />
        <circle cx="15.8" cy="30.2" r="1.4" class="light" />
        <circle cx="24.2" cy="30.2" r="1.4" class="light" />
      </g>
    </g>

    <!-- ② 비스듬한 옆: 터널 입구 → 승강장 도착 → 문 열림 → 하차 -->
    <g class="scene s2">
      <g transform="translate(0 -3)">
        <path d="M0 29H40" class="track" />
        <g class="t2">
          <!-- 둥근 직육면체: 지붕 · 앞면 · 옆면 (같은 색 테두리 + 둥근 이음으로 모서리를 굴림) -->
          <path d="M12.5 20 15.3 17.4H34.6L32 20z" class="roof round" />
          <path d="M32 20 34.6 17.4V25.6L32 28.2z" class="nose round" />
          <rect x="12" y="19.6" width="20.4" height="8.8" rx="2.6" class="car" />
          <path d="M13 26.6H31.4" class="skirt" />
          <rect x="13.2" y="21.4" width="3" height="2.8" rx=".9" class="win" />
          <rect x="21" y="21.4" width="3" height="2.8" rx=".9" class="win" />
          <rect x="29" y="21.4" width="2.4" height="2.8" rx=".9" class="win" />
          <g v-for="d in DOORS" :key="d.x">
            <rect :x="d.x" y="21" width="3" height="6.6" rx=".5" class="gap" />
            <rect :x="d.x" y="21" width="1.5" height="6.6" class="leaf leaf-l" />
            <rect :x="d.x + 1.5" y="21" width="1.5" height="6.6" class="leaf leaf-r" />
          </g>
        </g>
        <!-- 터널 입구 벽 (구멍은 evenodd): 열차가 이 뒤에서 나옴 -->
        <path d="M0 5h10v24H0zM2 28.5v-7a3 3 0 0 1 6 0v7z" fill-rule="evenodd" class="portal" />
        <path d="M4 33l3-3h33v3H4z" class="plat-top" />
        <rect x="4" y="33" width="36" height="4" class="plat" />
        <path d="M8 30.6H39" class="edge" />
        <!-- 내리는 사람 (머리 + 몸통) -->
        <g v-for="(d, i) in DOORS" :key="`p${d.x}`" :class="['person', `p${i + 1}`]" :style="{ '--step': `${d.step}px` }">
          <circle :cx="d.x + 1.5" cy="22.6" r="1.05" />
          <rect :x="d.x + 0.6" y="23.9" width="1.8" height="3.2" rx=".9" />
        </g>
      </g>
    </g>

    <!-- 완료 · 오류 표시 (오른쪽 위: 두 장면 모두 비어 있는 자리) -->
    <g v-if="state === 'done'" class="badge ok">
      <circle cx="31" cy="7.5" r="6" />
      <path d="M28.2 7.7l1.9 1.9 3.8-4" />
    </g>
    <g v-else-if="state === 'error'" class="badge fail">
      <circle cx="31" cy="7.5" r="6" />
      <path d="M28.8 5.3l4.4 4.4M33.2 5.3l-4.4 4.4" />
    </g>
  </svg>
</template>

<style scoped>
/* ---- 그림 */
.tunnel { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1; }
.ring { fill: none; stroke: var(--border-strong); stroke-width: 1.4; opacity: 0.8; }
.depth { fill: var(--text-3); opacity: 0.55; }
.rail { fill: none; stroke: var(--border-strong); stroke-width: 0.9; }
.track { stroke: var(--border-strong); stroke-width: 1; }
.car { fill: var(--accent); }
.roof { fill: color-mix(in srgb, var(--accent) 60%, var(--surface)); }
.nose { fill: var(--accent-ink); }
.round { stroke-width: 1.2; stroke-linejoin: round; }
.roof.round { stroke: color-mix(in srgb, var(--accent) 60%, var(--surface)); }
.nose.round { stroke: var(--accent-ink); }
.skirt { stroke: var(--accent-ink); stroke-width: 0.6; opacity: 0.6; }
.win { fill: var(--surface); opacity: 0.92; }
.light { fill: var(--surface); }
.gap { fill: var(--surface-2); }
.leaf { fill: var(--accent-ink); stroke: var(--accent); stroke-width: 0.3; }
.portal { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 0.8; }
.plat-top { fill: var(--surface-2); stroke: var(--border); stroke-width: 0.6; }
.plat { fill: var(--surface-3); }
.edge { stroke: var(--border-strong); stroke-width: 0.8; stroke-dasharray: 1.6 1.2; }
.person { fill: var(--text-2); }

/* 소실점 쪽으로 줄이는 원점 (viewBox 좌표) */
.t1 { transform-origin: 20px 19px; }

/* ---- 정지 화면 (대기 · 완료 · 오류) */
.scene { opacity: 0; }
.idle .s1,
.error .s1,
.done .s2 { opacity: 1; }
.idle .t1 { transform: scale(0.32); }
.idle .car,
.error .car { fill: var(--text-3); }
.error .t1 { transform: scale(0.55); }
.error .rail { stroke: var(--fail); }
.person { opacity: 0; }
/* 완료 = 마지막 장면: 문 열림 · 사람이 승강장에 섬 */
.done .leaf-l { transform: translateX(-1.3px); }
.done .leaf-r { transform: translateX(1.3px); }
.done .person { opacity: 1; transform: translate(var(--step), 6.3px); }

.badge circle { stroke: var(--surface); stroke-width: 1.4; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.badge.ok circle { fill: var(--ok); }
.badge.fail circle { fill: var(--fail); }

/* ---- 진행 중: 6초 한 바퀴
   0~40%  ① 열차가 다가옴
   45~68% ② 터널에서 나와 승강장에 섬
   70~75% 문이 열림, 75~90% 사람이 내림, 그대로 잠시 */
.running .s1 { animation: view1 6s linear infinite; }
.running .s2 { animation: view2 6s linear infinite; }
.running .t1 { animation: approach 6s ease-in infinite; }
.running .t2 { animation: arrive 6s ease-out infinite; }
.running .leaf-l { animation: open-l 6s ease-in-out infinite; }
.running .leaf-r { animation: open-r 6s ease-in-out infinite; }
.running .p1 { animation: step-off 6s ease-out infinite; }
.running .p2 { animation: step-off 6s ease-out infinite; animation-delay: 0.25s; }

@keyframes view1 {
  0%, 40% { opacity: 1; }
  45%, 95% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes view2 {
  0%, 40% { opacity: 0; }
  45%, 95% { opacity: 1; }
  100% { opacity: 0; }
}
/* ① 소실점에서 앞으로 다가옴 */
@keyframes approach {
  0% { transform: scale(0.12); }
  36%, 100% { transform: scale(1); }
}
/* ② 터널 입구 뒤에서 빠져나와 승강장에 섬 */
@keyframes arrive {
  0%, 42% { transform: translateX(-24px); }
  68%, 100% { transform: translateX(0); }
}
@keyframes open-l {
  0%, 70% { transform: translateX(0); }
  75%, 100% { transform: translateX(-1.3px); }
}
@keyframes open-r {
  0%, 70% { transform: translateX(0); }
  75%, 100% { transform: translateX(1.3px); }
}
/* 문 안에서 나타나 앞으로 내려서 승강장에 섬 */
@keyframes step-off {
  0%, 74% { opacity: 0; transform: translate(0, 0); }
  79% { opacity: 1; transform: translate(0, 0.6px); }
  90%, 100% { opacity: 1; transform: translate(var(--step), 6.3px); }
}

/* 모션 줄이기: 마지막 장면(문 열림 · 하차)으로 고정 */
@media (prefers-reduced-motion: reduce) {
  .running .s1,
  .running .t1,
  .running .t2,
  .running .leaf-l,
  .running .leaf-r,
  .running .p1,
  .running .p2 { animation: none; }
  .running .s1 { opacity: 0; }
  .running .s2 { animation: none; opacity: 1; }
  .running .leaf-l { transform: translateX(-1.3px); }
  .running .leaf-r { transform: translateX(1.3px); }
  .running .person { opacity: 1; transform: translate(var(--step), 6.3px); }
}
</style>
