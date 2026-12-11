import { useResizeObserver, useScroll } from '@vueuse/core'
import type { Ref } from 'vue'

/**
 * 채팅 스크롤: 내용이 늘어날 때 사용자가 맨 아래를 보고 있으면 따라 내려간다.
 * scroller = 스크롤되는 상자, content = 그 안에서 커지는 내용, follow = 따라갈지(예: 분석 진행 중)
 */
export function useStickToBottom(scroller: Ref<HTMLElement | undefined>, content: Ref<HTMLElement | undefined>, follow: Ref<boolean>) {
  const { arrivedState } = useScroll(scroller, { offset: { bottom: 80 } })

  function scrollToBottom(smooth = true) {
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  }
  useResizeObserver(content, () => {
    if (follow.value && arrivedState.bottom) scrollToBottom(false)
  })
  return { scrollToBottom }
}
