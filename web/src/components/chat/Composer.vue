<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { onClickOutside, useTextareaAutosize } from '@vueuse/core'
import { IconArrowUp, IconPlayerStopFilled, IconFlask } from '@tabler/icons-vue'
import type { ExampleInput } from '@/types/agent'

const props = defineProps<{ running: boolean; examples: ExampleInput[]; placeholder?: string; disabled?: boolean }>()
const emit = defineEmits<{ send: [text: string]; stop: [] }>()

const { textarea, input } = useTextareaAutosize({ styleProp: 'minHeight' })
const menuOpen = ref(false)
const menuEl = ref<HTMLElement>()
onClickOutside(menuEl, () => (menuOpen.value = false))

const canSend = computed(() => !props.running && !props.disabled && input.value.trim().length > 0)

function send() {
  if (!canSend.value) return
  emit('send', input.value.trim())
  input.value = ''
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    send()
  }
}

async function pick(ex: ExampleInput) {
  input.value = ex.input
  menuOpen.value = false
  await nextTick()
  textarea.value?.focus()
}

defineExpose({ pick })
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
      <div v-if="examples.length" ref="menuEl" class="ex">
        <button type="button" class="btn ghost" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
          <IconFlask :size="16" /> 예시
        </button>
        <Transition name="pop">
          <ul v-if="menuOpen" class="menu" role="menu">
            <li v-for="ex in examples" :key="ex.id" role="none">
              <button type="button" role="menuitem" @click="pick(ex)">
                <span class="sc mono">{{ ex.tag ?? '' }}</span>
                <span class="lb">{{ ex.label }}</span>
                <span class="kd">{{ ex.kind?.label ?? '' }}</span>
              </button>
            </li>
          </ul>
        </Transition>
      </div>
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
.ex {
  position: relative;
}
.ex > .btn {
  height: 30px;
  padding: 0 8px;
  color: var(--text-2);
  font-size: 13px;
}
.menu {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 0;
  z-index: 20;
  width: 340px;
  margin: 0;
  padding: 4px;
  list-style: none;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: var(--shadow);
}
.menu button {
  display: grid;
  grid-template-columns: 36px 1fr auto;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  text-align: left;
  cursor: pointer;
  font-size: 13px;
}
.menu button:hover,
.menu button:focus-visible {
  background: var(--surface-2);
}
.sc {
  font-size: 11px;
  font-weight: 700;
  color: var(--accent-ink);
}
.kd {
  font-size: 11px;
  color: var(--text-3);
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
.pop-enter-active,
.pop-leave-active {
  transition:
    opacity 0.12s,
    transform 0.12s;
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
@media (max-width: 520px) {
  .hint {
    display: none;
  }
  .menu {
    width: min(340px, 86vw);
  }
}
</style>
