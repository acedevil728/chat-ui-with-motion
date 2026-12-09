<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IconCode,
  IconDatabase,
  IconChartLine,
  IconHistory,
  IconFileText,
  IconSearch,
  IconCopy,
  IconCheck,
} from '@tabler/icons-vue'
import type { Evidence } from '@/types/agent'
import { delegatedName } from '@/lib/format'
import { highlight, highlightLines } from '@/lib/highlight'
import SeriesChart from './SeriesChart.vue'

const props = defineProps<{ ev: Evidence; stepTitle?: string; agentId: string; focused?: boolean }>()

const ICON = { code: IconCode, query: IconDatabase, series: IconChartLine, case: IconHistory, log: IconFileText }
const icon = computed(() => (props.ev.kind === 'query' && props.ev.language !== 'sql' ? IconSearch : ICON[props.ev.kind]))
const byAgent = computed(() => delegatedName(props.ev.agent, props.agentId))

const codeLines = computed(() => (props.ev.kind === 'code' ? highlightLines(props.ev.code, props.ev.lang) : []))
const queryHtml = computed(() =>
  props.ev.kind === 'query' ? highlight(props.ev.query, props.ev.language === 'sql' ? 'sql' : 'plaintext') : '',
)

const ROW_LIMIT = 8
const showAll = ref(false)
const rows = computed(() => {
  if (props.ev.kind !== 'query') return []
  return showAll.value ? props.ev.rows : props.ev.rows.slice(0, ROW_LIMIT)
})

const copied = ref(false)
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => (copied.value = false), 1200)
  } catch {
    /* 클립보드 권한 없음 */
  }
}
</script>

