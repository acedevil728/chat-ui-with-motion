# Agent ↔ Agent UI 계약 (한 장)

Agent 는 아래 HTTP API 를 `/v1` 아래에 제공한다. 본문은 JSON(snake_case). 구현 예: [example_agent.py](example_agent.py) (복사해서 `MANIFEST`·`analyze()` 만 바꾸면 됨). 확인: `python contract/check_agent.py <주소>`. 타입 원본: `web/src/types/agent.ts`.

| 메서드·경로 | 요청 | 응답 |
|---|---|---|
| `GET /v1/health` | | `{"status":"UP"}` |
| `GET /v1/manifest` | | manifest (아래) |
| `POST /v1/analyze` | `{"input", "thread_id"?}` | `{"analysis_id","thread_id"}` — ID 는 `[A-Za-z0-9_-]{1,64}` |
| `GET /v1/analyze/{id}/stream` | | SSE (아래). 이미 끝났으면 저장된 이벤트를 재생하고 닫음 |
| `GET /v1/history` | | `[{thread_id, title, created_at, last_status, badge?, turns}]` |
| `GET /v1/thread/{id}` | | `[AnalysisRecord]` = `{analysis_id, thread_id, input, created_at, status, events[], feedback?}` |
| `GET /v1/report/{id}` | | `AnalysisRecord` |
| `DELETE /v1/thread/{id}` | | `{"deleted": n}` · 진행 중 409 · 없음 404 |
| `DELETE /v1/history` | | `{"deleted_threads", "skipped_running"}` |
| `POST /v1/feedback` | `{analysis_id, rating: correct·partial·incorrect, correction?, comment?}` | `{}` |
| `GET /v1/examples` | | `[{id, label, input, tag?, kind?: {label, tone}}]` (없으면 `[]`) |

오류는 `{"error": "CODE", "message": "..."}`. `status` = `running · done · error · stopped · input_required`.

**manifest**: `{name, description?, version?, steps: [StepDef], input?: {placeholder, hint}, notice?, feedback?: {correction_label}, delegates?: [{id, name}]}`
- `StepDef` = `{key, title, hint?, short?(4자 내외), kind?, agent?, parent?}`
- `kind` (아이콘·모션용): `lookup code log db server search test llm delegate report generic`

**SSE** — `event: 이름` + `data: JSON 한 줄`, 15초 넘게 조용하면 `: ping`. `done · error · input_required` 뒤에 닫는다.

| 이벤트 | data |
|---|---|
| `plan` (선택, 처음) | `{steps: [StepDef]}` — 없으면 manifest.steps |
| `step_start` | `{step, ts, title?, kind?, short?, agent?, parent?}` — 계획에 없던 단계는 정의를 같이 |
| `tool_call` | `{step, call_id, tool, input: {}, ts, agent?}` |
| `evidence` | `{evidence: {id, step, kind, title, summary?, agent?, …}}` — kind 별 필드는 아래 |
| `step_end` | `{step, status: ok·warn·fail·skipped, summary, elapsed_ms}` — skipped 는 step_start 없이 보내도 됨 |
| `report_delta` | `{text}` — 본문 Markdown 조각, `[E1]` 로 근거 인용 |
| `input_required` | `{question}` — 사용자는 같은 `thread_id` 로 다시 analyze |
| `done` | `{report: ReportDisplay}` |
| `error` | `{message}` |

근거 kind: `log {lines:[{ts, level, source, text}]}` · `query {source, query, columns[], rows[][], language?}` · `code {file, start_line, lang, code, highlight?}` · `series {series:[{name, points:[[t, v]]}], unit?, threshold?}` · `case {case_id, similarity, occurred, root_cause, action}`

**ReportDisplay** (모두 선택): `summary {badge {label, tone}, headline, subject, tag, confidence high·medium·low, evidence [id], chips [{label, tone}]}` · `sections [{title, items[]}]` · `notices [{tone, text}]` · `masking [{token, value}]` · `contributors [{id, name, role}]` · `trace {model, tool_calls, elapsed_sec, input_tokens, output_tokens}` · `data` (화면이 해석하지 않음)
- `tone` = `fault · warn · ok · info · neutral`

**A2A 위임 표시**: 다른 Agent 가 한 단계·근거에 `agent: {id, name}`, 하위 단계에 `parent: <상위 step key>` 를 싣는다. 화면은 이름 배지·들여쓰기로 보여 주고 진행률은 최상위 단계만 센다.
