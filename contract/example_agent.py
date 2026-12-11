"""최소 Agent 서비스 예제 — Agent UI 의 /v1 계약(contract/CONTRACT.md)을 모두 구현한다. 표준 라이브러리만 사용.

새 Agent 를 붙일 때: 이 파일을 복사하고 MANIFEST 와 analyze() 만 바꾼다. 나머지(저장·SSE·이력·삭제·피드백)는 그대로 쓴다.
확인: python contract/check_agent.py http://127.0.0.1:8100

    python contract/example_agent.py --port 8100
"""
import argparse
import json
import re
import threading
import time
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# ---------------------------------------------------------------- 여기만 바꾼다
MANIFEST = {
    "name": "예시 Agent",
    "description": "계약 예제 — 입력을 받아 3단계를 거쳐 리포트를 냅니다 (실제 분석 아님).",
    "version": "0.1.0",
    "steps": [
        {"key": "read", "title": "입력 해석", "short": "입력", "kind": "lookup"},
        {"key": "search", "title": "자료 검색", "short": "검색", "kind": "search"},
        {"key": "report", "title": "리포트", "short": "리포트", "kind": "report"},
    ],
    "input": {"placeholder": "질문이나 로그를 붙여 넣으세요"},
    "feedback": {"correction_label": "실제 답"},
}
EXAMPLES = [{"id": "E1", "label": "오류 로그", "input": "ERROR job=sync-42 timeout after 30s"}]


def analyze(text: str, emit) -> None:
    """분석 한 건. emit(이벤트 이름, data) 로 진행을 보낸다. 끝은 done / error / input_required 중 하나."""
    if not text.strip():
        emit("input_required", {"question": "무엇을 분석할까요?"})
        return
    for key, summary in (("read", "입력 1줄"), ("search", "관련 로그 1건")):
        emit("step_start", {"step": key, "ts": now()})
        emit("tool_call", {"step": key, "call_id": uuid.uuid4().hex[:8], "tool": f"{key}_tool", "input": {"text": text[:40]}, "ts": now()})
        if key == "search":
            emit("evidence", {"evidence": {"id": "E1", "step": key, "kind": "log", "title": "관련 로그",
                                           "lines": [{"ts": "10:12:03", "level": "ERROR", "source": "worker", "text": text[:80]}]}})
        time.sleep(0.3)
        emit("step_end", {"step": key, "status": "ok", "summary": summary, "elapsed_ms": 300})
    emit("step_start", {"step": "report", "ts": now()})
    for part in ("## 결론\n", "예제 Agent 의 결과입니다 [E1].\n"):
        emit("report_delta", {"text": part})
    emit("step_end", {"step": "report", "status": "ok", "summary": "리포트 작성", "elapsed_ms": 100})
    emit("done", {"report": {"summary": {"badge": {"label": "참고", "tone": "info"}, "headline": "예제 결과",
                                         "confidence": "medium", "evidence": ["E1"]}}})


# ---------------------------------------------------------------- 아래는 그대로 둔다 (저장·SSE·REST)
ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
END = ("done", "error", "input_required")
RECORDS: dict[str, dict] = {}   # analysis_id → 기록 (이벤트 포함)
THREADS: dict[str, dict] = {}   # thread_id → {title, created_at, ids}
LOCK = threading.Lock()


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def start(text: str, thread_id: str | None) -> dict:
    aid, tid = uuid.uuid4().hex[:12], thread_id or uuid.uuid4().hex[:12]
    rec = {"analysis_id": aid, "thread_id": tid, "input": text, "created_at": now(), "status": "running", "events": []}
    with LOCK:
        RECORDS[aid] = rec
        THREADS.setdefault(tid, {"title": text.strip()[:28] or "새 분석", "created_at": rec["created_at"], "ids": []})["ids"].append(aid)

    def emit(event: str, data: dict) -> None:
        with LOCK:
            rec["events"].append({"type": event, **data})
            if event in END:
                rec["status"] = event

    def run() -> None:
        try:
            analyze(text, emit)
        except Exception as e:  # 실패도 화면에 보이게
            emit("error", {"message": f"{type(e).__name__}: {e}"})
        if rec["status"] == "running":
            emit("error", {"message": "Agent 가 끝 이벤트(done)를 보내지 않았습니다"})

    threading.Thread(target=run, daemon=True).start()
    return {"analysis_id": aid, "thread_id": tid}


