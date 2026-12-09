<script setup lang="ts">
// 첫 화면: 모든 shot 에 회로 패턴이 노광된 웨이퍼
import type { HeroProps } from '../../types'
import ShotMap from './ShotMap.vue'

withDefaults(defineProps<HeroProps>(), { size: 112 })
</script>

<template>
  <ShotMap :progress="1" state="done" :steps="[]" :size="size" />
</template>
