// highlight.js는 필요한 언어만 등록해 번들 크기를 줄인다 (BSD-3-Clause).
import hljs from 'highlight.js/lib/core'
import java from 'highlight.js/lib/languages/java'
import csharp from 'highlight.js/lib/languages/csharp'
import sql from 'highlight.js/lib/languages/sql'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import plaintext from 'highlight.js/lib/languages/plaintext'

hljs.registerLanguage('java', java)
hljs.registerLanguage('csharp', csharp)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('yaml', yaml)
hljs.registerLanguage('json', json)
hljs.registerLanguage('markdown', markdown)
hljs.registerLanguage('plaintext', plaintext)

export function highlight(code: string, lang?: string): string {
  const l = lang && hljs.getLanguage(lang) ? lang : 'plaintext'
  return hljs.highlight(code, { language: l, ignoreIllegals: true }).value
}

/**
 * 줄 단위로 하이라이트한다. 여러 줄에 걸친 span을 줄마다 닫고 다시 연다.
 */
export function highlightLines(code: string, lang?: string): string[] {
  const html = highlight(code, lang)
  const out: string[] = []
  const open: string[] = []
  for (const line of html.split('\n')) {
    let rendered = open.join('') + line
    const tagRe = /<span[^>]*>|<\/span>/g
    let m: RegExpExecArray | null
    while ((m = tagRe.exec(line))) {
      if (m[0] === '</span>') open.pop()
      else open.push(m[0])
    }
    rendered += '</span>'.repeat(open.length)
    out.push(rendered)
  }
  return out
}
