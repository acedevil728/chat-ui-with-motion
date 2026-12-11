// EDS 검사 테마 — 프로브가 웨이퍼의 칩을 하나씩 찍어 양품·불량을 가림
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'eds',
  label: 'EDS 검사',
  description: '프로브가 웨이퍼의 칩을 하나씩 찍어 양품·불량을 가림',
  progressCaption: '큰 칩 하나 = 단계 하나, 뱀 모양 순서로 검사 · ✓ 양품 · ! 주의 · ✕ 불량 · 점선 건너뜀 · 파란 테 = 외부 테스터',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'semi',
  order: 7,
  // 강조색: 프로브 카드의 남청색. accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#3b5b7a', accentSoft: '#e4ecf3', accentInk: '#1f3347' },
    dark: { accent: '#9cc0e0', accentSoft: '#18232e', accentInk: '#e4ecf3' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
