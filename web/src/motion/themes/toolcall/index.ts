// 도구 호출 테마 — JSON 인자가 도구로 보내지고 결과 카드가 돌아옴
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'toolcall',
  label: '도구 호출',
  description: 'JSON 인자가 도구로 보내지고 결과 카드가 돌아옴',
  progressCaption: '카드 하나 = 도구 호출 하나, 오른쪽 칩 = 돌아온 결과',
  // 선택 패널의 분류: semi 반도체 · ai AI · devops DevOps · life 생활
  category: 'ai',
  order: 22,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#c2410c', accentSoft: '#ffedd5', accentInk: '#7c2d12' },
    dark: { accent: '#fdba74', accentSoft: '#3a2414', accentInk: '#ffedd5' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
