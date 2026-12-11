<script setup lang="ts">
// 색 모드 전환: 시스템 → 다크 → 라이트
import { computed } from 'vue'
import { IconDeviceDesktop, IconMoon, IconSun } from '@tabler/icons-vue'
import { useTheme } from '@/composables/theme'

const theme = useTheme()
const MODES = {
  auto: { label: '시스템', icon: IconDeviceDesktop },
  dark: { label: '다크', icon: IconMoon },
  light: { label: '라이트', icon: IconSun },
} as const
const mode = computed(() => MODES[theme.store.value as keyof typeof MODES] ?? MODES.auto)
</script>

<template>
  <button type="button" class="btn ghost" :title="`테마: ${mode.label}`" @click="theme.cycle()">
    <component :is="mode.icon" :size="16" /> {{ mode.label }}
  </button>
</template>

<style scoped>
.btn {
  font-size: 12.5px;
  color: var(--text-2);
}
</style>
