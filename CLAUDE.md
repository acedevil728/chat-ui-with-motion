# Agent UI 템플릿 — AI 작업 안내

여러 Agent 공용 채팅 화면(Vue) + 중계 서버. **새 프로젝트에 입힐 때는 코드를 읽거나 고치지 않는다.** 설정 파일 하나와 Agent 쪽 계약만 다룬다.

## 템플릿 적용 (이 순서로, 이 파일들만)

1. `.\init.ps1 -Title '<앱 이름>' -AgentId <id> -AgentName '<이름>' -AgentUrl http://127.0.0.1:8100 [-AgentCommand '<Agent 실행 명령>' -AgentCwd <폴더>] [-Theme dev|photo|coffee]`
   → `template.config.json` 을 쓰고 시연용 예시(`web/src/examples`)를 지운다. 이 저장소를 서브모듈로 쓰면 `-Out ..\agent-ui.config.json`.
   Agent 가 여럿이면 만든 설정 파일의 `agents` 배열에 항목을 더한다 (`id`, `name`, `url`, `start: {cwd, command[]}`).
2. Agent 쪽: [contract/CONTRACT.md](contract/CONTRACT.md) (한 장) 대로 `/v1` 을 구현한다. 처음부터 만들면 [contract/example_agent.py](contract/example_agent.py) 를 복사해 `MANIFEST`·`analyze()` 만 바꾼다.
3. 확인: `python contract\check_agent.py <Agent 주소>` — ✗ 줄만 고친다 (비용 아끼려면 `--no-analyze`).
4. 실행: `.\start.ps1` (Agent + 중계 서버 + 웹), `.\start.ps1 -Mode mock` (화면만), `.\stop.ps1`.

## 설정 파일 (`template.config.json`, 상위 폴더에 `agent-ui.config.json` 이 있으면 그쪽이 우선)

`app.title·subtitle·storagePrefix` · `motion.defaultTheme` · `backend: node|spring` · `ports.web·api` · `agents[]` · `fakeAgents[]`(개발용 가짜 Agent, `-FakeAgent`).
웹 화면은 빌드 때 이 값을 받는다(`web/src/config.ts`). 중계 서버(`server/relay.mjs`)·`start.ps1`·`stop.ps1` 도 같은 파일을 읽는다.

## 읽지 않는 곳

- `web/node_modules`, `web/dist`, `api/target`, `.run` — 생성물
- `web/src/examples` — 이 저장소 시연용 mock 데이터 (init 이 지움)
- `web/src/motion/themes/*` — 모션 테마 (새 테마를 만들 때만, 스킬 `motion-theme` 사용)
- `api/` — Spring 중계 서버. 기본은 `server/relay.mjs`(Node, 같은 계약)라 Java 가 필요 없다 (`backend: spring` 일 때만)
- `docs/DESIGN.md` — 사람용 설계 기록. 화면 동작을 바꿀 때만

## 화면 코드를 고칠 때만

- 화면 틀·넣을 곳: [web/README.md](web/README.md) 의 "화면 틀" — 칸 구성은 `AppShell.vue` 한 곳, 모션은 `'@/motion'` 공개 API 로만
- 계약 타입: `web/src/types/agent.ts` (CONTRACT.md 와 같이 고침) · 화면 상태: `web/src/stores/reduce.ts`
- 검증: `cd web; npm run build` (타입 검사 + 모듈 경계 + 빌드 + 라이선스 점검). 중계 서버를 바꾸면 `python contract\check_agent.py` 와 `start.ps1 -FakeAgent` 로 확인
