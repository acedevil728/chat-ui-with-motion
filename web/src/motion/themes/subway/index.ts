// 지하철 노선도 테마 — 열차가 노선을 따라 역을 지나고 환승역에서 다른 노선으로 넘어감
import { defineMotionTheme } from '../../types'
import './tokens.css'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'subway',
  label: '지하철 노선도',
  description: '열차가 노선을 따라 역을 지나고 환승역에서 다른 노선으로 넘어감',
  progressCaption: '역 하나 = 단계 하나, 열차 = 지금 단계, 겹원 = 다른 Agent 환승',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'life',
  order: 30,
  accent: {
    light: { accent: '#0369a1', accentSoft: '#e0f2fe', accentInk: '#0c4a6e' },
    dark: { accent: '#7dd3fc', accentSoft: '#12293a', accentInk: '#e0f2fe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
