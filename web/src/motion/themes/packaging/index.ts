// 패키징 테마 — 다이를 붙이고 와이어를 본딩해 칩 패키지로 감쌈
import { defineMotionTheme } from '../../types'
import './tokens.css'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'packaging',
  label: '패키징',
  description: '다이를 붙이고 와이어를 본딩해 칩 패키지로 감쌈',
  progressCaption: '패키지 자리 하나 = 단계 하나 · 빈 패드는 대기, 다이·와이어가 올라가면 조립 중, 검은 패키지는 완료(✓ 정상 · ! 경고 · ✕ 실패), 빗금 테두리는 외주(A2A)',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'semi',
  order: 8,
  // 강조색: accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#a0522d', accentSoft: '#f6e7dc', accentInk: '#5c2d14' },
    dark: { accent: '#e8a77c', accentSoft: '#2e1d14', accentInk: '#f6e7dc' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
