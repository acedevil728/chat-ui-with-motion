# Agent UI 설계 문서

> **사람용 설계 기록이다. 템플릿을 새 프로젝트에 입히는 데는 필요 없다** — [CLAUDE.md](../CLAUDE.md) 와 [contract/CONTRACT.md](../contract/CONTRACT.md) 를 본다.

최종 수정: 2026-12-11 · 대상: `agent-ui/` (web, server, api, contract, dev, 실행 스크립트) · 관련: [contract/CONTRACT.md](../contract/CONTRACT.md), 과제정의서 §7.9

이 문서는 Agent UI 가 **어떤 과정으로 지금 구조가 되었는지(결정 이력)** 와 **지금 구조·계약·확장 방법**을 함께 남긴다.
새로 합류한 사람이 "왜 이렇게 생겼나"를 코드 없이 이해하고, 같은 판단 기준으로 고칠 수 있게 하는 것이 목적이다.

---

## 1. 목적과 범위

- **여러 Agent 가 함께 쓰는 범용 채팅 UI.** 첫 Agent 는 Photo 공정 알람 분석 Agent 이고, 이후 다른 Agent(예: 테스트 실패 분석, RAG 검색)를 코드 변경 없이 붙인다.
- Agent 마다 **단계(step) 구성·결과 형식이 다르다.** 화면은 Agent 가 알려 주는 대로 그린다.
- 나중에는 Agent 끼리 **A2A(Agent-to-Agent)** 로 일을 나눠 답을 만들 수 있다. 화면은 누가 무엇을 했는지 보여 준다.
- 범위 밖: Agent 의 분석 로직, LLM 호출, Tool, 마스킹, 이력 저장 — 모두 Agent 서비스(`agent/`)의 일이다.

## 2. 설계 과정 (결정 이력)

시간 순서. 각 항목은 **요구 → 결정 → 이유**.

