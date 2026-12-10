<script setup lang="ts">
// Spin coating 로더 (§7.9 모션 사양). 한 바퀴(6.4초):
//   측면(2.5D) 스테이지 → 노즐이 PR 방울을 떨어뜨림 → 회전하며 퍼짐 → bake(핫플레이트 + 김) → 시점이 위로 올라가 웨이퍼 상단
// 웨이퍼는 원을 세로로 눌러(scaleY) 측면 타원으로 그리고, 시점 전환은 그 눌림을 푸는 것으로 표현한다 (SVG + CSS 만).
// idle: 측면 빈 스테이지 / running: 반복 / done: 상단에서 본 균일한 막 / error: 상단 + 흐린 막
import { useId } from 'vue'
import type { LoaderProps } from '../../types'

withDefaults(defineProps<LoaderProps>(), {
  state: 'running',
  size: 44,
})
const gid = `pr-${useId()}`
</script>

<template>
  <svg
    class="coater"
    :class="state"
    :width="size"
    :height="size"
    viewBox="0 0 44 44"
    role="img"
    :aria-label="state === 'running' ? '분석 중' : state === 'done' ? '분석 완료' : state === 'error' ? '분석 오류' : '대기'"
  >
    <defs>
      <radialGradient :id="gid" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FAC775" />
        <stop offset="70%" stop-color="#EF9F27" />
        <stop offset="100%" stop-color="#BA7517" />
      </radialGradient>
    </defs>

    <g class="scene">
      <!-- 스테이지 (측면에서만 보임): 모터 블록 + 척 축 + 핫플레이트 발열선 -->
      <g class="stage">
        <rect class="motor" x="11" y="35" width="22" height="5" rx="1.2" />
        <rect class="shaft" x="20" y="28.5" width="4" height="7" />
        <line class="heater" x1="6" y1="31.2" x2="38" y2="31.2" />
      </g>

      <!-- 웨이퍼: 측면에서는 눌린 타원, 시점이 올라가면 원 -->
      <g class="disk">
        <circle class="rim" cx="22" cy="25" r="18" />
        <circle class="wafer" cx="22" cy="22" r="18" />
        <g class="rotor">
          <circle class="film" cx="22" cy="22" r="17.4" :fill="`url(#${gid})`" />
          <path class="swirl" d="M22 9.5a12.5 12.5 0 0 1 12.5 12.5M22 34.5A12.5 12.5 0 0 1 9.5 22" />
          <path class="notch" d="M20.6 39.6 22 38.2l1.4 1.4" />
        </g>
      </g>

      <!-- 떨어진 PR (퍼지기 전 웅덩이) -->
      <ellipse class="puddle" cx="22" cy="26.4" rx="2.4" ry="1.2" />

      <!-- 노즐과 PR 방울 -->
      <g class="nozzle">
        <path class="arm" d="M3 5.5h17.6" />
        <path class="tip" d="M20.2 4h3.6v4.2l-1.1 1.6h-1.4l-1.1-1.6z" />
      </g>
      <ellipse class="drop" cx="22" cy="11.4" rx="1.3" ry="1.7" />

      <!-- bake 때 올라오는 김 -->
      <path class="steam s1" d="M15 23.5q-1.4-2 0-4t0-4" />
      <path class="steam s2" d="M22 22.5q-1.4-2 0-4t0-4" />
      <path class="steam s3" d="M29 23.5q-1.4-2 0-4t0-4" />
    </g>
  </svg>
</template>

<style scoped>
.coater {
  display: block;
  flex: none;
  --t: 6.4s;
  --heat: #e8743b;
}

/* ---------- 모양 ---------- */
.motor {
  fill: var(--surface-3);
  stroke: var(--border-strong);
  stroke-width: 0.6;
}
.shaft {
  fill: var(--wafer-edge);
}
.heater {
  stroke: var(--heat);
  stroke-width: 1.4;
  stroke-linecap: round;
  opacity: 0;
}
.wafer {
  fill: var(--wafer);
  stroke: var(--wafer-edge);
  stroke-width: 0.8;
}
.rim {
  fill: var(--wafer-edge);
}
.swirl {
  fill: none;
  stroke: #fff;
  stroke-width: 1;
  stroke-linecap: round;
  opacity: 0;
}
.notch {
  fill: none;
  stroke: var(--wafer-edge);
  stroke-width: 0.9;
}
.arm {
  fill: none;
  stroke: var(--text-3);
  stroke-width: 1.4;
  stroke-linecap: round;
}
.tip {
  fill: var(--text-2);
}
.drop,
.puddle {
  fill: #ef9f27;
  opacity: 0;
}
.steam {
  fill: none;
  stroke: var(--text-3);
  stroke-width: 0.9;
  stroke-linecap: round;
  opacity: 0;
}

/* 모든 변형의 기준점: 웨이퍼 중심 (22, 22) */
.disk,
.rotor,
.film,
.stage,
.nozzle,
.drop,
.puddle,
.steam {
  transform-box: view-box;
  transform-origin: 22px 22px;
}

/* ---------- 정지 상태 ---------- */
/* 기본(idle) = 측면에서 본 빈 스테이지 */
.disk {
  transform: translate(0, 5px) scale(1, 0.24);
}
.film {
  transform: scale(0);
  opacity: 0;
}
.nozzle {
  opacity: 0;
}

/* done / error = 위에서 본 웨이퍼 */
.done .disk,
.error .disk {
  transform: none;
}
.done .stage,
.error .stage,
.done .rim,
.error .rim {
  opacity: 0;
}
.done .film {
  transform: scale(1);
  opacity: 0.62;
}
.error .film {
  transform: scale(1);
  opacity: 0.22;
}

