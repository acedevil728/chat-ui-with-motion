// 서버리스 테마 — 이벤트가 오면 함수가 깨어나 실행되고 다시 잠듦
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'serverless',
  label: '서버리스',
  description: '이벤트가 오면 함수가 깨어나 실행되고 다시 잠듦',
  progressCaption: '선 = 이벤트 버스, 상자 하나 = 단계 하나. z = 대기, 강조색 = 실행 중, 배지 ✓ ! ✕ = 결과, 점선 화살표 = 다른 Agent 에 위임',
  category: 'devops',
  order: 17,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#be185d', accentSoft: '#fce7f3', accentInk: '#831843' },
    dark: { accent: '#f9a8d4', accentSoft: '#3a1828', accentInk: '#fce7f3' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
