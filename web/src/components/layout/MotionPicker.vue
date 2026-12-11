<script setup lang="ts">
// 모션 테마 선택 패널: 사이드바 오른쪽에 뜬다. 분류 → 이름 목록 → 누르면 슬롯 4개 미리보기 → "선택" 으로 적용.
// 좁은 화면(사이드바가 서랍일 때)에서는 사이드바 위를 덮고, 분류·목록과 미리보기를 한 화면씩 보여 준다.
import { computed, nextTick, onMounted, ref } from 'vue'
import { onClickOutside, onKeyStroke } from '@vueuse/core'
import { IconCheck, IconChevronLeft, IconX } from '@tabler/icons-vue'
import { useMotionTheme } from '@/motion/useMotionTheme'
import { MOTION_CATEGORIES } from '@/motion/registry'
import type { MotionCategory } from '@/motion/types'
import { DEMO_PLANS, accentVars, useDemoRun } from '@/motion/demo'
import { useTheme } from '@/composables/theme'
import { useLayout } from '@/composables/layout'

/** close(refocus): 바깥을 눌러 닫을 때는 포커스를 되돌리지 않는다 */
const emit = defineEmits<{ close: [refocus?: boolean] }>()
const motion = useMotionTheme()
const { isDark } = useTheme()
const { narrow } = useLayout()
const isDev = import.meta.env.DEV

// 1차 분류: 테마가 하나도 없는 분류는 숨긴다. 처음에는 지금 쓰는 테마의 분류가 열린다
const categories = computed(() =>
  MOTION_CATEGORIES.map((c) => ({ ...c, count: motion.themes.filter((t) => t.category === c.id).length })).filter(
    (c) => c.count > 0,
  ),
)
const catId = ref<MotionCategory>(motion.theme.value.category)
const catLabel = computed(() => MOTION_CATEGORIES.find((c) => c.id === catId.value)?.label ?? '')
const inCat = computed(() => motion.themes.filter((t) => t.category === catId.value))

const previewId = ref<string>()
const preview = computed(() => motion.themes.find((t) => t.id === previewId.value))
const listEl = ref<HTMLElement>()
const root = ref<HTMLElement>()
onClickOutside(root, () => emit('close', false), { ignore: ['[data-motion-toggle]'] })

// 미리보기 진행: 다른 Agent 위임(A2A)이 들어간 5단계 예시를 자동 재생
const plan = computed(() => DEMO_PLANS.find((p) => p.steps.some((s) => s.kind === 'delegate'))!.steps)
const { live, restart } = useDemoRun(plan, 1400)

function pickCat(id: MotionCategory) {
  catId.value = id
  if (preview.value && preview.value.category !== id) previewId.value = undefined
}
function open(id: string) {
  previewId.value = id
  restart()
}
function choose() {
  if (!preview.value) return
  motion.selected.value = preview.value.id
  emit('close')
}

onKeyStroke('Escape', () => (narrow.value && previewId.value ? (previewId.value = undefined) : emit('close')))
onMounted(async () => {
  await nextTick()
  listEl.value?.querySelector<HTMLButtonElement>('button.cur, button')?.focus()
})
</script>

