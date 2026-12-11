// 에이전트 루프 테마 — 생각 → 도구 → 관찰 고리를 단계마다 한 바퀴씩 돎
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'agentloop',
  label: '에이전트 루프',
  description: '생각 → 도구 → 관찰 고리를 단계마다 한 바퀴씩 돎',
  progressCaption: '고리 = 지금 단계가 생각·도구·관찰 중 어디인지, 오른쪽 칸 하나 = 한 회차(단계), 바깥 위성 = 다른 Agent에 맡긴 단계',
  category: 'ai',
  order: 21,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#047857', accentSoft: '#d1fae5', accentInk: '#064e3b' },
    dark: { accent: '#6ee7b7', accentSoft: '#11312a', accentInk: '#d1fae5' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
