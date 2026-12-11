// 카나리 배포 테마 — 트래픽이 구버전에서 새 버전으로 물결처럼 옮겨가고, 문제가 있으면 되돌림
import { defineMotionTheme } from '../../types'
import './tokens.css'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'canary',
  label: '카나리 배포',
  description: '트래픽이 구버전에서 새 버전으로 물결처럼 옮겨가고, 문제가 있으면 되돌림',
  progressCaption: '칸 하나 = 배포 물결 하나, 보라 칸 = 새 버전 전환, 빗금 = 다른 팀 승인',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'devops',
  order: 19,
  accent: {
    light: { accent: '#6d28d9', accentSoft: '#ede9fe', accentInk: '#4c1d95' },
    dark: { accent: '#c4b5fd', accentSoft: '#261d42', accentInk: '#ede9fe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
