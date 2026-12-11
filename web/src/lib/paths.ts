// 화면 주소 (router.ts 의 경로와 같게). 컴포넌트는 문자열을 직접 만들지 않고 이 함수를 쓴다.
export const agentPath = (agentId: string) => `/a/${agentId}`
export const threadPath = (agentId: string, threadId: string) => `/a/${agentId}/t/${threadId}`
