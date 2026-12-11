// 모션 테마 자동 등록: src/motion/themes/<id>/index.ts 의 default export 를 모두 읽는다.
// 새 테마는 폴더 하나를 추가하는 것으로 끝난다 (이 파일은 고치지 않는다).
import { APP } from '@/config'
import type { MotionCategory, MotionTheme } from './types'

/** 선택 패널의 1차 분류 (이 순서로 보인다) */
export const MOTION_CATEGORIES: { id: MotionCategory; label: string }[] = [
  { id: 'semi', label: '반도체' },
  { id: 'ai', label: 'AI' },
  { id: 'devops', label: 'DevOps' },
  { id: 'life', label: '생활' },
]
const catRank = (t: MotionTheme) => MOTION_CATEGORIES.findIndex((c) => c.id === t.category)
export const categoryLabel = (id: MotionCategory) => MOTION_CATEGORIES.find((c) => c.id === id)?.label ?? id

const modules = import.meta.glob<{ default: MotionTheme }>('./themes/*/index.ts', { eager: true })

export const MOTION_THEMES: MotionTheme[] = Object.entries(modules)
  .map(([path, m]) => {
    const folder = path.split('/')[2]
    if (m.default.id !== folder) {
      console.warn(`[motion] 테마 id(${m.default.id})와 폴더 이름(${folder})이 다릅니다`)
    }
    return m.default
  })
  .sort((a, b) => catRank(a) - catRank(b) || (a.order ?? 100) - (b.order ?? 100) || a.label.localeCompare(b.label))

/** 기본 테마는 설정 파일의 motion.defaultTheme */
export const DEFAULT_THEME_ID = APP.defaultTheme

export function findTheme(id: string | null | undefined): MotionTheme {
  return MOTION_THEMES.find((t) => t.id === id) ?? MOTION_THEMES.find((t) => t.id === DEFAULT_THEME_ID) ?? MOTION_THEMES[0]!
}
