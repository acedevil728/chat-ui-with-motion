import { createSharedComposable, useColorMode } from '@vueuse/core'
import { computed } from 'vue'
import { storageKey } from '@/config'

/** auto(OS 설정) / light / dark. <html data-theme>에 반영 */
export const useTheme = createSharedComposable(() => {
  const mode = useColorMode({ attribute: 'data-theme', storageKey: storageKey('theme') })
  const isDark = computed(() => mode.state.value === 'dark')
  function cycle() {
    mode.store.value = mode.store.value === 'auto' ? 'dark' : mode.store.value === 'dark' ? 'light' : 'auto'
  }
  return { store: mode.store, isDark, cycle }
})
