<script setup lang="ts">
// 현재 모션 테마의 로더 (진행 카드 머리)
// 앱은 이 컴포넌트만 쓰고 theme.components 를 직접 다루지 않는다. theme 을 주면 그 테마로(미리보기용).
import { computed } from 'vue'
import type { LoaderProps, MotionTheme } from '../types'
import { useMotionTheme } from '../useMotionTheme'

const props = defineProps<LoaderProps & { theme?: MotionTheme }>()
const { theme: current } = useMotionTheme()
const slot = computed(() => (props.theme ?? current.value).components.Loader)
const slotProps = computed(() => {
  const { theme: _, ...rest } = props
  return rest
})
</script>

<template>
  <component :is="slot" v-bind="slotProps" />
</template>
