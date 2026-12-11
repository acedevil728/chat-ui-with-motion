// 정원 가꾸기 테마 — 화분마다 싹이 자라 꽃이 핌
import { defineMotionTheme } from '../../types'
import './tokens.css'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'garden',
  label: '정원 가꾸기',
  description: '화분마다 싹이 자라 꽃이 핌',
  progressCaption: '화분 하나 = 단계 하나, 꽃 = 완료, 봉오리 = 주의, 시든 풀 = 실패',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'life',
  order: 34,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#be185d', accentSoft: '#fce7f3', accentInk: '#831843' },
    dark: { accent: '#f9a8d4', accentSoft: '#3a1828', accentInk: '#fce7f3' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
