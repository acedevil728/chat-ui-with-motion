// Etch(식각) 테마 — 플라즈마가 마스크 사이로 막을 깎아 트렌치를 만듦
import { defineMotionTheme } from '../../types'
import './tokens.css'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'etch',
  label: 'Etch',
  description: '플라즈마가 마스크 사이로 막을 깎아 트렌치를 만듦',
  progressCaption: '마스크 구멍 하나 = 단계 하나 · 끝까지 파인 홈 = 완료, 반만 = 경고, 빨간 잔막 = 실패, 빗금 마스크 = 외부 Agent',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'semi',
  order: 4,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#57534e', accentSoft: '#f0efed', accentInk: '#292524' },
    dark: { accent: '#d6d3d1', accentSoft: '#262422', accentInk: '#f5f5f4' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
