<script setup lang="ts">
// 개발자 테마 첫 화면: 터미널에 분석 명령과 결과가 한 줄씩 타이핑된다 (반복).
// 커서는 지금 타이핑 중인 줄 끝을 따라간다. 한 바퀴 8초: 4줄을 차례로 타이핑(줄마다 1.3초 간격) → 잠시 유지 → 한꺼번에 지움.
// 줄마다 시작 시각이 달라 keyframes 를 줄 번호(l0~l3)별로 둔다 — LINES 를 바꾸면 아래 keyframes 도 같이 맞춘다.
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2.75))

const LINES = [
  { cls: 'cmd', text: '$ pht-agent analyze --alarm PRC-E-4030' },
  { cls: 'log', text: '› lookup_alarm  read_file  splunk_trace' },
  { cls: 'log', text: '› read_query  server_snapshot  search_cases' },
  { cls: 'ok', text: '✓ 7/7 steps passed · report ready' },
]
</script>

<template>
  <div class="hero" :style="{ width: `${width}px`, height: `${size}px` }" role="img" aria-label="터미널에서 분석 명령 실행">
    <div class="bar">
      <i class="d1" /><i class="d2" /><i class="d3" />
      <span>agent — zsh</span>
    </div>
    <div class="body">
      <div v-for="(l, i) in LINES" :key="i" class="line" :class="[l.cls, `l${i}`]" :style="{ '--n': l.text.length }">
        <span class="tx">{{ l.text }}</span><i class="cur" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.hero {
  display: flex;
  flex-direction: column;
  border-radius: 10px;
  overflow: hidden;
  background: #111827;
  border: 1px solid #374151;
  box-shadow: var(--shadow);
  text-align: left;
}
.bar {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 20px;
  padding: 0 8px;
  background: #1f2937;
  font-size: 10px;
  color: #9ca3af;
}
.bar i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
.d1 {
  background: #f87171;
}
.d2 {
  background: #fbbf24;
}
.d3 {
  background: #34d399;
}
.bar span {
  margin-left: 6px;
}
.body {
  flex: 1;
  padding: 8px 10px;
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.75;
  color: #d1d5db;
}
.line {
  display: flex;
  align-items: center;
  height: 1.75em;
  white-space: nowrap;
}
.cmd {
  color: #e5e7eb;
}
.log {
  color: #9ca3af;
}
.ok {
  color: #34d399;
}

/* 글자: 폭을 한 글자씩 늘려 타이핑처럼 보이게 */
.tx {
  display: inline-block;
  overflow: hidden;
  width: 0;
  animation-duration: 8s;
  animation-timing-function: steps(var(--n), end);
  animation-iteration-count: infinite;
}
.l0 .tx {
  animation-name: type0;
}
.l1 .tx {
  animation-name: type1;
}
.l2 .tx {
  animation-name: type2;
}
.l3 .tx {
  animation-name: type3;
}

/* 커서: 타이핑 중인 줄 끝에만 보이고 깜박인다 (보임 구간 = opacity, 깜박임 = visibility) */
.cur {
  display: inline-block;
  flex: none;
  width: 6px;
  height: 11px;
  margin-left: 1px;
  background: #e5e7eb;
  opacity: 0;
}
.l0 .cur {
  animation:
    cur0 8s step-end infinite,
    blink 0.9s steps(2, start) infinite;
}
.l1 .cur {
  animation:
    cur1 8s step-end infinite,
    blink 0.9s steps(2, start) infinite;
}
.l2 .cur {
  animation:
    cur2 8s step-end infinite,
    blink 0.9s steps(2, start) infinite;
}
.l3 .cur {
  animation:
    cur3 8s step-end infinite,
    blink 0.9s steps(2, start) infinite;
}

/* 줄 i: (i × 16.25%) 에 타이핑 시작 → 12% 동안 타이핑 → 87.5% 까지 유지 → 92.5% 까지 모두 지움 */
@keyframes type0 {
  0% {
    width: 0;
  }
  12%,
  87.5% {
    width: calc(var(--n) * 1ch);
  }
  92.5%,
  100% {
    width: 0;
  }
}
@keyframes type1 {
  0%,
  16.25% {
    width: 0;
  }
  28.25%,
  87.5% {
    width: calc(var(--n) * 1ch);
  }
  92.5%,
  100% {
    width: 0;
  }
}
@keyframes type2 {
  0%,
  32.5% {
    width: 0;
  }
  44.5%,
  87.5% {
    width: calc(var(--n) * 1ch);
  }
  92.5%,
  100% {
    width: 0;
  }
}
@keyframes type3 {
  0%,
  48.75% {
    width: 0;
  }
  60.75%,
  87.5% {
    width: calc(var(--n) * 1ch);
  }
  92.5%,
  100% {
    width: 0;
  }
}
/* 커서는 다음 줄이 시작될 때 넘어간다. 마지막 줄은 지워질 때까지, 지운 뒤에는 첫 줄에서 기다린다 */
@keyframes cur0 {
  0% {
    opacity: 1;
  }
  16.25% {
    opacity: 0;
  }
  92.5%,
  100% {
    opacity: 1;
  }
}
@keyframes cur1 {
  0% {
    opacity: 0;
  }
  16.25% {
    opacity: 1;
  }
  32.5%,
  100% {
    opacity: 0;
  }
}
@keyframes cur2 {
  0% {
    opacity: 0;
  }
  32.5% {
    opacity: 1;
  }
  48.75%,
  100% {
    opacity: 0;
  }
}
@keyframes cur3 {
  0% {
    opacity: 0;
  }
  48.75% {
    opacity: 1;
  }
  92.5%,
  100% {
    opacity: 0;
  }
}
@keyframes blink {
  to {
    visibility: hidden;
  }
}

/* 모션 줄이기: 네 줄 모두 보이고, 커서는 마지막 줄 끝에 멈춤 */
@media (prefers-reduced-motion: reduce) {
  .tx {
    animation: none;
    width: auto;
  }
  .line .cur {
    animation: none;
  }
  .l3 .cur {
    opacity: 1;
  }
}
</style>
