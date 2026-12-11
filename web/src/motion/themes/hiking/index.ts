// 등산 테마 — 이정표를 지나 정상까지 올라 깃발을 꽂음
import { defineMotionTheme } from '../../types'
import './tokens.css'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'hiking',
  label: '등산',
  description: '이정표를 지나 정상까지 올라 깃발을 꽂음',
  progressCaption: '이정표 하나 = 단계 하나, 아래서 정상으로 · 사다리 = 다른 등반대',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'life',
  order: 33,
  // 강조색. accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#4d7c0f', accentSoft: '#ecfccb', accentInk: '#365314' },
    dark: { accent: '#bef264', accentSoft: '#26310f', accentInk: '#ecfccb' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
