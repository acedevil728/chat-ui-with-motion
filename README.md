# Agent UI

| 폴더 | 내용 | 상태 |
|---|---|---|
| [web/](web/) | 여러 Agent 공용 채팅 UI (Agent 별 단계·A2A 위임 표시, 모션 테마, 근거 패널). 백엔드 없이 예시 재생(mock) 가능 | 완료 |
| [api/](api/) | UI 백엔드 (Spring Boot 4.1, Java 21) — Agent 등록부 + 화면 요청을 해당 Agent 로 중계만 한다 (검증·요청 ID·SSE 중계·오류 변환) | 완료 |
| [docs/DESIGN.md](docs/DESIGN.md) | **설계 문서** — 설계 과정(결정 이력)과 구조·계약·확장 방법 | |
| [dev/fake_agent.py](dev/fake_agent.py) | 개발용 가짜 Agent (프로필 alarm / test, live 모드 연결 확인용, 실제 Agent 아님) | 개발용 |

API 계약은 [web/README.md](web/README.md), 타입은 [web/src/types/agent.ts](web/src/types/agent.ts), Agent 서비스 계약은 [agent/API.md](../agent/API.md).

## 한 번에 실행 / 종료

탐색기에서 `start.cmd` / `stop.cmd` 를 더블클릭하거나, PowerShell 에서:

```powershell
.\start.cmd                          # mock 모드: 웹 UI 만 (예시 시나리오 재생)
.\start.cmd -Mode live -FakeAgent    # live 모드: 가짜 Agent 2개(8100, 8101) + UI 백엔드(8080) + 웹 UI
.\start.cmd -Mode live -AgentUrl http://<agent-host>:8100   # 실제 Agent 서비스에 연결
.\stop.cmd                           # 모두 종료
```

| 옵션 | 기본값 | 설명 |
|---|---|---|
| `-Mode` | `mock` | `mock` 또는 `live` |
| `-FakeAgent` | (끔) | live 모드에서 개발용 가짜 Agent 2개(알람 분석 8100, 테스트 실패 분석 8101)를 띄우고 백엔드에 등록 (Python 필요) |
| `-ApiArgs` | (없음) | 백엔드에 넘길 추가 설정. 예: `'--agents.list[1].id=rag','--agents.list[1].base-url=http://host:8100'` |
| `-AgentUrl` | `http://127.0.0.1:8100` | 첫 번째 Agent(pht-alarm) 주소 |
| `-WebPort` / `-ApiPort` | 5173 / 8080 | 포트 |
| `-NoBrowser` | (끔) | 실행 후 브라우저를 열지 않음 |

- 필요 환경: Node.js 20+ (mock), live 모드는 JDK 21 추가, `-FakeAgent` 는 Python 3 추가
- 첫 실행 때 웹 UI 의존성을 설치하고, 백엔드 소스가 바뀌었으면 자동으로 다시 빌드한다
- 로그: `.run\logs\` (web.log, api.log, api-build.log, fake-alarm.log, fake-test.log) — 실행 중 프로세스 기록은 `.run\pids.json`
- `stop` 은 기록된 프로세스를 자식까지 종료한다. 기록이 없으면 5173/8080/8100/8101 포트에서 이 폴더로 띄운 프로세스만 찾아 종료한다 (다른 프로그램은 건드리지 않음)
- 이미 실행 중이거나 포트가 사용 중이면 시작하지 않고 알려 준다
- 모션 미리보기: http://localhost:5173/motion-lab
