import { createSharedComposable, useStorage } from '@vueuse/core'
import { computed, watchEffect } from 'vue'
import { useTheme } from '@/composables/theme'
import { storageKey } from '@/config'
import { DEFAULT_THEME_ID, MOTION_THEMES, findTheme } from './registry'

/** 선택된 모션 테마 (localStorage 저장). 강조색이 있는 테마는 <html> 의 CSS 변수를 덮어쓴다 */
export const useMotionTheme = createSharedComposable(() => {
  const selected = useStorage(storageKey('motion'), DEFAULT_THEME_ID)
  const theme = computed(() => findTheme(selected.value))
  const { isDark } = useTheme()

  watchEffect(() => {
    const root = document.documentElement
    root.dataset.motion = theme.value.id
    const colors = theme.value.accent?.[isDark.value ? 'dark' : 'light']
    for (const [name, key] of [
      ['--accent', 'accent'],
      ['--accent-soft', 'accentSoft'],
      ['--accent-ink', 'accentInk'],
    ] as const) {
      if (colors) root.style.setProperty(name, colors[key])
      else root.style.removeProperty(name)
    }
  })

  return { selected, theme, themes: MOTION_THEMES }
})
