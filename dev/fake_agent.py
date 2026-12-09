"""개발용 가짜 Agent 서비스 — UI 백엔드·웹 UI 의 live 모드 연결 확인용. **실제 Agent 가 아니다.**

agent/API.md 의 /v1 계약을 최소한으로 흉내 낸다. 분석 요청마다 같은 짧은 이벤트 시퀀스를 재생한다.
상태는 메모리에만 둔다 (재시작하면 사라짐). 표준 라이브러리만 사용.

    python dev/fake_agent.py --port 8100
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


def now() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def script(aid: str, alarm_input: str):
    code = (re.search(r"[A-Z]{3}-[FEWI]-\d{4}", alarm_input) or [None])[0] or "UNKNOWN"
    t = now()
    yield "step_start", {"phase": "definition", "ts": t}
    yield "tool_call", {"phase": "definition", "call_id": "c1", "tool": "lookup_alarm", "input": {"alarm_code": code}, "ts": t}
    yield "step_end", {"phase": "definition", "status": "ok", "summary": f"{code} 정의 조회 (가짜 응답)", "elapsed_ms": 700}
    yield "step_start", {"phase": "code", "ts": t}
    yield "tool_call", {"phase": "code", "call_id": "c2", "tool": "read_file", "input": {"path": "sample_system/..."}, "ts": t}
    yield "step_end", {"phase": "code", "status": "ok", "summary": "코드 읽기 (가짜 응답)", "elapsed_ms": 900}
    yield "step_start", {"phase": "db", "ts": t}
    yield "tool_call", {"phase": "db", "call_id": "c3", "tool": "read_query", "input": {"sql": "SELECT ... FROM TB_ALARM_HIST"}, "ts": t}
    yield "evidence", {"evidence": {"id": "E1", "phase": "db", "kind": "query", "source": "db", "title": "가짜 조회 결과",
                                    "summary": "개발용 가짜 Agent 의 고정 응답", "query": "SELECT ALARM_CODE, COUNT(*) FROM TB_ALARM_HIST GROUP BY ALARM_CODE",
                                    "columns": ["ALARM_CODE", "CNT"], "rows": [[code, 3], ["COL-W-1102", 12]]}}
    yield "step_end", {"phase": "db", "status": "warn", "summary": "가짜 이상 징후", "elapsed_ms": 1200}
    for phase in ("splunk", "resource", "cases"):
        yield "step_end", {"phase": phase, "status": "skipped", "summary": "가짜 Agent 는 건너뜀", "elapsed_ms": 0}
    yield "step_start", {"phase": "report", "ts": t}
    yield "step_end", {"phase": "report", "status": "ok", "summary": "리포트 작성", "elapsed_ms": 500}
    for chunk in ("## 결론\n", "이 응답은 **개발용 가짜 Agent** 가 만든 고정 결과입니다. ",
                  "UI 백엔드와 화면 연결을 확인하는 용도입니다 [E1]\n\n", "## 조치\n1. 실제 Agent 서비스를 연결하세요\n"):
        yield "report_delta", {"text": chunk}
    yield "done", {"report": {
        "analysis_id": aid, "alarm": {"code": code, "occur_time": t},
        "definition": {"registered": True, "code_locations": []},
        "root_cause_candidates": [{"rank": 1, "category": "FAKE", "cause": "개발용 가짜 결과", "confidence": "low", "evidence": ["E1"]}],
        "verdict": "pending", "no_action_needed": False, "actions": [], "need_check": ["실제 Agent 연결"], "masking": [],
        "trace": {"provider": "fake", "model": "fake-agent", "tool_calls": 3, "elapsed_sec": 6.0, "input_tokens": 0, "output_tokens": 0},
    }}


class Handler(BaseHTTPRequestHandler):
    server_version = "fake-agent/0.1"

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

    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/v1/health":
            return self._json(200, {"status": "UP", "fake": True})
        if p == "/v1/examples":
            return self._json(200, [])
        if p == "/v1/history":
            items = []
            for tid, aids in THREADS.items():
                last = RECORDS[aids[-1]]
                code = (re.search(r"[A-Z]{3}-[FEWI]-\d{4}", RECORDS[aids[0]]["input"]) or ["분석"])[0]
                items.append({"thread_id": tid, "title": f"{code} (가짜)", "created_at": RECORDS[aids[0]]["created_at"],
                              "last_status": last["status"], "verdict": "pending" if last["status"] == "done" else None,
                              "turns": len(aids)})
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
            rec = RECORDS.get(m.group(1))
            if not rec:
                return self._json(404, {"error": "NOT_FOUND", "message": m.group(1)})
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            replay = rec["status"] != "running"
            events = [(e["type"], {k: v for k, v in e.items() if k != "type"}) for e in rec["events"]] if replay \
                else script(rec["analysis_id"], rec["input"])
            try:
                for name, data in events:
                    if not replay:
                        rec["events"].append({"type": name, **data})
                    self.wfile.write(f"event: {name}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n".encode())
                    self.wfile.flush()
                    if not replay:
                        time.sleep(0.15 if name == "report_delta" else 0.6)
            except (BrokenPipeError, ConnectionResetError):
                pass
            finally:
                if not replay:
                    rec["status"] = "done" if rec["events"] and rec["events"][-1]["type"] == "done" else "stopped"
            return
        self._json(404, {"error": "NOT_FOUND", "message": p})


def main():
    ap = argparse.ArgumentParser(description="개발용 가짜 Agent 서비스")
    ap.add_argument("--port", type=int, default=8100)
    args = ap.parse_args()
    print(f"fake agent on http://127.0.0.1:{args.port} (개발용, 실제 Agent 아님)", flush=True)
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()


if __name__ == "__main__":
    main()
