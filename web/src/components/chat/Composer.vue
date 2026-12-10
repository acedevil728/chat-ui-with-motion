<script setup lang="ts">
// 입력창. 예시·테스트 질문은 여기 두지 않고 우상단 '테스트 질문' 팝업에서 고른다
import { computed } from 'vue'
import { useTextareaAutosize } from '@vueuse/core'
import { IconArrowUp, IconPlayerStopFilled } from '@tabler/icons-vue'

const props = defineProps<{ running: boolean; placeholder?: string; disabled?: boolean }>()
const emit = defineEmits<{ send: [text: string]; stop: [] }>()

const { textarea, input } = useTextareaAutosize({ styleProp: 'minHeight' })

const canSend = computed(() => !props.running && !props.disabled && input.value.trim().length > 0)

function send() {
  if (!canSend.value) return
  emit('send', input.value.trim())
  input.value = ''
}

/** 부모가 입력창에 포커스를 줄 때 */
defineExpose({ focus: () => textarea.value?.focus() })

function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    send()
  }
}
</script>

<template>
  <form class="composer" @submit.prevent="send">
    <textarea
      ref="textarea"
      v-model="input"
      rows="1"
      class="mono-ish scroll-thin"
      :placeholder="disabled ? '이 Agent 는 지금 사용할 수 없습니다' : (placeholder ?? '입력을 붙여 넣거나 질문하세요 (Shift+Enter 줄바꿈)')"
      :disabled="disabled"
      aria-label="입력"
      @keydown="onKey"
    />
    <div class="bar">
      <span class="hint">Enter 전송</span>
      <button v-if="running" type="button" class="btn send stop" aria-label="중지" @click="emit('stop')">
        <IconPlayerStopFilled :size="16" />
      </button>
      <button v-else type="submit" class="btn primary send" :disabled="!canSend" aria-label="보내기">
        <IconArrowUp :size="18" :stroke-width="2.4" />
      </button>
    </div>
  </form>
</template>

<style scoped>
.composer {
  border: 1px solid var(--border-strong);
  border-radius: 14px;
  background: var(--surface);
  box-shadow: var(--shadow);
  padding: 10px 10px 8px 14px;
}
.composer:focus-within {
  border-color: var(--accent);
}
textarea {
  width: 100%;
  max-height: 220px;
  min-height: 44px;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.55;
}
textarea::placeholder {
  color: var(--text-3);
}
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
}
.hint {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--text-3);
}
.send {
  width: 34px;
  height: 34px;
  padding: 0;
  justify-content: center;
  border-radius: 10px;
}
.stop {
  background: var(--text);
  border-color: var(--text);
  color: var(--surface);
}
.stop:hover {
  background: var(--text);
  opacity: 0.85;
}
@media (max-width: 520px) {
  .hint {
    display: none;
  }
}
</style>