| # | 요구 / 계기 | 결정 | 이유 |
|---|---|---|---|
| 1 | Agent 에 붙일 UI. 질답식이므로 기본 채팅 형태, Photo 공정 느낌의 모션 | Vue 3 + Vite + TS 채팅 UI. 진행 상황은 SSE 로 받아 **진행 카드 → 최종 리포트** 순서로 표시. 오른쪽 접이식 근거 패널 | 분석은 수십 초 걸리는 다단계 작업이라 "무엇을 하는 중인지"가 보여야 신뢰가 생긴다. 근거를 리포트 옆에 두어 검토 가능하게 |
| 2 | Spin coating 은 PR 이 중앙에서 퍼지게, 노광 shot 은 회로 패턴이 드러나게 | SVG + CSS 만으로 모션 구현 (Spin coating 로더, 노광 진행 맵). 리포트 본문에는 모션 없음 | 애니메이션 라이브러리 없이 가볍게. 모션은 진행 상태 표시에만 (읽기 방해 방지) |
| 3 | 오픈소스는 상업적으로 돈 안 내도 되는 진짜 오픈소스만 | 허용 목록(MIT, Apache-2.0, BSD, ISC, 0BSD, Zlib, OFL) 밖이면 **빌드 실패**. 번들에 실제 포함된 패키지만 엄격 점검, 고지문 자동 생성. CDN 금지 | 간접 의존성까지 사람이 매번 확인할 수 없으므로 빌드에 넣음 |
| 4 | 백엔드 없이 화면부터 | `mock` 모드: 미리 만든 시나리오 이벤트를 실제 SSE 와 같은 순서·간격으로 재생 | 화면·계약을 백엔드보다 먼저 확정하고 시연할 수 있게 |
| 5 | UI 백엔드는 Spring Boot(Java 21), **UI 백엔드 기능은 최소한, 메인 기능은 Agent** | Spring Boot 는 **중계 전용 BFF**: 입력 형식 검증, 요청 ID, SSE 무버퍼 중계, 오류 변환, (선택) 정적 화면 제공. DB·LLM·API 키 없음. JSON 은 해석하지 않고 바이트 그대로 전달 | 기능이 두 곳에 흩어지지 않게. 계약의 기준을 Agent 하나로 두면 BFF 는 계약 변경에 덜 흔들린다 |
| 6 | (구현 중 발견) SSE 이벤트가 스트림 끝에 한꺼번에 도착 | Spring Framework 7 의 `StreamingResponseBody` 경로에서 중간 flush 가 무시됨 → 요청 스레드(가상 스레드)에서 `HttpServletResponse` 에 직접 쓰기. 테스트에 **이벤트 도착 간격 검사** 추가 | 진행 표시가 실시간이 아니면 UI 의미가 없다. 회귀 방지용 테스트 |
| 7 | 저장소를 Agent UI / 시뮬레이터 / Agent 셋으로 확실히 분리 | `agent-ui/`(web+api), `simulator/`, `agent/`. 묶음끼리는 정해진 인터페이스로만 연결 | 각 묶음을 따로 바꾸고 배포할 수 있게. 실제 환경 이관 때 시뮬레이터만 사내 시스템으로 대체 |
| 8 | 다른 모션 모드(개발자용) 추가, 확장 가능하게, 쉽게 붙일 수 있도록 Claude 스킬, **어려운 건 안 된다고 말할 것** | **모션 테마** 구조: 슬롯 4개(Loader, ProgressMap, Avatar, Hero) 계약 + 폴더 자동 등록 + `/motion-lab` 미리보기. Photo 공정·개발자 테마. 스킬은 구현 전에 **가능/단순화/안 됨 판정표**를 먼저 내도록 | 테마 추가가 폴더 하나로 끝나야 확장이 쉽다. 불가능한 요구(3D, 실데이터 시각화 등)를 미리 걸러 헛수고를 막는다 |
| 9 | 테스트용으로 한 번에 실행/종료 | `start.cmd` / `stop.cmd` (PowerShell). PID 기록 + 자식 프로세스까지 종료, 기록이 없으면 이 폴더에서 띄운 프로세스만 포트로 찾아 종료. 개발용 가짜 Agent 포함 | 여러 프로세스(웹·백엔드·가짜 Agent)를 손으로 띄우고 끄는 실수를 없앰. 다른 프로그램은 건드리지 않음 |
| 10 | 여러 Agent 가 공용으로 쓰는 UI. Agent 별로 step 이 다르게 떠야 함 | ① Agent 가 **manifest**(이름·설명·기본 단계 계획·입력 안내)를 제공 ② 분석 시작 때 **`plan` 이벤트**로 이번 단계 계획 ③ 계획에 없던 단계는 **들어오는 대로 추가** ④ 결과는 **표시용 리포트(ReportDisplay)** + Agent 고유 원본은 `data` ⑤ BFF 에 **Agent 등록부**(`agents.list`), 경로 `/api/agents/{id}/...` | 단계·결과가 화면 코드에 박혀 있으면 Agent 마다 화면을 고쳐야 한다. "Agent 가 선언하고 화면은 그린다"로 바꾸면 새 Agent 는 설정 한 줄 |
| 11 | 나중에 A2A 통신의 결과로 답이 나올 수도 있음 | UI·BFF 는 **A2A 전송을 모른다.** 사용자가 고른 Agent 가 위임 결과를 같은 이벤트로 바꿔 보내고, 단계·근거에 **`agent`(수행 Agent)·`parent`(상위 단계)** 를 싣는다. `input_required`(추가 정보 요청), 리포트 `contributors`(기여 Agent) 추가. 필드는 A2A 개념(Agent Card, Task, TaskState, Artifact)에 대응 | A2A 프로토콜이 바뀌어도 화면 계약은 그대로. 화면은 "누가 했는지"만 정확히 보여 주면 된다 |
| 12 | 설계 과정과 내용을 agent-ui 폴더에 문서로 | 이 문서 | — |
| 13 | 다른 곳에 템플릿으로 쓰임 — 입힐 때 AI 가 쓰는 토큰을 최소로 | ① **설정 파일 하나**(`template.config.json`, 서브모듈이면 상위 `agent-ui.config.json`)를 웹(빌드 때 `__APP_CONFIG__`)·중계 서버·`start/stop.ps1` 이 같이 읽음 ② `init.ps1` 이 설정을 쓰고 시연 예시를 지움 ③ 도메인 흔적 분리: 시연 mock 은 `web/src/examples`, 이름 중립화(`com.agentui`, 저장 키 접두어는 설정) ④ 계약을 템플릿 안에: `contract/CONTRACT.md`(한 장)·`example_agent.py`·`check_agent.py` ⑤ 중계 서버 기본을 **Node(`server/relay.mjs`, 의존성 없음)** 로, Spring 은 `backend: spring` 일 때만 ⑥ AI 진입 문서 `CLAUDE.md`, 생성물 읽기 금지 | 적용할 때 읽는 양: 약 5만 토큰 → 수천. 코드는 고치지 않고 설정·계약만 다룬다. JDK 없이도 돌게 해 빌드·Java 파일 읽기를 뺐다 |

