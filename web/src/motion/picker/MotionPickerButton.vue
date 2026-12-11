<script setup lang="ts">
// 모션 테마 버튼 + 선택 패널. 앱은 이 컴포넌트 하나만 놓는다.
// 패널은 가장 가까운 position 지정 조상(사이드바)의 오른쪽에 뜨고, cover 이면 그 조상을 덮는다(사이드바가 서랍일 때).
import { ref } from 'vue'
import { IconSparkles } from '@tabler/icons-vue'
import { useMotionTheme } from '../useMotionTheme'
import MotionPicker from './MotionPicker.vue'

defineProps<{ cover?: boolean }>()
const { theme } = useMotionTheme()
const open = ref(false)
const button = ref<HTMLButtonElement>()

/** 바깥을 눌러 닫을 때는 포커스를 버튼으로 되돌리지 않는다 */
function close(refocus = true) {
  open.value = false
  if (refocus) button.value?.focus()
}
</script>

<template>
  <button
    ref="button"
    data-motion-toggle
    type="button"
    class="btn ghost toggle"
    :class="{ on: open }"
    :title="`모션 테마: ${theme.label}`"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="open = !open"
  >
    <IconSparkles :size="15" /> <span class="label">{{ theme.label }}</span>
  </button>
  <Transition name="picker">
    <MotionPicker v-if="open" :cover="cover" @close="close" />
  </Transition>
</template>

<style scoped>
.toggle {
  min-width: 0;
  gap: 5px;
  font-size: 12.5px;
  color: var(--text-2);
}
.toggle.on {
  background: var(--surface-3);
  color: var(--text);
}
.label {
  max-width: 84px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.picker-enter-active,
.picker-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}
.picker-enter-from,
.picker-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}
@media (prefers-reduced-motion: reduce) {
  .picker-enter-active,
  .picker-leave-active {
    transition: none;
  }
}
</style>
