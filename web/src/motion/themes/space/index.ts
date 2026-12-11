// 우주 탐사 테마 — 탐사선이 궤도를 따라 행성을 차례로 들름
import { defineMotionTheme } from '../../types'
import './tokens.css'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'space',
  label: '우주 탐사',
  description: '탐사선이 궤도를 따라 행성을 차례로 들름',
  progressCaption: '행성 하나 = 단계 하나, 탐사선이 도는 행성 = 지금 단계, 정거장 = 다른 Agent',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'life',
  order: 32,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#5b21b6', accentSoft: '#ede9fe', accentInk: '#3b0764' },
    dark: { accent: '#c4b5fd', accentSoft: '#241a3d', accentInk: '#ede9fe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
