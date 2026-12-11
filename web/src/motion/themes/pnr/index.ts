// P&R 레이아웃 테마 — 클럭 파형, 표준 셀 사이를 이어 가는 배선
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'pnr',
  label: 'P&R 레이아웃',
  description: '클럭 파형, 표준 셀 사이를 이어 가는 배선',
  progressCaption: '단계 = 표준 셀, 끝난 셀까지 배선이 이어짐 (✕ = DRC 위반)',
  category: 'semi',
  order: 14,
  accent: {
    light: { accent: '#a21caf', accentSoft: '#fae8ff', accentInk: '#701a75' },
    dark: { accent: '#f0abfc', accentSoft: '#36173a', accentInk: '#fae8ff' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
