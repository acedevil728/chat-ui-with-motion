<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 세 줄기 Git 그래프. 왼쪽→오른쪽으로 커밋이 하나씩 쌓이고
// feature 브랜치·다른 Agent 브랜치가 갈라졌다 merge 된다 (10초 반복, 천천히). 모션 줄이기면 완성된 그래프 정지 화면.
import { computed } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="Git 그래프 테마 그림: main 줄기에서 브랜치가 갈라졌다 merge 되며 커밋이 쌓임" class="hero">
    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <!-- 줄기 이름 -->
    <text x="13" y="34.6" font-size="7.5" class="small">feature</text>
    <text x="13" y="60.6" font-size="7.5" class="small">main</text>
    <text x="13" y="86.6" font-size="7.5" class="small">다른 Agent</text>

    <!-- 흐린 바탕 줄기 -->
    <path d="M52 32H212M52 58H212M52 84H212" class="track" />

    <!-- main -->
    <path d="M52 58H78" pathLength="100" class="edge main" style="animation-delay: 0.1s" />
    <path d="M78 58H142" pathLength="100" class="edge main" style="animation-delay: 0.9s" />
    <path d="M142 58H182" pathLength="100" class="edge main" style="animation-delay: 2.8s" />
    <path d="M182 58H208" pathLength="100" class="edge main" style="animation-delay: 3.9s" />

    <!-- feature 브랜치 -->
    <path d="M78 58C78 45 98 45 98 32" pathLength="100" class="edge feat" style="animation-delay: 0.9s" />
    <path d="M98 32H120" pathLength="100" class="edge feat" style="animation-delay: 1.6s" />
    <path d="M120 32C120 45 142 45 142 58" pathLength="100" class="edge feat" style="animation-delay: 2.2s" />

    <!-- 다른 Agent 브랜치 -->
    <path d="M142 58C142 71 162 71 162 84" pathLength="100" class="edge agent" style="animation-delay: 2.8s" />
    <path d="M162 84C162 71 182 71 182 58" pathLength="100" class="edge agent" style="animation-delay: 3.4s" />

    <!-- 커밋 -->
    <circle cx="52" cy="58" r="4" class="commit main" style="animation-delay: 0s" />
    <circle cx="78" cy="58" r="4" class="commit main" style="animation-delay: 0.6s" />
    <circle cx="98" cy="32" r="4" class="commit feat" style="animation-delay: 1.4s" />
    <circle cx="120" cy="32" r="4" class="commit feat" style="animation-delay: 2s" />
    <circle cx="142" cy="58" r="4.6" class="commit merge" style="animation-delay: 2.6s" />
    <path d="M162 78.5L167.5 84L162 89.5L156.5 84Z" class="commit agent" style="animation-delay: 3.2s" />
    <circle cx="182" cy="58" r="4.6" class="commit merge" style="animation-delay: 3.7s" />
    <circle cx="208" cy="58" r="7.5" class="halo" style="animation-delay: 4.2s, 4.2s" />
    <circle cx="208" cy="58" r="4.6" class="commit merge" style="animation-delay: 4.2s" />

    <!-- HEAD -->
    <g class="head" style="animation-delay: 4.4s">
      <rect x="195" y="67" width="25" height="11" rx="3" class="chip" />
      <text x="207.5" y="75" text-anchor="middle" class="chiptext">HEAD</text>
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.small { fill: var(--text-2); font-family: inherit; }
.track { fill: none; stroke: var(--border); stroke-width: 1; stroke-dasharray: 2 4; }

.edge { fill: none; stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 100; animation: draw 10s ease-out infinite both; }
.edge.main { stroke: var(--accent); }
/* feature 브랜치 고유색 (라이트·다크 둘 다 보이는 분홍) */
.edge.feat { stroke: #d9468f; }
.edge.agent { stroke: var(--info); stroke-dasharray: 100; }

.commit { stroke-width: 2; stroke-linejoin: round; transform-box: fill-box; transform-origin: center; animation: pop 10s ease-out infinite both; }
.commit.main { fill: var(--surface); stroke: var(--accent); }
.commit.feat { fill: var(--surface); stroke: #d9468f; }
.commit.agent { fill: var(--surface); stroke: var(--info); }
.commit.merge { fill: var(--accent); stroke: var(--accent); }

.halo { fill: none; stroke: var(--accent); stroke-width: 1.2; opacity: 0.5; transform-box: fill-box; transform-origin: center; animation: haloLoop 10s linear infinite both, throb 2.5s ease-in-out infinite; }

.chip { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1; }
.chiptext { font-size: 7px; font-weight: 700; fill: var(--accent-ink); font-family: inherit; }
.head { animation: fade 10s ease-out infinite both; }

@keyframes draw {
  0% { stroke-dashoffset: 100; opacity: 1; }
  8% { stroke-dashoffset: 0; opacity: 1; }
  52% { stroke-dashoffset: 0; opacity: 1; }
  60%, 100% { stroke-dashoffset: 0; opacity: 0; }
}
@keyframes pop {
  0% { opacity: 0; transform: scale(0.3); }
  6% { opacity: 1; transform: scale(1); }
  52% { opacity: 1; transform: scale(1); }
  60%, 100% { opacity: 0; transform: scale(1); }
}
@keyframes fade {
  0% { opacity: 0; }
  6%, 52% { opacity: 1; }
  60%, 100% { opacity: 0; }
}
@keyframes haloLoop {
  0% { opacity: 0; }
  6%, 52% { opacity: 0.5; }
  60%, 100% { opacity: 0; }
}
@keyframes throb { 50% { transform: scale(1.25); } }

@media (prefers-reduced-motion: reduce) {
  .edge, .commit, .halo, .head { animation: none; }
}
</style>
