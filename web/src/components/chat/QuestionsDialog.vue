<script setup lang="ts">
// 테스트 질문 팝업 — Agent 가 /examples 로 준 입력(평가셋 질문·데모 알람)을 찾아보고 골라 실행한다.
// 정답은 Agent 가 주지 않는다 (입력만). 고르면 새 대화로 분석한다.
import { computed, ref, watch } from 'vue'
import { IconX, IconSearch, IconPlayerPlay, IconCopy, IconCheck } from '@tabler/icons-vue'
import type { ExampleInput } from '@/types/agent'
import { TONE_CHIP } from '@/lib/format'

const props = defineProps<{ examples: ExampleInput[]; agentName?: string; disabled?: boolean }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ pick: [ex: ExampleInput] }>()

const dlg = ref<HTMLDialogElement>()
const q = ref('')
const kind = ref<string>()
const copied = ref<string>()

watch(open, (v) => {
  if (v && !dlg.value?.open) dlg.value?.showModal()
  if (!v && dlg.value?.open) dlg.value.close()
})

const kinds = computed(() => {
  const m = new Map<string, { label: string; tone: string; n: number }>()
  for (const ex of props.examples) {
    if (!ex.kind) continue
    const k = m.get(ex.kind.label) ?? { label: ex.kind.label, tone: TONE_CHIP[ex.kind.tone], n: 0 }
    k.n++
    m.set(ex.kind.label, k)
  }
  return [...m.values()]
})

const shown = computed(() => {
  const s = q.value.trim().toLowerCase()
  return props.examples.filter(
    (ex) =>
      (!kind.value || ex.kind?.label === kind.value) &&
      (!s || `${ex.id} ${ex.tag ?? ''} ${ex.label} ${ex.input}`.toLowerCase().includes(s)),
  )
})

function pick(ex: ExampleInput) {
  emit('pick', ex)
  open.value = false
}

async function copy(ex: ExampleInput) {
  try {
    await navigator.clipboard.writeText(ex.input)
    copied.value = ex.id
    setTimeout(() => (copied.value = undefined), 1200)
  } catch {
    /* 클립보드 권한이 없으면 무시 */
  }
}
</script>

<template>
  <dialog ref="dlg" class="qd" aria-labelledby="qd-title" @close="open = false" @click.self="open = false">
    <div class="panel">
      <header>
        <div>
          <h3 id="qd-title">테스트 질문</h3>
          <p class="sub">{{ agentName }} · {{ shown.length }} / {{ examples.length }}건 · 고르면 새 대화로 분석합니다 (정답은 보이지 않음)</p>
        </div>
        <button type="button" class="btn ghost icon" aria-label="닫기" @click="open = false"><IconX :size="18" /></button>
      </header>

      <div class="filters">
        <label class="search">
          <IconSearch :size="15" />
          <input v-model="q" type="search" placeholder="케이스 ID · 알람 코드 · 메시지 검색" aria-label="검색" />
        </label>
        <div class="kinds">
          <button type="button" class="chip" :class="kind ? 'muted' : 'accent'" @click="kind = undefined">전체 {{ examples.length }}</button>
          <button
            v-for="k in kinds"
            :key="k.label"
            type="button"
            class="chip"
            :class="kind === k.label ? 'accent' : k.tone"
            :aria-pressed="kind === k.label"
            @click="kind = kind === k.label ? undefined : k.label"
          >
            {{ k.label }} {{ k.n }}
          </button>
        </div>
      </div>

      <ul class="list scroll-thin">
        <li v-for="ex in shown" :key="ex.id">
          <div class="meta">
            <span class="mono tag">{{ ex.tag ?? ex.id }}</span>
            <span v-if="ex.kind" class="chip" :class="TONE_CHIP[ex.kind.tone]">{{ ex.kind.label }}</span>
            <span class="label">{{ ex.label }}</span>
          </div>
          <pre class="input mono" :title="ex.input">{{ ex.input }}</pre>
          <div class="acts">
            <button type="button" class="btn ghost" @click="copy(ex)">
              <component :is="copied === ex.id ? IconCheck : IconCopy" :size="14" /> {{ copied === ex.id ? '복사됨' : '복사' }}
            </button>
            <button type="button" class="btn primary" :disabled="disabled" @click="pick(ex)">
              <IconPlayerPlay :size="14" /> 분석
            </button>
          </div>
        </li>
        <li v-if="!shown.length" class="empty">조건에 맞는 질문이 없습니다.</li>
      </ul>
    </div>
  </dialog>
</template>

<style scoped>
.qd {
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  width: min(860px, calc(100vw - 32px));
  max-height: min(760px, calc(100vh - 48px));
  box-shadow: 0 18px 48px rgb(0 0 0 / 0.25);
}
.qd::backdrop {
  background: rgb(0 0 0 / 0.35);
}
.panel {
  display: flex;
  flex-direction: column;
  max-height: min(760px, calc(100vh - 48px));
}
header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px 10px;
  border-bottom: 1px solid var(--border);
}
h3 {
  margin: 0;
  font-size: 15px;
}
.sub {
  margin: 3px 0 0;
  font-size: 12px;
  color: var(--text-3);
}
.filters {
  padding: 10px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-bottom: 1px solid var(--border);
}
.search {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg);
  color: var(--text-3);
}
.search input {
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 13px;
}
.kinds {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.kinds .chip {
  cursor: pointer;
  border: 0;
}
.list {
  list-style: none;
  margin: 0;
  padding: 6px 10px 12px;
  overflow-y: auto;
  min-height: 0;
}
.list li {
  padding: 10px 8px;
  border-bottom: 1px solid var(--border);
}
.list li:last-child {
  border-bottom: 0;
}
.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.tag {
  font-size: 11.5px;
  color: var(--text-3);
  white-space: nowrap;
}
.label {
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.input {
  margin: 6px 0 6px;
  padding: 6px 8px;
  max-height: 3.4em;
  overflow: hidden;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--text-2);
  background: var(--surface-2);
  border-radius: var(--radius-sm);
}
.acts {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
.acts .btn {
  font-size: 12px;
  padding: 4px 10px;
}
.empty {
  color: var(--text-3);
  font-size: 13px;
  text-align: center;
}
</style>
