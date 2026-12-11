<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): main 줄기에서 브랜치가 갈라졌다 merge 로 돌아온다.
// running: 브랜치가 점선으로 흐르고 커밋 점이 브랜치를 따라 이동 · done: merge 커밋에 초록 체크 · error: 빨간 ✕ 커밋(충돌)
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(
  () => ({ idle: '대기', running: '분석 중 (브랜치 작업)', done: '완료 (merge 됨)', error: '오류 (충돌)' })[props.state],
)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <!-- main 줄기 -->
    <path d="M14 4V36" class="lane" />
    <!-- 브랜치: 아래 커밋에서 갈라져 위 커밋으로 merge -->
    <path d="M14 29C14 23 27 26 27 20C27 14 14 17 14 11" class="branch" />
    <!-- 갈라진 지점 커밋 -->
    <circle cx="14" cy="29" r="3.4" class="commit base" />
    <!-- 브랜치 위 커밋 (running 이 아닐 때 제자리) -->
    <circle v-if="state !== 'running'" cx="27" cy="20" r="3" class="commit side" />
    <!-- running: 브랜치를 따라 움직이는 커밋 점 (모션 줄이기면 브랜치 커밋 자리에 멈춤) -->
    <circle v-else cx="0" cy="0" r="3.2" class="traveler" />
    <!-- merge 커밋 -->
    <g v-if="state === 'done'" class="badge ok">
      <circle cx="14" cy="11" r="6.4" />
      <path d="M10.8 11.2l2.2 2.2 4-4.4" class="glyph" />
    </g>
    <g v-else-if="state === 'error'" class="badge fail">
      <circle cx="14" cy="11" r="6.4" />
      <path d="M11.4 8.4l5.2 5.2M16.6 8.4l-5.2 5.2" class="glyph" />
    </g>
    <circle v-else cx="14" cy="11" r="3.6" class="commit merge" />
  </svg>
</template>

<style scoped>
.lane { fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-linecap: round; }
.branch { fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-linecap: round; }
.commit { stroke-width: 2; }
.base { fill: var(--accent); stroke: var(--accent); }
.side { fill: var(--surface); stroke: var(--accent); }
.merge { fill: var(--surface); stroke: var(--accent); }
.traveler { fill: var(--accent); stroke: var(--surface); stroke-width: 1.2; transform: translate(27px, 20px); }

/* idle: 흐린 정지 그래프 */
.idle .lane, .idle .branch { stroke: var(--border-strong); }
.idle .base { fill: var(--border-strong); stroke: var(--border-strong); }
.idle .side, .idle .merge { stroke: var(--border-strong); }

/* running: 브랜치가 점선으로 흐르고 커밋 점이 따라 이동 */
.running .branch { stroke-dasharray: 3 3; animation: flow 0.9s linear infinite; }
.running .traveler { animation: travel 1.8s ease-in-out infinite; }

/* done: 실선 브랜치, 브랜치 커밋 채움 */
.done .side { fill: var(--accent); }

/* error: 브랜치는 그대로, merge 자리에 빨간 ✕ */
.error .branch { stroke-dasharray: 3 2.4; }

.badge circle { stroke: var(--surface); stroke-width: 1.4; }
.badge.ok circle { fill: var(--ok); }
.badge.fail circle { fill: var(--fail); }
.glyph { fill: none; stroke: var(--surface); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

@keyframes flow { to { stroke-dashoffset: -6; } }
@keyframes travel {
  0% { transform: translate(14px, 29px); }
  25% { transform: translate(21px, 25px); }
  50% { transform: translate(27px, 20px); }
  75% { transform: translate(21px, 15px); }
  100% { transform: translate(14px, 11px); }
}
@media (prefers-reduced-motion: reduce) {
  .running .branch, .running .traveler { animation: none; }
}
</style>