### 검토했지만 택하지 않은 안

| 안 | 택하지 않은 이유 |
|---|---|
| UI 백엔드를 FastAPI 로 (초기 정의서 안) | 사용자 결정으로 Spring Boot(Java 21). 기능은 Agent 에 두므로 언어 선택 영향이 작다 |
| BFF 가 DTO 로 이벤트·리포트를 파싱·검증 | 계약이 Agent 쪽에서 바뀔 때마다 BFF 도 바뀐다. 형식 검증은 사용자 입력(분석 요청·피드백·ID)에만 한다 |
| 화면이 A2A 를 직접 호출·구독 | 인증·순서·재시도 책임이 화면으로 넘어온다. 조율은 Agent 의 일 |
| 단계 7개 고정 + Agent 별 매핑 테이블을 화면에 둠 | Agent 가 늘 때마다 화면 배포가 필요. manifest/plan 으로 대체 |
| UI 키트(Naive UI 등) | 채팅 부품이 단순하고 디자인 일관성을 직접 지키는 편이 가볍다 (정의서 §7.9) |
| 애니메이션 라이브러리(GSAP 등) | 라이선스 정책 위반(GSAP 표준 라이선스는 OSI 승인 아님) + SVG/CSS 로 충분 |

## 3. 구조

```
브라우저 (Vue 3 SPA, agent-ui/web)
   │  /api/agents                     Agent 목록 (manifest + 상태)
   │  /api/agents/{id}/analyze …      분석 요청 · SSE · 이력 · 피드백
   ▼
UI 중계 서버 (기본 Node: server/relay.mjs · 선택 Spring Boot 4.1: agent-ui/api) — 중계 전용, 같은 /api 계약
   │  설정 agents.list[] 에서 id 로 주소를 찾아 /v1/* 로 그대로 전달
   ▼
Agent 서비스들 (agent/ …)  ──(A2A, 선택)──▶ 다른 Agent 들
```

| 구성 | 책임 | 하지 않는 것 |
|---|---|---|
| web | Agent 선택·대화·진행 표시·리포트·근거·피드백 화면, 모션 테마, mock 재생 | 분석, 결과 해석(그리기만) |
| server/relay.mjs 또는 api (BFF) | Agent 등록부(manifest 캐시·상태), 경로 중계, 입력 형식 검증, 요청 ID, SSE 무버퍼 중계, 오류 변환, 정적 화면 제공(선택) | 분석, LLM, DB, 이력 저장, 마스킹, A2A |
| Agent 서비스 | manifest, 분석 실행(plan·step·evidence·report), 이력·피드백 저장, 마스킹·복원, A2A 조율 | 화면 |
| dev/fake_agent.py | 개발용 가짜 Agent (프로필 alarm / test) | 실제 분석 |

## 4. 계약 요약

전체: [contract/CONTRACT.md](../contract/CONTRACT.md), 타입: [web/src/types/agent.ts](../web/src/types/agent.ts)

- **manifest**: `name · description · version · steps[] · input · notice · feedback.correction_label · delegates[]`
- **StepDef**: `key · title · hint? · short? · kind? · agent? · parent?` — `kind` 는 아이콘·모션 선택용 (`lookup code log db server search test llm delegate report generic`)
- **SSE**: `plan · step_start · tool_call · evidence · step_end · report_delta · input_required · done · error`
- **ReportDisplay**: `summary{badge, headline, subject, tag, confidence, evidence, chips} · sections · notices · masking · contributors · trace · data`
- **Tone**(색 의미): `fault · warn · ok · info · neutral`

