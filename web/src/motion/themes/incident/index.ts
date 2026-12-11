// 장애 대응 테마 — 경보부터 회고까지 대응 타임라인이 채워지고 해결 깃발이 꽂힘
import { defineMotionTheme } from '../../types'
import './tokens.css'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'incident',
  label: '장애 대응',
  description: '경보부터 회고까지 대응 타임라인이 채워지고 해결 깃발이 꽂힘',
  progressCaption: '점 = 대응 단계, 종 = 다른 팀 호출, 끝 깃발 = 해결 여부',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'devops',
  order: 21,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#7e22ce', accentSoft: '#f3e8ff', accentInk: '#581c87' },
    dark: { accent: '#d8b4fe', accentSoft: '#2b1d3d', accentInk: '#f3e8ff' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
