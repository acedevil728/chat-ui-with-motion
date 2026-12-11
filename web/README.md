# Agent Console — Web UI

여러 Agent 가 함께 쓰는 범용 웹 화면입니다. 앱 이름·저장 키·기본 모션 테마는 설정 파일(`../template.config.json`)에서 빌드 때 들어옵니다 (`src/config.ts`).
Vue 3 + Vite + TypeScript로 만들었고, Agent 진행 상황을 SSE로 받아 채팅 형태로 보여 줍니다.

## 실행

Node.js 20 이상이 필요합니다.

```powershell
cd agent-ui/web
npm install
npm run dev
```

브라우저에서 http://localhost:5173 을 엽니다.

### 모드

| 모드 | 설정 | 동작 |
|---|---|---|
| mock (기본) | `VITE_API_MODE=mock` | 백엔드 없이 예시를 재생합니다. `src/examples/mock/pack.ts` 가 있으면 그 예시 Agent 들(이 저장소: Photo 알람 분석 7단계·시나리오 6종, 테스트 실패 분석 5단계·A2A 위임·추가 정보 요청), 없으면 기본 예시 Agent 하나(`src/api/mock/agent.ts`). 이력은 localStorage. **실제 분석 결과가 아닙니다.** |
| live | `VITE_API_MODE=live` | `/api`를 UI 중계 서버(`server/relay.mjs` 또는 Spring `api/`, `VITE_API_PROXY`, 기본 설정의 `ports.api`)로 프록시합니다. |

`.env.example`을 `.env`로 복사해서 바꿉니다.

## 빌드와 라이선스 점검

```powershell
npm run build
```

1. `vue-tsc` 타입 검사
2. `vite build` → `dist/`
3. `scripts/check-licenses.mjs --notices`
   - 번들에 실제로 포함된 패키지(간접 의존성 포함)의 라이선스가 허용 목록(MIT, Apache-2.0, BSD-2/3, ISC, 0BSD, Zlib, OFL-1.1) 밖이면 빌드가 실패합니다.
   - 이중 라이선스는 허용 쪽을 선택해 기록합니다 (DOMPurify → Apache-2.0).
   - `THIRD_PARTY_NOTICES.md`를 다시 만듭니다.
   - 번들에 들어가지 않는 빌드 도구(vite, lightningcss 등)는 참고로만 출력합니다.

폰트·아이콘·라이브러리는 모두 로컬 번들에 포함되며 외부 CDN을 쓰지 않습니다.

## API 계약 (live 모드) — 여러 Agent 공용

Agent 서비스 계약: [../contract/CONTRACT.md](../contract/CONTRACT.md), 타입: `src/types/agent.ts`. 설계 배경: [../docs/DESIGN.md](../docs/DESIGN.md)

| API | 내용 |
|---|---|
| `GET /api/agents` | 등록된 Agent 목록 (각 Agent manifest + 상태 UP/DOWN) |
| `POST /api/agents/{agentId}/analyze` | `{ input, thread_id? }` → `{ analysis_id, thread_id }` |
| `GET /api/agents/{agentId}/analyze/{analysis_id}/stream` | SSE: `plan` · `step_start` · `tool_call` · `evidence` · `step_end` · `report_delta` · `input_required` · `done` · `error` |
| `GET /api/agents/{agentId}/history` | 대화 목록 |
| `GET /api/agents/{agentId}/thread/{thread_id}` | 대화의 분석 기록 (저장된 이벤트를 화면이 재생해서 복원) |
| `GET /api/agents/{agentId}/report/{analysis_id}` | 분석 1건 |
| `POST /api/agents/{agentId}/feedback` | `{ analysis_id, rating, correction?, comment? }` |
| `GET /api/agents/{agentId}/examples` | 데모용 예시 입력 |

- 단계(step)는 Agent 마다 다르다. 분석 시작 때 `plan` 으로 받고(없으면 manifest 의 기본 계획), 계획에 없던 단계가 오면 그때 추가한다.
- A2A: 다른 Agent 가 수행한 단계·근거는 `agent`(수행 Agent)·`parent`(상위 단계)로 오고, 화면은 이름 배지·들여쓰기로 보여 준다.
- 결과는 `done.report`(표시용 요약·섹션·기여 Agent) + `report_delta`(Markdown 본문). Agent 고유 결과는 `report.data` 에 그대로 둔다.
- 근거 ID(`E1`…)를 본문에서 `[E1]` 로 인용하면 근거 패널 링크가 된다. 원시 HTML 은 렌더링하지 않고 DOMPurify 로 정리한다.

