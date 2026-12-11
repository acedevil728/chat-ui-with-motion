// 플로어플랜 테마 — 다이 위에 매크로 블록이 자리를 잡고 전원 링이 둘러짐
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'floorplan',
  label: '플로어플랜',
  description: '다이 위에 매크로 블록이 자리를 잡고 전원 링이 둘러짐',
  progressCaption: '사각형 하나 = 단계 하나(매크로), 점선 = 대기, 빗금 = 외부 IP(위임), ✓·!·✕ = 결과, 아래 막대 = 진행률',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'semi',
  order: 13,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#1e3a8a', accentSoft: '#dbeafe', accentInk: '#172554' },
    dark: { accent: '#93c5fd', accentSoft: '#172033', accentInk: '#dbeafe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
