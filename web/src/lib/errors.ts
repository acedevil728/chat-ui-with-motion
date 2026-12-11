/** catch 로 받은 값을 화면에 보일 문장으로 */
export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e))
