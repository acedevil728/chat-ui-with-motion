<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 구름이 흐르는 산맥, 등산객이 지그재그 길을 올라 정상에 깃발을 꽂음 (반복)
import { computed, useId } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const uid = useId()
// 지그재그 등산로 (keyframes 의 좌표와 같음)
const TRAIL = '82,104 160,96 150,80 96,74 104,58 142,52 134,40 112,36 116,28 120,21'
const POSTS = [
  { x: 109, y: 99 },
  { x: 118, y: 76 },
  { x: 123, y: 55 },
]
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="등산 테마: 등산객이 지그재그 길을 올라 정상에 깃발을 꽂는 그림" class="hero">
    <defs>
      <clipPath :id="uid + '-f'"><rect x="4" y="4" width="216" height="104" rx="14" /></clipPath>
    </defs>
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <g :clip-path="'url(#' + uid + '-f)'">
      <circle cx="190" cy="26" r="8" class="sun" />
      <g class="cloud c1">
        <ellipse cx="40" cy="30" rx="11" ry="4.5" />
        <ellipse cx="46" cy="26" rx="7" ry="5.5" />
        <ellipse cx="35" cy="27.5" rx="5" ry="4" />
      </g>
      <path d="M0 112V76l28-26 28 30h134l16-24 18 16v40Z" class="range" />
      <path d="M40 112l80-94 80 94Z" class="mount" />
      <path d="M120 18l80 94h-58l-14-52Z" class="shade" />
      <path d="M120 18l6 7-3-1-3 3-3-2.5-3.5 1.5Z" class="snow" />
      <polyline :points="TRAIL" class="trail" />
      <g v-for="(p, i) in POSTS" :key="i" class="post">
        <line :x1="p.x" :y1="p.y" :x2="p.x" :y2="p.y - 9" />
        <rect :x="p.x - 5" :y="p.y - 13" width="10" height="6" rx="1.5" />
      </g>
      <g class="cloud c2">
        <ellipse cx="176" cy="42" rx="10" ry="4" />
        <ellipse cx="181" cy="38.5" rx="6" ry="4.5" />
        <ellipse cx="171" cy="40" rx="4.5" ry="3.5" />
      </g>
      <g class="flag">
        <line x1="124.5" y1="24" x2="124.5" y2="8" class="pole" />
        <path d="M124.5 8L135 11.5 124.5 15Z" class="cloth" />
      </g>
      <g class="hiker">
        <g transform="scale(1.3)">
          <g class="bob">
            <line x1="-1" y1="-4.2" x2="-2" y2="0" class="limb" />
            <line x1="1" y1="-4.2" x2="2" y2="0" class="limb" />
            <line x1="3" y1="-7" x2="4.5" y2="0" class="stick" />
            <rect x="-4" y="-8.6" width="2.6" height="4.2" rx="1" class="pack" />
            <rect x="-2" y="-9" width="4" height="5.4" rx="1.5" class="body" />
            <circle cx="0.3" cy="-10.8" r="1.8" class="body" />
          </g>
        </g>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.sun { fill: var(--hiking-sun); }
.cloud { fill: var(--surface); opacity: 0.9; }
.c1 { animation: drift 20s ease-in-out infinite alternate; }
.c2 { animation: drift-back 26s ease-in-out infinite alternate; }
.range { fill: var(--surface-3); }
.mount { fill: var(--accent-soft); stroke: var(--border-strong); stroke-width: 0.8; stroke-linejoin: round; }
.shade { fill: var(--accent); opacity: 0.12; }
.snow { fill: var(--hiking-snow); }
.trail { fill: none; stroke: var(--text-3); stroke-width: 1.2; stroke-dasharray: 2.4 1.8; stroke-linejoin: round; }
.post line { stroke: var(--text-2); stroke-width: 1; }
.post rect { fill: var(--surface); stroke: var(--accent); stroke-width: 1; }
.pole { stroke: var(--text-2); stroke-width: 1.2; stroke-linecap: round; }
.cloth { fill: var(--ok); }
.limb { stroke: var(--text); stroke-width: 1.2; stroke-linecap: round; }
.stick { stroke: var(--text-2); stroke-width: 0.8; stroke-linecap: round; }
.pack { fill: var(--accent); }
.body { fill: var(--text); }
/* 멈춘 화면(모션 줄이기): 정상에 선 등산객과 꽂힌 깃발 */
.hiker { transform: translate(118px, 22px); animation: climb 14s linear infinite; }
.flag { transform-box: view-box; transform-origin: 124.5px 24px; animation: plant 14s ease-out infinite; }
.bob { animation: bob 0.8s ease-in-out infinite alternate; }
@keyframes climb {
  0% { transform: translate(82px, 104px) scaleX(1); opacity: 0; }
  3% { transform: translate(82px, 104px) scaleX(1); opacity: 1; }
  23.1% { transform: translate(160px, 96px) scaleX(1); }
  23.5% { transform: translate(160px, 96px) scaleX(-1); }
  27.9% { transform: translate(150px, 80px) scaleX(-1); }
  41.8% { transform: translate(96px, 74px) scaleX(-1); }
  42.2% { transform: translate(96px, 74px) scaleX(1); }
  46.4% { transform: translate(104px, 58px) scaleX(1); }
  56.2% { transform: translate(142px, 52px) scaleX(1); }
  56.6% { transform: translate(142px, 52px) scaleX(-1); }
  59.9% { transform: translate(134px, 40px) scaleX(-1); }
  65.6% { transform: translate(112px, 36px) scaleX(-1); }
  66% { transform: translate(112px, 36px) scaleX(1); }
  67.9% { transform: translate(116px, 28px) scaleX(1); }
  70% { transform: translate(118px, 22px) scaleX(1); }
  93% { transform: translate(118px, 22px) scaleX(1); opacity: 1; }
  97% { transform: translate(118px, 22px) scaleX(1); opacity: 0; }
  100% { transform: translate(82px, 104px) scaleX(1); opacity: 0; }
}
@keyframes plant {
  0%, 71% { transform: scaleY(0); opacity: 1; }
  77%, 93% { transform: scaleY(1); opacity: 1; }
  97% { transform: scaleY(1); opacity: 0; }
  100% { transform: scaleY(0); opacity: 0; }
}
@keyframes bob { to { transform: translateY(-0.7px); } }
@keyframes drift { to { transform: translateX(16px); } }
@keyframes drift-back { to { transform: translateX(-14px); } }
@media (prefers-reduced-motion: reduce) {
  .hiker, .flag, .bob, .c1, .c2 { animation: none; }
}
</style>
