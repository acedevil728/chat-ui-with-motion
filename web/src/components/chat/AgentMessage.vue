<script setup lang="ts">
import { computed } from 'vue'
import { IconAlertCircle, IconPlayerStop, IconFiles, IconMessageQuestion } from '@tabler/icons-vue'
import type { AnalysisView } from '@/stores/reduce'
import { useAnalysisStore } from '@/stores/analysis'
import ProgressCard from '../progress/ProgressCard.vue'
import ReportView from '../report/ReportView.vue'
import { useMotionTheme } from '@/motion/useMotionTheme'

const props = defineProps<{ analysis: AnalysisView }>()
const store = useAnalysisStore()
const { theme } = useMotionTheme()

const agentName = computed(() => store.agentById(props.analysis.agent_id)?.name ?? props.analysis.agent_id)
const openStep = (step: string) => store.openEvidence(props.analysis.key, { step })
const openEvidence = (id: string) => store.openEvidence(props.analysis.key, { focus: id })
</script>

<template>
  <div class="agent">
    <component :is="theme.components.Avatar" :running="analysis.status === 'running'" />
    <div class="content">
      <div class="name">
        {{ agentName }}
        <button
          v-if="analysis.evidence.length"
          type="button"
          class="btn ghost ev-btn"
          @click="store.openEvidence(analysis.key)"
        >
          <IconFiles :size="14" /> 근거 {{ analysis.evidence.length }}
        </button>
      </div>
      <ProgressCard :analysis="analysis" @select-step="openStep" />
      <ReportView v-if="analysis.reportText || analysis.report" :analysis="analysis" @evidence="openEvidence" />
      <div v-if="analysis.status === 'input_required'" class="ask">
        <IconMessageQuestion :size="18" />
        <div>
          <strong>추가 정보가 필요합니다</strong>
          <p>{{ analysis.question }}</p>
        </div>
      </div>
      <p v-if="analysis.status === 'error'" class="notice err">
        <IconAlertCircle :size="16" /> {{ analysis.error ?? '처리 중 오류가 발생했습니다.' }}
      </p>
      <p v-else-if="analysis.status === 'stopped'" class="notice">
        <IconPlayerStop :size="16" /> 사용자가 중지했습니다. 수집된 근거까지만 표시합니다.
      </p>
    </div>
  </div>
</template>

<style scoped>
.ask {
  display: flex;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--border));
  border-radius: var(--radius);
  background: var(--accent-soft);
  color: var(--accent-ink);
}
.ask strong {
  font-size: 13px;
}
.ask p {
  margin: 2px 0 0;
  font-size: 13.5px;
  color: var(--text);
}
.agent {
  display: grid;
  grid-template-columns: 32px 1fr;
  gap: 12px;
}
.content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.name {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  font-weight: 700;
  font-size: 13.5px;
}
.ev-btn {
  height: 26px;
  padding: 0 8px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-2);
}
.notice {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 13px;
  color: var(--text-2);
}
.notice.err {
  color: var(--fail);
}
</style>
