<script setup lang="ts">
// 최종 리포트 (범용). 본문은 Markdown(report_delta), 머리 요약·보조 섹션은 done.report(ReportDisplay).
// 본문은 정적으로 표시한다 (모션 없음, §7.9).
import { computed } from 'vue'
import { refThrottled } from '@vueuse/core'
import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconCircleCheck,
  IconHelpCircle,
  IconInfoCircle,
  IconLock,
  IconListDetails,
  IconUsersGroup,
} from '@tabler/icons-vue'
import type { AnalysisView } from '@/stores/reduce'
import type { Tone } from '@/types/agent'
import { renderReport } from '@/lib/markdown'
import { CONFIDENCE_LABEL, TONE_CHIP, fmtTokens } from '@/lib/format'
import FeedbackBar from './FeedbackBar.vue'

const props = defineProps<{ analysis: AnalysisView }>()
const emit = defineEmits<{ evidence: [id: string] }>()

const text = computed(() => props.analysis.reportText)
const throttled = refThrottled(text, 80)
const streaming = computed(() => props.analysis.status === 'running')
const report = computed(() => props.analysis.report)
const summary = computed(() => report.value?.summary)

const html = computed(() =>
  renderReport(streaming.value ? throttled.value : text.value, {
    evidenceIds: new Set(props.analysis.evidence.map((e) => e.id)),
    masking: report.value?.masking,
  }),
)

const TONE_ICON: Record<Tone, unknown> = {
  fault: IconAlertOctagon,
  warn: IconAlertTriangle,
  ok: IconCircleCheck,
  info: IconInfoCircle,
  neutral: IconHelpCircle,
}
const tone = computed<Tone>(() => summary.value?.badge?.tone ?? 'neutral')
const confLevel = computed(() => ({ high: 3, medium: 2, low: 1 })[summary.value?.confidence ?? 'low'])
const contributors = computed(() => report.value?.contributors ?? [])
const trace = computed(() => report.value?.trace)

function onClick(e: MouseEvent) {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.ev-ref')
  if (el?.dataset.ev) emit('evidence', el.dataset.ev)
}
</script>

<template>
  <article class="report">
    <header v-if="summary" class="verdict" :class="tone">
      <div class="v-top">
        <span v-if="summary.badge" class="v-badge">
          <component :is="TONE_ICON[tone]" :size="16" :stroke-width="2.2" />
          {{ summary.badge.label }}
        </span>
        <span v-for="c in summary.chips ?? []" :key="c.label" class="chip" :class="TONE_CHIP[c.tone]">{{ c.label }}</span>
        <span v-if="summary.subject" class="code mono">{{ summary.subject }}</span>
      </div>
      <p v-if="summary.headline" class="cause">{{ summary.headline }}</p>
      <div v-if="summary.tag || summary.confidence || summary.evidence?.length" class="v-meta">
        <span v-if="summary.tag" class="mono cat">{{ summary.tag }}</span>
        <span v-if="summary.confidence" class="conf" :title="`신뢰도 ${CONFIDENCE_LABEL[summary.confidence]}`">
          신뢰도
          <span class="meter" aria-hidden="true">
            <i v-for="n in 3" :key="n" :class="{ on: n <= confLevel }" />
          </span>
          {{ CONFIDENCE_LABEL[summary.confidence] }}
        </span>
        <span v-if="summary.evidence?.length" class="refs">
          근거
          <button v-for="id in summary.evidence" :key="id" type="button" class="ev-ref" @click="emit('evidence', id)">
            {{ id }}
          </button>
        </span>
      </div>
    </header>

    <div class="md" :class="{ streaming }" @click="onClick" v-html="html" />

    <template v-if="report">
      <section v-for="sec in report.sections ?? []" :key="sec.title" class="extra">
        <h4><IconListDetails :size="15" /> {{ sec.title }}</h4>
        <ul>
          <li v-for="(it, k) in sec.items" :key="k">{{ it }}</li>
        </ul>
      </section>
      <p v-for="(n, k) in report.notices ?? []" :key="k" class="notice-line" :class="n.tone">
        <IconLock v-if="report.masking?.length && k === 0" :size="14" />
        {{ n.text }}
      </p>
      <section v-if="contributors.length > 1" class="contrib">
        <IconUsersGroup :size="15" />
        <span>함께 처리한 Agent</span>
        <span v-for="c in contributors" :key="c.id" class="chip muted" :title="c.role">
          {{ c.name }}<template v-if="c.role"> · {{ c.role }}</template>
        </span>
      </section>
      <footer v-if="trace" class="trace mono">
        <span v-if="trace.model">{{ trace.model }}</span>
        <span v-if="trace.tool_calls != null">Tool {{ trace.tool_calls }}회</span>
        <span v-if="trace.elapsed_sec != null">{{ trace.elapsed_sec.toFixed(1) }}s</span>
        <span v-if="trace.input_tokens != null">
          토큰 입력 {{ fmtTokens(trace.input_tokens) }} / 출력 {{ fmtTokens(trace.output_tokens ?? 0) }}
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
.verdict.ok {
  --tone: var(--ok);
  --tone-soft: var(--ok-soft);
}
.verdict.info {
  --tone: var(--info);
  --tone-soft: var(--info-soft);
}
.verdict.warn {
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
.notice-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-2);
  font-size: 12.5px;
}
.notice-line.warn {
  background: var(--accent-soft);
  color: var(--accent-ink);
}
.notice-line.fault {
  background: var(--fail-soft);
  color: var(--fail);
}
.contrib {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-2);
}
.trace {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  font-size: 11.5px;
  color: var(--text-3);
}
</style>