### 화면 주소

| 주소 | 화면 |
|---|---|
| `/` | 마지막에 쓴 Agent 로 이동 |
| `/a/{agentId}` | 그 Agent 의 새 대화 (manifest 의 소개·단계·예시) |
| `/a/{agentId}/t/{threadId}` | 대화 |
| `/motion-lab` | 모션 테마 미리보기 |

## 구조

```
src/
  App.vue         화면 틀(AppShell)의 세 칸에 사이드바 · 라우터 화면 · 근거 패널을 넣음
  config.ts       설정 파일 값 (앱 이름·저장 키·기본 테마)
  router.ts       화면 주소 (lib/paths.ts 와 같게)
  api/            live.ts(EventSource) · mock/(재생 엔진·기본 예시 Agent) · types.ts
  examples/mock/  이 저장소 시연용 예시 Agent (init.ps1 이 지움)
  stores/         analysis.ts(Pinia) · reduce.ts(이벤트 → 화면 상태)
  views/          ChatView (본문 칸: 머리 · 대화 · 입력창)
  components/
    layout/       AppShell(화면 틀) · AppSidebar · sidebar/(SidebarBrand · AgentList · ThreadHistory · ColorModeButton)
    chat/         ChatHeader · Composer · UserMessage · AgentMessage · EmptyState · QuestionsDialog
    progress/     ProgressCard · StepList (로더·진행 맵은 모션 모듈에서)
    report/       ReportView(판정 배너 + Markdown) · FeedbackBar
    evidence/     EvidencePanel · EvidenceCard · SeriesChart(ECharts)
  composables/    layout(폭 기준·사이드바) · theme(색 모드) · stickToBottom · copy · confirmTap
  lib/            markdown(markdown-it + DOMPurify) · highlight(highlight.js) · format · status(상태 문구) · paths(주소) · errors
  motion/         모션 모듈 — 앱은 '@/motion' 만 가져온다 (아래 "모션 테마")
  styles/         base.css(디자인 토큰 · 공용 .btn .chip) · hljs.css
```

## 화면 틀 (템플릿으로 쓸 때 지킬 것)

```
┌ AppShell ──────────────┬──────────────────────────────────────┬───────────────┐
│ sidebar  (AppSidebar)  │ main  (RouterView → ChatView)        │ panel         │
│  SidebarBrand          │  ChatHeader      [동작 버튼 = slot]   │ EvidencePanel │
│  AgentList             │  대화: EmptyState 또는 질문·답 차례     │  EvidenceCard │
│  새 대화                │    AgentMessage = 아바타 + 진행 카드    │               │
│  ThreadHistory         │                   + 리포트 + 피드백     │               │
│  바닥: 색 모드·모션·연결 │  dock: Composer + 안내 문구            │               │
└────────────────────────┴──────────────────────────────────────┴───────────────┘
 넓은 화면: 세 칸 나란히 · ≤1180px: 오른쪽 패널이 서랍 · ≤820px: 사이드바도 서랍
```

- **칸 구성·폭·서랍 전환은 `AppShell.vue` 한 곳.** 폭은 `--sidebar-w`·`--panel-w`, 기준 폭은 `composables/layout.ts` 의 `BREAKPOINT`. 다른 컴포넌트는 칸 크기를 가정하지 않는다.
- **바꾸는 값은 코드가 아니라 설정.** 앱 이름·부제·저장 키·기본 모션은 `template.config.json`, Agent 별 문구(소개·단계·예시·입력 안내·notice·피드백 라벨)는 Agent manifest.
- **색은 `styles/base.css` 토큰만.** 강조색(`--accent*`)은 모션 테마가 바꾸고, 상태색은 `--ok --warn --fail --info`. 테마 전용 색은 그 테마 폴더에 둔다 (예: `themes/photo/tokens.css`).
- **넣을 곳이 정해져 있다.** 머리 동작 버튼 → `ChatHeader` slot · 근거 종류 → `EvidenceCard` (+ `types/agent.ts`, CONTRACT.md) · 모션 → `motion/themes/<id>/` · 주소 → `router.ts` + `lib/paths.ts` · 상태 문구 → `lib/status.ts`
- **검사:** `npm run build` = 타입 검사 + 모듈 경계(`check-boundaries`) + 빌드 + 라이선스 점검.

## 모션 테마

