"""Agent 서비스가 Agent UI 의 /v1 계약(CONTRACT.md)을 지키는지 실제로 호출해서 확인한다. 표준 라이브러리만 사용.

    python contract/check_agent.py http://127.0.0.1:8100                 # 분석 1건까지 (실제 Agent 면 비용이 들 수 있음)
    python contract/check_agent.py http://127.0.0.1:8100 --no-analyze    # 조회만
    python contract/check_agent.py http://127.0.0.1:8100 --input "ERROR ..."

틀린 것만 고치면 되도록, 항목마다 ✓ / ✗ 와 짧은 이유를 출력한다. 하나라도 ✗ 면 종료 코드 1.
"""
import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request

sys.stdout.reconfigure(encoding="utf-8")
ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
KINDS = {"lookup", "code", "log", "db", "server", "search", "test", "llm", "delegate", "report", "generic"}
TONES = {"fault", "warn", "ok", "info", "neutral"}
EVIDENCE = {"code", "query", "series", "case", "log"}
STEP_END = {"ok", "warn", "fail", "skipped"}
STATUSES = {"running", "done", "error", "stopped", "input_required"}
REQUIRED = {  # 이벤트별 필수 필드
    "plan": ["steps"], "step_start": ["step", "ts"], "tool_call": ["step", "call_id", "tool", "input", "ts"],
    "evidence": ["evidence"], "step_end": ["step", "status", "summary", "elapsed_ms"], "report_delta": ["text"],
    "input_required": ["question"], "done": ["report"], "error": ["message"],
}
fails = 0


def check(ok: bool, name: str, why: str = "") -> bool:
    global fails
    fails += not ok
    print(f"{'✓' if ok else '✗'} {name}" + ("" if ok or not why else f" — {why}"))
    return ok


