<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 천장 레일 위 OHT 가 좌우로 오감 / 완료: FOUP 을 포트에 내려놓음 / 오류: 멈춤 + ✕
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(
  () =>
    ({
      idle: 'OHT 대기',
      running: 'OHT 반송 중',
      done: '완료, FOUP 을 포트에 내려놓음',
      error: '오류, OHT 정지',
    })[props.state],
)
const lowered = computed(() => props.state === 'done')
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <!-- 천장 레일 -->
    <line x1="9" y1="1" x2="9" y2="5" class="hanger" />
    <line x1="31" y1="1" x2="31" y2="5" class="hanger" />
    <rect x="3" y="5" width="34" height="3" rx="1.5" class="rail" />
    <!-- 바닥 로드 포트 -->
    <rect x="12" y="34" width="16" height="3" rx="1" class="port" />
    <!-- OHT 차량 + 호이스트 벨트 + FOUP -->
    <g class="veh">
      <rect x="19.25" y="14" width="1.5" :height="lowered ? 11 : 3" class="belt" />
      <rect x="14" y="8" width="12" height="7" rx="2" class="body" />
      <g :transform="lowered ? 'translate(0 8)' : undefined">
        <rect x="17" y="16" width="6" height="1.6" class="flange" />
        <rect x="15" y="17" width="10" height="9" rx="1.5" class="foup" />
      </g>
    </g>
    <g v-if="state === 'done'" class="badge ok">
      <circle cx="33" cy="27" r="6" />
      <path d="M30.2 27.2l2 2 3.6-4" />
    </g>
    <g v-else-if="state === 'error'" class="badge fail">
      <circle cx="33" cy="27" r="6" />
      <path d="M30.6 24.6l4.8 4.8M35.4 24.6l-4.8 4.8" />
    </g>
  </svg>
</template>

<style scoped>
.hanger { stroke: var(--border-strong); stroke-width: 1.2; }
.rail { fill: var(--border-strong); }
.port { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 0.8; }
.belt { fill: var(--text-2); }
.body { fill: var(--accent); }
.flange { fill: var(--accent-ink); }
.foup { fill: var(--surface); stroke: var(--accent-ink); stroke-width: 1.4; }
.veh { transform-box: view-box; transform-origin: 0 0; }
.idle .veh { transform: translateX(-9px); opacity: 0.5; }
.idle .body { fill: var(--text-3); }
.idle .flange { fill: var(--text-3); }
.idle .foup { stroke: var(--text-3); }
.running .veh { animation: shuttle 1.4s ease-in-out infinite alternate; }
.done .port { fill: var(--ok); stroke: var(--ok); }
.error .body { fill: var(--fail); }
.badge circle { stroke: var(--surface); stroke-width: 1.2; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.badge.ok circle { fill: var(--ok); }
.badge.fail circle { fill: var(--fail); }
@keyframes shuttle {
  from { transform: translateX(-9px); }
  to { transform: translateX(9px); }
}
@media (prefers-reduced-motion: reduce) { .running .veh { animation: none; } }
</style>