진행 애니메이션은 **모션 테마**로 갈아 끼운다. 사이드바 아래 모션 버튼을 누르면 오른쪽에 선택 패널이 뜬다: 분류(반도체 · AI · DevOps · 생활) → 테마 이름 → 슬롯 4개(첫 화면·진행 맵·로더·아바타) 미리보기 → "선택". 선택은 브라우저에 저장된다.

| 분류 | 테마 | 로더 | 진행 맵 | 아바타 · 첫 화면 |
|---|---|---|---|---|
| 반도체 | Photo | PR 방울이 중앙에서 퍼지는 Spin coating | Scanner 슬릿이 지나간 shot 에 회로 패턴이 드러남 | 노광된 웨이퍼 |
| 반도체 | Etch | 플라즈마 입자가 쏟아져 트렌치가 파임 | 마스크 개구부 = 단계, 진행 중이면 이온이 내려가 트렌치가 깊어짐 (✕ = 잔막, 외부 레시피 = 다른 Agent) | 플라즈마 챔버, 이온이 웨이퍼를 깎음 |
| 반도체 | EDS 검사 | 프로브 바늘이 패드를 찍음 | 웨이퍼 맵의 칩 = 단계, 프로브가 찍으면 양품(✓)·불량(✕)으로 칠해짐 (외부 테스터 = 다른 Agent) | 프로브 팁, 프로브 카드가 웨이퍼를 훑음 |
| 반도체 | 패키징 | 금선 와이어가 패드에서 리드로 그려짐 | 기판 위 패키지 자리 = 단계, 다이를 올리고 와이어 본딩 → 몰딩 (외주 OSAT = 다른 Agent) | 칩 패키지, 다이싱 → 다이 부착 → 본딩 → 몰딩 라인 |
| 반도체 | Fab 물류 | 천장 레일을 오가는 OHT | 레일 루프의 장비 스테이션 = 단계, OHT 가 진행 중인 장비로 FOUP 을 나름 | FOUP, OHT 가 FOUP 을 내리는 Bay |
| 반도체 | 파형 검증 | 파형 창에서 시간 커서가 훑고 지나감 | 신호 한 줄 = 단계, 파형이 그려지고 assertion 이 ✓·✕ 로 찍힘 (X 상태 = 건너뜀, 다른 모듈 신호 = 다른 Agent) | 작은 파형 화면, clk·valid·data 파형 뷰어 |
| 반도체 | 스캔 체인 | 비트가 플립플롭 3개를 밀려 지나감 | 지그재그 체인의 플립플롭 = 단계, 비트가 밀려 들어가 통과·고장(stuck-at) 판정 (래퍼 체인 = 다른 Agent) | 지그재그 칩, 스캔 입력 → 출력 비트 흐름 |
| 반도체 | 플로어플랜 | 매크로가 자리를 잡고 전원 링이 그려짐 | 코어 안 매크로 블록 = 단계, 진행 중이면 밀려 들어와 배치 (외부 IP = 다른 Agent) | 다이 아이콘, 패드 링·전원 링·매크로·전원 메시 |
| 반도체 | P&R 레이아웃 | 흐르는 클럭 파형 | 표준 셀 = 단계, 끝난 셀까지 배선 (✕ = DRC 위반, IP 블록 = 다른 Agent) | 칩, 배선되는 다이 |
| AI | 트랜스포머 층 | 층 막대 사이로 신호가 올라감 | 층 블록 = 단계 (아래 → 위), 신호가 층을 통과하고 어텐션 헤드가 켜짐 (건너뜀 = 잔차 우회선, 어댑터 = 다른 Agent) | 막대 3개, 토큰 → 층 스택 → 출력 토큰 |
| AI | 토큰 생성 | 토큰 블록이 차례로 생기고 커서가 깜빡임 | 토큰 칩 = 단계, 진행 중인 토큰에서 앞 토큰으로 어텐션 호 (⟨ ⟩ 토큰 = 다른 Agent) | 토큰 3개, 프롬프트 → 출력 토큰과 어텐션 호 |
| AI | 컨텍스트 윈도우 | 창이 조각으로 차오름 | 시스템·사용자 뒤로 단계 블록(응답·도구·메모)이 창을 채움, 아래 막대 = 사용량 (빗금 = 다른 Agent) | 차오르는 창, 가득 차면 오래된 조각부터 잘림 |
| AI | 에이전트 루프 | 세 점이 있는 순환 화살표 | 생각 → 도구 → 관찰 고리 + 회차 칸 = 단계 (바깥 위성 = 다른 Agent) | 점이 도는 고리, 위성 에이전트가 붙는 큰 고리 |
| AI | 도구 호출 | `{ }` 안에 인자가 타이핑됨 | 호출 카드 = 단계, `db.query()` 같은 호출이 나가고 결과 칩이 돌아옴 (`agent.call()` = 다른 Agent) | `{ }` 배지, 모델 ↔ 검색·DB·코드 도구 |
| AI | 생각의 나무 | 가지가 갈라지고 한쪽이 쳐내짐 | 나무 마디 = 단계, 막힌 가지는 흐려지고 완료되면 답까지의 경로가 굵게 (마름모 = 다른 Agent 의견) | 자라는 나무, 가지치기 후 답 경로 |
| AI | 멀티 에이전트 | 세 에이전트 사이로 메시지가 돎 | 오케스트레이터 아래 팀원 = 단계, 일감 카드가 나갔다 결과가 돌아옴 (팀 밖 = 다른 Agent) | 겹친 세 원, 팀이 일을 주고받는 배치도 |
| DevOps | 개발자 | 터미널에 코드가 타이핑됨 (프로그램 실행) | Agent 허브 ↔ 코드·로그·DB·서버·사례·리포트 사이 요청·응답 패킷, 단계별 작업 모션 (로그 스크롤, DB 행 스캔, CPU 막대, 테스트 통과) | `>_` 프롬프트, 명령이 타이핑되는 터미널 |
| DevOps | Git 그래프 | 갈라졌다 합쳐지는 브랜치 | 커밋 = 단계, 다른 Agent 단계는 브랜치로 갈라졌다 merge | 브랜치 아이콘, 3줄 커밋 그래프 |
| DevOps | 컨테이너 클러스터 | 구름을 뚫고 오르는 업로드 화살표 | 노드 칸의 컨테이너 = 단계, 진행 중이면 내려앉고 롤아웃 막대가 참 (외부 API 구름 = 다른 Agent) | 구름과 서버 랙, 랙으로 내려가는 컨테이너 |
| DevOps | IaC 적용 | 코드 문서에서 블록이 찍혀 나옴 | `+` 예정 → `~` 적용 중 → ✓ 생성 리소스 트리 (점선 모듈 = 다른 Agent) | 설계도 블록, 점선 설계가 실제 블록으로 채워짐 |
| DevOps | 서버리스 | 번개가 맥동 | 이벤트 버스에 매달린 함수 = 단계, 이벤트가 오면 깨어나 실행 (점선 화살표 = 다른 Agent) | 번개 원, 이벤트가 함수들로 퍼짐 |
| DevOps | 오토스케일링 | 인스턴스 막대 3개가 늘었다 줄어듦 | 로드밸런서 아래 칸 = 단계, 진행 중인 칸의 인스턴스가 늘어남 (점선 묶음 = 다른 Agent) — 장식용, 실제 지표 아님 | 서버 3대, 인스턴스가 2 → 6 → 2 |
| DevOps | 카나리 배포 | 화살표가 갈라지고 점이 새 갈래로 옮겨감 | 트래픽 분할 막대의 물결 = 단계, 끝나면 새 버전 색으로 바뀌고 실패하면 롤백 화살표 (다른 팀 승인 = 다른 Agent) | 갈림 화살표, 구버전 → 새 버전 서버로 옮겨가는 트래픽 |
| DevOps | 분산 트레이싱 | 구간 막대가 계단처럼 이어짐 | 구간(span) 막대 = 단계, 폭포처럼 펼쳐짐 (느림 = 줄무늬 꼬리, 오류 span = ✕, 다른 서비스 = 다른 Agent) — 막대 길이는 장식용 | 계단 막대, 서비스를 지나는 요청 + 폭포 |
| DevOps | 장애 대응 | 천천히 도는 경광등 (깜빡임 없음) | 대응 타임라인의 마디 = 단계, 현재 표시가 따라가고 끝에 해결·미해결 깃발 (에스컬레이션 = 다른 Agent) | 호출기, 경보 → 회고 카드가 채워지는 상황판 |
| 생활 | 카페 | 핸드드립으로 커피를 내림 | 원두 → 추출 → 에스프레소 → 스팀 우유 순서로 라떼를 만듦 | 커피잔, 카페 |
| 생활 | 원인 추적 | 로그 줄을 훑는 돋보기 | 단서 카드 = 단계, 빨간 실로 이어지고 원인 근거(fail)는 빨간 원 | 돋보기와 문서, 수사 보드 |
| 생활 | 무전 교신 | 안테나에서 퍼지는 전파 | 중계탑 = 단계, 신호가 탑을 건너감 (접시 = 다른 Agent) | 무전기, 언덕 위 중계탑 |
| 생활 | 지하철 노선도 | 2.5D: 터널 안에서 다가오는 열차 → 옆에서 본 승강장 도착, 문이 열리고 사람이 내림 | 역 = 단계, 열차가 역을 지나고 끝에 종착 (무정차 = 건너뜀, 환승역 = 다른 Agent) | 열차 앞모습, 노선 3개가 얽힌 노선도 |
| 생활 | 우주 탐사 | 발사되는 로켓 | 궤적 위 행성 = 단계, 탐사선이 행성을 돌고 다음으로 (근접 통과 = 건너뜀, 교신 두절 = 실패, 정거장 = 다른 Agent) | 고리 행성, 발사대에서 행성들을 지나는 로켓 |
| 생활 | 등산 | 발자국이 하나씩 찍힘 | 산길 이정표 = 단계, 등산객이 올라가 정상에 깃발 (우회로 = 건너뜀, 통제 = 실패, 다른 등반대 = 다른 Agent) | 산과 해, 산길을 올라 깃발을 꽂음 |
| 생활 | 정원 가꾸기 | 물뿌리개에서 물방울이 떨어짐 | 화분 = 단계, 싹이 자라 꽃이 핌 (빈 화분 = 건너뜀, 시든 식물 = 실패, 이웃 정원 = 다른 Agent) | 화분 꽃, 꽃이 차례로 피는 화단 |

