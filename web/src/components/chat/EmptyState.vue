<script setup lang="ts">
import type { ExampleAlarm } from '@/types/agent'
import { useMotionTheme } from '@/motion/useMotionTheme'

defineProps<{ examples: ExampleAlarm[]; mode: 'mock' | 'live' }>()
const emit = defineEmits<{ pick: [ex: ExampleAlarm] }>()
const { theme } = useMotionTheme()

const KIND_CLASS: Record<ExampleAlarm['kind'], string> = {
  장애: 'fail',
  '정상 사유': 'info',
  '정상 범위': 'ok',
  DB: 'warn',
  리소스: 'warn',
}
</script>

<template>
  <div class="empty">
    <component :is="theme.components.Hero" :size="112" />
    <h1>Photo 알람 분석 Agent</h1>
    <p class="lead">
      알람을 붙여 넣으면 코드 · Splunk 로그 · DB 이력 · 리소스 · 과거 사례를 따라가며 원인 후보와 근거, 조치 가이드를
      정리합니다.
    </p>
    <p v-if="mode === 'mock'" class="mode">
      <span class="chip accent">예시 재생 모드</span>
      백엔드 없이 미리 만든 시나리오 이벤트를 재생합니다. 실제 분석 결과가 아닙니다.
    </p>
    <div class="grid">
      <button v-for="ex in examples" :key="ex.id" type="button" class="ex" @click="emit('pick', ex)">
        <span class="top">
          <span class="sc mono">{{ ex.scenario }}</span>
          <span class="chip" :class="KIND_CLASS[ex.kind]">{{ ex.kind }}</span>
        </span>
        <span class="lb">{{ ex.label }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 6vh 8px 24px;
}
h1 {
  margin: 14px 0 6px;
  font-size: 22px;
  letter-spacing: -0.01em;
}
.lead {
  max-width: 520px;
  margin: 0;
  color: var(--text-2);
}
.mode {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin: 12px 0 0;
  font-size: 12.5px;
  color: var(--text-3);
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 8px;
  width: 100%;
  max-width: 720px;
  margin-top: 24px;
}
.ex {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s,
    transform 0.15s;
}
.ex:hover {
  border-color: var(--accent);
  transform: translateY(-1px);
}
.top {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
}
.sc {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--accent-ink);
}
.lb {
  font-size: 13.5px;
  font-weight: 600;
}
</style>
