import { onBeforeUnmount, ref } from 'vue'

/**
 * 두 번 눌러 확인: 첫 번째 누름은 "준비"(armed), 제한 시간 안에 같은 대상을 한 번 더 누르면 실행.
 * 삭제처럼 되돌릴 수 없는 동작에 쓴다. confirm(key) 가 true 면 실행할 차례.
 */
export function useConfirmTap(windowMs = 3000) {
  const armed = ref<string>()
  let timer: ReturnType<typeof setTimeout> | undefined
  onBeforeUnmount(() => clearTimeout(timer))

  function confirm(key: string): boolean {
    clearTimeout(timer)
    if (armed.value === key) {
      armed.value = undefined
      return true
    }
    armed.value = key
    timer = setTimeout(() => (armed.value = undefined), windowMs)
    return false
  }
  return { armed, confirm }
}
