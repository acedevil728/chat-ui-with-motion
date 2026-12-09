// 리포트 Markdown 렌더링: markdown-it(MIT) → DOMPurify(Apache-2.0)로 XSS 제거.
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
import { highlight } from './highlight'

const md = new MarkdownIt({
  html: false, // LLM 출력의 원시 HTML은 허용하지 않는다
  linkify: false,
  breaks: false,
  highlight: (code, lang) => `<pre class="hljs"><code>${highlight(code, lang)}</code></pre>`,
})

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export interface RenderOptions {
  /** 인용 가능한 근거 ID (없는 ID는 일반 텍스트로 둔다) */
  evidenceIds?: Set<string>
  /** 화면 표시용으로 복원한 마스킹 값 */
  masking?: { token: string; value: string }[]
}

export function renderReport(src: string, opts: RenderOptions = {}): string {
  let html = md.render(src)

  // [E1] → 근거 패널로 이동하는 버튼
  html = html.replace(/\[(E\d{1,3})\]/g, (all: string, id: string) =>
    !opts.evidenceIds || opts.evidenceIds.has(id)
      ? `<button type="button" class="ev-ref" data-ev="${id}">${id}</button>`
      : all,
  )

  // 복원된 Recipe ID 표시 (LLM에는 토큰으로 전달됐음을 알림)
  for (const m of opts.masking ?? []) {
    const value = escapeHtml(m.value)
    const title = escapeHtml(`LLM에는 ${m.token} 토큰으로 전달됨 · 화면 표시용으로 로컬에서 복원`)
    html = html.split(value).join(`<span class="masked" data-token="${escapeHtml(m.token)}" title="${title}">${value}</span>`)
  }

  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['data-ev', 'data-token'],
    ALLOWED_URI_REGEXP: /^(?:https?:|#)/i,
  })
}
