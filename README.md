# Agent UI

여러 Agent 가 함께 쓰는 채팅 화면 템플릿 — 단계별 진행·근거·리포트·A2A 위임 표시, 모션 테마.
새 프로젝트에 입히는 방법은 [CLAUDE.md](CLAUDE.md), Agent 쪽 계약은 [contract/CONTRACT.md](contract/CONTRACT.md) (한 장).

## 처음 한 번

```powershell
.\init.ps1 -Title '주문 분석' -AgentId order -AgentName '주문 분석 Agent' -AgentCommand 'python -u service.py --port 8100' -AgentCwd ..\order-agent
```

설정 파일(`template.config.json`)을 쓰고 이 저장소의 시연 예시를 지운다. 이 저장소를 서브모듈로 쓰면 `-Out ..\agent-ui.config.json` (상위 폴더 설정이 우선).

## 실행 / 종료

```powershell
.\start.cmd                 # 설정의 Agent + UI 중계 서버(8080) + 웹 UI(5173)
.\start.cmd -FakeAgent      # 개발용 가짜 Agent 2개로 (API 비용 없음)
.\start.cmd -Mode mock      # 웹 UI 만 (예시 재생, 실제 분석 아님)
.\start.cmd -Backend spring # 중계 서버를 Spring Boot 로 (JDK 21 필요, 기본은 Node)
.\stop.cmd                  # 모두 종료
```

| 옵션 | 설명 |
|---|---|
| `-AgentUrl <주소>` | Agent 를 띄우지 않고 첫 번째 Agent 를 이 주소로 연결 |
| `-NoStartAgents` | Agent 를 띄우지 않고 설정의 주소로만 연결 |
| `-Config <파일>` | 설정 파일 지정 (기본: `AGENT_UI_CONFIG` → `..\agent-ui.config.json` → `template.config.json`) |
| `-WebPort` / `-ApiPort` | 포트 (기본: 설정의 `ports`) |
| `-NoBrowser` | 브라우저를 열지 않음 |

- 필요 환경: Node.js 20+, Python 3 (Agent·가짜 Agent). `-Backend spring` 일 때만 JDK 21
- 로그: `.run\logs\` · 실행 기록 `.run\pids.json` · 이번 실행 설정 `.run\config.json`
- 모션 미리보기: http://localhost:5173/motion-lab
- Agent 계약 확인: `python contract\check_agent.py http://127.0.0.1:8100`

## 폴더

| 폴더 | 내용 |
|---|---|
| `template.config.json` | 설정 파일 (앱 이름, Agent 목록, 기본 모션, 포트, 중계 서버 종류) |
| `web/` | 웹 화면 (Vue 3) — [web/README.md](web/README.md) |
| `server/relay.mjs` | UI 중계 서버 (Node, 의존성 없음) |
| `api/` | 같은 역할의 Spring Boot 중계 서버 (선택) — [api/README.md](api/README.md) |
| `contract/` | Agent 계약 한 장, 최소 Agent 예제, 계약 검사기 |
| `dev/fake_agent.py` | 개발용 가짜 Agent (A2A 위임·추가 정보 요청 시연) |
| `docs/DESIGN.md` | 설계 기록 (사람용) |
