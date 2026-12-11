// 멀티 에이전트 테마 — 오케스트레이터가 팀 에이전트들에게 일을 나눠 주고 결과를 모음
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'multiagent',
  label: '멀티 에이전트',
  description: '오케스트레이터가 팀 에이전트들에게 일을 나눠 주고 결과를 모음',
  progressCaption: '맨 위 = 오케스트레이터, 원 하나 = 에이전트(단계), 점선 밖 = 다른 팀',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'ai',
  order: 24,
  // 강조색. accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#be185d', accentSoft: '#fce7f3', accentInk: '#831843' },
    dark: { accent: '#f9a8d4', accentSoft: '#3a1828', accentInk: '#fce7f3' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
