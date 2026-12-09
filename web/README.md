# PHT Alarm Agent — Web UI

Photo 공정 알람 자동 분석 Agent의 웹 화면입니다 (과제정의서 §7.9).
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
| mock (기본) | `VITE_API_MODE=mock` | 백엔드 없이 예시 시나리오 6종(S3, S15, S18, S24, S6, S26)의 SSE 이벤트를 재생합니다. 이력은 브라우저 localStorage에 저장됩니다. **실제 분석 결과가 아닙니다.** |
| live | `VITE_API_MODE=live` | `/api`를 UI 백엔드(`agent-ui/api`, `VITE_API_PROXY`, 기본 http://localhost:8080)로 프록시합니다. |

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

## API 계약 (live 모드)

타입 정의: `src/types/agent.ts`

| API | 내용 |
|---|---|
| `POST /api/analyze` | `{ input, thread_id? }` → `{ analysis_id, thread_id }` |
| `GET /api/analyze/{analysis_id}/stream` | SSE. 이벤트 이름 = `step_start` · `tool_call` · `evidence` · `step_end` · `report_delta` · `done` · `error`, `data` = JSON |
| `GET /api/history` | 대화(thread) 목록 `HistoryItem[]` |
| `GET /api/thread/{thread_id}` | 대화의 분석 기록 `AnalysisRecord[]` (저장된 이벤트를 화면이 재생해서 복원) |
| `GET /api/report/{analysis_id}` | 리포트 1건 (부록 B) |
| `POST /api/feedback` | `{ analysis_id, rating, actual_cause?, comment? }` |
| `GET /api/examples` | 데모용 예시 알람 |

- `step_start` / `tool_call` / `step_end`의 `phase`는 표시 단계 7개 중 하나입니다: `definition`, `code`, `splunk`, `db`, `resource`, `cases`, `report`
- 근거 ID(`E1`…)는 리포트 본문에서 `[E1]`로 인용하면 화면에서 근거 패널 링크가 됩니다.
- `done.report.masking`에 `{ token, value }`를 주면, 화면이 복원된 Recipe ID를 표시하고 "LLM에는 토큰으로 전달됨"을 안내합니다. LLM 트레이스 저장본은 마스킹 상태를 유지해야 합니다.
- 리포트 Markdown의 원시 HTML은 렌더링하지 않고, 결과 HTML은 DOMPurify로 정리합니다.

## 구조

```
src/
  api/            live.ts(EventSource) · mock/(시나리오 재생) · types.ts
  stores/         analysis.ts(Pinia) · reduce.ts(이벤트 → 화면 상태)
  components/
    progress/     StepList · ProgressCard (로더·진행 맵은 선택된 모션 테마에서)
    report/       ReportView(판정 배너 + Markdown) · FeedbackBar
    evidence/     EvidencePanel · EvidenceCard · SeriesChart(ECharts)
    chat/         Composer · UserMessage · AgentMessage · EmptyState
    layout/       HistorySidebar
  motion/         types(슬롯 계약) · registry(자동 등록) · useMotionTheme · themes/{photo,dev}/
  views/          ChatView · MotionLabView(/motion-lab)
  lib/            markdown(markdown-it + DOMPurify) · highlight(highlight.js) · format
```

## 모션 테마

진행 애니메이션은 **모션 테마**로 갈아 끼운다. 사이드바 아래 "모션" 메뉴에서 고르고, 선택은 브라우저에 저장된다.

| 테마 | 로더 | 진행 맵 | 아바타 · 첫 화면 |
|---|---|---|---|
| Photo 공정 (기본) | PR 방울이 중앙에서 퍼지는 Spin coating | Scanner 슬릿이 지나간 shot 에 회로 패턴이 드러남 | 노광된 웨이퍼 |
| 개발자 | 터미널에 코드가 타이핑됨 (프로그램 실행) | Agent 허브 ↔ 코드·로그·DB·서버·사례·리포트 사이 요청·응답 패킷, 단계별 작업 모션 (로그 스크롤, DB 행 스캔, CPU 막대, 테스트 통과) | `>_` 프롬프트, 명령이 타이핑되는 터미널 |

- 구조: `src/motion/types.ts`(슬롯 계약) · `registry.ts`(자동 등록) · `themes/<id>/`(테마별 컴포넌트)
- 슬롯 4개: `Loader`(진행 카드 머리), `ProgressMap`(진행 카드 본문), `Avatar`(채팅 프로필), `Hero`(첫 화면)
- 새 테마 = `src/motion/themes/<id>/index.ts` 폴더 추가. 다른 파일은 고치지 않는다
- 미리보기: `/motion-lab` (모든 테마 × 모든 상태, 개발 모드에서는 사이드바 "모션" 링크)
- Claude 스킬: `agent-ui/.claude/skills/motion-theme/` — 메인 테마와 원하는 모션을 말하면 가능 여부를 먼저 판정한 뒤 테마를 만든다

### Photo 공정 테마 세부

- **Spin coating 로더**: PR 방울이 웨이퍼 중앙에 떨어진 뒤 회전하며 가장자리까지 퍼짐 = 분석 중. 완료되면 균일한 막으로 정지.
- **노광 진행 맵**: Scanner 슬릿이 지나간 shot에 회로 패턴(배선·via·코어 블록)이 드러남 = 단계 진행률. 같은 die(SVG symbol 1개)를 모든 shot에 반복 사용.
- 리포트 본문에는 모션을 쓰지 않습니다. OS에서 "동작 줄이기"를 켜면 정적으로 표시합니다.
