<script setup lang="ts">
// 사용자 피드백: 결과가 맞았는지 + 고친 정답(라벨은 Agent manifest.feedback.correction_label). Agent 가 저장해 평가셋 보강에 쓴다.
import { computed, ref } from 'vue'
import { IconThumbDown, IconThumbUp, IconAdjustments } from '@tabler/icons-vue'
import type { AnalysisView } from '@/stores/reduce'
import type { Feedback } from '@/types/agent'
import { useAnalysisStore } from '@/stores/analysis'
import { errorMessage } from '@/lib/errors'

const props = defineProps<{ analysis: AnalysisView }>()
const store = useAnalysisStore()
const correctionLabel = computed(
  () => store.agentById(props.analysis.agent_id)?.feedback?.correction_label ?? '올바른 답',
)

const rating = ref<Feedback['rating']>()
const cause = ref('')
const saving = ref(false)
const err = ref<string>()

const OPTIONS: { value: Feedback['rating']; label: string; icon: unknown }[] = [
  { value: 'correct', label: '맞음', icon: IconThumbUp },
  { value: 'partial', label: '일부 맞음', icon: IconAdjustments },
  { value: 'incorrect', label: '틀림', icon: IconThumbDown },
]

async function submit(r: Feedback['rating']) {
  rating.value = r
  if (r !== 'correct' && !cause.value.trim()) return // 고친 정답 입력을 기다림
  await save()
}

async function save() {
  if (!rating.value) return
  saving.value = true
  err.value = undefined
  try {
    await store.sendFeedback(props.analysis.key, {
      analysis_id: props.analysis.analysis_id,
      rating: rating.value,
      correction: cause.value.trim() || undefined,
    })
  } catch (e) {
    err.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="fb">
    <template v-if="analysis.feedback">
      <span class="done">
        피드백 저장됨 · {{ OPTIONS.find((o) => o.value === analysis.feedback!.rating)?.label }}
        <template v-if="analysis.feedback.correction"> · {{ correctionLabel }}: {{ analysis.feedback.correction }}</template>
      </span>
    </template>
    <template v-else>
      <span class="q">이 결과가 맞나요?</span>
      <div class="opts" role="group" aria-label="결과 피드백">
        <button
          v-for="o in OPTIONS"
          :key="o.value"
          type="button"
          class="btn"
          :class="{ sel: rating === o.value }"
          :disabled="saving"
          @click="submit(o.value)"
        >
          <component :is="o.icon" :size="15" />
          {{ o.label }}
        </button>
      </div>
      <form v-if="rating && rating !== 'correct'" class="cause" @submit.prevent="save">
        <input v-model="cause" type="text" :placeholder="`${correctionLabel}을(를) 적어 주세요`" :aria-label="correctionLabel" />
        <button type="submit" class="btn primary" :disabled="!cause.trim() || saving">저장</button>
      </form>
      <span v-if="err" class="err">{{ err }}</span>
    </template>
  </div>
</template>

<style scoped>
.fb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px dashed var(--border);
}
.q {
  font-size: 12.5px;
  color: var(--text-2);
}
.opts {
  display: flex;
  gap: 4px;
}
.opts .btn {
  height: 28px;
  font-size: 12.5px;
}
.opts .btn.sel {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent-ink);
}
.cause {
  display: flex;
  gap: 6px;
  flex: 1 1 100%;
}
.cause input {
  flex: 1;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text);
  font: inherit;
}
.done {
  font-size: 12.5px;
  color: var(--ok);
}
.err {
  font-size: 12px;
  color: var(--fail);
}
</style>