def call(base: str, method: str, path: str, body=None, timeout=15):
    req = urllib.request.Request(base + "/v1" + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json", "X-Request-Id": "check-agent"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            return r.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, raw.decode(errors="replace")


def check_steps(steps, where: str):
    ok = isinstance(steps, list) and all(isinstance(s, dict) and s.get("key") and s.get("title") for s in steps)
    check(ok, f"{where}: steps 는 {{key, title}} 목록", f"지금: {str(steps)[:80]}")
    bad = [s.get("kind") for s in steps or [] if isinstance(s, dict) and s.get("kind") and s["kind"] not in KINDS]
    check(not bad, f"{where}: kind 값", f"모르는 kind {bad} (허용: {sorted(KINDS)})")


def check_report(rep):
    if not check(isinstance(rep, dict), "done.report 는 객체"):
        return
    s = rep.get("summary") or {}
    badge = s.get("badge")
    check(badge is None or (isinstance(badge, dict) and badge.get("label") and badge.get("tone") in TONES),
          "report.summary.badge = {label, tone}", f"지금: {badge} (tone: {sorted(TONES)})")
    check(s.get("confidence") in (None, "high", "medium", "low"), "report.summary.confidence", f"지금: {s.get('confidence')}")
    check(s.get("evidence") is None or isinstance(s["evidence"], list), "report.summary.evidence 는 근거 ID 목록")
    for sec in rep.get("sections") or []:
        if not check(isinstance(sec, dict) and isinstance(sec.get("items"), list), "report.sections = [{title, items[]}]", str(sec)[:80]):
            break


def read_stream(base: str, aid: str, timeout: int):
    """SSE 를 끝 이벤트까지 읽어 (이벤트, 데이터) 목록으로"""
    events, name = [], None
    req = urllib.request.Request(f"{base}/v1/analyze/{aid}/stream", headers={"Accept": "text/event-stream"})
    deadline = time.time() + timeout
    with urllib.request.urlopen(req, timeout=timeout) as r:
        check("text/event-stream" in (r.headers.get("Content-Type") or ""), "stream Content-Type: text/event-stream",
              r.headers.get("Content-Type") or "")
        for raw in r:
            line = raw.decode("utf-8").rstrip("\r\n")
            if line.startswith("event:"):
                name = line[6:].strip()
            elif line.startswith("data:"):
                try:
                    events.append((name, json.loads(line[5:].strip())))
                except ValueError:
                    check(False, f"이벤트 {name} data 는 JSON 한 줄", line[:80])
                if name in ("done", "error", "input_required") or time.time() > deadline:
                    break
    return events


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url")
    ap.add_argument("--no-analyze", action="store_true", help="분석은 하지 않고 조회만 확인")
    ap.add_argument("--input", default="ERROR job=sync-42 timeout after 30s (계약 확인용 입력)")
    ap.add_argument("--timeout", type=int, default=300, help="분석 완료까지 기다릴 초")
    a = ap.parse_args()
    base = a.url.rstrip("/")

    try:
        st, body = call(base, "GET", "/health", timeout=5)
    except OSError as e:
        check(False, f"연결 {base}", str(e))
        sys.exit(1)
    check(st == 200 and isinstance(body, dict) and body.get("status") == "UP", "GET /v1/health → {status: UP}", f"{st} {body}")

    st, m = call(base, "GET", "/manifest")
    if check(st == 200 and isinstance(m, dict), "GET /v1/manifest → 객체", f"{st}"):
        check(bool(m.get("name")), "manifest.name 있음")
        check_steps(m.get("steps") or [], "manifest")
        fb = m.get("feedback")
        check(fb is None or isinstance(fb, dict), "manifest.feedback = {correction_label}", str(fb))

    st, ex = call(base, "GET", "/examples")
    check(st == 200 and isinstance(ex, list) and all(isinstance(e, dict) and e.get("id") and e.get("label") and e.get("input") for e in ex),
          "GET /v1/examples → [{id, label, input}] (없으면 [])", f"{st} {str(ex)[:80]}")
    st, h = call(base, "GET", "/history")
    check(st == 200 and isinstance(h, list), "GET /v1/history → 목록", f"{st}")
    st, e = call(base, "GET", "/report/no-such-analysis")
    check(st == 404 and isinstance(e, dict) and "error" in e and "message" in e, "없는 분석 → 404 {error, message}", f"{st} {e}")

    if a.no_analyze:
        return finish()

    st, r = call(base, "POST", "/analyze", {"input": a.input})
    if not check(st == 200 and isinstance(r, dict) and ID.match(str(r.get("analysis_id"))) and ID.match(str(r.get("thread_id"))),
                 "POST /v1/analyze → {analysis_id, thread_id} ([A-Za-z0-9_-]{1,64})", f"{st} {r}"):
        return finish()
    aid, tid = r["analysis_id"], r["thread_id"]

    events = read_stream(base, aid, a.timeout)
    names = [n for n, _ in events]
    check(bool(events) and names[-1] in ("done", "error", "input_required"), "스트림이 done · error · input_required 로 끝남", f"마지막: {names[-1:]}")
    unknown = sorted({n for n in names if n not in REQUIRED})
    check(not unknown, "이벤트 이름", f"모르는 이벤트 {unknown}")
    missing = sorted({f"{n}.{k}" for n, d in events if n in REQUIRED for k in REQUIRED[n] if k not in d})
    check(not missing, "이벤트 필수 필드", f"빠짐: {missing[:6]}")
    started = set()
    for n, d in events:
        if n == "plan":
            check_steps(d.get("steps"), "plan")
        elif n == "step_start":
            started.add(d.get("step"))
            if d.get("kind"):
                check(d["kind"] in KINDS, f"step_start.kind ({d.get('step')})", d["kind"])
        elif n == "step_end":
            if d.get("status") != "skipped":   # 건너뛴 단계는 시작 없이 끝만 보내도 된다
                check(d.get("step") in started, f"step_end 전에 step_start ({d.get('step')})")
            check(d.get("status") in STEP_END, f"step_end.status ({d.get('step')})", f"{d.get('status')} (허용: {sorted(STEP_END)})")
        elif n == "evidence":
            ev = d.get("evidence") or {}
            check(ev.get("kind") in EVIDENCE and ev.get("id") and ev.get("step") and ev.get("title"),
                  f"evidence {ev.get('id')} = {{id, step, kind, title}}", f"kind 허용: {sorted(EVIDENCE)}")
        elif n == "done":
            check_report(d.get("report"))
    print(f"  이벤트 {len(events)}개: " + " ".join(f"{k}×{names.count(k)}" for k in dict.fromkeys(names)))

    for _ in range(50):   # 끝 이벤트 뒤 저장 상태가 바뀌기까지 잠깐 걸릴 수 있다
        st, rec = call(base, "GET", f"/report/{aid}")
        if st != 200 or (isinstance(rec, dict) and rec.get("status") != "running"):
            break
        time.sleep(0.1)
    check(st == 200 and isinstance(rec, dict) and rec.get("status") in STATUSES and isinstance(rec.get("events"), list),
          "GET /v1/report/{id} → {status, events[]}", f"{st} {str(rec)[:80]}")
    st, th = call(base, "GET", f"/thread/{tid}")
    check(st == 200 and isinstance(th, list) and any(x.get("analysis_id") == aid for x in th), "GET /v1/thread/{id} → 기록 목록", f"{st}")
    st, h = call(base, "GET", "/history")
    item = next((x for x in h or [] if x.get("thread_id") == tid), None) if st == 200 else None
    check(bool(item) and all(k in item for k in ("title", "created_at", "last_status", "turns")),
          "history 에 이 대화 {thread_id, title, created_at, last_status, turns}", str(item)[:80])
    st, _ = call(base, "POST", "/feedback", {"analysis_id": aid, "rating": "correct"})
    check(st == 200, "POST /v1/feedback → 200", f"{st}")
    st, d = call(base, "DELETE", f"/thread/{tid}")
    check(st == 200 and isinstance(d, dict) and "deleted" in d, "DELETE /v1/thread/{id} → {deleted}", f"{st} {d}")
    st, gone = call(base, "GET", f"/thread/{tid}")
    check(st == 404 or gone == [], "지운 대화 → 404 또는 []", f"{st} {str(gone)[:60]}")
    finish()


def finish():
    print("통과" if not fails else f"실패 {fails}건 — CONTRACT.md 참고")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