### 화면 상태 규칙 (`stores/reduce.ts`)

하나의 순수 함수 `applyEvent` 가 실시간 수신과 저장본 재생(`thread` 조회)을 같은 경로로 처리한다.

| 상황 | 처리 |
|---|---|
| 분석 시작 | manifest 의 `steps` 로 대기 상태 단계 목록을 만든다 |
| `plan` | 계획 순서로 다시 배치. 이미 진행된 단계의 상태는 유지, 계획에 없던 진행 단계는 뒤에 남김 |
| 처음 보는 step key | 이벤트의 `title·kind·agent·parent` 로 단계를 만든다. `parent` 가 있으면 그 단계 바로 아래(형제들 끝)에 끼운다 |
| 진행률 | **최상위 단계만** 센다 (하위 단계는 부모의 일부) |
| `input_required` | 상태 `input_required`, 진행 중 단계는 건너뜀 처리, 질문 표시. 사용자는 같은 대화에 답을 보낸다 |
| `done` | 대기·진행 중으로 남은 단계는 건너뜀 처리 |
| 내부 키 | 분석 키 = `${agentId}:${analysisId}`, 대화 키 = `${agentId}:${threadId}` (Agent 간 ID 충돌 방지) |

## 5. 화면 구성

| 주소 | 화면 |
|---|---|
| `/` | 마지막에 쓴 Agent → 첫 번째 UP Agent 로 이동 |
| `/a/{agentId}` | 새 대화: manifest 의 이름·설명·**기본 단계 칩**·위임 대상(A2A)·예시 입력 |
| `/a/{agentId}/t/{threadId}` | 대화 |
| `/motion-lab` | 모션 테마 미리보기 (개발·검증) |

- **사이드바**: 앱 제목(`VITE_APP_TITLE`, 기본 Agent Console) · **Agent 목록(상태 점, 버전)** · 새 대화 · 선택한 Agent 의 대화 이력(결과 배지 색) · 테마 전환 · 모션 선택 버튼(누르면 사이드바 오른쪽에 선택 패널: 분류 반도체·AI·DevOps·생활 → 테마 이름 → 슬롯 4개 미리보기 → "선택" 으로 적용. 테마 분류는 각 테마 `index.ts` 의 `category`)
- **진행 카드**: 로더 + 진행 맵(모션 테마) + 단계 목록. 하위 단계는 들여쓰기, 다른 Agent 가 수행한 단계는 **이름 배지**, 위임 단계는 화살표 아이콘. 머리에 "로그 분석 Agent · 유사 실패 조회 중"처럼 수행 Agent 를 표시
- **리포트**: 배지(Tone 색) · 결론 한 줄 · 분류 태그 · 신뢰도 · 근거 링크 · Markdown 본문 · 보조 섹션 · 알림 · **함께 처리한 Agent**(2개 이상일 때) · trace · 피드백
- **추가 정보 요청**: 질문 카드 + 입력창 안내("Agent 의 질문에 답해 주세요"), 이력에는 "답변 대기"
- **근거 패널**: 단계별 필터(근거가 있는 단계만), 근거 카드에 수행 Agent 표시
- **피드백**: 맞음/일부/틀림 + 고친 정답(라벨은 manifest `feedback.correction_label`, 예: "실제 원인", "실제 분류")

## 6. 모션 테마

