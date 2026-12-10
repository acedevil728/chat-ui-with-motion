"""개발용 가짜 Agent 서비스 — UI 백엔드·웹 UI 의 live 모드 연결 확인용. **실제 Agent 가 아니다.**

agent/API.md 의 /v1 계약(manifest, plan, step, A2A 표시, input_required, 표시용 리포트)을 최소한으로 흉내 낸다.
프로필마다 step 구성이 다르다:
  alarm : 알람 분석 흉내 (7단계)
  test  : 테스트 실패 분석 흉내 (5단계, 로그 분석을 다른 Agent 에 위임하는 A2A 하위 step 포함,
          입력에 테스트 이름이 없으면 input_required 로 되물음)
상태는 메모리에만 둔다 (재시작하면 사라짐). 표준 라이브러리만 사용.

    python dev/fake_agent.py --port 8100 --profile alarm
    python dev/fake_agent.py --port 8101 --profile test
"""
from __future__ import annotations

import argparse
import json
import re
import time
import uuid
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

THREADS: dict[str, list[str]] = {}
RECORDS: dict[str, dict] = {}
LOG_AGENT = {"id": "log-analyzer", "name": "로그 분석 Agent (가짜)"}

PROFILES = {
    "alarm": {
        "name": "Photo 알람 분석 Agent (가짜)",
        "description": "개발용 가짜 Agent — 알람 분석 Agent 의 단계 구성만 흉내 냅니다.",
        "version": "fake-0.2",
        "steps": [
            {"key": "definition", "title": "알람 정의 조회", "short": "정의", "kind": "lookup"},
            {"key": "code", "title": "코드·문서 읽기", "short": "코드", "kind": "code"},
            {"key": "splunk", "title": "Splunk Lot 추적", "short": "로그", "kind": "log"},
            {"key": "db", "title": "DB 이력 대조", "short": "DB", "kind": "db"},
            {"key": "resource", "title": "리소스·세션 확인", "short": "서버", "kind": "server"},
            {"key": "cases", "title": "유사 사례 검색", "short": "사례", "kind": "search"},
            {"key": "report", "title": "원인 추론·리포트", "short": "리포트", "kind": "report"},
        ],
        "input": {"placeholder": "알람 JSON 또는 로그 라인을 붙여 넣으세요"},
        "notice": "개발용 가짜 Agent 입니다.",
        "feedback": {"correction_label": "실제 원인"},
    },
    "test": {
        "name": "테스트 실패 분석 Agent (가짜)",
        "description": "개발용 가짜 Agent — 단계 구성이 다른 Agent 와 A2A 위임 표시를 확인하는 용도입니다.",
        "version": "fake-0.2",
        "steps": [
            {"key": "ci_log", "title": "CI 로그 수집", "short": "로그", "kind": "log"},
            {"key": "rerun", "title": "실패 테스트 재실행", "short": "재실행", "kind": "test"},
            {"key": "diff", "title": "변경 코드 확인", "short": "코드", "kind": "code"},
            {"key": "delegate_log", "title": "로그 분석 위임", "short": "위임", "kind": "delegate"},
            {"key": "report", "title": "분류·리포트", "short": "리포트", "kind": "report"},
        ],
        "input": {"placeholder": "실패한 테스트 이름이나 CI 로그 일부를 붙여 넣으세요"},
        "notice": "개발용 가짜 Agent 입니다.",
        "feedback": {"correction_label": "실제 분류"},
        "delegates": [LOG_AGENT],
    },
}


def now() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def report(headline: str, badge: tuple[str, str], subject: str, contributors=None) -> dict:
    return {
        "summary": {"badge": {"label": badge[0], "tone": badge[1]}, "headline": headline, "subject": subject,
                    "tag": "FAKE", "confidence": "low", "evidence": ["E1"]},
        "sections": [{"title": "추가 확인 사항", "items": ["실제 Agent 서비스를 연결하세요"]}],
        "notices": [{"tone": "info", "text": "개발용 가짜 Agent 의 고정 결과입니다."}],
        "contributors": contributors or [],
        "trace": {"model": "fake-agent", "tool_calls": 3, "elapsed_sec": 6.0, "input_tokens": 0, "output_tokens": 0},
    }


def evidence(step: str, agent: dict | None = None) -> dict:
    ev = {"id": "E1", "step": step, "kind": "query", "source": "fake", "language": "text", "title": "가짜 조회 결과",
          "summary": "개발용 가짜 Agent 의 고정 응답", "query": "fake query", "columns": ["항목", "값"], "rows": [["a", 1], ["b", 2]]}
    if agent:
        ev["agent"] = agent
    return ev


