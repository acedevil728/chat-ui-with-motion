// 카페 테마: 핸드드립 로더(커피가 아래 컵에 쌓임) + 에스프레소 머신이 라떼를 만드는 진행 맵. 강조색은 커피 갈색
import { defineMotionTheme } from '../../types'
import PourOver from './PourOver.vue'
import LatteMachine from './LatteMachine.vue'
import CafeAvatar from './CafeAvatar.vue'
import CafeHero from './CafeHero.vue'

export default defineMotionTheme({
  id: 'coffee',
  label: '카페',
  description: '핸드드립으로 커피를 내리는 로더, 원두 → 추출 버튼 → 에스프레소 → 스팀 우유 순서로 라떼를 만드는 진행 맵',
  progressCaption: '라떼 완성도 = 단계 진행률 (원두 → 버튼 → 추출 → 우유)',
  category: 'life',
  order: 3,
  accent: {
    light: { accent: '#8b5a2b', accentSoft: '#f5ebdd', accentInk: '#5a3a1a' },
    dark: { accent: '#d9a066', accentSoft: '#2e241b', accentInk: '#f0c994' },
  },
  components: { Loader: PourOver, ProgressMap: LatteMachine, Avatar: CafeAvatar, Hero: CafeHero },
})
