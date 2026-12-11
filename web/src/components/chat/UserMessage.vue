<script setup lang="ts">
import { computed } from 'vue'
import { highlight } from '@/lib/highlight'

const props = defineProps<{ input: string; at: string }>()

const isJson = computed(() => /^\s*[{[]/.test(props.input))
// 로그 라인: 시각 + 레벨(INFO·WARN·ERROR 등) 이 있거나 key=value 가 있으면
const isLog = computed(() => !isJson.value && (/\b(TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|ALARM)\b/.test(props.input) || /\w=\S/.test(props.input)))
const html = computed(() => (isJson.value ? highlight(props.input, 'json') : ''))
// 로그 라인의 key=value 강조
const logParts = computed(() => {
  if (!isLog.value) return []
  return props.input.split(/(\b[a-z_]+=(?:"[^"]*"|\S+))/g).filter(Boolean)
})
const time = computed(() => new Date(props.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }))
</script>

<template>
  <div class="user">
    <div class="bubble">
      <pre v-if="isJson" class="hljs mono" v-html="html" />
      <p v-else-if="isLog" class="log mono">
        <template v-for="(p, i) in logParts" :key="i">
          <span v-if="/^[a-z_]+=/.test(p)" class="kv"
            ><span class="k">{{ p.split('=')[0] }}=</span>{{ p.slice(p.indexOf('=') + 1) }}</span
          >
          <template v-else>{{ p }}</template>
        </template>
      </p>
      <p v-else class="plain">{{ input }}</p>
    </div>
    <span class="time">{{ time }}</span>
  </div>
</template>

<style scoped>
.user {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}
.bubble {
  max-width: min(680px, 92%);
  padding: 10px 14px;
  border-radius: 14px 14px 4px 14px;
  background: var(--surface-3);
  overflow-x: auto;
}
pre,
.log {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
.kv .k {
  color: var(--accent-ink);
  font-weight: 600;
}
.plain {
  margin: 0;
  white-space: pre-wrap;
}
.time {
  font-size: 11px;
  color: var(--text-3);
  padding-right: 4px;
}
</style>
