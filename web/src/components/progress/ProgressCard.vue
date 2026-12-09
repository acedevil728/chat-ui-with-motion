<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IconChevronDown } from '@tabler/icons-vue'
import type { AnalysisView } from '@/stores/reduce'
import { completedSteps, progressOf, topSteps } from '@/stores/reduce'
import { useMotionTheme } from '@/motion/useMotionTheme'
import type { RunState, StepState } from '@/motion/types'
import StepList from './StepList.vue'

const props = defineProps<{ analysis: AnalysisView }>()
const emit = defineEmits<{ selectStep: [step: string] }>()

const done = computed(() => completedSteps(props.analysis))
const total = computed(() => topSteps(props.analysis).length)
const progress = computed(() => progressOf(props.analysis))
const running = computed(() => props.analysis.status === 'running')
const runState = computed<RunState>(() => {
  switch (props.analysis.status) {
    case 'running':
      return 'running'
    case 'done':
      return 'done'
    case 'input_required':
      return 'idle'
    default:
      return 'error'
  }
})
const { theme } = useMotionTheme()

/** 진행 중인 step (하위 step 이 진행 중이면 그것) */
const currentStep = computed(() => {
  const r = props.analysis.steps.filter((x) => x.status === 'running')
  return r.find((x) => x.parent) ?? r[0]
})
/** 모션 테마에는 최상위 step 만 (하위 step 은 부모의 진행으로 표시) */
const motionSteps = computed<StepState[]>(() =>
  topSteps(props.analysis).map((s) => ({ key: s.key, status: s.status, title: s.title, short: s.short, kind: s.kind, agent: s.agent })),
)
const activeStep = computed(() => {
  const c = currentStep.value
  return c?.parent ?? c?.key
})
const toolCalls = computed(() => props.analysis.steps.reduce((n, s) => n + s.tool_calls.length, 0))
const evidenceCount = computed(() => {
  const m: Record<string, number> = {}
  for (const e of props.analysis.evidence) m[e.step] = (m[e.step] ?? 0) + 1
  return m
})

// 완료되면 접어서 리포트에 시선이 가게 한다
const expanded = ref(running.value)
watch(running, (r) => {
  if (!r) expanded.value = false
})

const headline = computed(() => {
  switch (props.analysis.status) {
    case 'running': {
      const c = currentStep.value
      if (!c) return '준비 중'
      return c.agent ? `${c.agent.name} · ${c.title} 중` : `${c.title} 중`
    }
    case 'done':
      return '완료'
    case 'input_required':
      return '추가 정보 요청'
    case 'stopped':
      return '중지됨'
    default:
      return '실패'
  }
})
</script>

<template>
  <section class="card" :class="analysis.status">
    <button type="button" class="top" :aria-expanded="expanded" @click="expanded = !expanded">
      <component :is="theme.components.Loader" :state="runState" :size="34" />
      <div class="meta">
        <strong aria-live="polite">{{ headline }}</strong>
        <span class="sub">
          {{ done }}/{{ total }} 단계 · Tool {{ toolCalls }}회 · 근거 {{ analysis.evidence.length }}건
        </span>
      </div>
      <div class="bar" aria-hidden="true"><span :style="{ width: `${progress * 100}%` }" /></div>
      <IconChevronDown :size="18" class="chev" :class="{ open: expanded }" />
    </button>
    <div v-show="expanded" class="detail">
      <div class="visual">
        <component
          :is="theme.components.ProgressMap"
          :progress="progress"
          :state="runState"
          :steps="motionSteps"
          :active-step="activeStep"
          :size="140"
        />
        <span class="caption">{{ theme.progressCaption }}</span>
      </div>
      <StepList :steps="analysis.steps" :evidence-count="evidenceCount" :agent-id="analysis.agent_id" @select="emit('selectStep', $event)" />
    </div>
  </section>
</template>

<style scoped>
.card {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  overflow: hidden;
}
.card.running {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
}
.top {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 14px;
  border: 0;
  background: none;
  cursor: pointer;
  text-align: left;
}
.top:hover {
  background: var(--surface-2);
}
.meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.meta strong {
  font-size: 13.5px;
}
.sub {
  font-size: 12px;
  color: var(--text-3);
}
.bar {
  flex: 1;
  height: 4px;
  min-width: 40px;
  border-radius: 2px;
  background: var(--surface-3);
  overflow: hidden;
  margin-left: 8px;
}
.bar span {
  display: block;
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
  transition: width 0.5s ease;
}
.error .bar span,
.stopped .bar span {
  background: var(--text-3);
}
.chev {
  color: var(--text-3);
  transition: transform 0.2s;
  flex: none;
}
.chev.open {
  transform: rotate(180deg);
}
.detail {
  display: grid;
  grid-template-columns: 150px 1fr;
  gap: 18px;
  padding: 14px 16px 6px;
  border-top: 1px solid var(--border);
}
.visual {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.caption {
  font-size: 11px;
  color: var(--text-3);
}
@media (max-width: 640px) {
  .detail {
    grid-template-columns: 1fr;
  }
}
</style>
