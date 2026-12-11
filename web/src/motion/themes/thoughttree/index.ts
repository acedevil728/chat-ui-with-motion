// 생각의 나무 테마 — 가지를 뻗어 탐색하고 막힌 가지는 쳐내며 답의 경로를 고름
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'thoughttree',
  label: '생각의 나무',
  description: '가지를 뻗어 탐색하고 막힌 가지는 쳐내며 답의 경로를 고름',
  progressCaption: '마디 하나 = 단계 하나, 점선 가지 = 쳐낸 길, 굵은 선 = 고른 경로',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'ai',
  order: 23,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#4d7c0f', accentSoft: '#ecfccb', accentInk: '#365314' },
    dark: { accent: '#bef264', accentSoft: '#26310f', accentInk: '#ecfccb' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
