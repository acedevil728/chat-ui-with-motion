# Agent UI 백엔드 (Spring Boot 4.1, Java 21)

> **선택 사항.** 기본 중계 서버는 `server/relay.mjs`(Node, 같은 `/api` 계약)이다. 이 Spring 서버는 설정 파일의 `backend: "spring"` 또는 `start.ps1 -Backend spring` 일 때만 쓰며, Agent 목록은 `start.ps1` 이 설정 파일에서 `SPRING_APPLICATION_JSON` 으로 넘긴다.

웹 UI 와 **여러 Agent 서비스** 사이의 **얇은 중계 계층(BFF)**. 실제 기능(분석, LLM 호출, Tool, Recipe ID 마스킹·복원, 분석 이력·피드백 저장)은 모두 Agent 서비스에 있다.

```
브라우저 ──/api/agents/{id}/*──▶ UI 백엔드 (8080) ──/v1/*──▶ 설정에서 id 로 찾은 Agent 서비스
```

## 하는 일 / 하지 않는 일

| 한다 | 하지 않는다 |
|---|---|
| Agent 등록부: 설정 `agents.list[]` 의 Agent 목록 + 각 manifest(30초 캐시) + 상태 | 분석·판단·LLM 호출 |
| `/api/agents/{id}/x` → 그 Agent 의 `/v1/x` 1:1 중계 (응답 본문·상태 코드 그대로) | A2A 호출 (Agent 끼리 직접) |
| 입력 형식 검증: 알람 입력 필수·최대 길이, ID 형식(`[A-Za-z0-9_-]{1,64}`), 피드백 rating | DB·Splunk 접근 |
| `X-Request-Id` 부여 → 로그·응답 헤더·Agent 호출에 전달 | API 키 보관 |
| SSE 무버퍼 중계 (가상 스레드에서 서블릿 응답에 직접 쓰기) | 이력·피드백 저장 |
| Agent 연결 실패 → `503 {"error":"AGENT_UNAVAILABLE"}` | Recipe ID 마스킹·복원 |
| (선택) 빌드된 화면(`web/dist`) 정적 제공 + 화면 라우트 fallback | 인증 (추후 사내 SSO 연동 시 여기에 추가) |

Agent 서비스 계약: [agent/API.md](../../agent/API.md)

## API

| 메서드·경로 | 중계 대상 |
|---|---|
| `GET /api/agents` | 각 Agent `GET /v1/manifest` + `id`·`status` (동시 조회) |
| `POST /api/agents/{id}/analyze` | `POST /v1/analyze` |
| `GET /api/agents/{id}/analyze/{aid}/stream` | `GET /v1/analyze/{aid}/stream` (SSE) |
| `GET /api/agents/{id}/history` | `GET /v1/history` |
| `GET /api/agents/{id}/thread/{tid}` | `GET /v1/thread/{tid}` |
| `GET /api/agents/{id}/report/{aid}` | `GET /v1/report/{aid}` |
| `POST /api/agents/{id}/feedback` | `POST /v1/feedback` |
| `GET /api/agents/{id}/examples` | `GET /v1/examples` |
| `GET /api/health` | 이 서버 상태 + Agent 별 상태 (`{"status":"UP","agents":{"example":"UP",...}}`) |

등록되지 않은 `id` 는 `404 AGENT_NOT_FOUND`, 연결 실패는 `503 AGENT_UNAVAILABLE`.

### Agent 등록

`application.yml` 의 `agents.list` 에 한 줄씩 추가한다 (코드 변경 없음):

```yaml
agents:
  list:
    - id: example
      name: Photo 알람 분석 Agent        # manifest 를 못 받을 때 표시 이름
      base-url: http://127.0.0.1:8100
    - id: test-triage
      name: 테스트 실패 분석 Agent
      base-url: http://127.0.0.1:8101
```

명령줄로도 넣을 수 있다: `--agents.list[1].id=test-triage --agents.list[1].base-url=http://127.0.0.1:8101`

## 실행

JDK 21 필요. 빌드 도구는 Maven Wrapper(`mvnw`)가 받아 온다.

```powershell
cd agent-ui\api
.\mvnw.cmd spring-boot:run
```

설정 (환경 변수 또는 `application.yml`):

| 설정 | 환경 변수 | 기본값 |
|---|---|---|
| `server.port` | `PORT` | 8080 |
| `agents.list[0].base-url` | `AGENT_BASE_URL` | http://127.0.0.1:8100 (`AGENT_ID`, `AGENT_NAME` 도 있음) |
| `agents.connect-timeout` / `agents.read-timeout` | — | 3s / 30s (SSE 스트림에는 응답 타임아웃 없음) |
| `agents.manifest-ttl` | — | 30s |
| `agents.max-input-chars` | — | 65536 |
| `ui.static-dir` | `UI_STATIC_DIR` | (없음) — 예: `../web/dist` 를 주면 화면까지 제공 |
| `ui.cors-origins` | `UI_CORS_ORIGINS` | (없음) — 개발 중 다른 출처에서 직접 호출할 때만 |

### 웹 UI 와 함께 (개발)

```powershell
cd agent-ui\web
$env:VITE_API_MODE = 'live'; npm run dev
```

Vite dev 서버가 `/api` 를 이 서버(기본 8080)로 프록시한다.

### 배포 (화면까지 한 서버에서)

```powershell
cd agent-ui\web; npm run build
cd ..\api; .\mvnw.cmd -DskipTests package
$env:UI_STATIC_DIR = '..\web\dist'; java -jar target\agent-ui-api.jar
```

## 테스트

```powershell
.\mvnw.cmd test
```

가짜 Agent 두 개 + 꺼진 Agent 하나를 등록해 manifest 병합, Agent 별 라우팅, 404/503, 입력 검증, SSE 무버퍼링(이벤트 도착 간격), 오류 전달을 확인한다.

## 구현 메모

- Spring Framework 7 에서 `StreamingResponseBody` 로 SSE 를 내보내면 중간 `flush()` 가 반영되지 않아 이벤트가 스트림 끝에 한꺼번에 나간다.
  그래서 SSE 는 요청 스레드에서 `HttpServletResponse` 에 직접 쓴다 (`spring.threads.virtual.enabled=true` 로 연결당 가상 스레드).
- JSON 응답은 해석하지 않고 바이트 그대로 전달한다 (계약의 기준은 Agent 쪽, 이 서버에 DTO 를 중복으로 두지 않음).
