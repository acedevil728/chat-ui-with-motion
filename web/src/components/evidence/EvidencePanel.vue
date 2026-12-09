<script setup lang="ts">
// 오른쪽 근거 패널 (접이식): 코드·SPL/SQL·추이 차트·유사 사례
import { computed, nextTick, ref, watch } from 'vue'
import { IconX, IconFiles } from '@tabler/icons-vue'
import { useAnalysisStore } from '@/stores/analysis'
import { PHASES, type PhaseKey } from '@/types/agent'
import EvidenceCard from './EvidenceCard.vue'

const store = useAnalysisStore()
const listEl = ref<HTMLElement>()

const analysis = computed(() => (store.panel.analysisId ? store.analyses[store.panel.analysisId] : undefined))
const all = computed(() => analysis.value?.evidence ?? [])
const phases = computed(() => PHASES.filter((p) => all.value.some((e) => e.phase === p.key)))
const items = computed(() => (store.panel.phase ? all.value.filter((e) => e.phase === store.panel.phase) : all.value))

function setPhase(p?: PhaseKey) {
  store.panel.phase = p
  store.panel.focus = undefined
}

// 특정 근거로 이동 + 잠깐 강조
const flash = ref<string>()
watch(
  () => [store.panel.focus, store.panel.open, store.panel.tick] as const,
  async ([id, open]) => {
    if (!id || !open) return
    if (store.panel.phase && !items.value.some((e) => e.id === id)) store.panel.phase = undefined
    await nextTick()
    await new Promise((r) => requestAnimationFrame(r))
    listEl.value?.querySelector(`[data-ev-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    flash.value = id
    setTimeout(() => {
      if (flash.value === id) flash.value = undefined
    }, 1600)
  },
  { immediate: true },
)
</script>

<template>
  <aside class="panel" aria-label="근거 패널">
    <header>
      <IconFiles :size="17" />
      <h3>근거</h3>
      <span class="count">{{ all.length }}</span>
      <button type="button" class="btn ghost icon close" aria-label="근거 패널 닫기" @click="store.panel.open = false">
        <IconX :size="17" />
      </button>
    </header>
    <div v-if="analysis" class="filters" role="tablist" aria-label="단계별 보기">
      <button type="button" role="tab" :aria-selected="!store.panel.phase" @click="setPhase()">전체</button>
      <button
        v-for="p in phases"
        :key="p.key"
        type="button"
        role="tab"
        :aria-selected="store.panel.phase === p.key"
        @click="setPhase(p.key)"
      >
        {{ p.title }}
      </button>
    </div>
    <div ref="listEl" class="list scroll-thin">
      <EvidenceCard v-for="e in items" :key="`${analysis?.analysis_id}-${e.id}`" :ev="e" :focused="flash === e.id" />
      <p v-if="!items.length" class="empty">
        {{ analysis?.status === 'running' ? '근거를 수집하고 있습니다…' : '표시할 근거가 없습니다.' }}
      </p>
    </div>
  </aside>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  background: var(--bg);
  border-left: 1px solid var(--border);
}
header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 12px 8px 16px;
  color: var(--text-2);
}
h3 {
  margin: 0;
  font-size: 14px;
  color: var(--text);
}
.count {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-3);
}
.close {
  margin-left: auto;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 0 16px 10px;
}
.filters button {
  height: 26px;
  padding: 0 9px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  font-size: 12px;
  color: var(--text-2);
  cursor: pointer;
}
.filters button[aria-selected='true'] {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent-ink);
  font-weight: 600;
}
.list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.list > * {
  flex: none;
}
.empty {
  font-size: 13px;
  color: var(--text-3);
  text-align: center;
  margin-top: 40px;
}
</style>
