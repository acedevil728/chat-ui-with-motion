// UI 중계 서버 (Node 20+, 의존성 없음) — Spring 백엔드(agent-ui/api)와 같은 /api 계약을 그대로 제공한다.
// 하는 일: Agent 목록(manifest + 상태), /api/agents/{id}/x → 그 Agent 의 /v1/x 중계, 입력 형식 검증, 요청 ID, SSE 무버퍼 중계, 오류 변환.
// 하지 않는 일: 분석, LLM, 이력 저장 (모두 Agent 쪽). Agent 목록은 설정 파일(template.config.json)의 agents 에서 읽는다.
//
//   node server/relay.mjs                         # 포트 = 설정 ports.api (기본 8080)
//   PORT=9000 UI_STATIC_DIR=web/dist node server/relay.mjs   # 빌드된 화면까지 제공
import http from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { loadConfig } from '../config/load.mjs'

const cfg = loadConfig()
const PORT = Number(process.env.PORT || cfg.ports.api)
const STATIC_DIR = process.env.UI_STATIC_DIR ? resolve(process.env.UI_STATIC_DIR) : ''
const ID = /^[A-Za-z0-9_-]{1,64}$/
const MAX_INPUT = 65536 // 사용자 입력 최대 길이 (Spring 설정 agents.max-input-chars 와 같음)
const MANIFEST_TTL = 30_000
const AGENTS = new Map(cfg.agents.map((a) => [a.id, a]))
const manifestCache = new Map() // id → { node, at }

class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

const json = (res, status, body, rid) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'X-Request-Id': rid })
  res.end(JSON.stringify(body))
}

function agentOf(id) {
  const a = ID.test(id) ? AGENTS.get(id) : undefined
  if (!a) throw new HttpError(404, 'AGENT_NOT_FOUND', `등록되지 않은 Agent: ${id}`)
  return a
}

function checkId(v) {
  if (!ID.test(v ?? '')) throw new HttpError(400, 'BAD_REQUEST', 'invalid id')
  return v
}

/** Agent 의 /v1 호출. 연결 실패·시간 초과는 503 */
async function call(agent, method, path, body, rid, timeoutMs = 30_000, signal) {
  try {
    return await fetch(`${agent.url.replace(/\/$/, '')}/v1${path}`, {
      method,
      headers: { 'X-Request-Id': rid, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body,
      signal: signal ?? AbortSignal.timeout(timeoutMs),
    })
  } catch (e) {
    throw new HttpError(503, 'AGENT_UNAVAILABLE', `Agent 서비스에 연결할 수 없습니다 (${e.cause?.code ?? e.name})`)
  }
}

/** Agent 응답 상태·본문을 그대로 전달 */
async function relay(res, r, rid) {
  const body = Buffer.from(await r.arrayBuffer())
  res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') ?? 'application/json', 'X-Request-Id': rid })
  res.end(body)
}

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const c of req) {
    size += c.length
    if (size > 1_000_000) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', 'request body too large')
    chunks.push(c)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null')
  } catch {
    throw new HttpError(400, 'INVALID_REQUEST', 'request body is not valid JSON')
  }
}

const invalid = (msg) => new HttpError(400, 'INVALID_REQUEST', msg)

function validateAnalyze(b) {
  if (!b || typeof b.input !== 'string' || !b.input.trim()) throw invalid('input: input is required')
  if (b.thread_id != null && !ID.test(b.thread_id)) throw invalid('threadId: invalid thread_id')
  if (b.input.length > MAX_INPUT) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', `input exceeds ${MAX_INPUT} characters`)
  return { input: b.input, ...(b.thread_id ? { thread_id: b.thread_id } : {}) }
}

function validateFeedback(b) {
  if (!b || !ID.test(b.analysis_id ?? '')) throw invalid('analysisId: invalid analysis_id')
  if (!['correct', 'partial', 'incorrect'].includes(b.rating)) throw invalid('rating: rating must be correct|partial|incorrect')
  for (const k of ['correction', 'comment']) {
    if (b[k] != null && (typeof b[k] !== 'string' || b[k].length > 2000)) throw invalid(`${k}: size must be between 0 and 2000`)
  }
  const out = { analysis_id: b.analysis_id, rating: b.rating }
  for (const k of ['correction', 'comment']) if (b[k] != null) out[k] = b[k]
  return out
}

