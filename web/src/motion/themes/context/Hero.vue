<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
// 말풍선 조각이 위에서 컨텍스트 창으로 들어와 블록으로 쌓이고, 창이 가득 차면 가장 오래된 블록이 왼쪽으로 밀려 잘려 나간다.
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))

// 블록 6개가 같은 수명(12초)을 2초씩 어긋나게 산다. 칸은 5개 → 늘 하나는 들어오거나 잘려 나가는 중
const ROLES = [
  { cls: 'user', name: '질문', lines: [18, 12] },
  { cls: 'resp', name: '응답', lines: [20, 16, 10] },
  { cls: 'tool', name: '도구', lines: [14, 18] },
]
const segs = Array.from({ length: 6 }, (_, i) => ({
  i,
  ...ROLES[i % 3],
  // 움직임을 끈 화면에서의 고정 위치 (i=0 이 가장 최근, 오른쪽 끝)
  sx: i < 5 ? (4 - i) * 36 : 0,
}))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="컨텍스트 윈도우 테마 그림: 새 메시지가 창에 쌓이고 가득 차면 오래된 것부터 잘림" class="hero">
    <text x="20" y="28" class="title">컨텍스트 윈도우</text>
    <text x="168" y="28" class="hint">새 메시지 →</text>
    <rect x="20" y="40" width="192" height="60" rx="8" class="frame" />
    <line x1="14" y1="44" x2="14" y2="96" class="cut" />

    <g
      v-for="s in segs"
      :key="s.i"
      :class="['seg', s.cls, { gone: s.i === 5 }]"
      :style="{ '--sx': `${s.sx}px`, animationDelay: `${-s.i * 2}s` }"
    >
      <path d="M33 89l-3 7 9-6z" class="tail" :style="{ animationDelay: `${-s.i * 2}s` }" />
      <rect x="28" y="50" width="32" height="40" rx="4" class="body" />
      <text x="44" y="61" class="name">{{ s.name }}</text>
      <line v-for="(len, k) in s.lines" :key="k" x1="33" :y1="68 + k * 6" :x2="33 + len" :y2="68 + k * 6" class="txt" />
    </g>

    <text x="20" y="109" class="hint">← 가득 차면 오래된 것부터 잘림</text>
  </svg>
</template>

<style scoped>
text { font-family: inherit; }
.title { font-size: 9px; font-weight: 600; fill: var(--text-2); }
.hint { font-size: 7px; fill: var(--text-3); }

.frame { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.4; }
.cut { stroke: var(--text-3); stroke-width: 1; stroke-dasharray: 3 3; }

.seg { --rc: var(--text-3); transform-box: fill-box; transform-origin: 50% 50%; transform: translateX(var(--sx)); animation: ctx-life 12s ease-in-out infinite; }
.seg.user { --rc: var(--text-3); }
.seg.resp { --rc: var(--accent); }
.seg.tool { --rc: var(--info); }
.body { fill: var(--surface); stroke: var(--rc); stroke-width: 1.4; }
.tail { fill: var(--surface); stroke: var(--rc); stroke-width: 1.2; stroke-linejoin: round; opacity: 0; animation: ctx-tail 12s linear infinite; }
.name { font-size: 7px; font-weight: 600; text-anchor: middle; fill: var(--text); }
.txt { stroke: var(--rc); stroke-width: 2; stroke-linecap: round; opacity: 0.7; }

/* 블록 한 개의 일생: 위에서 말풍선으로 들어와 → 오른쪽 끝 칸 → 한 칸씩 왼쪽 → 잘려 나감 */
@keyframes ctx-life {
  0% { transform: translate(144px, -46px) scale(0.7); opacity: 0; }
  3% { transform: translate(144px, -46px) scale(0.7); opacity: 1; }
  9%, 16.67% { transform: translate(144px, 0) scale(1); opacity: 1; }
  21.67%, 33.33% { transform: translate(108px, 0) scale(1); }
  38.33%, 50% { transform: translate(72px, 0) scale(1); }
  55%, 66.67% { transform: translate(36px, 0) scale(1); }
  71.67%, 83.33% { transform: translate(0, 0) scale(1); opacity: 1; }
  90%, 100% { transform: translate(-36px, 0) scale(1); opacity: 0; }
}
@keyframes ctx-tail {
  0%, 6% { opacity: 1; }
  9%, 100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .seg, .tail { animation: none; }
  .seg.gone { opacity: 0; }
}
</style>
