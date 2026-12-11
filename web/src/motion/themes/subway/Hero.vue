<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 세 노선이 환승역 2곳에서 만나는 작은 노선도. 열차가 각 직선 구간을 오감
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="세 노선이 두 환승역에서 만나는 지하철 노선도" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 노선 -->
    <line x1="84" y1="14" x2="84" y2="98" class="line l2" />
    <line x1="100" y1="96" x2="180" y2="16" class="line l3" />
    <line x1="16" y1="56" x2="208" y2="56" class="line l1" />

    <!-- 일반역 -->
    <circle cx="40" cy="56" r="3.6" class="st s1" />
    <circle cx="184" cy="56" r="3.6" class="st s1" />
    <circle cx="84" cy="24" r="3.6" class="st s2" />
    <circle cx="84" cy="90" r="3.6" class="st s2" />
    <circle cx="116" cy="80" r="3.6" class="st s3" />
    <circle cx="164" cy="32" r="3.6" class="st s3" />

    <!-- 열차 (환승역보다 아래에 그려 겹원이 늘 보이게) -->
    <g class="train ta">
      <rect x="-11" y="-3.6" width="10.2" height="7.2" rx="2.4" class="car c1" />
      <rect x="0.8" y="-3.6" width="10.2" height="7.2" rx="2.4" class="car c1" />
    </g>
    <g class="train tb">
      <g transform="rotate(90)">
        <rect x="-11" y="-3.6" width="10.2" height="7.2" rx="2.4" class="car c2" />
        <rect x="0.8" y="-3.6" width="10.2" height="7.2" rx="2.4" class="car c2" />
      </g>
    </g>
    <g class="train tc">
      <g transform="rotate(-45)">
        <rect x="-11" y="-3.6" width="10.2" height="7.2" rx="2.4" class="car c3" />
        <rect x="0.8" y="-3.6" width="10.2" height="7.2" rx="2.4" class="car c3" />
      </g>
    </g>

    <!-- 환승역: 겹원 -->
    <g class="xfer">
      <circle cx="84" cy="56" r="6.4" class="ring" />
      <circle cx="84" cy="56" r="2.6" class="core" />
      <circle cx="140" cy="56" r="6.4" class="ring" />
      <circle cx="140" cy="56" r="2.6" class="core" />
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.line { stroke-width: 4.5; stroke-linecap: round; }
.l1 { stroke: var(--accent); }
.l2 { stroke: var(--subway-line2); }
.l3 { stroke: var(--subway-line3); }
.st { fill: var(--surface); stroke-width: 2; }
.s1 { stroke: var(--accent); }
.s2 { stroke: var(--subway-line2); }
.s3 { stroke: var(--subway-line3); }
.car { fill: var(--surface); stroke-width: 1.6; }
.c1 { stroke: var(--accent-ink); }
.c2 { stroke: var(--subway-line2); }
.c3 { stroke: var(--subway-line3); }
.ring { fill: var(--surface); stroke: var(--text); stroke-width: 2; }
.core { fill: none; stroke: var(--text); stroke-width: 1.4; }

.ta { transform: translate(40px, 56px); animation: run-a 11s ease-in-out infinite alternate; }
.tb { transform: translate(84px, 24px); animation: run-b 7s ease-in-out -2s infinite alternate; }
.tc { transform: translate(116px, 80px); animation: run-c 8s ease-in-out -5s infinite alternate; }
@keyframes run-a {
  0%, 8% { transform: translate(40px, 56px); }
  24%, 32% { transform: translate(84px, 56px); }
  52%, 60% { transform: translate(140px, 56px); }
  92%, 100% { transform: translate(184px, 56px); }
}
@keyframes run-b {
  0%, 10% { transform: translate(84px, 24px); }
  42%, 58% { transform: translate(84px, 56px); }
  90%, 100% { transform: translate(84px, 90px); }
}
@keyframes run-c {
  0%, 10% { transform: translate(116px, 80px); }
  42%, 58% { transform: translate(140px, 56px); }
  90%, 100% { transform: translate(164px, 32px); }
}
@media (prefers-reduced-motion: reduce) {
  .ta, .tb, .tc { animation: none; }
  .ta { transform: translate(62px, 56px); }
  .tb { transform: translate(84px, 76px); }
  .tc { transform: translate(152px, 44px); }
}
</style>
