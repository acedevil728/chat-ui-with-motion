<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 뿌리 "질문"에서 나무가 층마다 자라고, 막힌 가지는 흐려지며 쳐진다.
// 마지막에 답까지의 경로가 강조색으로 칠해지고, 처음으로 돌아가 반복한다 (9초)
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="생각의 나무: 가지를 뻗어 탐색하고 막힌 가지를 쳐낸 뒤 답까지의 경로를 고르는 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <g class="scene">
      <!-- 1층 -->
      <path d="M112 16C112 27 60 27 60 39" pathLength="1" class="edge e1" />
      <g class="p2">
        <path d="M112 16C112 27 164 27 164 39" pathLength="1" class="edge e1" />
        <circle cx="164" cy="39" r="4.5" class="node n1" />
      </g>
      <circle cx="60" cy="39" r="4.5" class="node n1" />

      <!-- 2층 -->
      <g class="p1">
        <path d="M60 39C60 51 30 51 30 63" pathLength="1" class="edge e2" />
        <circle cx="30" cy="63" r="4.5" class="node n2" />
      </g>
      <path d="M60 39C60 51 88 51 88 63" pathLength="1" class="edge e2" />
      <circle cx="88" cy="63" r="4.5" class="node n2" />
      <g class="p2">
        <path d="M164 39C164 51 140 51 140 63" pathLength="1" class="edge e2" />
        <circle cx="140" cy="63" r="4.5" class="node n2" />
      </g>
      <g class="p1">
        <path d="M164 39C164 51 190 51 190 63" pathLength="1" class="edge e2" />
        <circle cx="190" cy="63" r="4.5" class="node n2" />
      </g>

      <!-- 3층 -->
      <g class="p2">
        <path d="M88 63C88 76 66 76 66 89" pathLength="1" class="edge e3" />
        <circle cx="66" cy="89" r="4.5" class="node n3" />
      </g>
      <path d="M88 63C88 76 110 76 110 89" pathLength="1" class="edge e3" />
      <circle cx="110" cy="89" r="4.5" class="node n3" />
      <g class="p2">
        <path d="M140 63C140 76 140 76 140 89" pathLength="1" class="edge e3" />
        <circle cx="140" cy="89" r="4.5" class="node n3" />
      </g>

      <!-- 고른 경로 -->
      <path d="M112 16C112 27 60 27 60 39C60 51 88 51 88 63C88 76 110 76 110 89" pathLength="1" class="path" />
      <g class="goal">
        <circle cx="110" cy="89" r="8.5" class="goal-ring" />
        <circle cx="110" cy="89" r="5" class="goal-dot" />
        <path d="M107.6 89.2l1.7 1.7 3.2-3.4" class="goal-check" />
        <text x="122" y="92.5" class="tag">답</text>
      </g>

      <!-- 뿌리 -->
      <circle cx="112" cy="16" r="5.5" class="root" />
      <text x="122" y="19.5" class="tag">질문</text>
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.edge { fill: none; stroke: var(--border-strong); stroke-width: 1.6; stroke-dasharray: 1 2; }
.node { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.4; }
.root { fill: var(--accent-ink); }
.tag { fill: var(--text-2); font-size: 9px; font-weight: 700; }
.path { fill: none; stroke: var(--accent); stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1 2; }
.goal-ring { fill: none; stroke: var(--accent); stroke-width: 1.4; }
.goal-dot { fill: var(--accent); }
.goal-check { fill: none; stroke: var(--surface); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
/* 정지 화면(움직임 줄이기) = 마지막 장면: 다 자라고, 쳐낸 가지는 흐리게, 경로 강조 */
.p1, .p2 { opacity: 0.18; }

.scene { animation: scene 9s ease-in-out infinite; }
.e1 { animation: e1 9s ease-out infinite; }
.e2 { animation: e2 9s ease-out infinite; }
.e3 { animation: e3 9s ease-out infinite; }
.n1 { animation: n1 9s ease-out infinite; }
.n2 { animation: n2 9s ease-out infinite; }
.n3 { animation: n3 9s ease-out infinite; }
.p1 { animation: p1 9s ease-in-out infinite; }
.p2 { animation: p2 9s ease-in-out infinite; }
.path { animation: path 9s ease-in-out infinite; }
.goal { animation: goal 9s ease-out infinite; }

@keyframes scene { 0% { opacity: 0; } 3%, 90% { opacity: 1; } 97%, 100% { opacity: 0; } }
@keyframes e1 { 0%, 5% { stroke-dashoffset: 1.1; } 13%, 100% { stroke-dashoffset: 0; } }
@keyframes n1 { 0%, 11% { opacity: 0; } 14%, 100% { opacity: 1; } }
@keyframes e2 { 0%, 17% { stroke-dashoffset: 1.1; } 25%, 100% { stroke-dashoffset: 0; } }
@keyframes n2 { 0%, 23% { opacity: 0; } 26%, 100% { opacity: 1; } }
@keyframes p1 { 0%, 31% { opacity: 1; } 38%, 100% { opacity: 0.18; } }
@keyframes e3 { 0%, 41% { stroke-dashoffset: 1.1; } 49%, 100% { stroke-dashoffset: 0; } }
@keyframes n3 { 0%, 47% { opacity: 0; } 50%, 100% { opacity: 1; } }
@keyframes p2 { 0%, 54% { opacity: 1; } 61%, 100% { opacity: 0.18; } }
@keyframes path { 0%, 63% { stroke-dashoffset: 1.1; } 75%, 100% { stroke-dashoffset: 0; } }
@keyframes goal { 0%, 73% { opacity: 0; } 77%, 100% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .scene, .e1, .e2, .e3, .n1, .n2, .n3, .p1, .p2, .path, .goal { animation: none; }
}
</style>
