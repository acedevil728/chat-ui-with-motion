<script setup lang="ts">
// 테마 하나의 슬롯 4개 미리보기. 예시 진행(A2A 포함)을 자동 재생하고, 테마가 바뀌면 처음부터.
import { ref, watch } from 'vue'
import type { MotionTheme } from '../types'
import { A2A_DEMO_PLAN, useDemoRun } from '../demo'
import MotionHero from '../slots/MotionHero.vue'
import MotionProgressMap from '../slots/MotionProgressMap.vue'
import MotionLoader from '../slots/MotionLoader.vue'
import MotionAvatar from '../slots/MotionAvatar.vue'

const props = defineProps<{ theme: MotionTheme }>()
const { live, restart } = useDemoRun(ref(A2A_DEMO_PLAN), 1400)
watch(() => props.theme.id, restart)
</script>

<template>
  <div class="preview">
    <figure class="hero">
      <MotionHero :theme="theme" :size="104" />
      <figcaption>첫 화면</figcaption>
    </figure>

    <div class="pair">
      <figure>
        <MotionProgressMap
          :theme="theme"
          :state="live.state"
          :steps="live.steps"
          :progress="live.progress"
          :active-step="live.active"
          :size="140"
        />
        <figcaption>진행 맵</figcaption>
      </figure>
      <div class="col">
        <figure>
          <MotionLoader :theme="theme" :state="live.state" :size="40" />
          <figcaption>로더</figcaption>
        </figure>
        <figure>
          <MotionAvatar :theme="theme" :running="live.state === 'running'" />
          <figcaption>아바타</figcaption>
        </figure>
      </div>
    </div>
    <p class="cap">{{ theme.progressCaption }}</p>
  </div>
</template>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0 12px;
}
figure {
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
figcaption {
  font-size: 11px;
  color: var(--text-3);
}
.hero,
.pair {
  border-radius: var(--radius-sm);
  background: var(--bg);
}
.hero {
  padding: 8px 0 6px;
}
.pair {
  display: flex;
  gap: 10px;
  padding: 10px;
}
.col {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
}
.cap {
  margin: 0;
  color: var(--text-3);
  font-size: 11.5px;
}
</style>