/** 화면용 Agent 정보: manifest 그대로 + id·status (manifest 에 이름이 없으면 설정의 name) */
async function describe(a, rid) {
  const c = manifestCache.get(a.id)
  if (c && Date.now() - c.at < MANIFEST_TTL) return c.node
  let node = {}
  let status = 'DOWN'
  try {
    const r = await call(a, 'GET', '/manifest', undefined, rid, 3_000)
    if (r.status === 200) {
      const body = await r.json()
      if (body && typeof body === 'object' && !Array.isArray(body)) node = body
      status = 'UP'
    }
  } catch {
    /* 연결 실패 → DOWN */
  }
  node = { ...node, status, id: a.id }
  if (!node.name || !String(node.name).trim()) node.name = a.name ?? a.id
  if (status === 'UP') manifestCache.set(a.id, { node, at: Date.now() }) // 실패는 캐시하지 않음 (복구되면 바로 보이게)
  return node
}

const listAgents = (rid) => Promise.all(cfg.agents.map((a) => describe(a, rid)))

/** SSE: Agent 스트림을 버퍼링 없이 그대로 흘려 보낸다. 화면이 끊으면 Agent 쪽 연결도 끊는다 */
async function stream(req, res, agent, analysisId, rid) {
  const ctrl = new AbortController()
  req.on('close', () => ctrl.abort())
  const r = await call(agent, 'GET', `/analyze/${checkId(analysisId)}/stream`, undefined, rid, 0, ctrl.signal)
  if (r.status !== 200) return relay(res, r, rid)
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no', 'X-Request-Id': rid })
  res.flushHeaders()
  try {
    for await (const chunk of r.body) res.write(chunk)
  } catch {
    /* 화면 또는 Agent 가 연결을 끊음 */
  }
  res.end()
}

async function route(req, res, rid) {
  const url = new URL(req.url, 'http://x')
  const p = url.pathname.split('/').filter(Boolean) // ['api', 'agents', id, ...rest]
  const m = req.method
  if (p[0] !== 'api') return serveStatic(req, res, url.pathname, rid)

  if (m === 'GET' && p.length === 2 && p[1] === 'health') {
    const agents = Object.fromEntries((await listAgents(rid)).map((a) => [a.id, a.status]))
    return json(res, 200, { status: 'UP', agents }, rid)
  }
  if (p[1] !== 'agents') throw new HttpError(404, 'NOT_FOUND', 'not found')
  if (m === 'GET' && p.length === 2) return json(res, 200, await listAgents(rid), rid)

  const agent = agentOf(p[2])
  const rest = p.slice(3)
  const key = `${m} ${rest[0] ?? ''}/${rest.length}`
  switch (key) {
    case 'POST analyze/1':
      return relay(res, await call(agent, 'POST', '/analyze', JSON.stringify(validateAnalyze(await readJson(req))), rid), rid)
    case 'GET analyze/3':
      if (rest[2] !== 'stream') break
      return stream(req, res, agent, rest[1], rid)
    case 'GET history/1':
    case 'DELETE history/1':
    case 'GET examples/1':
      return relay(res, await call(agent, m, `/${rest[0]}`, undefined, rid), rid)
    case 'GET thread/2':
    case 'DELETE thread/2':
    case 'GET report/2':
      return relay(res, await call(agent, m, `/${rest[0]}/${checkId(rest[1])}`, undefined, rid), rid)
    case 'POST feedback/1':
      return relay(res, await call(agent, 'POST', '/feedback', JSON.stringify(validateFeedback(await readJson(req))), rid), rid)
  }
  throw new HttpError(404, 'NOT_FOUND', 'not found')
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' }

/** 빌드된 화면(UI_STATIC_DIR)이 있으면 제공한다. 없는 경로는 index.html (화면 라우터) */
function serveStatic(req, res, path, rid) {
  if (!STATIC_DIR || req.method !== 'GET') throw new HttpError(404, 'NOT_FOUND', 'not found')
  let file = resolve(join(STATIC_DIR, decodeURIComponent(path)))
  if (!file.startsWith(STATIC_DIR + sep) || !existsSync(file) || statSync(file).isDirectory()) file = join(STATIC_DIR, 'index.html')
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'X-Request-Id': rid })
  createReadStream(file).pipe(res)
}

http
  .createServer(async (req, res) => {
    const rid = ID.test(req.headers['x-request-id'] ?? '') ? req.headers['x-request-id'] : randomUUID().slice(0, 8)
    const t0 = Date.now()
    try {
      await route(req, res, rid)
    } catch (e) {
      const he = e instanceof HttpError ? e : new HttpError(500, 'INTERNAL_ERROR', '처리 중 오류가 발생했습니다')
      if (!(e instanceof HttpError)) console.error(`[${rid}]`, e)
      if (!res.headersSent) json(res, he.status, { error: he.code, message: he.message }, rid)
      else res.end()
    }
    console.log(`[${rid}] ${req.method} ${req.url} ${res.statusCode} ${Date.now() - t0}ms`)
  })
  .listen(PORT, () => {
    console.log(`UI 중계 서버 :${PORT} · 설정 ${cfg.path}`)
    for (const a of cfg.agents) console.log(`  Agent ${a.id} → ${a.url}`)
  })
