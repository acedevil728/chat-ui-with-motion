<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 로드밸런서에서 나온 트래픽 점이 왼쪽(현재 버전)에서 오른쪽(새 버전)으로
// 서서히 옮겨가고, 새 서버에 체크가 하나씩 붙은 뒤 처음으로 돌아간다 (8초 반복).
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const racks = [0, 1, 2]
const dots = [0, 1, 2]
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="카나리 배포: 트래픽이 현재 버전에서 새 버전으로 옮겨가는 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 길 -->
    <path d="M100 25L50 47" class="link old-link" />
    <path d="M124 25L174 47" class="link new-link" />

    <!-- 로드밸런서 -->
    <rect x="94" y="11" width="36" height="14" rx="4" class="lb" />
    <text x="112" y="20.8" class="lb-text">LB</text>

    <!-- 트래픽 점: 왼쪽 흐름은 사라지고 오른쪽 흐름이 늘어난다 -->
    <g class="stream old-stream">
      <circle v-for="i in dots" :key="i" cx="100" cy="25" r="2.6" class="tdot old-dot"
        :style="{ animationDelay: i * 0.4 + 's', transform: `translate(${-14 - i * 14}px, ${6 + i * 6}px)` }" />
    </g>
    <g class="stream new-stream">
      <circle v-for="i in dots" :key="i" cx="124" cy="25" r="2.6" class="tdot new-dot"
        :style="{ animationDelay: i * 0.4 + 's', transform: `translate(${14 + i * 14}px, ${6 + i * 6}px)` }" />
    </g>

    <!-- 현재 버전 서버 -->
    <g class="grp old-grp">
      <rect x="20" y="47" width="60" height="42" rx="6" class="grp-box" />
      <g v-for="r in racks" :key="r">
        <rect x="27" :y="53 + r * 11" width="46" height="8" rx="2" class="rack" />
        <circle cx="67" :cy="57 + r * 11" r="1.6" class="led" />
      </g>
      <text x="50" y="100" class="grp-text">현재 버전</text>
    </g>

    <!-- 새 버전 서버 + 체크 -->
    <g class="grp new-grp">
      <rect x="144" y="47" width="60" height="42" rx="6" class="grp-box" />
      <g v-for="r in racks" :key="r">
        <rect x="151" :y="53 + r * 11" width="46" height="8" rx="2" class="rack" />
        <circle cx="191" :cy="57 + r * 11" r="1.6" class="led" />
        <path :d="`M156 ${57 + r * 11}l2.2 2.2l4.4 -4.6`" :class="['check', 'check-' + r]" />
      </g>
      <text x="174" y="100" class="grp-text">새 버전</text>
    </g>
  </svg>
</template>

<style scoped>
text { font-family: inherit; text-anchor: middle; }
.frame { fill: var(--surface-2); stroke: var(--border); }
.link { fill: none; stroke-width: 1.6; stroke-linecap: round; }
.old-link { stroke: var(--border-strong); }
.new-link { stroke: var(--accent); }
.lb { fill: var(--surface); stroke: var(--text-3); stroke-width: 1.4; }
.lb-text { font-size: 8px; font-weight: 700; fill: var(--text-2); }

.grp-box { fill: var(--surface); stroke-width: 1.4; }
.grp-text { font-size: 9px; }
.old-grp .grp-box { stroke: var(--border-strong); }
.old-grp .rack { fill: var(--surface-3); }
.old-grp .led { fill: var(--text-3); }
.old-grp .grp-text { fill: var(--text-3); }
.new-grp .grp-box { stroke: var(--accent); }
.new-grp .rack { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 0.8; }
.new-grp .led { fill: var(--accent); }
.new-grp .grp-text { fill: var(--accent-ink); font-weight: 700; }
.check { fill: none; stroke: var(--ok); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; animation: 8s ease-in-out infinite; }
.check-0 { animation-name: check-0; }
.check-1 { animation-name: check-1; }
.check-2 { animation-name: check-2; }

.old-dot { fill: var(--text-3); }
.new-dot { fill: var(--accent); }
.tdot { animation: 1.2s linear infinite; }
.old-dot { animation-name: flow-left; }
.new-dot { animation-name: flow-right; }
.old-stream { animation: fade-out 8s ease-in-out infinite; }
.new-stream { animation: fade-in 8s ease-in-out infinite; }

@keyframes flow-left {
  0% { transform: translate(0, 0); opacity: 0; }
  15%, 80% { opacity: 1; }
  100% { transform: translate(-50px, 22px); opacity: 0; }
}
@keyframes flow-right {
  0% { transform: translate(0, 0); opacity: 0; }
  15%, 80% { opacity: 1; }
  100% { transform: translate(50px, 22px); opacity: 0; }
}
/* 8초 한 바퀴: 처음엔 왼쪽이 많고, 점점 오른쪽으로, 끝에서 처음으로 */
@keyframes fade-out {
  0%, 10% { opacity: 1; }
  60%, 92% { opacity: 0.08; }
  100% { opacity: 1; }
}
@keyframes fade-in {
  0%, 10% { opacity: 0.12; }
  60%, 92% { opacity: 1; }
  100% { opacity: 0.12; }
}
/* 새 서버에 체크가 하나씩 붙는다 */
@keyframes check-0 {
  0%, 35% { opacity: 0; }
  42%, 92% { opacity: 1; }
  100% { opacity: 0; }
}
@keyframes check-1 {
  0%, 50% { opacity: 0; }
  57%, 92% { opacity: 1; }
  100% { opacity: 0; }
}
@keyframes check-2 {
  0%, 65% { opacity: 0; }
  72%, 92% { opacity: 1; }
  100% { opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  /* 정지 화면: 트래픽 대부분이 새 버전으로, 새 서버 모두 체크 */
  .tdot,
  .check { animation: none; }
  .old-stream { animation: none; opacity: 0.25; }
  .new-stream { animation: none; opacity: 1; }
  .check { opacity: 1; }
}
</style>
