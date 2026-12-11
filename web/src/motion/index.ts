// 모션 모듈의 공개 API. 앱 코드는 '@/motion' 에서만 가져온다 (scripts/check-boundaries.mjs 가 검사).
//
//   슬롯 그리기   MotionLoader · MotionProgressMap · MotionAvatar · MotionHero  (현재 테마, theme prop 으로 다른 테마)
//   상태 변환     toRunState · toStepState  (앱의 분석 상태 → 슬롯 props)
//   테마 선택     useMotionTheme · MotionPickerButton (사이드바에 놓는 버튼 + 선택 패널)
//   개발용 화면   MotionLabView (/motion-lab)
//
// 테마 추가는 themes/<id>/ 폴더 하나 (npm run new-theme). 이 파일과 앱 코드는 고치지 않는다.
export type { MotionTheme, MotionCategory, RunState, StepState } from './types'
export { useMotionTheme } from './useMotionTheme'
export { toRunState, toStepState } from './adapt'
export { default as MotionLoader } from './slots/MotionLoader.vue'
export { default as MotionProgressMap } from './slots/MotionProgressMap.vue'
export { default as MotionAvatar } from './slots/MotionAvatar.vue'
export { default as MotionHero } from './slots/MotionHero.vue'
export { default as MotionPickerButton } from './picker/MotionPickerButton.vue'

/** /motion-lab 화면 (지연 로딩) */
export const MotionLabView = () => import('./lab/MotionLabView.vue')
