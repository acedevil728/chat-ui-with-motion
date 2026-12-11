<script setup lang="ts">
// 모션 미리보기 (/motion-lab): 등록된 모든 테마의 슬롯을 상태별로 보여 준다.
// 새 테마를 만들면 여기서 모든 상태·라이트/다크·모션 줄이기를 확인한다.
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { MOTION_THEMES } from '@/motion/registry'
import type { MotionTheme, RunState, StepState } from '@/motion/types'
import { useTheme } from '@/composables/theme'
import { useMotionTheme } from '@/motion/useMotionTheme'
import type { StepDef, StepStatus } from '@/types/agent'

const { selected } = useMotionTheme()
const { isDark } = useTheme()

/** 섹션마다 그 테마의 강조색으로 보여 준다 (선택된 테마와 무관하게) */
function accentVars(t: MotionTheme) {
  const c = t.accent?.[isDark.value ? 'dark' : 'light']
  return c ? { '--accent': c.accent, '--accent-soft': c.accentSoft, '--accent-ink': c.accentInk } : {}
}

// step 수·종류가 다른 예시 계획 (Agent 마다 다르다는 것을 확인)
const PLANS: { name: string; steps: StepDef[] }[] = [
  {
    name: '7단계 (예: 알람 분석)',
    steps: [
      { key: 'definition', title: '알람 정의 조회', short: '정의', kind: 'lookup' },
      { key: 'code', title: '코드·문서 읽기', short: '코드', kind: 'code' },
      { key: 'splunk', title: 'Splunk 추적', short: '로그', kind: 'log' },
      { key: 'db', title: 'DB 이력 대조', short: 'DB', kind: 'db' },
      { key: 'resource', title: '리소스 확인', short: '서버', kind: 'server' },
      { key: 'cases', title: '유사 사례', short: '사례', kind: 'search' },
      { key: 'report', title: '리포트', short: '리포트', kind: 'report' },
    ],
  },
  {
    name: '5단계 + A2A 위임 (테스트 실패 분석)',
    steps: [
      { key: 'ci_log', title: 'CI 로그 수집', short: '로그', kind: 'log' },
      { key: 'rerun', title: '재실행', short: '재실행', kind: 'test' },
      { key: 'diff', title: '변경 코드', short: '코드', kind: 'code' },
      { key: 'delegate_log', title: '로그 분석 위임', short: '위임', kind: 'delegate' },
      { key: 'report', title: '리포트', short: '리포트', kind: 'report' },
    ],
  },
  {
    name: '3단계 (요약)',
    steps: [
      { key: 'fetch', title: '자료 수집', short: '수집', kind: 'generic' },
      { key: 'think', title: 'LLM 요약', short: '요약', kind: 'llm' },
      { key: 'report', title: '정리', short: '정리', kind: 'report' },
    ],
  },
]
const planIdx = ref(0)
const plan = computed(() => PLANS[planIdx.value]!.steps)

// 자동 재생: 단계를 차례로 진행 → 완료 → 다시 처음
const OUTCOME: StepStatus[] = ['ok', 'ok', 'warn', 'ok', 'skipped', 'ok', 'ok', 'ok', 'ok', 'ok']
const tick = ref(0)
const timer = setInterval(() => (tick.value = (tick.value + 1) % (plan.value.length + 3)), 1600)
onBeforeUnmount(() => clearInterval(timer))
const asState = (d: StepDef, status: StepStatus): StepState => ({ key: d.key, status, title: d.title, short: d.short, kind: d.kind })

const live = computed(() => {
  const n = plan.value.length
  const k = Math.min(tick.value, n)
  const steps = plan.value.map((d, i) => asState(d, i < k ? OUTCOME[i]! : i === k ? 'running' : 'pending'))
  const state: RunState = k >= n ? 'done' : 'running'
  return { steps, state, progress: k / n, active: k < n ? plan.value[k]!.key : undefined }
})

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
        등록된 테마 {{ MOTION_THEMES.length }}개. 새 테마는 <code>src/motion/themes/&lt;id&gt;/index.ts</code> 를 추가하면 자동으로 나타난다.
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

    <section v-for="t in MOTION_THEMES" :key="t.id" class="theme" :class="{ current: selected === t.id }" :style="accentVars(t)">
      <div class="t-head">
        <h2>{{ t.label }} <code>{{ t.id }}</code></h2>
        <p>{{ t.description }}</p>
        <button type="button" class="btn" :disabled="selected === t.id" @click="selected = t.id">
          {{ selected === t.id ? '사용 중' : '이 테마 사용' }}
        </button>
      </div>

      <h3>Loader <small>진행 카드 머리 · 34px</small></h3>
      <div class="row">
        <figure v-for="s in LOADER_STATES" :key="s">
          <component :is="t.components.Loader" :state="s" :size="34" />
          <component :is="t.components.Loader" :state="s" :size="68" />
          <figcaption>{{ s }}</figcaption>
        </figure>
      </div>

      <h3>ProgressMap <small>진행 카드 본문 · 140px · "{{ t.progressCaption }}"</small></h3>
      <div class="row">
        <figure>
          <component
            :is="t.components.ProgressMap"
            :state="live.state"
            :steps="live.steps"
            :progress="live.progress"
            :active-step="live.active"
            :size="140"
          />
          <figcaption>자동 재생 ({{ live.active ?? live.state }})</figcaption>
        </figure>
        <figure v-for="f in fixed" :key="f.name">
          <component :is="t.components.ProgressMap" :state="f.state" :steps="f.steps" :progress="f.progress" :size="140" />
          <figcaption>{{ f.name }}</figcaption>
        </figure>
      </div>

      <h3>Avatar · Hero</h3>
      <div class="row">
        <figure>
          <component :is="t.components.Avatar" :running="true" />
          <figcaption>running</figcaption>
        </figure>
        <figure>
          <component :is="t.components.Avatar" :running="false" />
          <figcaption>idle</figcaption>
        </figure>
        <figure>
          <component :is="t.components.Hero" :size="112" />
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
