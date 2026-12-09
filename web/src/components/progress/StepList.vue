<script setup lang="ts">
import { IconAlertTriangle, IconCheck, IconMinus, IconX, IconLock, IconArrowForwardUp } from '@tabler/icons-vue'
import type { StepView } from '@/stores/reduce'
import { delegatedName, fmtElapsed, fmtToolCall } from '@/lib/format'

defineProps<{ steps: StepView[]; evidenceCount: Record<string, number>; agentId: string }>()
const emit = defineEmits<{ select: [step: string] }>()

const STATUS_LABEL = { pending: '대기', running: '진행 중', ok: '완료', warn: '주의', fail: '문제 발견', skipped: '건너뜀' }

/** LLM 에 마스킹 토큰(<RCP_001> 등)으로 전달된 값이 입력에 있는지 */
const hasMaskToken = (input: Record<string, unknown>) => /<[A-Z]+_\d{3}>/.test(JSON.stringify(input))
</script>

<template>
  <ol class="steps">
    <li v-for="s in steps" :key="s.key" class="step" :class="[s.status, { sub: !!s.parent }]">
      <span class="dot" role="img" :aria-label="STATUS_LABEL[s.status]">
        <IconCheck v-if="s.status === 'ok'" :size="12" :stroke-width="3" />
        <IconAlertTriangle v-else-if="s.status === 'warn'" :size="12" :stroke-width="2.5" />
        <IconX v-else-if="s.status === 'fail'" :size="12" :stroke-width="3" />
        <IconMinus v-else-if="s.status === 'skipped'" :size="12" :stroke-width="3" />
      </span>
      <div class="body">
        <div class="head">
          <button
            type="button"
            class="title"
            :disabled="!evidenceCount[s.key]"
            :title="evidenceCount[s.key] ? '근거 보기' : s.hint"
            @click="emit('select', s.key)"
          >
            <IconArrowForwardUp v-if="s.kind === 'delegate'" :size="14" class="deleg-ic" aria-label="위임" />
            {{ s.title }}
            <span v-if="evidenceCount[s.key]" class="ev-count">근거 {{ evidenceCount[s.key] }}</span>
          </button>
          <span v-if="delegatedName(s.agent, agentId)" class="by" :title="`${s.agent!.name} 가 수행 (A2A)`">
            {{ delegatedName(s.agent, agentId) }}
          </span>
          <span v-if="s.elapsed_ms" class="elapsed mono">{{ fmtElapsed(s.elapsed_ms) }}</span>
        </div>
        <div v-if="s.tool_calls.length && s.status !== 'skipped'" class="calls">
          <code v-for="c in s.tool_calls" :key="c.call_id" class="call" :title="JSON.stringify(c.input, null, 2)">
            <IconLock v-if="hasMaskToken(c.input)" :size="11" class="lock" aria-label="마스킹된 값 포함" />{{
              fmtToolCall(c.tool, c.input)
            }}
          </code>
        </div>
        <p v-if="s.summary" class="summary">{{ s.summary }}</p>
        <p v-else-if="s.status === 'running' && s.hint" class="summary hint">{{ s.hint }}</p>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.step {
  display: grid;
  grid-template-columns: 20px 1fr;
  gap: 10px;
  position: relative;
  padding-bottom: 10px;
}
.step:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 9px;
  top: 20px;
  bottom: 0;
  width: 2px;
  background: var(--border);
}
.dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  border: 2px solid var(--border-strong);
  background: var(--surface);
  color: #fff;
  z-index: 1;
}
.step.running > .dot {
  border-color: var(--accent);
  background: var(--accent-soft);
  animation: pulse 1.4s ease-out infinite;
}
.step.ok > .dot {
  border-color: var(--ok);
  background: var(--ok);
}
.step.warn > .dot {
  border-color: var(--warn);
  background: var(--warn);
}
.step.fail > .dot {
  border-color: var(--fail);
  background: var(--fail);
}
.step.skipped > .dot {
  border-color: var(--border-strong);
  background: var(--surface-3);
  color: var(--text-3);
}
@keyframes pulse {
  0% {
    box-shadow: 0 0 0 0 rgb(239 159 39 / 45%);
  }
  70%,
  100% {
    box-shadow: 0 0 0 6px rgb(239 159 39 / 0%);
  }
}

.body {
  min-width: 0;
}
.head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 20px;
}
.title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: none;
  font-weight: 600;
  font-size: 13.5px;
  cursor: pointer;
  text-align: left;
}
.title:disabled {
  cursor: default;
}
.title:not(:disabled):hover {
  color: var(--accent);
}
.step.pending .title,
.step.skipped .title {
  color: var(--text-3);
  font-weight: 500;
}
.step.sub {
  margin-left: 22px;
}
.step.sub .dot {
  width: 16px;
  height: 16px;
  margin: 2px;
}
.step.sub .title {
  font-size: 13px;
}
.deleg-ic {
  color: var(--accent);
}
.by {
  font-size: 11px;
  font-weight: 600;
  padding: 0 6px;
  border-radius: 4px;
  border: 1px solid var(--border-strong);
  color: var(--text-2);
  white-space: nowrap;
}
.ev-count {
  font-size: 11px;
  font-weight: 600;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-ink);
}
.elapsed {
  margin-left: auto;
  color: var(--text-3);
  font-size: 11.5px;
}
.calls {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}
.call {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11.5px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-2);
}
.lock {
  color: var(--accent);
  flex: none;
}
.summary {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--text-2);
}
.summary.hint,
.step.skipped .summary {
  color: var(--text-3);
}
</style>
