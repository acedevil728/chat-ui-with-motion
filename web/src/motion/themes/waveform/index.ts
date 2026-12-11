// 파형 검증 테마 — 신호 파형이 그려지고 assertion 이 통과·실패로 찍힘
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'waveform',
  label: '파형 검증',
  description: '신호 파형이 그려지고 assertion 이 통과·실패로 찍힘',
  progressCaption: '한 줄 = 단계 하나(신호), 세로 커서 = 지금 그리는 곳, 오른쪽 ✓·!·✕ = 검사 결과, 빗금 띠 = 건너뜀, 꼬리표 = 다른 Agent',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'semi',
  order: 11,
  // 강조색: 청록 (흰 배경 위 글자 대비 4.5:1 이상)
  accent: {
    light: { accent: '#0e7490', accentSoft: '#cffafe', accentInk: '#164e63' },
    dark: { accent: '#67e8f9', accentSoft: '#10303a', accentInk: '#cffafe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
