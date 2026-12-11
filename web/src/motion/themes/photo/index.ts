// Photo 공정 테마 (기본): Spin coating 로더 + 회로 패턴 노광 진행 맵. 강조색은 Photo 베이 황색광(앰버, 기본값)
import { defineMotionTheme } from '../../types'
import './tokens.css'
import SpinCoater from './SpinCoater.vue'
import ShotMap from './ShotMap.vue'
import PhotoAvatar from './PhotoAvatar.vue'
import PhotoHero from './PhotoHero.vue'

export default defineMotionTheme({
  id: 'photo',
  label: 'Photo 공정',
  description: 'PR 이 퍼지는 Spin coating, 회로 패턴이 드러나는 노광 진행 맵',
  progressCaption: '노광 진행 = 단계 진행률',
  category: 'semi',
  order: 1,
  components: { Loader: SpinCoater, ProgressMap: ShotMap, Avatar: PhotoAvatar, Hero: PhotoHero },
})