- 구조: `src/motion/` 안에 닫혀 있다

  ```
  motion/
    index.ts          공개 API — 앱은 '@/motion' 에서만 가져온다
    types.ts          슬롯 계약 (테마가 가져오는 유일한 앱 쪽 파일)
    registry.ts       themes/*/index.ts 자동 등록 · 분류(반도체·AI·DevOps·생활)
    useMotionTheme.ts 선택 저장 + 강조색 반영 (accent.ts)
    adapt.ts          분석 상태 → 슬롯 props (toRunState · toStepState)
    slots/            MotionLoader · MotionProgressMap · MotionAvatar · MotionHero (현재 테마를 그림)
    picker/           MotionPickerButton(사이드바에 놓는 버튼) · MotionPicker(패널) · ThemePreview
    lab/              /motion-lab 화면
    demo.ts           미리보기용 예시 진행
    shared/           테마 공용 도우미 (useReducedMotion)
    themes/<id>/      테마 (index.ts + 슬롯 컴포넌트, 전용 색은 tokens.css)
  ```
- 경계: 앱 → `'@/motion'` 만 · 테마 → 자기 폴더 · `../../types` · `../../shared/*` · `vue` 만 (`npm run check-boundaries`)
- 슬롯 4개: `Loader`(진행 카드 머리), `ProgressMap`(진행 카드 본문), `Avatar`(채팅 프로필), `Hero`(첫 화면)
- 새 테마: `npm run new-theme -- <id> "<메뉴 이름>" "<설명>" <분류: semi|ai|devops|life>` → 그림만 고침 → `npm run check-theme -- <id> --types` → `/motion-lab`
- 새 테마 = `src/motion/themes/<id>/index.ts` 폴더 추가. 다른 파일은 고치지 않는다
- 미리보기: `/motion-lab` (모든 테마 × 모든 상태, 개발 모드에서는 모션 선택 패널 아래 "모든 상태 미리보기" 링크)
- Claude 스킬: `agent-ui/.claude/skills/motion-theme/` — 메인 테마와 원하는 모션을 말하면 가능 여부를 먼저 판정한 뒤 테마를 만든다

### Photo 테마 세부

- **Spin coating 로더**: PR 방울이 웨이퍼 중앙에 떨어진 뒤 회전하며 가장자리까지 퍼짐 = 분석 중. 완료되면 균일한 막으로 정지.
- **노광 진행 맵**: Scanner 슬릿이 지나간 shot에 회로 패턴(배선·via·코어 블록)이 드러남 = 단계 진행률. 같은 die(SVG symbol 1개)를 모든 shot에 반복 사용.
- 리포트 본문에는 모션을 쓰지 않습니다. OS에서 "동작 줄이기"를 켜면 정적으로 표시합니다.
