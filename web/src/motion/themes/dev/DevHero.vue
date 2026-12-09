<script setup lang="ts">
// 개발자 테마 첫 화면: 터미널에 분석 명령과 결과가 한 줄씩 타이핑된다 (반복).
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
      <div v-for="(l, i) in LINES" :key="i" class="line" :class="l.cls" :style="{ '--i': i, '--n': l.text.length }">
        {{ l.text }}
      </div>
      <span class="caret" />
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
  position: relative;
}
.line {
  white-space: nowrap;
  overflow: hidden;
  width: 0;
  animation: type 8s steps(var(--n), end) infinite;
  animation-delay: calc(var(--i) * 1.3s);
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
.caret {
  display: inline-block;
  width: 6px;
  height: 11px;
  background: #e5e7eb;
  animation: blink 0.9s steps(2, start) infinite;
}
@keyframes type {
  0% {
    width: 0;
  }
  12%,
  88% {
    width: calc(var(--n) * 1ch);
  }
  100% {
    width: 0;
  }
}
@keyframes blink {
  to {
    visibility: hidden;
  }
}
@media (prefers-reduced-motion: reduce) {
  .line {
    animation: none;
    width: auto;
  }
  .caret {
    animation: none;
  }
}
</style>
