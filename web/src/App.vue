<script setup lang="ts">
import { onMounted } from 'vue'
import HistorySidebar from './components/layout/HistorySidebar.vue'
import EvidencePanel from './components/evidence/EvidencePanel.vue'
import { useAnalysisStore } from './stores/analysis'
import { useLayout } from './composables/layout'
import { useTheme } from './composables/theme'
import { useMotionTheme } from './motion/useMotionTheme'

const store = useAnalysisStore()
const { sideOpen, narrow, compact } = useLayout()
useTheme()
useMotionTheme()

onMounted(() => store.refreshHistory())
</script>

<template>
  <div class="shell" :class="{ side: sideOpen, panel: store.panel.open, narrow, compact }">
    <Transition name="side">
      <HistorySidebar
        v-if="sideOpen"
        class="sidebar"
        @collapse="sideOpen = false"
        @navigate="narrow && (sideOpen = false)"
      />
    </Transition>
    <div v-if="(narrow && sideOpen) || (compact && store.panel.open)" class="scrim" @click="narrow && sideOpen ? (sideOpen = false) : (store.panel.open = false)" />
    <main class="main">
      <RouterView />
    </main>
    <Transition name="panel">
      <EvidencePanel v-if="store.panel.open" class="evidence" />
    </Transition>
  </div>
</template>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: 0 1fr 0;
  height: 100%;
  overflow: hidden;
}
.shell.side {
  grid-template-columns: 264px 1fr 0;
}
.shell.panel {
  grid-template-columns: 0 1fr 440px;
}
.shell.side.panel {
  grid-template-columns: 264px 1fr 440px;
}
.sidebar {
  grid-column: 1;
  grid-row: 1;
  min-width: 0;
}
.main {
  grid-column: 2;
  grid-row: 1;
  min-width: 0;
  min-height: 0;
}
.evidence {
  grid-column: 3;
  grid-row: 1;
  min-width: 0;
}
.scrim {
  display: none;
}

/* 좁은 화면: 근거 패널은 오른쪽 서랍 */
.shell.compact.panel {
  grid-template-columns: 0 1fr 0;
}
.shell.compact.side.panel {
  grid-template-columns: 264px 1fr 0;
}
.shell.compact .evidence {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(460px, 94vw);
  z-index: 40;
  box-shadow: var(--shadow);
}
/* 더 좁은 화면: 사이드바도 왼쪽 서랍 */
.shell.narrow {
  grid-template-columns: 0 1fr 0 !important;
}
.shell.narrow .sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: 280px;
  z-index: 40;
  box-shadow: var(--shadow);
}
.shell.compact .scrim,
.shell.narrow .scrim {
  display: block;
  position: fixed;
  inset: 0;
  z-index: 30;
  background: rgb(0 0 0 / 25%);
}

.panel-enter-active,
.panel-leave-active,
.side-enter-active,
.side-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}
.panel-enter-from,
.panel-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
.side-enter-from,
.side-leave-to {
  opacity: 0;
  transform: translateX(-12px);
}
</style>
