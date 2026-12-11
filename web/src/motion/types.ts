// 모션 테마 계약.
// 테마 하나 = 아래 4개 슬롯 컴포넌트 + 이름·설명·(선택) 강조색. src/motion/themes/<id>/index.ts 에서 defineMotionTheme 로 등록한다.
// 슬롯 props 는 모든 테마가 같은 것을 받는다. 테마는 필요한 props 만 쓰면 된다.
import type { Component } from 'vue'
import type { AgentRef, StepKind, StepStatus } from '@/types/agent'

/** 테마는 이 파일만 import 한다 — 앱 타입 중 슬롯에 필요한 것은 여기서 다시 내보낸다 */
export type { AgentRef, StepKind, StepStatus }

/** 분석 전체 상태 */
export type RunState = 'idle' | 'running' | 'done' | 'error'

/** 단계별 상태. step 개수·이름은 Agent 마다 다르다 (최상위 step 만 전달, 하위 step 은 부모 진행으로 표현) */
export interface StepState {
  key: string
  status: StepStatus
  title?: string
  /** 좁은 자리용 짧은 이름 (없으면 title 앞부분) */
  short?: string
  /** 아이콘·모션 선택용 종류 (모르면 generic 처리) */
  kind?: StepKind
  /** 다른 Agent 가 수행한 step (A2A) */
  agent?: AgentRef
}

/** 슬롯 1. 로더 — 진행 카드 머리(작게, 기본 34px). "분석 중"을 알린다 */
export interface LoaderProps {
  state: RunState
  size?: number
}

/** 슬롯 2. 진행 맵 — 진행 카드 본문 왼쪽(기본 140px). 단계 진행률·현재 단계를 보여 준다 */
export interface ProgressMapProps {
  /** 0~1, 끝난 단계 수 / 전체 단계 수 (단계 수는 Agent 마다 다름) */
  progress: number
  state: RunState
  steps: StepState[]
  /** 지금 진행 중인 단계 key (없으면 undefined) */
  activeStep?: string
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

/** 선택 패널의 1차 분류 (이름은 registry.ts 의 MOTION_CATEGORIES) */
export type MotionCategory = 'semi' | 'ai' | 'devops' | 'life'

export interface MotionTheme {
  /** 영문 소문자 id (폴더 이름과 같게) */
  id: string
  /** 선택 메뉴에 보이는 이름 */
  label: string
  /** 분류: semi 반도체 · ai AI · devops DevOps · life 생활 */
  category: MotionCategory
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
