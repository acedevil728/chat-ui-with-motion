// 개발자 테마: 프로그램 실행(터미널), 데이터 전송(패킷), DB 조회(행 스캔), 테스트 실행(칸 통과). 강조색은 청록
import { defineMotionTheme } from '../../types'
import DevLoader from './DevLoader.vue'
import DevPipelineMap from './DevPipelineMap.vue'
import DevAvatar from './DevAvatar.vue'
import DevHero from './DevHero.vue'

export default defineMotionTheme({
  id: 'dev',
  label: '개발자',
  description: '터미널 실행, Agent↔단계 대상 사이 데이터 전송, 단계 종류별 작업 모션(DB 조회·로그·테스트·위임 등)',
  progressCaption: '진행 중인 단계로 요청·응답 패킷이 오감',
  category: 'devops',
  order: 2,
  accent: {
    light: { accent: '#0f766e', accentSoft: '#e3f3f0', accentInk: '#115e59' },
    dark: { accent: '#2dd4bf', accentSoft: '#10302c', accentInk: '#99f6e4' },
  },
  components: { Loader: DevLoader, ProgressMap: DevPipelineMap, Avatar: DevAvatar, Hero: DevHero },
})
