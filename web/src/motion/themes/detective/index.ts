// 원인 추적 테마 — 로그를 훑는 돋보기, 단서 카드를 실로 잇는 수사 보드
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'detective',
  label: '원인 추적',
  description: '로그를 훑는 돋보기, 단서 카드를 실로 잇는 수사 보드',
  progressCaption: '단서 카드를 실로 이어 원인에 다가감 (빨간 핀 = 원인 근거)',
  category: 'life',
  order: 11,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#7e22ce', accentSoft: '#f3e8ff', accentInk: '#581c87' },
    dark: { accent: '#d8b4fe', accentSoft: '#2b1d3d', accentInk: '#f3e8ff' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
