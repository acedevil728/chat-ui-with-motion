<script setup lang="ts">
// 최종 리포트. 본문은 정적으로 표시한다 (모션 없음, §7.9).
import { computed } from 'vue'
import { refThrottled } from '@vueuse/core'
import {
  IconAlertOctagon,
  IconCircleCheck,
  IconHelpCircle,
  IconInfoCircle,
  IconLock,
  IconListSearch,
} from '@tabler/icons-vue'
import type { AnalysisView } from '@/stores/reduce'
import { renderReport } from '@/lib/markdown'
import { CONFIDENCE_LABEL, VERDICT_LABEL, fmtTokens } from '@/lib/format'
import FeedbackBar from './FeedbackBar.vue'

const props = defineProps<{ analysis: AnalysisView }>()
const emit = defineEmits<{ evidence: [id: string] }>()

const text = computed(() => props.analysis.reportText)
const throttled = refThrottled(text, 80)
const streaming = computed(() => props.analysis.status === 'running')
const report = computed(() => props.analysis.report)

const html = computed(() =>
  renderReport(streaming.value ? throttled.value : text.value, {
    evidenceIds: new Set(props.analysis.evidence.map((e) => e.id)),
    masking: report.value?.masking,
  }),
)

const top = computed(() => report.value?.root_cause_candidates[0])
const others = computed(() => report.value?.root_cause_candidates.slice(1) ?? [])
const verdictIcon = computed(() => {
  switch (report.value?.verdict) {
    case 'fault':
      return IconAlertOctagon
    case 'noise':
      return IconCircleCheck
    case 'normal_reason':
      return IconInfoCircle
    default:
      return IconHelpCircle
  }
})
const confLevel = computed(() => ({ high: 3, medium: 2, low: 1 })[top.value?.confidence ?? 'low'])

function onClick(e: MouseEvent) {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.ev-ref')
  if (el?.dataset.ev) emit('evidence', el.dataset.ev)
}
</script>

<template>
  <article class="report">
    <header v-if="report" class="verdict" :class="report.verdict">
      <div class="v-top">
        <span class="v-badge">
          <component :is="verdictIcon" :size="16" :stroke-width="2.2" />
          {{ VERDICT_LABEL[report.verdict] }}
        </span>
        <span v-if="report.no_action_needed" class="chip ok">조치 불필요</span>
        <span class="code mono">{{ report.alarm.code }}</span>
        <span v-if="!report.definition.registered" class="chip warn">마스터 미등록</span>
      </div>
      <p v-if="top" class="cause">{{ top.cause }}</p>
      <div v-if="top" class="v-meta">
        <span class="mono cat">{{ top.category }}</span>
        <span class="conf" :title="`신뢰도 ${CONFIDENCE_LABEL[top.confidence]}`">
          신뢰도
          <span class="meter" aria-hidden="true">
            <i v-for="n in 3" :key="n" :class="{ on: n <= confLevel }" />
          </span>
          {{ CONFIDENCE_LABEL[top.confidence] }}
        </span>
        <span class="refs">
          근거
          <button v-for="id in top.evidence" :key="id" type="button" class="ev-ref" @click="emit('evidence', id)">
            {{ id }}
          </button>
        </span>
      </div>
    </header>

    <div class="md" :class="{ streaming }" @click="onClick" v-html="html" />

    <template v-if="report">
      <section v-if="others.length" class="extra">
        <h4>다른 원인 후보</h4>
        <ul>
          <li v-for="c in others" :key="c.rank">
            <span class="rank">{{ c.rank }}</span>
            {{ c.cause }}
            <span class="chip muted">{{ CONFIDENCE_LABEL[c.confidence] }}</span>
          </li>
        </ul>
      </section>
      <section v-if="report.need_check.length" class="extra">
        <h4><IconListSearch :size="15" /> 추가 확인 사항</h4>
        <ul>
          <li v-for="(c, i) in report.need_check" :key="i">{{ c }}</li>
        </ul>
      </section>
      <p v-if="report.masking.length" class="mask-note">
        <IconLock :size="14" />
        Recipe ID {{ report.masking.length }}건은 LLM에
        <code v-for="m in report.masking" :key="m.token">{{ m.token }}</code>
        토큰으로만 전달됐고, 화면에서만 원래 값으로 복원했습니다.
      </p>
      <footer class="trace mono">
        <span>{{ report.trace.model }}</span>
        <span>Tool {{ report.trace.tool_calls }}회</span>
        <span>{{ report.trace.elapsed_sec.toFixed(1) }}s</span>
        <span>
          토큰 입력 {{ fmtTokens(report.trace.input_tokens) }} / 출력 {{ fmtTokens(report.trace.output_tokens) }}
        </span>
      </footer>
      <FeedbackBar :analysis="analysis" />
    </template>
  </article>
