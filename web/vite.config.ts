import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'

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
  return {
    root: ROOT,
    plugins: [vue(), bundledPackages()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 5173,
      proxy: {
        // live 모드: Agent UI 백엔드(Spring Boot, agent-ui/api)로 프록시. SSE는 버퍼링 없이 그대로 전달된다.
        '/api': { target: env.VITE_API_PROXY || 'http://localhost:8080', changeOrigin: true },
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
