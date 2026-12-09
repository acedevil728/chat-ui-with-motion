<script setup lang="ts">
// 새 대화 첫 화면: 선택한 Agent 의 소개(manifest), 실행할 단계, 위임 대상(A2A), 예시 입력
import type { AgentInfo, ExampleInput } from '@/types/agent'
import { TONE_CHIP } from '@/lib/format'
import { useMotionTheme } from '@/motion/useMotionTheme'

defineProps<{ agent: AgentInfo; examples: ExampleInput[]; mode: 'mock' | 'live' }>()
const emit = defineEmits<{ pick: [ex: ExampleInput] }>()
const { theme } = useMotionTheme()
</script>

<template>
  <div class="empty">
    <component :is="theme.components.Hero" :size="112" />
    <h1>{{ agent.name }}</h1>
    <p v-if="agent.description" class="lead">{{ agent.description }}</p>
    <p v-if="agent.status !== 'UP'" class="mode">
      <span class="chip fail">연결 안 됨</span>
      이 Agent 에 지금 연결할 수 없습니다.
    </p>
    <p v-else-if="mode === 'mock'" class="mode">
      <span class="chip accent">예시 재생 모드</span>
      백엔드 없이 미리 만든 시나리오 이벤트를 재생합니다. 실제 분석 결과가 아닙니다.
    </p>
    <ol v-if="agent.steps?.length" class="plan" aria-label="이 Agent 의 기본 단계">
      <li v-for="(st, i) in agent.steps" :key="st.key" :title="st.hint">
        <span class="n">{{ i + 1 }}</span>{{ st.title }}
      </li>
    </ol>
    <p v-if="agent.delegates?.length" class="delegates">
      필요하면 다른 Agent 에 일부를 맡깁니다:
      <span v-for="d in agent.delegates" :key="d.id" class="chip muted">{{ d.name }}</span>
    </p>
    <div class="grid">
      <button v-for="ex in examples" :key="ex.id" type="button" class="ex" @click="emit('pick', ex)">
        <span class="top">
          <span class="sc mono">{{ ex.tag ?? '' }}</span>
          <span v-if="ex.kind" class="chip" :class="TONE_CHIP[ex.kind.tone]">{{ ex.kind.label }}</span>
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
.plan {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  max-width: 720px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}
.plan li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px 0 4px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  font-size: 12px;
  color: var(--text-2);
}
.plan .n {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent-ink);
  font-size: 11px;
  font-weight: 700;
}
.delegates {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 10px 0 0;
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
