<script setup lang="ts">
// 모션 테마 선택 패널: 분류 → 테마 이름 → 슬롯 4개 미리보기 → "선택" 으로 적용.
// cover 이면 한 화면씩(분류·목록 ↔ 미리보기) 보여 준다.
import { computed, nextTick, onMounted, ref } from 'vue'
import { onClickOutside, onKeyStroke } from '@vueuse/core'
import { IconCheck, IconChevronLeft, IconX } from '@tabler/icons-vue'
import { useTheme } from '@/composables/theme'
import { accentVars } from '../accent'
import { MOTION_CATEGORIES, categoryLabel } from '../registry'
import type { MotionCategory } from '../types'
import { useMotionTheme } from '../useMotionTheme'
import ThemePreview from './ThemePreview.vue'

const props = defineProps<{ cover?: boolean }>()
/** close(refocus): 바깥을 눌러 닫을 때는 포커스를 되돌리지 않는다 */
const emit = defineEmits<{ close: [refocus?: boolean] }>()
const motion = useMotionTheme()
const { isDark } = useTheme()
const isDev = import.meta.env.DEV

// 1차 분류: 테마가 없는 분류는 숨긴다. 처음에는 지금 쓰는 테마의 분류가 열린다
const categories = computed(() =>
  MOTION_CATEGORIES.map((c) => ({ ...c, count: motion.themes.filter((t) => t.category === c.id).length })).filter(
    (c) => c.count > 0,
  ),
)
const categoryId = ref<MotionCategory>(motion.theme.value.category)
const inCategory = computed(() => motion.themes.filter((t) => t.category === categoryId.value))

const previewId = ref<string>()
const preview = computed(() => motion.themes.find((t) => t.id === previewId.value))
const isCurrent = (id: string) => motion.selected.value === id

const root = ref<HTMLElement>()
const listEl = ref<HTMLElement>()
onClickOutside(root, () => emit('close', false), { ignore: ['[data-motion-toggle]'] })
onKeyStroke('Escape', () => (props.cover && previewId.value ? (previewId.value = undefined) : emit('close')))
onMounted(async () => {
  await nextTick()
  listEl.value?.querySelector<HTMLButtonElement>('button.cur, button')?.focus()
})

function pickCategory(id: MotionCategory) {
  categoryId.value = id
  if (preview.value?.category !== id) previewId.value = undefined
}
function choose() {
  if (!preview.value) return
  motion.selected.value = preview.value.id
  emit('close')
}
</script>

<template>
  <section ref="root" class="picker" :class="{ cover }" role="dialog" aria-label="모션 테마 선택">
    <div v-show="!(cover && preview)" class="browse">
      <header>
        <h2>모션 테마</h2>
        <button type="button" class="btn ghost icon" aria-label="닫기" @click="emit('close')"><IconX :size="16" /></button>
      </header>
      <div class="cols">
        <ul class="cats" aria-label="분류">
          <li v-for="c in categories" :key="c.id">
            <button type="button" :class="{ on: categoryId === c.id }" :aria-pressed="categoryId === c.id" @click="pickCategory(c.id)">
              <span class="nm">{{ c.label }}</span>
              <span class="cnt">{{ c.count }}</span>
              <span v-if="motion.theme.value.category === c.id" class="here" title="사용 중인 테마가 있는 분류" />
            </button>
          </li>
        </ul>
        <ul ref="listEl" class="names scroll-thin" :aria-label="`${categoryLabel(categoryId)} 테마`">
          <li v-for="t in inCategory" :key="t.id">
            <button
              type="button"
              :class="{ on: previewId === t.id, cur: isCurrent(t.id) }"
              :aria-pressed="previewId === t.id"
              :style="accentVars(t, isDark)"
              @click="previewId = t.id"
            >
              <span class="sw" aria-hidden="true" />
              <span class="nm">{{ t.label }}</span>
              <IconCheck v-if="isCurrent(t.id)" :size="14" class="usein" aria-label="사용 중" />
            </button>
          </li>
        </ul>
      </div>
      <RouterLink v-if="isDev" to="/motion-lab" class="lab" @click="emit('close', false)">모든 상태 미리보기 (개발용)</RouterLink>
    </div>

    <div v-if="preview" class="detail scroll-thin" :style="accentVars(preview, isDark)">
      <header>
        <button v-if="cover" type="button" class="btn ghost icon" aria-label="목록으로" @click="previewId = undefined">
          <IconChevronLeft :size="16" />
        </button>
        <h3>{{ preview.label }}</h3>
        <button type="button" class="btn ghost icon" aria-label="미리보기 닫기" @click="cover ? emit('close') : (previewId = undefined)">
          <IconX :size="16" />
        </button>
      </header>
      <p class="desc">{{ preview.description }}</p>
      <ThemePreview :theme="preview" />
      <button type="button" class="btn primary pick" :disabled="isCurrent(preview.id)" @click="choose">
        {{ isCurrent(preview.id) ? '사용 중' : '선택' }}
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
/* cover: 사이드바(서랍)를 덮는다 */
.picker.cover {
  inset: 0;
  border-radius: 0;
  border: 0;
}
.picker.cover .browse,
.picker.cover .detail {
  width: 100%;
  border: 0;
}
.picker.cover .names {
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
.desc {
  margin: 0 12px 8px;
  font-size: 12px;
  color: var(--text-2);
}
.pick {
  margin: 12px 12px 0;
  justify-content: center;
}
</style>
