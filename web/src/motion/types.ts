// 모션 테마 계약.
// 테마 하나 = 아래 4개 슬롯 컴포넌트 + 이름·설명·(선택) 강조색. src/motion/themes/<id>/index.ts 에서 defineMotionTheme 로 등록한다.
// 슬롯 props 는 모든 테마가 같은 것을 받는다. 테마는 필요한 props 만 쓰면 된다.
import type { Component } from 'vue'
import type { PhaseKey, StepStatus } from '@/types/agent'

/** 분석 전체 상태 */
export type RunState = 'idle' | 'running' | 'done' | 'error'

/** 단계별 상태 (진행 카드의 7단계와 같은 순서·키) */
export interface StepState {
  phase: PhaseKey
  status: StepStatus
}

/** 슬롯 1. 로더 — 진행 카드 머리(작게, 기본 34px). "분석 중"을 알린다 */
export interface LoaderProps {
  state: RunState
  size?: number
}

/** 슬롯 2. 진행 맵 — 진행 카드 본문 왼쪽(기본 140px). 단계 진행률·현재 단계를 보여 준다 */
export interface ProgressMapProps {
  /** 0~1, 끝난 단계 수 / 전체 단계 수 */
  progress: number
  state: RunState
  steps: StepState[]
  /** 지금 진행 중인 단계 (없으면 undefined) */
  activePhase?: PhaseKey
  size?: number
}

/** 슬롯 3. 아바타 — 채팅의 Agent 프로필 (32px) */
export interface AvatarProps {
  running?: boolean
}

/** 슬롯 4. 히어로 — 첫 화면 그림 (기본 112px, 높이는 테마 자유) */
export interface HeroProps {
  size?: number
}

/** 테마가 바꿀 수 있는 강조색 (styles/base.css 의 변수). 생략하면 기본(앰버) */
export interface AccentColors {
  accent: string
  accentSoft: string
  accentInk: string
}

export interface MotionTheme {
  /** 영문 소문자 id (폴더 이름과 같게) */
  id: string
  /** 선택 메뉴에 보이는 이름 */
  label: string
  /** 한 줄 설명 */
  description: string
  /** 진행 맵 아래 설명 문구 */
  progressCaption: string
  /** 메뉴 정렬 순서 (작을수록 앞) */
  order?: number
  accent?: { light: AccentColors; dark: AccentColors }
  components: {
    Loader: Component<LoaderProps>
    ProgressMap: Component<ProgressMapProps>
    Avatar: Component<AvatarProps>
    Hero: Component<HeroProps>
  }
}

export function defineMotionTheme(theme: MotionTheme): MotionTheme {
  return theme
}
