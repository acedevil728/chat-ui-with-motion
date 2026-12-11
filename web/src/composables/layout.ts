import { createSharedComposable, useMediaQuery } from '@vueuse/core'
import { ref, watch } from 'vue'

/** 화면 폭 기준 (px). AppShell 이 이 폭 이하에서 칸을 서랍으로 바꾼다 */
export const BREAKPOINT = {
  /** 사이드바가 왼쪽 서랍이 됨 */
  narrow: 820,
  /** 오른쪽 근거 패널이 서랍이 됨 */
  compact: 1180,
} as const

/** 사이드바 열림 상태 + 반응형 기준 */
export const useLayout = createSharedComposable(() => {
  const narrow = useMediaQuery(`(max-width: ${BREAKPOINT.narrow}px)`)
  const compact = useMediaQuery(`(max-width: ${BREAKPOINT.compact}px)`)
  const sideOpen = ref(!narrow.value)
  watch(narrow, (n) => (sideOpen.value = !n))
  return { narrow, compact, sideOpen }
})
