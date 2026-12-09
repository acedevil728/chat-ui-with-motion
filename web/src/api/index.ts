import type { AgentApi } from './types'
import { liveApi } from './live'
import { mockApi } from './mock/mockApi'

/** VITE_API_MODE=live 이면 FastAPI, 그 외에는 예시 재생(mock) */
export const api: AgentApi = import.meta.env.VITE_API_MODE === 'live' ? liveApi : mockApi
export type { AgentApi, StreamHandlers } from './types'
