import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import { loadConfig, webConfig } from '../config/load.mjs'

const ROOT = fileURLToPath(new URL('.', import.meta.url))

/**
 * 실제 배포 번들에 포함된 npm 패키지 목록을 남긴다.
 * scripts/check-licenses.mjs가 이 목록을 엄격하게 점검한다 (빌드 도구는 배포물이 아님).
 */
function bundledPackages(): Plugin {
  return {
    name: 'bundled-packages',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const dirs = new Set<string>()
      const add = (id: string) => {
        const norm = id.replace(/\\/g, '/').replace(/^\0/, '')
        const i = norm.lastIndexOf('/node_modules/')
        if (i < 0) return
        const rest = norm.slice(i + '/node_modules/'.length).split('/')
        const name = rest[0]!.startsWith('@') ? `${rest[0]}/${rest[1]}` : rest[0]!
        dirs.add(`${norm.slice(0, i)}/node_modules/${name}`)
      }
      for (const out of Object.values(bundle)) {
        if (out.type === 'chunk') out.moduleIds.forEach(add)
        else if (out.originalFileNames) out.originalFileNames.forEach(add)
      }
      for (const id of this.getModuleIds()) add(id)
      mkdirSync(`${ROOT}/node_modules/.tmp`, { recursive: true })
      writeFileSync(`${ROOT}/node_modules/.tmp/bundled-packages.json`, JSON.stringify([...dirs].sort(), null, 2))
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ROOT, '')
  const cfg = loadConfig() // template.config.json (또는 상위 폴더 agent-ui.config.json)
  return {
    root: ROOT,
    plugins: [vue(), bundledPackages()],
    // 화면 설정(앱 이름·저장 키 접두어·기본 모션 테마)은 설정 파일에서 넣는다 → src/config.ts
    define: { __APP_CONFIG__: JSON.stringify(webConfig(cfg)) },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: cfg.ports.web,
      proxy: {
        // live 모드: UI 중계 서버(server/relay.mjs 또는 Spring api)로 프록시. SSE는 버퍼링 없이 그대로 전달된다.
        '/api': { target: env.VITE_API_PROXY || `http://localhost:${cfg.ports.api}`, changeOrigin: true },
      },
    },
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/echarts') || id.includes('node_modules/zrender')) return 'echarts'
            if (id.includes('node_modules/highlight.js')) return 'hljs'
          },
        },
      },
    },
  }
})
