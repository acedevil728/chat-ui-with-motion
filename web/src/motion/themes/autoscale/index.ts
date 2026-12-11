// 오토스케일링 테마 — 부하에 따라 인스턴스가 늘었다 줄어듦 (장식용 움직임)
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'autoscale',
  label: '오토스케일링',
  description: '부하에 따라 인스턴스가 늘었다 줄어듦 (장식용 움직임)',
  progressCaption: '칸 하나 = 단계 하나 · 상자가 늘어나는 칸 = 진행 중 · ✓ ! ✕ 상자 = 끝난 단계 · 점선 묶음 = 다른 Agent',
  category: 'devops',
  order: 18,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#4d7c0f', accentSoft: '#ecfccb', accentInk: '#365314' },
    dark: { accent: '#bef264', accentSoft: '#26310f', accentInk: '#ecfccb' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
