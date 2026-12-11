<script setup lang="ts">
// 현재 모션 테마의 아바타 (채팅 프로필)
// 앱은 이 컴포넌트만 쓰고 theme.components 를 직접 다루지 않는다. theme 을 주면 그 테마로(미리보기용).
import { computed } from 'vue'
import type { AvatarProps, MotionTheme } from '../types'
import { useMotionTheme } from '../useMotionTheme'

const props = defineProps<AvatarProps & { theme?: MotionTheme }>()
const { theme: current } = useMotionTheme()
const slot = computed(() => (props.theme ?? current.value).components.Avatar)
const slotProps = computed(() => {
  const { theme: _, ...rest } = props
  return rest
})
</script>

<template>
  <component :is="slot" v-bind="slotProps" />
</template>
