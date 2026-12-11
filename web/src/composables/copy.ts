import { ref } from 'vue'

/** 클립보드 복사 + 잠깐 "복사됨" 표시. 여러 항목이면 id 로 어느 것이 복사됐는지 구분한다 */
export function useCopy(showMs = 1200) {
  const copied = ref<string>()
  let timer: ReturnType<typeof setTimeout> | undefined

  async function copy(text: string, id = 'default') {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return // 클립보드 권한이 없으면 조용히 무시
    }
    copied.value = id
    clearTimeout(timer)
    timer = setTimeout(() => (copied.value = undefined), showMs)
  }
  return { copied, copy }
}
