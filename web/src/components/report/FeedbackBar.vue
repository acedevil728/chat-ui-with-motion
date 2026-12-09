<script setup lang="ts">
// 운영자 피드백 (FR-16): 판정이 맞았는지 + 실제 원인. 정답셋 보강에 쓴다.
import { ref } from 'vue'
import { IconThumbDown, IconThumbUp, IconAdjustments } from '@tabler/icons-vue'
import type { AnalysisView } from '@/stores/reduce'
import type { Feedback } from '@/types/agent'
import { useAnalysisStore } from '@/stores/analysis'

const props = defineProps<{ analysis: AnalysisView }>()
const store = useAnalysisStore()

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
  if (r !== 'correct' && !cause.value.trim()) return // 실제 원인 입력을 기다림
  await save()
}

async function save() {
  if (!rating.value) return
  saving.value = true
  err.value = undefined
  try {
    await store.sendFeedback({
      analysis_id: props.analysis.analysis_id,
      rating: rating.value,
      actual_cause: cause.value.trim() || undefined,
    })
  } catch (e) {
    err.value = (e as Error).message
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
        <template v-if="analysis.feedback.actual_cause"> · 실제 원인: {{ analysis.feedback.actual_cause }}</template>
      </span>
    </template>
    <template v-else>
      <span class="q">이 판정이 맞나요?</span>
      <div class="opts" role="group" aria-label="판정 피드백">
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
        <input v-model="cause" type="text" placeholder="실제 원인을 적어 주세요 (정답셋에 반영)" aria-label="실제 원인" />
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
