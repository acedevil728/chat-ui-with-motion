// 테마 강조색 → CSS 변수. 선택된 테마는 <html> 에 걸고, 미리보기는 요소의 style 로 건다.
import type { AccentColors, MotionTheme } from './types'

/** 강조색이 없는 테마의 기본값 (styles/base.css 의 앰버와 같게) */
const DEFAULT_ACCENT: { light: AccentColors; dark: AccentColors } = {
  light: { accent: '#ba7517', accentSoft: '#fbf1df', accentInk: '#6b3f08' },
  dark: { accent: '#ef9f27', accentSoft: '#2b2316', accentInk: '#fac775' },
}

const VARS = [
  ['--accent', 'accent'],
  ['--accent-soft', 'accentSoft'],
  ['--accent-ink', 'accentInk'],
] as const

const pick = (t: MotionTheme, dark: boolean) => t.accent?.[dark ? 'dark' : 'light']

/** 미리보기용: 그 테마의 강조색을 CSS 변수 객체로 (선택된 테마와 무관) */
export function accentVars(t: MotionTheme, dark: boolean): Record<string, string> {
  const c = pick(t, dark) ?? DEFAULT_ACCENT[dark ? 'dark' : 'light']
  return Object.fromEntries(VARS.map(([name, key]) => [name, c[key]]))
}

/** 선택된 테마를 화면 전체에: 강조색이 있으면 덮어쓰고, 없으면 지워서 base.css 기본으로 */
export function applyAccent(root: HTMLElement, t: MotionTheme, dark: boolean): void {
  const c = pick(t, dark)
  for (const [name, key] of VARS) {
    if (c) root.style.setProperty(name, c[key])
    else root.style.removeProperty(name)
  }
}
