// 새 모션 테마 뼈대 만들기 — 규칙(접근성·모션 줄이기·SVG id·단계 수 무관)을 이미 지키는 슬롯 4개를 만든다.
// 만든 뒤에는 각 파일의 "여기를 바꾼다" 부분(그림·키프레임)만 고치면 된다. 다른 테마를 읽을 필요 없음.
//
//   npm run new-theme -- <id> "<메뉴 이름>" ["<한 줄 설명>"] [분류: semi|ai|devops|life]
//   예: npm run new-theme -- space "우주" "로켓 발사 로더, 궤도를 도는 진행 맵" life
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CATEGORIES = ['semi', 'ai', 'devops', 'life']
const [id, label, description = `${label ?? id} 테마`, category = 'life'] = process.argv.slice(2)
if (!id || !/^[a-z][a-z0-9-]{1,30}$/.test(id) || !label || !CATEGORIES.includes(category)) {
  console.error('사용: npm run new-theme -- <id: 영문 소문자> "<메뉴 이름>" ["<한 줄 설명>"] [분류: semi 반도체 | ai AI | devops DevOps | life 생활 (기본)]')
  process.exit(1)
}
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'motion', 'themes', id)
if (existsSync(dir)) {
  console.error(`이미 있음: src/motion/themes/${id}`)
  process.exit(1)
}
mkdirSync(dir, { recursive: true })

const files = {
  'index.ts': `// ${label} 테마 — ${description}
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: '${id}',
  label: '${label}',
  description: '${description}',
  progressCaption: '점 하나 = 단계 하나, 채워진 막대 = 진행률',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: '${category}',
  order: 50,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  // accent: {
  //   light: { accent: '#1d4ed8', accentSoft: '#e0e9ff', accentInk: '#1e3a8a' },
  //   dark: { accent: '#93b4ff', accentSoft: '#1b2742', accentInk: '#dbe6ff' },
  // },
  components: { Loader, ProgressMap, Avatar, Hero },
})
`,

  'Loader.vue': `<script setup lang="ts">
// 로더 (진행 카드 머리, 34px): 분석 중 / 완료 / 오류. 여기를 바꾼다: 아래 그림과 @keyframes
import { computed } from 'vue'
import type { LoaderProps } from '../../types'

const props = withDefaults(defineProps<LoaderProps>(), { size: 34 })
const label = computed(() => ({ idle: '대기', running: '분석 중', done: '완료', error: '오류' })[props.state])
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" role="img" :aria-label="label" :class="['loader', state]">
    <circle cx="20" cy="20" r="15" class="track" />
    <circle cx="20" cy="20" r="15" class="arc" />
    <path v-if="state === 'done'" d="M13 20.5l5 5 9-10" class="mark ok" />
    <path v-else-if="state === 'error'" d="M14 14l12 12M26 14L14 26" class="mark fail" />
  </svg>
</template>

<style scoped>
.track { fill: none; stroke: var(--border); stroke-width: 3; }
.arc { fill: none; stroke: var(--accent); stroke-width: 3; stroke-linecap: round; stroke-dasharray: 24 70; transform-origin: 20px 20px; }
.running .arc { animation: spin 1s linear infinite; }
.done .arc { stroke: var(--ok); stroke-dasharray: none; }
.error .arc { stroke: var(--fail); stroke-dasharray: none; }
.mark { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.mark.ok { stroke: var(--ok); }
.mark.fail { stroke: var(--fail); }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .running .arc { animation: none; } }
</style>
`,

  'ProgressMap.vue': `<script setup lang="ts">
// 진행 맵 (진행 카드 본문, 140px): 단계 진행률·현재 단계. 단계 수는 Agent 마다 다르다 (3~10개) — 개수에 기대지 말 것.
// 여기를 바꾼다: 단계 점(node)의 모양·배치, 진행 막대, @keyframes. 단계 종류는 step.kind (lookup·code·log·db·server·search·test·llm·delegate·report·generic)
import { computed, useId } from 'vue'
import type { ProgressMapProps } from '../../types'

const props = withDefaults(defineProps<ProgressMapProps>(), { size: 140 })
const uid = useId() // <defs> id 는 화면에 여러 개 떠도 겹치지 않게
const nodes = computed(() => {
  const n = Math.max(props.steps.length, 1)
  return props.steps.map((s, i) => ({ ...s, x: n === 1 ? 70 : 16 + (i * 108) / (n - 1), active: s.key === props.activeStep }))
})
const label = computed(() => \`진행 \${Math.round(props.progress * 100)}%, \${props.steps.length}단계\`)
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 140 140" role="img" :aria-label="label" :class="['map', state]">
    <defs>
      <clipPath :id="uid + '-bar'"><rect x="16" y="96" width="108" height="8" rx="4" /></clipPath>
    </defs>
    <line x1="16" y1="60" x2="124" y2="60" class="rail" />
    <g v-for="s in nodes" :key="s.key" :class="['node', s.status, { active: s.active }]">
      <circle :cx="s.x" cy="60" r="7" />
    </g>
    <g :clip-path="'url(#' + uid + '-bar)'">
      <rect x="16" y="96" width="108" height="8" class="bar-bg" />
      <rect x="16" y="96" :width="108 * progress" height="8" class="bar" />
    </g>
  </svg>
</template>

<style scoped>
.rail { stroke: var(--border-strong); stroke-width: 2; }
.node circle { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 2; transform-box: fill-box; transform-origin: center; }
.node.running circle { stroke: var(--accent); fill: var(--accent-soft); }
.node.active circle { animation: pulse 1.1s ease-in-out infinite; }
.node.ok circle { fill: var(--ok); stroke: var(--ok); }
.node.warn circle { fill: var(--warn); stroke: var(--warn); }
.node.fail circle { fill: var(--fail); stroke: var(--fail); }
.node.skipped circle { stroke-dasharray: 3 3; opacity: 0.5; }
.bar-bg { fill: var(--surface-3); }
.bar { fill: var(--accent); transition: width 0.4s ease; }
.error .bar { fill: var(--fail); }
@keyframes pulse { 50% { transform: scale(1.25); } }
@media (prefers-reduced-motion: reduce) { .node.active circle { animation: none; } .bar { transition: none; } }
</style>
`,

  'Avatar.vue': `<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 테마 상징 하나 + 진행 중 표시. 여기를 바꾼다: 상징 그림
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <circle cx="16" cy="16" r="7" class="mark" />
      <circle cx="16" cy="16" r="12" class="ring" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.mark { fill: var(--accent); }
.ring { fill: none; stroke: var(--accent); stroke-width: 1.6; stroke-dasharray: 16 60; opacity: 0; transform-origin: 16px 16px; }
.running .ring { opacity: 1; animation: spin 1.2s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .running .ring { animation: none; } }
</style>
`,

  'Hero.vue': `<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 테마 소개. 여기를 바꾼다: 장면 그림과 느린 반복 모션
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="${label} 테마 그림" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />
    <circle cx="112" cy="56" r="26" class="sun" />
    <circle cx="112" cy="56" r="38" class="orbit" />
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.sun { fill: var(--accent); }
.orbit { fill: none; stroke: var(--accent); stroke-width: 2; stroke-dasharray: 6 10; transform-origin: 112px 56px; animation: spin 12s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .orbit { animation: none; } }
</style>
`,
}

for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body)
console.log(`만듦: src/motion/themes/${id}/ (${Object.keys(files).join(', ')})`)
console.log(`다음: 각 파일의 "여기를 바꾼다" 부분만 고친 뒤  npm run check-theme -- ${id}  →  /motion-lab 에서 확인`)
