// 컨테이너 클러스터 테마 — 노드 칸에 컨테이너가 배치되고 롤아웃 막대가 차오름
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'cluster',
  label: '컨테이너 클러스터',
  description: '노드 칸에 컨테이너가 배치되고 롤아웃 막대가 차오름',
  progressCaption: '칸 하나 = 단계 하나 (점선 = 대기, 채운 상자 = 끝남), 오른쪽 구름 = 외부 Agent 호출, 아래 막대 = 진행률',
  category: 'devops',
  order: 15,
  // 선택: 강조색 (생략하면 기본 앰버). accent 는 흰 배경 위 글자 대비 4.5:1 이상
  accent: {
    light: { accent: '#0369a1', accentSoft: '#e0f2fe', accentInk: '#0c4a6e' },
    dark: { accent: '#7dd3fc', accentSoft: '#12293a', accentInk: '#e0f2fe' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
