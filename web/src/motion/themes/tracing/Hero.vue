<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 왼쪽은 서비스 상자 4개를 지나는 요청 점, 오른쪽은 점과 맞춰 한 줄씩 쌓이는 폭포 그림
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

const names = ['게이트웨이', '주문', '결제', 'DB']
const cys = [26, 48, 70, 92]
const services = names.map((name, i) => ({ name, x: 10 + i * 7, cy: cys[i] }))
// 서비스 i 의 바닥에서 내려가 다음 서비스 왼쪽 끝으로 이어지는 연결선
const links = services.slice(0, -1).map((s, i) => `M${s.x + 4} ${s.cy + 8}V${cys[i + 1]}H${services[i + 1].x}`)
// 폭포 막대: 부모 구간이 자식 구간을 감싸도록 점점 안쪽으로
const spans = [
  { x: 88, w: 120 },
  { x: 97, w: 100 },
  { x: 107, w: 78 },
  { x: 119, w: 50 },
].map((b, i) => ({ ...b, cy: cys[i] }))
const ticks = Array.from({ length: 10 }, (_, k) => 88 + k * 13.3)
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="요청이 게이트웨이, 주문, 결제, DB 를 차례로 지나며 구간 막대가 폭포처럼 쌓이는 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <!-- 시간 눈금 -->
    <line x1="86" y1="13" x2="212" y2="13" class="ruler" />
    <line v-for="(t, k) in ticks" :key="k" :x1="t" :y1="k % 5 === 0 ? 8.5 : 10.5" :x2="t" y2="13" class="ruler" />
    <!-- 서비스와 연결선 -->
    <path v-for="(d, i) in links" :key="'l' + i" :d="d" class="link" />
    <g v-for="(s, i) in services" :key="s.name">
      <line :x1="s.x + 48" :y1="s.cy" x2="85" :y2="s.cy" class="guide" />
      <rect :x="s.x" :y="s.cy - 8" width="48" height="16" rx="4" class="svc" />
      <text :x="s.x + 27" :y="s.cy" class="svc-name">{{ s.name }}</text>
      <rect :x="spans[i].x" :y="s.cy - 4" :width="spans[i].w" height="8" rx="2" class="ghost" />
      <rect :x="spans[i].x" :y="s.cy - 4" :width="spans[i].w" height="8" rx="2" :class="['span', 'r' + i]" />
    </g>
    <circle cx="0" cy="0" r="2.6" class="dot" />
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.ruler { stroke: var(--border-strong); stroke-width: 1; }
.link { fill: none; stroke: var(--border-strong); stroke-width: 1.4; }
.guide { stroke: var(--border); stroke-width: 1; stroke-dasharray: 2 2; }
.svc { fill: var(--surface); stroke: var(--border-strong); }
.svc-name { fill: var(--text-2); font-size: 7px; text-anchor: middle; dominant-baseline: central; }
.ghost { fill: none; stroke: var(--border); stroke-dasharray: 3 2; }
.span { fill: var(--accent); transform-box: fill-box; transform-origin: left center; }
.r3 { fill: var(--accent-ink); }
.r0 { animation: r0 8s ease-out infinite; }
.r1 { animation: r1 8s ease-out infinite; }
.r2 { animation: r2 8s ease-out infinite; }
.r3 { animation: r3 8s ease-out infinite; }
.dot { fill: var(--accent); stroke: var(--surface); stroke-width: 1; transform: translate(35px, 92px); animation: travel 8s linear infinite; }

/* 점이 서비스 i 에 닿는 순간 i 번째 막대가 자라기 시작 */
@keyframes r0 { 0%, 3% { transform: scaleX(0); opacity: 1; } 15% { transform: scaleX(1); } 84% { transform: scaleX(1); opacity: 1; } 94%, 100% { transform: scaleX(1); opacity: 0; } }
@keyframes r1 { 0%, 17% { transform: scaleX(0); opacity: 1; } 29% { transform: scaleX(1); } 84% { transform: scaleX(1); opacity: 1; } 94%, 100% { transform: scaleX(1); opacity: 0; } }
@keyframes r2 { 0%, 31% { transform: scaleX(0); opacity: 1; } 43% { transform: scaleX(1); } 84% { transform: scaleX(1); opacity: 1; } 94%, 100% { transform: scaleX(1); opacity: 0; } }
@keyframes r3 { 0%, 45% { transform: scaleX(0); opacity: 1; } 57% { transform: scaleX(1); } 84% { transform: scaleX(1); opacity: 1; } 94%, 100% { transform: scaleX(1); opacity: 0; } }
@keyframes travel {
  0% { transform: translate(14px, 26px); opacity: 0; }
  3% { transform: translate(14px, 26px); opacity: 1; }
  8% { transform: translate(14px, 26px); }
  14% { transform: translate(14px, 48px); }
  17% { transform: translate(21px, 48px); }
  22% { transform: translate(21px, 48px); }
  28% { transform: translate(21px, 70px); }
  31% { transform: translate(28px, 70px); }
  36% { transform: translate(28px, 70px); }
  42% { transform: translate(28px, 92px); }
  45% { transform: translate(35px, 92px); opacity: 1; }
  62% { transform: translate(35px, 92px); opacity: 1; }
  68%, 100% { transform: translate(35px, 92px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .span, .dot { animation: none; } }
</style>