def script_alarm(aid: str, text: str):
    code = (re.search(r"[A-Z]{3}-[FEWI]-\d{4}", text) or [None])[0] or "UNKNOWN"
    t = now()
    yield "step_start", {"step": "definition", "ts": t}
    yield "tool_call", {"step": "definition", "call_id": "c1", "tool": "lookup_alarm", "input": {"alarm_code": code}, "ts": t}
    yield "step_end", {"step": "definition", "status": "ok", "summary": f"{code} 정의 조회 (가짜)", "elapsed_ms": 700}
    yield "step_start", {"step": "db", "ts": t}
    yield "tool_call", {"step": "db", "call_id": "c2", "tool": "read_query", "input": {"sql": "SELECT ..."}, "ts": t}
    yield "evidence", {"evidence": evidence("db")}
    yield "step_end", {"step": "db", "status": "warn", "summary": "가짜 이상 징후", "elapsed_ms": 1200}
    for k in ("code", "splunk", "resource", "cases"):
        yield "step_end", {"step": k, "status": "skipped", "summary": "가짜 Agent 는 건너뜀", "elapsed_ms": 0}
    yield "step_start", {"step": "report", "ts": t}
    yield "step_end", {"step": "report", "status": "ok", "summary": "리포트 작성", "elapsed_ms": 500}
    for chunk in ("## 결론\n", "**개발용 가짜 Agent** 의 고정 결과입니다 [E1]\n"):
        yield "report_delta", {"text": chunk}
    yield "done", {"report": report("개발용 가짜 결과", ("판단 보류", "warn"), code)}


def script_test(aid: str, text: str):
    t = now()
    yield "step_start", {"step": "ci_log", "ts": t}
    if not re.search(r"::|Test\b|test_", text):
        yield "step_end", {"step": "ci_log", "status": "warn", "summary": "입력에서 실패 테스트를 찾지 못함", "elapsed_ms": 500}
        yield "input_required", {"question": "어떤 테스트가 실패했나요? 테스트 이름이나 CI job 번호를 알려 주세요."}
        return
    yield "step_end", {"step": "ci_log", "status": "ok", "summary": "실패 로그 수집 (가짜)", "elapsed_ms": 800}
    yield "step_start", {"step": "rerun", "ts": t}
    yield "step_end", {"step": "rerun", "status": "ok", "summary": "재실행 3/3 통과 (가짜)", "elapsed_ms": 2000}
    yield "step_end", {"step": "diff", "status": "skipped", "summary": "가짜 Agent 는 건너뜀", "elapsed_ms": 0}
    yield "step_start", {"step": "delegate_log", "ts": t}
    yield "tool_call", {"step": "delegate_log", "call_id": "c1", "tool": "a2a_send_task", "input": {"agent": LOG_AGENT["id"]}, "ts": t}
    # 위임받은 Agent 의 하위 step (A2A)
    yield "step_start", {"step": "log_pattern", "title": "실패 패턴 검색", "kind": "log", "short": "패턴",
                         "agent": LOG_AGENT, "parent": "delegate_log", "ts": t}
    yield "tool_call", {"step": "log_pattern", "call_id": "c2", "tool": "log_search", "input": {"days": 30}, "ts": t, "agent": LOG_AGENT}
    yield "evidence", {"evidence": evidence("log_pattern", LOG_AGENT)}
    yield "step_end", {"step": "log_pattern", "status": "ok", "summary": "부하 높은 시간대 반복 (가짜)", "elapsed_ms": 1500}
    yield "step_end", {"step": "delegate_log", "status": "ok", "summary": "로그 분석 Agent 결과 수신", "elapsed_ms": 2200}
    yield "step_start", {"step": "report", "ts": t}
    yield "step_end", {"step": "report", "status": "ok", "summary": "분류", "elapsed_ms": 400}
    for chunk in ("## 결론\n", "**개발용 가짜 Agent** 의 고정 결과입니다. 로그 분석은 위임받은 Agent 가 했습니다 [E1]\n"):
        yield "report_delta", {"text": chunk}
    yield "done", {"report": report("개발용 가짜 결과 (flaky 가정)", ("Flaky", "ok"), "fake-test",
                                    [{"id": "test-triage", "name": PROFILES["test"]["name"], "role": "분류"},
                                     {**LOG_AGENT, "role": "로그 분석 (A2A)"}])}


SCRIPTS = {"alarm": script_alarm, "test": script_test}


