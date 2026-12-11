// 컨텍스트 윈도우 테마 — system·user·tool·assistant 블록이 컨텍스트 창을 채워 감
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'context',
  label: '컨텍스트 윈도우',
  description: 'system·user·tool·assistant 블록이 컨텍스트 창을 채워 감',
  progressCaption: '블록 하나 = 단계 하나 (색: 응답·도구·메모, 빗금: 다른 Agent 위임), 점선 칸 = 아직 안 한 단계, 아래 막대 = 사용량(진행률)',
  category: 'ai',
  order: 20,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#0e7490', accentSoft: '#cffafe', accentInk: '#164e63' },
    dark: { accent: '#67e8f9', accentSoft: '#10303a', accentInk: '#cffafe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
