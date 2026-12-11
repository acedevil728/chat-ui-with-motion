// 토큰 생성 테마 — 토큰이 하나씩 생성되고 이전 토큰으로 어텐션 호가 그려짐
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'tokens',
  label: '토큰 생성',
  description: '토큰이 하나씩 생성되고 이전 토큰으로 어텐션 호가 그려짐',
  progressCaption: '칩 하나 = 단계 하나 · 점선 = 대기, 채움 = 완료 · 위 곡선 = 지금 단계가 앞 단계를 참조 · ⟨ ⟩ = 다른 Agent 호출',
  category: 'ai',
  order: 19,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#6d28d9', accentSoft: '#ede9fe', accentInk: '#4c1d95' },
    dark: { accent: '#c4b5fd', accentSoft: '#261d42', accentInk: '#ede9fe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
