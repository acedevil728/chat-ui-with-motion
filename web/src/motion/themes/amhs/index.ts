// Fab 물류 테마 — 천장 레일을 달리는 OHT, 장비 스테이션 사이를 오가는 FOUP
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'amhs',
  label: 'Fab 물류',
  description: '천장 레일을 달리는 OHT, 장비 스테이션 사이를 오가는 FOUP',
  progressCaption: 'OHT 가 진행 중인 단계의 장비로 FOUP 을 나름',
  category: 'semi',
  order: 10,
  accent: {
    light: { accent: '#1d4ed8', accentSoft: '#e0e9ff', accentInk: '#1e3a8a' },
    dark: { accent: '#93b4ff', accentSoft: '#1b2742', accentInk: '#dbe6ff' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
