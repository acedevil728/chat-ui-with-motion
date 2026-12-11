// IaC 적용 테마 — plan 의 + ~ - 리소스가 apply 로 하나씩 생성됨
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'iac',
  label: 'IaC 적용',
  description: 'plan 의 + ~ - 리소스가 apply 로 하나씩 생성됨',
  progressCaption: '줄 하나 = 단계 하나 · + 예정, ~ 적용 중, ✓ 완료, ! 경고, ✕ 실패, - 건너뜀 · 점선 상자 = 다른 Agent 모듈 · 위 막대 = 적용 진행률',
  category: 'devops',
  order: 16,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#334155', accentSoft: '#e2e8f0', accentInk: '#0f172a' },
    dark: { accent: '#cbd5e1', accentSoft: '#1e293b', accentInk: '#f1f5f9' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
