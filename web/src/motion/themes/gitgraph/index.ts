// Git 그래프 테마 — 갈라졌다 합쳐지는 브랜치, 단계마다 쌓이는 커밋
import { defineMotionTheme } from '../../types'
import Loader from './Loader.vue'
import ProgressMap from './ProgressMap.vue'
import Avatar from './Avatar.vue'
import Hero from './Hero.vue'

export default defineMotionTheme({
  id: 'gitgraph',
  label: 'Git 그래프',
  description: '갈라졌다 합쳐지는 브랜치, 단계마다 쌓이는 커밋',
  progressCaption: '단계 = 커밋, 다른 Agent 에 맡긴 단계는 브랜치로 갈라졌다 merge',
  category: 'devops',
  order: 13,
  accent: {
    light: { accent: '#4338ca', accentSoft: '#e0e7ff', accentInk: '#312e81' },
    dark: { accent: '#a5b4fc', accentSoft: '#1e1f45', accentInk: '#e0e7ff' },
  },
  components: { Loader, ProgressMap, Avatar, Hero },
})