<template>
  <section ref="root" class="picker" :class="{ narrow }" role="dialog" aria-label="모션 테마 선택">
    <div v-show="!(narrow && preview)" class="browse">
      <header>
        <h2>모션 테마</h2>
        <button type="button" class="btn ghost icon" aria-label="닫기" @click="emit('close')"><IconX :size="16" /></button>
      </header>
      <div class="cols">
        <ul class="cats" aria-label="분류">
          <li v-for="c in categories" :key="c.id">
            <button type="button" :class="{ on: catId === c.id }" :aria-pressed="catId === c.id" @click="pickCat(c.id)">
              <span class="nm">{{ c.label }}</span>
              <span class="cnt">{{ c.count }}</span>
              <span v-if="motion.theme.value.category === c.id" class="here" title="사용 중인 테마가 있는 분류" />
            </button>
          </li>
        </ul>
        <ul ref="listEl" class="names scroll-thin" :aria-label="`${catLabel} 테마`">
          <li v-for="t in inCat" :key="t.id">
            <button
              type="button"
              :class="{ on: previewId === t.id, cur: motion.selected.value === t.id }"
              :aria-pressed="previewId === t.id"
              :style="accentVars(t, isDark)"
              @click="open(t.id)"
            >
              <span class="sw" aria-hidden="true" />
              <span class="nm">{{ t.label }}</span>
              <IconCheck v-if="motion.selected.value === t.id" :size="14" class="usein" aria-label="사용 중" />
            </button>
          </li>
        </ul>
      </div>
      <RouterLink v-if="isDev" to="/motion-lab" class="lab" @click="emit('close', false)">모든 상태 미리보기 (개발용)</RouterLink>
    </div>

    <div v-if="preview" class="detail scroll-thin" :style="accentVars(preview, isDark)">
      <header>
        <button v-if="narrow" type="button" class="btn ghost icon" aria-label="목록으로" @click="previewId = undefined">
          <IconChevronLeft :size="16" />
        </button>
        <h3>{{ preview.label }}</h3>
        <button type="button" class="btn ghost icon" aria-label="미리보기 닫기" @click="narrow ? emit('close') : (previewId = undefined)">
          <IconX :size="16" />
        </button>
      </header>
      <p class="desc">{{ preview.description }}</p>

      <figure class="hero">
        <component :is="preview.components.Hero" :size="104" />
        <figcaption>첫 화면</figcaption>
      </figure>

      <div class="pair">
        <figure>
          <component
            :is="preview.components.ProgressMap"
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
            <component :is="preview.components.Loader" :state="live.state" :size="40" />
            <figcaption>로더</figcaption>
          </figure>
          <figure>
            <component :is="preview.components.Avatar" :running="live.state === 'running'" />
            <figcaption>아바타</figcaption>
          </figure>
        </div>
      </div>
      <p class="cap">{{ preview.progressCaption }}</p>

      <button
        type="button"
        class="btn primary pick"
        :disabled="motion.selected.value === preview.id"
        @click="choose"
      >
        {{ motion.selected.value === preview.id ? '사용 중' : '선택' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.picker {
  position: absolute;
  top: 8px;
  bottom: 8px;
  left: calc(100% + 8px);
  z-index: 25;
  display: flex;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: var(--shadow);
  overflow: hidden;
}
/* 사이드바가 서랍일 때: 사이드바를 덮는다 */
.picker.narrow {
  inset: 0;
  border-radius: 0;
  border: 0;
}
.picker.narrow .browse,
.picker.narrow .detail {
  width: 100%;
  border: 0;
}
.picker.narrow .names {
  flex: 1;
  width: auto;
}
header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 8px 6px 12px;
}
h2,
h3 {
  margin: 0;
  flex: 1;
  font-size: 13px;
  font-weight: 600;
}
.browse {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.cols {
  flex: 1;
  display: flex;
  min-height: 0;
}
ul {
  min-height: 0;
  overflow-y: auto;
  margin: 0;
  list-style: none;
}
.cats {
  width: 92px;
  flex: none;
  padding: 2px 6px 8px;
  border-right: 1px solid var(--border);
}
.names {
  width: 176px;
  padding: 2px 6px 8px;
}
li button {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}
li button:hover {
  background: var(--surface-2);
}
li button.on {
  background: var(--surface-3);
  box-shadow: inset 2px 0 0 var(--accent);
  font-weight: 600;
}
.cats button {
  gap: 4px;
  padding: 7px 6px 7px 8px;
}
.cnt {
  font-size: 11px;
  color: var(--text-3);
  font-weight: 400;
}
.here {
  width: 5px;
  height: 5px;
  flex: none;
  border-radius: 50%;
  background: var(--ok);
}
.sw {
  width: 10px;
  height: 10px;
  flex: none;
  border-radius: 3px;
  background: var(--accent);
}
.nm {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.usein {
  flex: none;
  color: var(--ok);
}
.lab {
  margin: 0 8px 10px;
  padding: 6px 8px;
  font-size: 11.5px;
  color: var(--text-3);
}
.detail {
  display: flex;
  flex-direction: column;
  width: 300px;
  min-height: 0;
  overflow-y: auto;
  border-left: 1px solid var(--border);
  padding-bottom: 12px;
}
.desc,
.cap {
  margin: 0 12px 8px;
  font-size: 12px;
  color: var(--text-2);
}
.cap {
  margin-top: 4px;
  color: var(--text-3);
  font-size: 11.5px;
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
.hero {
  margin: 0 12px 10px;
  padding: 8px 0 6px;
  border-radius: var(--radius-sm);
  background: var(--bg);
}
.pair {
  display: flex;
  gap: 10px;
  margin: 0 12px;
  padding: 10px;
  border-radius: var(--radius-sm);
  background: var(--bg);
}
.col {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
}
.pick {
  margin: 12px 12px 0;
  justify-content: center;
}
</style>
