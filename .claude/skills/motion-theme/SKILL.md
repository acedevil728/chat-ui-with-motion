---
name: motion-theme
description: Agent UI(agent-ui/web)에 모션 테마(진행 애니메이션 묶음)를 추가하거나 고칠 때 쓴다. 사용자가 "메인 테마"와 "넣고 싶은 모션"을 말하면, 먼저 구현 가능 여부를 솔직하게 판정(안 되는 것은 안 된다고)한 뒤 src/motion/themes/<id>/ 에 테마를 만들고 /motion-lab 에서 검증한다. 예: "우주 테마로 로켓 발사 로더 추가", "물류 테마 만들어줘", "개발자 테마에 빌드 진행 모션 추가".
---

# 모션 테마 추가

Agent UI 의 진행 애니메이션은 **모션 테마**로 갈아 끼운다. 테마 하나 = 슬롯 컴포넌트 4개 + 이름·설명·(선택) 강조색.
테마 폴더를 하나 추가하면 자동 등록되고, 사이드바의 "모션" 선택 메뉴와 `/motion-lab` 미리보기에 나타난다.

- 계약: `agent-ui/web/src/motion/types.ts` (슬롯 props, `defineMotionTheme`)
- 자동 등록: `agent-ui/web/src/motion/registry.ts` (고치지 않는다)
- 예시: `agent-ui/web/src/motion/themes/photo/` (Photo 공정), `agent-ui/web/src/motion/themes/dev/` (개발자)

사용자 입력은 보통 두 가지다: **메인 테마**(예: 우주, 물류, 공장, 바다)와 **넣고 싶은 모션 목록**(예: 로켓 발사, 컨테이너 이동).
입력이 모자라면 구현 전에 한 번만 묻는다 (테마 이름·분위기, 핵심 모션 1~3개).

## 1단계. 가능 여부 판정 — 구현 전에 반드시

요청한 모션을 하나씩 아래 기준으로 분류하고, **표로 먼저 보여 준다.** 안 되는 것은 돌려 말하지 말고 "안 됩니다"라고 쓰고, 이유와 가장 가까운 대안을 같이 적는다.

| 판정 | 기준 | 예 |
|---|---|---|
| **가능** | SVG + CSS 애니메이션(또는 SVG `animateMotion`)으로 수십 줄~수백 줄 안에 표현 | 회전, 펄스, 깜박임, 경로를 따라 이동(패킷·차량), 타이핑, 막대·게이지 변화, 칸이 차례로 채워짐, 색 전환, 소수(20개 이하) 파티클, 단순 기하 도형 아이콘 |
| **단순화하면 가능** | 원하는 느낌은 낼 수 있지만 사실적 재현은 불가 → 단순화한 버전을 제안 | 액체·연기·불꽃 같은 물리 현상(정해진 모양의 크기·투명도 변화로 흉내), 사실적 질감(그라디언트·패턴으로), 사람·동물 캐릭터(기하 도형 아이콘으로), 3D 회전(가로 뒤집기 등 2.5D로), 큰 지도·복잡한 배선도(노드 6~8개 이하 다이어그램으로) |
| **안 됨** | 아래 중 하나라도 해당 | 아래 목록 |

**안 되는 것 (거절하고 이유를 말한다)**
- **사실적 3D·실사 렌더링**: WebGL/three.js 같은 새 렌더링 엔진과 3D 모델 자산이 필요하다. 이 UI 의 "SVG + CSS, 애니메이션 라이브러리 없음" 원칙(정의서 §7.9)을 벗어난다.
- **외부 디자인 자산 제작**: 영상, GIF, Lottie JSON, 일러스트 파일은 디자이너가 만들어야 하는 결과물이라 코드로 대신 만들 수 없다. (사용자가 라이선스가 확인된 SVG 를 주면 그걸 쓰는 것은 가능)
- **실제 데이터로 움직이는 실시간 시각화**: 슬롯이 받는 데이터는 단계 상태(`steps`, `progress`, `state`)뿐이다. CPU 값·로그 내용처럼 분석 데이터를 그리려면 API 계약 변경이 필요하므로 **모션 테마 범위 밖**이다. 별도 작업으로 제안만 한다.
- **기존 캐릭터·로고·게임·브랜드 재현**: 저작권·상표 문제. 비슷한 분위기의 독자 디자인으로 대안을 낸다.
- **허용되지 않는 라이선스가 필요한 경우**: GSAP 등 OSI 승인이 아닌 라이선스, GPL 계열. 허용 목록은 `agent-ui/web/scripts/check-licenses.mjs`.
- **소리, 사용자가 조작하는 게임·인터랙션**: 진행 표시 슬롯의 역할이 아니다.
- **접근성 위반**: 초당 3회 넘게 번쩍이는 효과, 화면 전체를 크게 흔드는 효과 (광과민성·멀미 위험).
- **슬롯 밖 위치에 애니메이션**: 리포트 본문, 근거 패널, 입력창 등에는 넣지 않는다 (정의서 §7.9: 모션은 진행 상태 표시에만). 새 슬롯이 필요하면 구조 변경이므로 사용자 동의를 먼저 받는다.