</template>

<style scoped>
.report {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.verdict {
  --tone: var(--text-2);
  --tone-soft: var(--surface-2);
  border: 1px solid var(--border);
  border-left: 3px solid var(--tone);
  border-radius: var(--radius);
  background: var(--surface);
  padding: 12px 14px;
}
.verdict.fault {
  --tone: var(--fail);
  --tone-soft: var(--fail-soft);
}
.verdict.noise {
  --tone: var(--ok);
  --tone-soft: var(--ok-soft);
}
.verdict.normal_reason {
  --tone: var(--info);
  --tone-soft: var(--info-soft);
}
.verdict.pending {
  --tone: var(--warn);
  --tone-soft: var(--warn-soft);
}
.v-top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.v-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--tone-soft);
  color: var(--tone);
  font-weight: 700;
  font-size: 13px;
}
.code {
  margin-left: auto;
  color: var(--text-3);
}
.cause {
  margin: 8px 0 6px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
}
.v-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 16px;
  font-size: 12.5px;
  color: var(--text-2);
}
.cat {
  font-size: 11.5px;
  color: var(--text-3);
}
.conf {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.meter {
  display: inline-flex;
  gap: 2px;
}
.meter i {
  width: 14px;
  height: 6px;
  border-radius: 2px;
  background: var(--surface-3);
}
.meter i.on {
  background: var(--tone);
}
.refs {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
}

/* Markdown 본문 */
.md {
  font-size: 14.5px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.md :deep(h2) {
  font-size: 15px;
  margin: 18px 0 6px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border);
}
.md :deep(h2:first-child) {
  margin-top: 0;
}
.md :deep(h3) {
  font-size: 14px;
  margin: 14px 0 4px;
}
.md :deep(p) {
  margin: 6px 0;
}
.md :deep(ul),
.md :deep(ol) {
  margin: 6px 0;
  padding-left: 22px;
}
.md :deep(li) {
  margin: 3px 0;
}
.md :deep(strong) {
  font-weight: 700;
}
.md :deep(code) {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--surface-2);
}
.md :deep(pre) {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  overflow-x: auto;
}
.md :deep(pre code) {
  padding: 0;
  background: none;
}
.md.streaming > :deep(*:last-child)::after {
  content: '';
  display: inline-block;
  width: 7px;
  height: 15px;
  margin-left: 2px;
  vertical-align: -2px;
  background: var(--accent);
  animation: caret 1s steps(2) infinite;
}
@keyframes caret {
  50% {
    opacity: 0;
  }
}

.extra h4 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 4px;
  font-size: 13px;
  color: var(--text-2);
}
.extra ul {
  margin: 0;
  padding-left: 20px;
  font-size: 13.5px;
}
.extra li {
  margin: 3px 0;
}
.rank {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  margin-right: 4px;
  border-radius: 50%;
  background: var(--surface-3);
  font-size: 11px;
  font-weight: 700;
}
.mask-note {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--accent-ink);
  font-size: 12.5px;
}
.mask-note code {
  font-weight: 600;
}
.trace {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  font-size: 11.5px;
  color: var(--text-3);
}
</style>