- 계약: `web/src/motion/types.ts` — 슬롯 4개, `ProgressMapProps.steps` 는 `{key, status, title, short, kind, agent}` (단계 수 가변)
- 자동 등록: `web/src/motion/themes/<id>/index.ts` (registry 는 고치지 않음)
- **단계 수에 의존하지 않을 것**: Photo 노광 맵은 진행률만 사용, 개발자 다이어그램은 단계 수만큼 원형 배치 + `kind` 별 아이콘·작업 모션(DB 행 스캔, 로그 스크롤, 테스트 통과, 위임 화살표 등)
- 검증: `/motion-lab` 에서 3·5·7 단계 예시 계획으로 확인
- 만들기·검사: `npm run new-theme -- <id> "<이름>"` (규칙을 지키는 뼈대 4개 생성) → 그림만 고침 → `npm run check-theme -- <id> --types` (접근성·모션 줄이기·SVG id·단계 수 무관·의존성·번쩍임 검사)
- Claude 스킬: [../.claude/skills/motion-theme/SKILL.md](../.claude/skills/motion-theme/SKILL.md) — 판정 → 뼈대 생성 → 검사 → `/motion-lab`. 판정이 애매할 때만 `reference.md`

## 7. 확장 방법

| 하고 싶은 것 | 할 일 | 화면 코드 변경 |
|---|---|---|
| 새 Agent 연결 | Agent 가 `/v1/*` 계약 구현(`contract/check_agent.py` 로 확인) → 설정 파일 `agents` 에 `{id, name, url, start?}` 한 줄 (`init.ps1` 이 써 줌) | 없음 |
| Agent 의 단계 바꾸기 | manifest `steps` 또는 분석별 `plan` 변경 | 없음 |
| A2A 위임 결과 표시 | Agent 가 하위 단계·근거에 `agent`·`parent` 를 실어 보냄, 리포트에 `contributors` | 없음 |
| 새 단계 종류 아이콘 | `StepKind` 에 값 추가 → 각 모션 테마에서 아이콘 추가 (모르는 값은 generic 으로 그려지므로 급하지 않음) | 테마만 |
| 새 근거 종류 | `Evidence` 유니온 + `EvidenceCard` 렌더러 추가 | 있음 (드묾) |
| 새 모션 테마 | `motion/themes/<id>/` 폴더 추가 (스킬 사용) | 없음 |
| 앱 이름·저장 키·기본 모션 | 설정 파일 `app`·`motion` | 없음 |

## 8. 검증

| 대상 | 방법 |
|---|---|
| 웹 | `npm run build` (타입 검사 + 빌드 + 라이선스 점검). mock 모드: `web/src/examples` 가 있으면 **단계 구성이 다른 예시 Agent 2개**(알람 분석 7단계 / 테스트 실패 분석 5단계 + A2A 위임 + 추가 정보 요청), 없으면 기본 예시 Agent 1개 |
| 중계 서버 | Node: `start.ps1 -FakeAgent` + `contract/check_agent.py` · Spring: `mvnw test` — 가짜 Agent 2개 + 꺼진 Agent 1개: manifest 병합, Agent 별 라우팅, 404/503, 입력 검증, SSE 도착 간격, 오류 전달 |
| 통합 | `start.cmd -FakeAgent` (Node) / `start.cmd -FakeAgent -Backend spring` — 가짜 Agent 2개 + 중계 서버 + 웹 |
| Agent 계약 | `python contract/check_agent.py <주소>` — 실제로 호출해 빠진 필드·잘못된 값만 출력 |
| 모션 | `/motion-lab` (모든 테마 × 상태 × 3·5·7 단계) |

## 9. 알려진 한계와 다음 일

- **인증·권한 없음.** 사내 SSO 연동 시 BFF 에 넣는다 (Agent 별 접근 권한도 BFF 등록부에서).
- **이력은 Agent 별로 따로 있다.** 여러 Agent 를 가로지르는 통합 검색·이력은 없다 (필요하면 별도 서비스).
- **분석 취소 API 없음.** 화면의 "중지"는 구독만 끊는다. Agent 에 `POST /v1/analyze/{id}/cancel` 을 추가하면 A2A 하위 작업까지 취소할 수 있다.
- **하위 단계는 한 단계 깊이만 들여쓴다.** A2A 가 여러 겹이면 손자 단계도 같은 들여쓰기로 보인다.
- **Agent 가 아주 많아지면** 사이드바 목록이 길어진다 → 그룹·검색 필요 (manifest 에 `group` 추가 고려).
- `input_required` 응답은 같은 대화에 새 분석으로 보낸다. Agent 가 이전 분석을 이어 가려면 `thread_id` 로 문맥을 찾아야 한다 (Agent 책임).
