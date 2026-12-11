// 분산 트레이싱 테마 — 요청이 서비스들을 지나며 구간 막대가 폭포처럼 펼쳐짐
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'tracing',
  label: '분산 트레이싱',
  description: '요청이 서비스들을 지나며 구간 막대가 폭포처럼 펼쳐짐',
  progressCaption: '한 줄 = 한 단계(구간), 막대가 계단처럼 이어짐 · 색 다른 막대 = 외부 서비스',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'devops',
  order: 20,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#c2410c', accentSoft: '#ffedd5', accentInk: '#7c2d12' },
    dark: { accent: '#fdba74', accentSoft: '#3a2414', accentInk: '#ffedd5' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