def make_handler(profile: str):
    manifest = PROFILES[profile]
    script = SCRIPTS[profile]

    class Handler(BaseHTTPRequestHandler):
        server_version = "fake-agent/0.2"

        def log_message(self, fmt, *args):
            print(f"{self.log_date_time_string()} {self.headers.get('X-Request-Id', '-')} {fmt % args}", flush=True)

        def _json(self, status: int, obj):
            b = json.dumps(obj, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)

        def do_POST(self):
            try:
                body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            except json.JSONDecodeError:
                return self._json(400, {"error": "INVALID_REQUEST", "message": "invalid json"})
            if self.path == "/v1/analyze":
                aid = "an_" + uuid.uuid4().hex[:10]
                tid = body.get("thread_id") or "th_" + uuid.uuid4().hex[:10]
                THREADS.setdefault(tid, []).append(aid)
                RECORDS[aid] = {"analysis_id": aid, "thread_id": tid, "input": body.get("input", ""), "created_at": now(),
                                "status": "running", "events": []}
                return self._json(200, {"analysis_id": aid, "thread_id": tid})
            if self.path == "/v1/feedback":
                rec = RECORDS.get(body.get("analysis_id"))
                if not rec:
                    return self._json(404, {"error": "NOT_FOUND", "message": "analysis not found"})
                rec["feedback"] = body
                return self._json(200, {})
            self._json(404, {"error": "NOT_FOUND", "message": self.path})

        def _delete_thread(self, tid: str) -> int:
            aids = THREADS.get(tid)
            if aids is None:
                return 0
            if any(RECORDS[a]["status"] == "running" for a in aids):
                return -1
            for a in THREADS.pop(tid):
                RECORDS.pop(a, None)
            return len(aids)

        def do_DELETE(self):
            p = self.path.split("?")[0]
            if p == "/v1/history":
                results = [self._delete_thread(t) for t in list(THREADS)]
                return self._json(200, {"deleted_threads": sum(n > 0 for n in results),
                                        "skipped_running": sum(n < 0 for n in results)})
            m = re.fullmatch(r"/v1/thread/([\w-]+)", p)
            if m:
                n = self._delete_thread(m.group(1))
                if n == 0:
                    return self._json(404, {"error": "NOT_FOUND", "message": m.group(1)})
                if n < 0:
                    return self._json(409, {"error": "CONFLICT", "message": "분석이 진행 중인 대화는 지울 수 없습니다"})
                return self._json(200, {"deleted": n})
            self._json(404, {"error": "NOT_FOUND", "message": p})

        def do_GET(self):
            p = self.path.split("?")[0]
            if p == "/v1/health":
                return self._json(200, {"status": "UP", "fake": True})
            if p == "/v1/manifest":
                return self._json(200, manifest)
            if p == "/v1/examples":
                return self._json(200, [])
            if p == "/v1/history":
                items = []
                for tid, aids in THREADS.items():
                    last = RECORDS[aids[-1]]
                    done = next((e for e in last["events"] if e["type"] == "done"), None)
                    items.append({"thread_id": tid, "title": RECORDS[aids[0]]["input"][:30] or "대화",
                                  "created_at": RECORDS[aids[0]]["created_at"], "last_status": last["status"],
                                  "badge": done["report"]["summary"]["badge"] if done else None, "turns": len(aids)})
                return self._json(200, sorted(items, key=lambda x: x["created_at"], reverse=True))
            m = re.fullmatch(r"/v1/thread/([\w-]+)", p)
            if m:
                return self._json(200, [RECORDS[a] for a in THREADS.get(m.group(1), [])])
            m = re.fullmatch(r"/v1/report/([\w-]+)", p)
            if m:
                rec = RECORDS.get(m.group(1))
                return self._json(200, rec) if rec else self._json(404, {"error": "NOT_FOUND", "message": m.group(1)})
            m = re.fullmatch(r"/v1/analyze/([\w-]+)/stream", p)
            if m:
                return self._stream(m.group(1))
            self._json(404, {"error": "NOT_FOUND", "message": p})

        def _stream(self, aid: str):
            rec = RECORDS.get(aid)
            if not rec:
                return self._json(404, {"error": "NOT_FOUND", "message": aid})
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            replay = rec["status"] != "running"
            if replay:
                events = [(e["type"], {k: v for k, v in e.items() if k != "type"}) for e in rec["events"]]
            else:
                events = [("plan", {"steps": manifest["steps"]}), *script(aid, rec["input"])]
            try:
                for name, data in events:
                    if not replay:
                        rec["events"].append({"type": name, **data})
                    self.wfile.write(f"event: {name}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n".encode())
                    self.wfile.flush()
                    if not replay:
                        time.sleep(0.15 if name in ("report_delta", "plan") else 0.6)
            except (BrokenPipeError, ConnectionResetError):
                pass
            finally:
                if not replay:
                    last = rec["events"][-1]["type"] if rec["events"] else ""
                    rec["status"] = {"done": "done", "input_required": "input_required", "error": "error"}.get(last, "stopped")

    return Handler


def main():
    ap = argparse.ArgumentParser(description="개발용 가짜 Agent 서비스")
    ap.add_argument("--port", type=int, default=8100)
    ap.add_argument("--profile", choices=sorted(PROFILES), default="alarm")
    args = ap.parse_args()
    print(f"fake agent '{args.profile}' on http://127.0.0.1:{args.port} (개발용, 실제 Agent 아님)", flush=True)
    ThreadingHTTPServer(("127.0.0.1", args.port), make_handler(args.profile)).serve_forever()


if __name__ == "__main__":
    main()
