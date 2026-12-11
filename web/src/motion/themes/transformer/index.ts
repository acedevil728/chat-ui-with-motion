// 트랜스포머 층 테마 — 신호가 임베딩에서 출력까지 층을 하나씩 통과함
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'transformer',
  label: '트랜스포머 층',
  description: '신호가 임베딩에서 출력까지 층을 하나씩 통과함',
  progressCaption: '층 하나 = 단계 하나, 아래에서 위로 · 7단계부터 왼쪽 탑 다음 오른쪽 탑',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'ai',
  order: 18,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#1d4ed8', accentSoft: '#e0e9ff', accentInk: '#1e3a8a' },
    dark: { accent: '#93b4ff', accentSoft: '#1b2742', accentInk: '#dbe6ff' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
