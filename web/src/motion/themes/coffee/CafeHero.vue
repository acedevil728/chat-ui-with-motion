<script setup lang="ts">
// 카페 테마 첫 화면: 라떼를 다 만든 커피 머신 + 위에서 본 라떼 잔(하트 라떼아트, 김)
import type { HeroProps } from '../../types'
import LatteMachine from './LatteMachine.vue'
import LatteTop from './LatteTop.vue'

withDefaults(defineProps<HeroProps>(), { size: 112 })
</script>

<template>
  <div class="hero" :style="{ height: `${size}px` }" role="img" aria-label="커피 머신과 하트 라떼아트 라떼">
    <LatteMachine :progress="1" state="done" :steps="[]" :size="size" />
    <LatteTop :size="size" steam />
  </div>
</template>

<style scoped>
.hero {
  display: flex;
  align-items: center;
  gap: 18px;
}
</style>