def history() -> list:
    out = []
    for tid, th in THREADS.items():
        last = RECORDS[th["ids"][-1]]
        done = next((e for e in last["events"] if e["type"] == "done"), None)
        out.append({"thread_id": tid, "title": th["title"], "created_at": th["created_at"], "last_status": last["status"],
                    "badge": ((done or {}).get("report") or {}).get("summary", {}).get("badge"), "turns": len(th["ids"])})
    return sorted(out, key=lambda h: h["created_at"], reverse=True)


def delete_thread(tid: str) -> int:
    th = THREADS[tid]
    if any(RECORDS[i]["status"] == "running" for i in th["ids"]):
        raise Conflict()
    for i in th["ids"]:
        RECORDS.pop(i, None)
    del THREADS[tid]
    return len(th["ids"])


class Conflict(Exception):
    pass


class Handler(BaseHTTPRequestHandler):
    def _json(self, status: int, body) -> None:
        data = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _err(self, status: int, code: str, msg: str) -> None:
        self._json(status, {"error": code, "message": msg})

    def _body(self) -> dict:
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n) or b"{}")

    def _route(self, method: str) -> None:
        p = [x for x in self.path.split("?")[0].split("/") if x][1:] if self.path.startswith("/v1/") else None
        if not p or any(not ID.match(x) for x in p):
            return self._err(404, "NOT_FOUND", "not found")
        key = (method, p[0], len(p))
        if key == ("GET", "health", 1):
            return self._json(200, {"status": "UP"})
        if key == ("GET", "manifest", 1):
            return self._json(200, MANIFEST)
        if key == ("GET", "examples", 1):
            return self._json(200, EXAMPLES)
        if key == ("GET", "history", 1):
            return self._json(200, history())
        if key == ("DELETE", "history", 1):
            deleted = skipped = 0
            for tid in list(THREADS):
                try:
                    delete_thread(tid)
                    deleted += 1
                except Conflict:
                    skipped += 1
            return self._json(200, {"deleted_threads": deleted, "skipped_running": skipped})
        if key == ("POST", "analyze", 1):
            b = self._body()
            if not str(b.get("input") or "").strip():
                return self._err(400, "INVALID_REQUEST", "input is required")
            if b.get("thread_id") and not ID.match(b["thread_id"]):
                return self._err(400, "INVALID_REQUEST", "invalid thread_id")
            return self._json(200, start(b["input"], b.get("thread_id")))
        if key == ("GET", "analyze", 3) and p[2] == "stream":
            return self._stream(p[1])
        if key == ("GET", "report", 2):
            return self._json(200, RECORDS[p[1]]) if p[1] in RECORDS else self._err(404, "NOT_FOUND", "no analysis")
        if key == ("GET", "thread", 2):
            th = THREADS.get(p[1])
            return self._json(200, [RECORDS[i] for i in th["ids"]]) if th else self._err(404, "NOT_FOUND", "no thread")
        if key == ("DELETE", "thread", 2):
            if p[1] not in THREADS:
                return self._err(404, "NOT_FOUND", "no thread")
            try:
                return self._json(200, {"deleted": delete_thread(p[1])})
            except Conflict:
                return self._err(409, "RUNNING", "분석이 진행 중인 대화는 지울 수 없습니다")
        if key == ("POST", "feedback", 1):
            b = self._body()
            if b.get("analysis_id") not in RECORDS or b.get("rating") not in ("correct", "partial", "incorrect"):
                return self._err(400, "INVALID_REQUEST", "analysis_id / rating")
            RECORDS[b["analysis_id"]]["feedback"] = b
            return self._json(200, {})
        return self._err(404, "NOT_FOUND", "not found")

    def _stream(self, aid: str) -> None:
        """쌓인 이벤트를 처음부터 보내고, 끝 이벤트까지 이어서 보낸다. 15초마다 ping"""
        rec = RECORDS.get(aid)
        if not rec:
            return self._err(404, "NOT_FOUND", "no analysis")
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        sent, idle = 0, time.time()
        try:
            while True:
                events = rec["events"][sent:]
                for ev in events:
                    data = {k: v for k, v in ev.items() if k != "type"}
                    self.wfile.write(f"event: {ev['type']}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n".encode())
                    self.wfile.flush()
                    if ev["type"] in END:
                        return
                sent += len(events)
                if events:
                    idle = time.time()
                elif time.time() - idle > 15:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
                    idle = time.time()
                time.sleep(0.1)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self):
        self._route("GET")

    def do_POST(self):
        self._route("POST")

    def do_DELETE(self):
        self._route("DELETE")

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8100)
    port = ap.parse_args().port
    print(f"예시 Agent http://127.0.0.1:{port}/v1/manifest", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
