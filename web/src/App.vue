<script setup lang="ts">
// 앱 뿌리: 화면 틀(AppShell)의 세 칸에 사이드바 · 화면(라우터) · 근거 패널을 넣는다
import { onMounted } from 'vue'
import AppShell from './components/layout/AppShell.vue'
import AppSidebar from './components/layout/AppSidebar.vue'
import EvidencePanel from './components/evidence/EvidencePanel.vue'
import { useLayout } from './composables/layout'
import { useTheme } from './composables/theme'
import { useMotionTheme } from './motion'
import { useAnalysisStore } from './stores/analysis'

const store = useAnalysisStore()
const { sideOpen, narrow } = useLayout()
// 색 모드·모션 테마를 첫 화면 전에 <html> 에 반영
useTheme()
useMotionTheme()

onMounted(() => store.loadAgents())
</script>

<template>
  <AppShell v-model:side-open="sideOpen" v-model:panel-open="store.panel.open">
    <template #sidebar>
      <AppSidebar @collapse="sideOpen = false" @navigate="narrow && (sideOpen = false)" />
    </template>
    <RouterView />
    <template #panel>
      <EvidencePanel />
    </template>
  </AppShell>
</template>
