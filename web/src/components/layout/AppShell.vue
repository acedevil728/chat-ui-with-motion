<script setup lang="ts">
// 화면 틀: [사이드바 | 본문 | 오른쪽 패널] 3칸.
//   넓은 화면  세 칸이 나란히 (사이드바 264px, 패널 440px)
//   compact   오른쪽 패널이 서랍으로 덮음
//   narrow    사이드바도 왼쪽 서랍
// 칸에 무엇을 넣을지는 App.vue 가 정한다 (slot: sidebar · default · panel). 틀은 이 파일에서만 바꾼다.
import { useLayout } from '@/composables/layout'

const sideOpen = defineModel<boolean>('sideOpen', { required: true })
const panelOpen = defineModel<boolean>('panelOpen', { required: true })
const { narrow, compact } = useLayout()

/** 서랍 바깥(어두운 막)을 누르면 위에 떠 있는 서랍을 닫는다 */
function closeDrawer() {
  if (narrow.value && sideOpen.value) sideOpen.value = false
  else panelOpen.value = false
}
</script>

<template>
  <div class="shell" :class="{ side: sideOpen, panel: panelOpen, narrow, compact }">
    <Transition name="side">
      <div v-if="sideOpen" class="sidebar"><slot name="sidebar" /></div>
    </Transition>
    <div v-if="(narrow && sideOpen) || (compact && panelOpen)" class="scrim" @click="closeDrawer" />
    <main class="main">
      <slot />
    </main>
    <Transition name="panel">
      <div v-if="panelOpen" class="panel-slot"><slot name="panel" /></div>
    </Transition>
  </div>
</template>

<style scoped>
.shell {
  --sidebar-w: 264px;
  --panel-w: 440px;
  display: grid;
  grid-template-columns: 0 1fr 0;
  height: 100%;
  overflow: hidden;
}
.shell.side {
  grid-template-columns: var(--sidebar-w) 1fr 0;
}
.shell.panel {
  grid-template-columns: 0 1fr var(--panel-w);
}
.shell.side.panel {
  grid-template-columns: var(--sidebar-w) 1fr var(--panel-w);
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
.panel-slot {
  grid-column: 3;
  grid-row: 1;
  min-width: 0;
}
.scrim {
  display: none;
}

/* compact(≤1180px): 오른쪽 패널은 서랍 */
.shell.compact.panel {
  grid-template-columns: 0 1fr 0;
}
.shell.compact.side.panel {
  grid-template-columns: var(--sidebar-w) 1fr 0;
}
.shell.compact .panel-slot {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(460px, 94vw);
  z-index: 40;
  box-shadow: var(--shadow);
}
/* narrow(≤820px): 사이드바도 왼쪽 서랍 */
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
