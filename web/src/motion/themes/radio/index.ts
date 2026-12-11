// 무전 교신 테마 — 안테나에서 퍼지는 전파, 중계탑을 따라 이어지는 교신
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'radio',
  label: '무전 교신',
  description: '안테나에서 퍼지는 전파, 중계탑을 따라 이어지는 교신',
  progressCaption: '신호가 중계탑을 차례로 건너감 (접시 = 다른 Agent 기지국)',
  category: 'life',
  order: 12,
  // 강조색: 무전기 주황. accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#c2410c', accentSoft: '#ffedd5', accentInk: '#7c2d12' },
    dark: { accent: '#fdba74', accentSoft: '#3a2414', accentInk: '#ffedd5' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
