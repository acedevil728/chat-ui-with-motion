import { createSharedComposable, useMediaQuery } from '@vueuse/core'
import { ref, watch } from 'vue'

/** 사이드바 열림 상태 + 반응형 기준 */
export const useLayout = createSharedComposable(() => {
  const narrow = useMediaQuery('(max-width: 820px)')
  const compact = useMediaQuery('(max-width: 1180px)')
  const sideOpen = ref(!narrow.value)
  watch(narrow, (n) => (sideOpen.value = !n))
  return { narrow, compact, sideOpen }
})
