import { usePreferredReducedMotion } from '@vueuse/core'
import { computed } from 'vue'

export function useReducedMotion() {
  const pref = usePreferredReducedMotion()
  return computed(() => pref.value === 'reduce')
}
