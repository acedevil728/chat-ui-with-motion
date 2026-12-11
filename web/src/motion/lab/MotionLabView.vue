<script setup lang="ts">
// 모션 미리보기 (/motion-lab): 등록된 모든 테마의 슬롯을 상태별로 보여 준다.
// 새 테마를 만들면 여기서 모든 상태·라이트/다크·모션 줄이기를 확인한다.
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useTheme } from '@/composables/theme'
import { accentVars } from '../accent'
import { DEMO_PLANS as PLANS, useDemoRun } from '../demo'
import { toStepState as asState } from '../adapt'
import { MOTION_THEMES, categoryLabel } from '../registry'
import type { RunState, StepState } from '../types'
import { useMotionTheme } from '../useMotionTheme'
import MotionLoader from '../slots/MotionLoader.vue'
import MotionProgressMap from '../slots/MotionProgressMap.vue'
import MotionAvatar from '../slots/MotionAvatar.vue'
import MotionHero from '../slots/MotionHero.vue'

const { selected } = useMotionTheme()
const { isDark } = useTheme()

const planIdx = ref(0)
const plan = computed(() => PLANS[planIdx.value]!.steps)

// 자동 재생: 단계를 차례로 진행 → 완료 → 다시 처음
const { live } = useDemoRun(plan)

const fixed = computed<{ name: string; state: RunState; steps: StepState[]; progress: number }[]>(() => {
  const n = plan.value.length
  return [
    { name: '대기', state: 'idle', steps: plan.value.map((d) => asState(d, 'pending')), progress: 0 },
    {
      name: '문제 발견 후 완료',
      state: 'done',
      steps: plan.value.map((d, i) => asState(d, i === 1 ? 'fail' : i === 2 ? 'warn' : i === n - 2 ? 'skipped' : 'ok')),
      progress: 1,
    },
    {
      name: '오류로 중단',
      state: 'error',
      steps: plan.value.map((d, i) => asState(d, i < 1 ? 'ok' : i === 1 ? 'fail' : 'pending')),
      progress: 1 / n,
    },
  ]
})
const LOADER_STATES: RunState[] = ['idle', 'running', 'done', 'error']
</script>

<template>
  <div class="lab scroll-thin">
    <header>
      <h1>모션 미리보기</h1>
      <p>
        등록된 테마 {{ MOTION_THEMES.length }}개. 새 테마는 <code>npm run new-theme</code> 로 <code>src/motion/themes/&lt;id&gt;/</code> 를 만들면 자동으로 나타난다.
        라이트/다크와 OS '동작 줄이기'에서도 확인할 것.
      </p>
      <label class="plan-pick">
        예시 단계
        <select v-model.number="planIdx">
          <option v-for="(p, i) in PLANS" :key="p.name" :value="i">{{ p.name }}</option>
        </select>
      </label>
      <RouterLink to="/" class="btn">채팅으로</RouterLink>
    </header>

    <section v-for="t in MOTION_THEMES" :key="t.id" class="theme" :class="{ current: selected === t.id }" :style="accentVars(t, isDark)">
      <div class="t-head">
        <h2>{{ t.label }} <code>{{ t.id }}</code> <small>{{ categoryLabel(t.category) }}</small></h2>
        <p>{{ t.description }}</p>
        <button type="button" class="btn" :disabled="selected === t.id" @click="selected = t.id">
          {{ selected === t.id ? '사용 중' : '이 테마 사용' }}
        </button>
      </div>

      <h3>Loader <small>진행 카드 머리 · 34px</small></h3>
      <div class="row">
        <figure v-for="s in LOADER_STATES" :key="s">
          <MotionLoader :theme="t" :state="s" :size="34" />
          <MotionLoader :theme="t" :state="s" :size="68" />
          <figcaption>{{ s }}</figcaption>
        </figure>
      </div>

      <h3>ProgressMap <small>진행 카드 본문 · 140px · "{{ t.progressCaption }}"</small></h3>
      <div class="row">
        <figure>
          <MotionProgressMap
            :theme="t"
            :state="live.state"
            :steps="live.steps"
            :progress="live.progress"
            :active-step="live.active"
            :size="140"
          />
          <figcaption>자동 재생 ({{ live.active ?? live.state }})</figcaption>
        </figure>
        <figure v-for="f in fixed" :key="f.name">
          <MotionProgressMap :theme="t" :state="f.state" :steps="f.steps" :progress="f.progress" :size="140" />
          <figcaption>{{ f.name }}</figcaption>
        </figure>
      </div>

      <h3>Avatar · Hero</h3>
      <div class="row">
        <figure>
          <MotionAvatar :theme="t" :running="true" />
          <figcaption>running</figcaption>
        </figure>
        <figure>
          <MotionAvatar :theme="t" :running="false" />
          <figcaption>idle</figcaption>
        </figure>
        <figure>
          <MotionHero :theme="t" :size="112" />
          <figcaption>Hero 112</figcaption>
        </figure>
      </div>
    </section>
  </div>
</template>

<style scoped>
.lab {
  height: 100%;
  overflow-y: auto;
  padding: 24px 28px 48px;
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-bottom: 18px;
}
header h1 {
  margin: 0;
  font-size: 20px;
}
header p {
  margin: 0;
  flex: 1 1 400px;
  color: var(--text-2);
  font-size: 13px;
}
.btn {
  text-decoration: none;
}
.plan-pick {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-2);
}
.plan-pick select {
  height: 30px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text);
  font: inherit;
}
.theme {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  padding: 16px 18px;
  margin-bottom: 16px;
}
.theme.current {
  border-color: var(--accent);
}
.t-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 14px;
}
.t-head h2 small {
  font-size: 12px;
  font-weight: 400;
  color: var(--text-3);
}
.t-head h2 {
  margin: 0;
  font-size: 16px;
}
.t-head p {
  margin: 0;
  flex: 1;
  color: var(--text-2);
  font-size: 13px;
}
h3 {
  margin: 16px 0 8px;
  font-size: 13px;
}
h3 small {
  font-weight: 400;
  color: var(--text-3);
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}
figure {
  margin: 0;
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  border: 1px dashed var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg);
}
figcaption {
  font-size: 11.5px;
  color: var(--text-3);
}
code {
  font-size: 11.5px;
  color: var(--text-3);
}
</style>