판정 결과 예시:

| 요청 모션 | 판정 | 넣을 슬롯 / 대안 |
|---|---|---|
| 로켓이 발사대에서 올라감 | 가능 | Loader — 로켓이 위로 이동, 불꽃은 삼각형 깜박임 |
| 실제 같은 연기 기둥 | 단순화하면 가능 | 원 3~4개가 커지며 흐려지는 것으로 대체 |
| 3D 행성 자전 | 안 됨 | 3D 렌더링 필요. 대안: 줄무늬가 옆으로 흐르는 2D 행성 |

"안 됨"만 남거나 핵심 모션이 안 되면 구현하지 말고 대안을 받은 뒤 진행한다.

## 2단계. 슬롯에 배치

| 슬롯 | 위치 · 크기 | 의미 | props |
|---|---|---|---|
| `Loader` | 진행 카드 머리 · 34px (미리보기 68px) | 분석 중 / 완료 / 오류 | `state`, `size` |
| `ProgressMap` | 진행 카드 본문 · 140px | 단계 진행률과 현재 단계 | `progress`(0~1), `state`, `steps`[{key,status,title,short,kind,agent}], `activeStep`, `size` |
| `Avatar` | 채팅의 Agent 프로필 · 32px | Agent 정체성, 진행 중 표시 | `running` |
| `Hero` | 첫 화면 그림 · 높이 112px (폭 자유) | 테마 소개 | `size` |

- `state`: `idle` · `running` · `done` · `error`
- **단계 수·이름은 Agent 마다 다르다** (UI 는 여러 Agent 공용). 3단계일 수도 10단계일 수도 있다. 최상위 단계만 넘어오고, A2A 로 위임받은 하위 단계는 부모 단계의 진행으로 표현된다.
- 단계 종류(`kind`)로 아이콘·작업 모션을 고른다: `lookup · code · log · db · server · search · test · llm · delegate(다른 Agent 에 위임) · report · generic`. 모르는 값은 generic 으로 그린다.
- 좁은 자리 라벨은 `short`(4자 내외), 없으면 `title` 앞부분.
- `/motion-lab` 의 "예시 단계" 메뉴로 3·5·7 단계 계획을 바꿔 가며 확인한다 (단계 수에 의존하는 그림은 금지).
- 단계 상태(`status`): `pending` · `running` · `ok` · `warn`(이상 징후) · `fail`(원인 근거) · `skipped`
- 모션 하나가 단계별 의미를 가지면 ProgressMap 에서 `activeStep` 과 `kind` 로 해당 요소만 움직인다 (dev 테마의 DevPipelineMap: 단계 수만큼 원형 배치 + kind 별 아이콘).

## 3단계. 구현

```
agent-ui/web/src/motion/themes/<id>/
├─ index.ts          # defineMotionTheme({...}) default export
├─ <Name>Loader.vue
├─ <Name>ProgressMap.vue
├─ <Name>Avatar.vue
└─ <Name>Hero.vue
```

`index.ts` 틀:

```ts
import { defineMotionTheme } from '../../types'
import XLoader from './XLoader.vue'
import XProgressMap from './XProgressMap.vue'
import XAvatar from './XAvatar.vue'
import XHero from './XHero.vue'

export default defineMotionTheme({
  id: '<id>',                 // 폴더 이름과 같게, 영문 소문자
  label: '<메뉴에 보일 이름>',
  description: '<한 줄 설명>',
  progressCaption: '<진행 맵 아래 문구, 예: 로켓 고도 = 단계 진행률>',
  order: 10,
  // 선택: 강조색 (생략하면 기본 앰버). 라이트·다크 둘 다
  accent: {
    light: { accent: '#...', accentSoft: '#...', accentInk: '#...' },
    dark: { accent: '#...', accentSoft: '#...', accentInk: '#...' },
  },
  components: { Loader: XLoader, ProgressMap: XProgressMap, Avatar: XAvatar, Hero: XHero },
})
```

각 컴포넌트는 `<script setup lang="ts">` 에서 `defineProps<LoaderProps>()` 처럼 **계약 타입을 그대로** 쓴다 (`import type { LoaderProps } from '../../types'`).

**지켜야 할 규칙**
- **SVG + CSS 만.** 새 npm 의존성은 넣지 않는다. 꼭 필요하면 이유와 라이선스(허용 목록)를 사용자에게 먼저 말하고 동의를 받는다.
- **색은 CSS 변수**: `var(--accent)`, `--accent-soft`, `--accent-ink`, `--surface`, `--surface-2/3`, `--border(-strong)`, `--text(-2/-3)`, `--ok`, `--warn`, `--fail`, `--info` (`src/styles/base.css`). 라이트·다크 모두에서 보이게. 고정색은 테마 고유 물체(터미널 배경 등)에만.
- **강조색 대비**: `accent` 는 흰 배경 위 글자 대비 4.5:1 이상 (주요 버튼 글자색이 흰색). 다크의 `accent` 는 어두운 배경 위에서 밝게.
- **SVG id 충돌 방지**: `<defs>` 의 id 는 `useId()` 로 만든다 (같은 컴포넌트가 화면에 여러 개 뜬다).
- **가볍게**: `transform`, `opacity`, `stroke-dashoffset` 만 애니메이션. 동시에 움직이는 요소 40개 이하. `filter: blur()` 반복 애니메이션 금지.
- **상태는 정지 화면으로도 구분**: `done` / `error` / 단계 `ok`·`warn`·`fail`·`skipped` 은 색·아이콘·배지로 구분되게 (움직임에만 의존하지 않음).
- **모션 줄이기**: `@media (prefers-reduced-motion: reduce)` 에서 애니메이션을 끄고 의미 있는 정지 상태를 보여 준다. SMIL(`<animateMotion>`)은 CSS 로 꺼지지 않으므로 `useReducedMotion()`(`@/composables/reducedMotion`)으로 렌더링 자체를 막는다.
- **접근성**: 루트 `<svg>` 에 `role="img"` 와 상태를 말하는 `aria-label`.
- **문구**: 화면 문구는 한국어. 저작권 있는 캐릭터·로고를 그리지 않는다.
- 다른 파일(ProgressCard, registry 등)은 고치지 않는다. 고쳐야 한다면 구조 변경이므로 사용자에게 먼저 말한다.

## 4단계. 검증

```powershell
cd agent-ui\web
npm run typecheck
npm run build          # 라이선스 점검 포함
npm run dev
```

1. `http://localhost:5173/motion-lab` — 새 테마 섹션에서 Loader 4상태, ProgressMap 자동 재생·대기·문제 발견·오류, Avatar, Hero 를 모두 본다. "예시 단계"를 3·5·7 단계로 바꿔 가며 확인.
2. 사이드바 테마 버튼으로 **라이트·다크** 둘 다 확인.
3. 브라우저 개발자 도구 Rendering → `prefers-reduced-motion: reduce` 로 정지 화면 확인.
4. 사이드바 "모션" 메뉴에서 새 테마를 고르고, Agent 두 개(단계 구성이 다름)에서 예시를 하나씩 끝까지 재생해 진행 카드·아바타·첫 화면 확인.
5. 콘솔 오류 없음.

브라우저 도구가 있으면 직접 띄워서 스크린샷으로 확인하고, 없으면 사용자에게 위 순서로 확인을 요청한다.

## 5단계. 보고

- 판정표(가능 / 단순화 / 안 됨)와 실제 구현한 내용
- 만든 파일 목록
- 확인한 것과 확인하지 못한 것 (예: 다크 모드 미확인)
