<script setup lang="ts">
import { IconAlertCircle, IconPlayerStop, IconFiles } from '@tabler/icons-vue'
import type { AnalysisView } from '@/stores/reduce'
import type { PhaseKey } from '@/types/agent'
import { useAnalysisStore } from '@/stores/analysis'
import ProgressCard from '../progress/ProgressCard.vue'
import ReportView from '../report/ReportView.vue'
import { useMotionTheme } from '@/motion/useMotionTheme'

const props = defineProps<{ analysis: AnalysisView }>()
const store = useAnalysisStore()
const { theme } = useMotionTheme()

const openPhase = (phase: PhaseKey) => store.openEvidence(props.analysis.analysis_id, { phase })
const openEvidence = (id: string) => store.openEvidence(props.analysis.analysis_id, { focus: id })
</script>

<template>
  <div class="agent">
    <component :is="theme.components.Avatar" :running="analysis.status === 'running'" />
    <div class="content">
      <div class="name">
        분석 Agent
        <button
          v-if="analysis.evidence.length"
          type="button"
          class="btn ghost ev-btn"
          @click="store.openEvidence(analysis.analysis_id)"
        >
          <IconFiles :size="14" /> 근거 {{ analysis.evidence.length }}
        </button>
      </div>
      <ProgressCard :analysis="analysis" @select-phase="openPhase" />
      <ReportView v-if="analysis.reportText || analysis.report" :analysis="analysis" @evidence="openEvidence" />
      <p v-if="analysis.status === 'error'" class="notice err">
        <IconAlertCircle :size="16" /> {{ analysis.error ?? '분석 중 오류가 발생했습니다.' }}
      </p>
      <p v-else-if="analysis.status === 'stopped'" class="notice">
        <IconPlayerStop :size="16" /> 사용자가 분석을 중지했습니다. 수집된 근거까지만 표시합니다.
      </p>
    </div>
  </div>
</template>

<style scoped>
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
