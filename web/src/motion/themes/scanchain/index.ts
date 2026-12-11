// 스캔 체인 테마 — 비트가 플립플롭 체인을 따라 밀려 나가며 고장을 찾음
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'scanchain',
  label: '스캔 체인',
  description: '비트가 플립플롭 체인을 따라 밀려 나가며 고장을 찾음',
  progressCaption: '네모(FF) 하나 = 단계 하나, SI→SO 순서 · 비트가 들어가는 FF = 진행 중 · ✓ 통과 ! 주의 ✕ 고장 · 점선 = 건너뜀 · 파란 점선 상자 = 외부 Agent',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'semi',
  order: 12,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#5b21b6', accentSoft: '#ede9fe', accentInk: '#3b0764' },
    dark: { accent: '#c4b5fd', accentSoft: '#241a3d', accentInk: '#ede9fe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
