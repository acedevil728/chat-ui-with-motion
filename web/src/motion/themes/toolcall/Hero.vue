<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 모델이 JSON 인자 카드를 도구 3개(검색·DB·코드)로 보내고 결과 카드가 돌아온다
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const tools = [
  { y: 24, name: '검색', fn: 'search()' },
  { y: 56, name: 'DB', fn: 'db.query()' },
  { y: 88, name: '코드', fn: 'read_code()' },
]
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="모델이 도구 세 개에 호출을 보내고 결과를 받는 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="tc-frame" />

    <!-- 모델 -->
    <rect x="12" y="34" width="46" height="44" rx="7" class="tc-model" />
    <text x="35" y="52" class="tc-model-t" text-anchor="middle">모델</text>
    <text x="22" y="66" class="tc-mono tc-brace">{</text>
    <circle cx="30" cy="63.6" r="1.6" class="tc-dot d1" />
    <circle cx="35" cy="63.6" r="1.6" class="tc-dot d2" />
    <circle cx="40" cy="63.6" r="1.6" class="tc-dot d3" />
    <text x="44.5" y="66" class="tc-mono tc-brace">}</text>

    <!-- 호출선 -->
    <line v-for="t in tools" :key="'l' + t.y" x1="58" y1="56" x2="158" :y2="t.y" class="rail" />

    <!-- 도구 -->
    <g v-for="(t, i) in tools" :key="t.y" :class="['tc-tool', 't' + i]">
      <rect x="158" :y="t.y - 12" width="56" height="24" rx="5" class="tool-box" />
      <rect x="158" :y="t.y - 12" width="56" height="24" rx="5" class="tool-hit" />
      <text x="186" :y="t.y - 1" class="tool-t" text-anchor="middle">{{ t.name }}</text>
      <text x="186" :y="t.y + 7.5" class="tc-mono tool-fn" text-anchor="middle">{{ t.fn }}</text>
    </g>

    <!-- 이동하는 카드: 요청(JSON) → , ← 결과 -->
    <g v-for="(t, i) in tools" :key="'c' + t.y">
      <g transform="translate(69 56)">
        <g :class="['tc-card', 'tc-req', 'r' + i]">
          <rect x="-10" y="-6" width="20" height="12" rx="2.5" class="req-box" />
          <text x="0" y="2" class="tc-mono req-t" text-anchor="middle">{…}</text>
        </g>
      </g>
      <g transform="translate(69 56)">
        <g :class="['tc-card', 'tc-res', 's' + i]">
          <rect x="-10" y="-6" width="20" height="12" rx="2.5" class="res-box" />
          <path d="M-3.5 0.2l2.3 2.3 4.6-5" class="res-mark" />
        </g>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.tc-frame { fill: var(--surface-2); stroke: var(--border); }
.tc-mono { font-family: ui-monospace, SFMono-Regular, Consolas, Menlo, monospace; }
.tc-model { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.4; }
.tc-model-t { font-size: 10px; font-weight: 700; fill: var(--accent-ink); }
.tc-brace { font-size: 9px; font-weight: 700; fill: var(--accent); }
.tc-dot { fill: var(--accent); opacity: 0.2; animation: type 2s ease-in-out infinite; }
.d2 { animation-delay: 0.25s; }
.d3 { animation-delay: 0.5s; }
.rail { stroke: var(--border-strong); stroke-width: 1; stroke-dasharray: 3 3; }
.tool-box { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1; }
.tool-hit { fill: none; stroke: var(--accent); stroke-width: 1.6; opacity: 0; animation: hit 6s ease-in-out infinite; }
.t1 .tool-hit { animation-delay: 2s; }
.t2 .tool-hit { animation-delay: 4s; }
.tool-t { font-size: 8.5px; font-weight: 700; fill: var(--text); }
.tool-fn { font-size: 5.5px; fill: var(--text-3); }

.tc-card { opacity: 0; }
.req-box { fill: var(--surface); stroke: var(--accent); stroke-width: 1.1; }
.req-t { font-size: 6px; font-weight: 700; fill: var(--accent-ink); }
.res-box { fill: var(--surface); stroke: var(--ok); stroke-width: 1.1; }
.res-mark { fill: none; stroke: var(--ok); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }

/* 도구별 이동 거리: x 79, y -32 / 0 / +32 (도구 앞까지) */
.r0 { animation: req0 6s ease-in-out infinite; }
.r1 { animation: req1 6s ease-in-out infinite 2s; }
.r2 { animation: req2 6s ease-in-out infinite 4s; }
.s0 { animation: res0 6s ease-in-out infinite; }
.s1 { animation: res1 6s ease-in-out infinite 2s; }
.s2 { animation: res2 6s ease-in-out infinite 4s; }

@keyframes type { 0% { opacity: 0.2; } 15%, 60% { opacity: 1; } 80%, 100% { opacity: 0.2; } }
@keyframes hit { 0%, 30% { opacity: 0; } 38%, 50% { opacity: 1; } 58%, 100% { opacity: 0; } }
@keyframes req0 { 0% { opacity: 0; transform: translate(0, 0); } 5% { opacity: 1; } 32% { opacity: 1; transform: translate(79px, -32px); } 38%, 100% { opacity: 0; transform: translate(79px, -32px); } }
@keyframes req1 { 0% { opacity: 0; transform: translate(0, 0); } 5% { opacity: 1; } 32% { opacity: 1; transform: translate(79px, 0); } 38%, 100% { opacity: 0; transform: translate(79px, 0); } }
@keyframes req2 { 0% { opacity: 0; transform: translate(0, 0); } 5% { opacity: 1; } 32% { opacity: 1; transform: translate(79px, 32px); } 38%, 100% { opacity: 0; transform: translate(79px, 32px); } }
@keyframes res0 { 0%, 46% { opacity: 0; transform: translate(79px, -32px); } 52% { opacity: 1; transform: translate(79px, -32px); } 80% { opacity: 1; transform: translate(0, 0); } 86%, 100% { opacity: 0; transform: translate(0, 0); } }
@keyframes res1 { 0%, 46% { opacity: 0; transform: translate(79px, 0); } 52% { opacity: 1; transform: translate(79px, 0); } 80% { opacity: 1; transform: translate(0, 0); } 86%, 100% { opacity: 0; transform: translate(0, 0); } }
@keyframes res2 { 0%, 46% { opacity: 0; transform: translate(79px, 32px); } 52% { opacity: 1; transform: translate(79px, 32px); } 80% { opacity: 1; transform: translate(0, 0); } 86%, 100% { opacity: 0; transform: translate(0, 0); } }

@media (prefers-reduced-motion: reduce) {
  .tc-dot { animation: none; opacity: 1; }
  .tool-hit { animation: none; opacity: 0; }
  .tc-card { animation: none; }
  .tc-req { opacity: 1; }
  .r0 { transform: translate(40px, -16px); }
  .r1 { transform: translate(40px, 0); }
  .r2 { transform: translate(40px, 16px); }
  .tc-res { opacity: 0; }
}
</style>
