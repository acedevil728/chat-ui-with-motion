// 선택된 모션 테마 (localStorage 저장). 강조색이 있는 테마는 <html> 의 강조색 변수를 덮어쓴다.
import { createSharedComposable, useStorage } from '@vueuse/core'
import { computed, watchEffect } from 'vue'
import { useTheme } from '@/composables/theme'
import { storageKey } from '@/config'
import { applyAccent } from './accent'
import { DEFAULT_THEME_ID, MOTION_THEMES, findTheme } from './registry'

export const useMotionTheme = createSharedComposable(() => {
  const selected = useStorage(storageKey('motion'), DEFAULT_THEME_ID)
  const theme = computed(() => findTheme(selected.value))
  const { isDark } = useTheme()

  watchEffect(() => {
    const root = document.documentElement
    root.dataset.motion = theme.value.id
    applyAccent(root, theme.value, isDark.value)
  })

  return { selected, theme, themes: MOTION_THEMES }
})