/* ---------- 진행 중: 한 바퀴 ---------- */
.running .scene {
  animation: scene var(--t) linear infinite;
}
.running .nozzle {
  animation: nozzle var(--t) ease-in-out infinite;
}
.running .drop {
  animation: drop var(--t) ease-in infinite;
}
.running .puddle {
  animation: puddle var(--t) ease-out infinite;
}
.running .film {
  animation: film var(--t) cubic-bezier(0.2, 0.7, 0.3, 1) infinite;
}
.running .rotor {
  animation: spin var(--t) linear infinite;
}
.running .swirl {
  animation: swirl var(--t) linear infinite;
}
.running .heater {
  animation: heater var(--t) ease-in-out infinite;
}
.running .steam {
  animation: steam var(--t) ease-out infinite;
}
.running .steam.s2 {
  animation-delay: 0.25s;
}
.running .steam.s3 {
  animation-delay: 0.5s;
}
.running .stage,
.running .rim {
  animation: side-only var(--t) ease-in-out infinite;
}
.running .disk {
  animation: tilt var(--t) cubic-bezier(0.45, 0, 0.25, 1) infinite;
}

/* 0~4%: 나타남 · 93~99%: 사라진 뒤 처음으로 */
@keyframes scene {
  0% {
    opacity: 0;
  }
  4%,
  93% {
    opacity: 1;
  }
  99%,
  100% {
    opacity: 0;
  }
}
/* 4~10%: 노즐이 내려옴 · 22~32%: 올라가며 빠짐 */
@keyframes nozzle {
  0%,
  4% {
    transform: translateY(-10px);
    opacity: 0;
  }
  10%,
  22% {
    transform: translateY(0);
    opacity: 1;
  }
  32%,
  100% {
    transform: translateY(-12px);
    opacity: 0;
  }
}
/* 11~19%: 방울이 웨이퍼 중심으로 떨어짐 */
@keyframes drop {
  0%,
  10% {
    transform: translateY(0);
    opacity: 0;
  }
  11% {
    transform: translateY(0);
    opacity: 1;
  }
  19% {
    transform: translateY(14.6px);
    opacity: 1;
  }
  20.5%,
  100% {
    transform: translateY(14.6px);
    opacity: 0;
  }
}
/* 20~40%: 웅덩이가 생겼다가 퍼지며 사라짐 */
@keyframes puddle {
  0%,
  19% {
    opacity: 0;
    transform: scale(0.4);
  }
  21%,
  28% {
    opacity: 1;
    transform: scale(1);
  }
  40%,
  100% {
    opacity: 0;
    transform: scale(2.2, 1);
  }
}
/* 24~46%: 회전하며 막이 가장자리까지 · 64~70%: bake 뒤 조금 짙어짐 */
@keyframes film {
  0%,
  23% {
    transform: scale(0.06);
    opacity: 0;
  }
  25% {
    transform: scale(0.12);
    opacity: 0.95;
  }
  46%,
  62% {
    transform: scale(1);
    opacity: 0.85;
  }
  70%,
  100% {
    transform: scale(1);
    opacity: 0.7;
  }
}
/* 24~48%: 4바퀴 회전 (360 의 배수라 처음으로 돌아가도 끊기지 않음) */
@keyframes spin {
  0%,
  24% {
    transform: rotate(0deg);
  }
  48%,
  100% {
    transform: rotate(1440deg);
  }
}
@keyframes swirl {
  0%,
  26% {
    opacity: 0;
  }
  32%,
  42% {
    opacity: 0.6;
  }
  50%,
  100% {
    opacity: 0;
  }
}
/* 50~68%: 핫플레이트 발열 */
@keyframes heater {
  0%,
  48% {
    opacity: 0;
  }
  53%,
  64% {
    opacity: 0.9;
  }
  70%,
  100% {
    opacity: 0;
  }
}
/* 52~66%: 김이 올라오며 흐려짐 */
@keyframes steam {
  0%,
  51% {
    transform: translateY(1px);
    opacity: 0;
  }
  55% {
    transform: translateY(-1px);
    opacity: 0.75;
  }
  66%,
  100% {
    transform: translateY(-8px);
    opacity: 0;
  }
}
/* 측면에서만 보이는 것 (스테이지, 웨이퍼 두께): 시점이 올라가면 사라짐 */
@keyframes side-only {
  0%,
  68% {
    opacity: 1;
  }
  76%,
  97% {
    opacity: 0;
  }
  98%,
  100% {
    opacity: 1;
  }
}
/* 68~80%: 시점이 위로 → 웨이퍼 상단 · 97~98%: 보이지 않을 때 측면으로 되돌림 */
@keyframes tilt {
  0%,
  68% {
    transform: translate(0, 5px) scale(1, 0.24);
  }
  80%,
  97% {
    transform: translate(0, 0) scale(1, 1);
  }
  98%,
  100% {
    transform: translate(0, 5px) scale(1, 0.24);
  }
}

/* 모션 줄이기: 측면에서 노즐이 PR 을 떨어뜨린 순간으로 멈춤 (done 은 상단, idle 은 빈 스테이지라 구분됨) */
@media (prefers-reduced-motion: reduce) {
  .running .scene,
  .running .nozzle,
  .running .drop,
  .running .puddle,
  .running .film,
  .running .rotor,
  .running .swirl,
  .running .heater,
  .running .steam,
  .running .stage,
  .running .rim,
  .running .disk {
    animation: none;
  }
  .running .nozzle,
  .running .puddle {
    opacity: 1;
  }
}
</style>