<template>
  <article class="ev" :class="[`k-${ev.kind}`, { focused }]" :data-ev-id="ev.id">
    <header>
      <span class="id mono">{{ ev.id }}</span>
      <component :is="icon" :size="15" class="kind" />
      <h5>{{ ev.title }}</h5>
      <span class="phase"><template v-if="byAgent">{{ byAgent }} · </template>{{ stepTitle }}</span>
    </header>
    <p v-if="ev.summary" class="summary">{{ ev.summary }}</p>

    <!-- 코드 -->
    <div v-if="ev.kind === 'code'" class="code">
      <div class="file mono">
        <span :title="ev.file">{{ ev.file }}:{{ ev.start_line }}</span>
        <button type="button" class="btn ghost icon sm" aria-label="코드 복사" @click="copy(ev.code)">
          <IconCheck v-if="copied" :size="14" /><IconCopy v-else :size="14" />
        </button>
      </div>
      <div class="pre hljs mono scroll-thin">
        <div
          v-for="(l, i) in codeLines"
          :key="i"
          class="ln"
          :class="{ hl: ev.highlight?.includes(ev.start_line + i) }"
        >
          <span class="no">{{ ev.start_line + i }}</span><span class="src-line" v-html="l || ' '" />
        </div>
      </div>
    </div>

    <!-- SPL / SQL + 결과 -->
    <div v-else-if="ev.kind === 'query'" class="query">
      <div class="q-head">
        <span class="src">{{ ev.source }}{{ ev.language && ev.language !== 'text' ? ` · ${ev.language.toUpperCase()}` : '' }}</span>
        <button type="button" class="btn ghost icon sm" aria-label="쿼리 복사" @click="copy(ev.query)">
          <IconCheck v-if="copied" :size="14" /><IconCopy v-else :size="14" />
        </button>
      </div>
      <pre class="hljs q scroll-thin"><code v-html="queryHtml" /></pre>
      <div v-if="ev.rows.length" class="tbl scroll-thin">
        <table>
          <thead>
            <tr>
              <th v-for="c in ev.columns" :key="c">{{ c }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="i">
              <td v-for="(c, j) in r" :key="j" :class="{ num: typeof c === 'number' }">{{ c ?? 'NULL' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="empty">결과 0행</p>
      <button v-if="ev.rows.length > ROW_LIMIT" type="button" class="more" @click="showAll = !showAll">
        {{ showAll ? '접기' : `${ev.rows.length - ROW_LIMIT}행 더 보기` }}
      </button>
    </div>

    <!-- 추이 -->
    <SeriesChart v-else-if="ev.kind === 'series'" :ev="ev" />

    <!-- 로그 -->
    <div v-else-if="ev.kind === 'log'" class="log scroll-thin">
      <div v-for="(l, i) in ev.lines" :key="i" class="line" :class="l.level">
        <span class="ts">{{ l.ts }}</span>
        <span class="lv">{{ l.level }}</span>
        <span class="tx">{{ l.text }}</span>
      </div>
    </div>

    <!-- 유사 사례 -->
    <div v-else-if="ev.kind === 'case'" class="case">
      <div class="c-head">
        <span class="mono">{{ ev.case_id }}</span>
        <span class="occ">{{ ev.occurred }}</span>
        <span class="sim" :title="`유사도 ${ev.similarity}`">
          <span class="sim-bar"><i :style="{ width: `${ev.similarity * 100}%` }" /></span>
          {{ ev.similarity.toFixed(2) }}
        </span>
      </div>
      <dl>
        <dt>원인</dt>
        <dd>{{ ev.root_cause }}</dd>
        <dt>조치</dt>
        <dd>{{ ev.action }}</dd>
      </dl>
    </div>
  </article>
</template>

<style scoped>
.ev {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  padding: 10px 12px;
  transition:
    border-color 0.3s,
    box-shadow 0.3s;
}
.ev.focused {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent);
}
header {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.id {
  font-size: 11px;
  font-weight: 700;
  padding: 0 5px;
  border-radius: 4px;
  background: var(--accent-soft);
  color: var(--accent-ink);
}
.kind {
  color: var(--text-3);
  flex: none;
}
h5 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.phase {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-3);
  white-space: nowrap;
}
.summary {
  margin: 4px 0 8px;
  font-size: 12.5px;
  color: var(--text-2);
}
.btn.sm {
  width: 24px;
  height: 24px;
}

.code .file {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: var(--text-3);
}
.code .file span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  direction: rtl;
  text-align: left;
}
pre,
.pre {
  margin: 4px 0 0;
  padding: 8px 0;
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  overflow-x: auto;
  font-size: 11.5px;
  line-height: 1.6;
}
.ln {
  display: flex;
  padding-right: 10px;
  width: max-content;
  min-width: 100%;
}
.src-line {
  white-space: pre;
}
.ln.hl {
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  box-shadow: inset 2px 0 0 var(--accent);
}
.no {
  display: inline-block;
  width: 36px;
  padding-right: 10px;
  text-align: right;
  color: var(--text-3);
  user-select: none;
}

.q-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.src {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-3);
}
pre.q {
  padding: 8px 10px;
  white-space: pre;
}
.tbl {
  margin-top: 6px;
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-mono);
  font-size: 11px;
}
th {
  text-align: left;
  font-weight: 600;
  color: var(--text-2);
  background: var(--surface-2);
}
th,
td {
  padding: 3px 8px;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}
td.num {
  text-align: right;
}
.empty {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--fail);
  font-weight: 600;
}
.more {
  margin-top: 4px;
  border: 0;
  background: none;
  color: var(--accent);
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.log {
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.6;
  background: var(--surface-2);
  border-radius: var(--radius-sm);
  padding: 6px 8px;
  overflow-x: auto;
}
.line {
  display: grid;
  grid-template-columns: auto auto 1fr;
  gap: 8px;
  white-space: nowrap;
}
.ts {
  color: var(--text-3);
}
.lv {
  font-weight: 700;
  width: 38px;
}
.WARN .lv {
  color: var(--warn);
}
.ERROR .lv,
.FATAL .lv {
  color: var(--fail);
}
.INFO .lv,
.DEBUG .lv {
  color: var(--text-3);
}

.c-head {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}
.occ {
  color: var(--text-3);
}
.sim {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-mono);
  font-size: 11px;
}
.sim-bar {
  width: 60px;
  height: 4px;
  border-radius: 2px;
  background: var(--surface-3);
  overflow: hidden;
}
.sim-bar i {
  display: block;
  height: 100%;
  background: var(--accent);
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 10px;
  margin: 6px 0 0;
  font-size: 12.5px;
}
dt {
  color: var(--text-3);
}
dd {
  margin: 0;
}
</style>
