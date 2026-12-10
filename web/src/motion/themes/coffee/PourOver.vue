<script setup lang="ts">
// 카페 테마 로더: 드립 주전자(무광 검정 전기 구스넥, 나무 손잡이)가 기울여 물을 붓고, 드리퍼에서 커피가 떨어져 아래 유리 서버에 쌓인다.
// 로더 슬롯은 진행률을 받지 않으므로(state·size 만) 진행 중에는 서버가 차오르는 것을 반복한다.
// running: 주전자를 기울여 붓고 세우기를 반복(3.2초) + 방울 + 차오름 반복 / done: 가득 찬 서버 / error: 반만 찬 채 멈춤 + 빨간 표시 / idle: 빈 서버
import { useId } from 'vue'
import type { LoaderProps } from '../../types'

withDefaults(defineProps<LoaderProps>(), {
  state: 'running',
  size: 44,
})
const u = useId()
const id = (n: string) => `${n}-${u}`
const url = (n: string) => `url(#${id(n)})`

// 주전자는 손잡이 쪽(PIVOT)을 축으로 TILT 만큼 기울여 붓는다. 물줄기는 기울인 뒤의 주둥이 끝에서 시작한다.
const TILT = -20
const PIVOT = [40, 8] as const
const TIP = [22.6, 4.2] as const
const LIFT = 3 // 주전자 전체를 위로 올린 양 (기울였을 때 주둥이가 드리퍼에 겹치지 않게)
const rad = (TILT * Math.PI) / 180
const dx = TIP[0] - PIVOT[0]
const dy = TIP[1] - PIVOT[1]
const tipX = PIVOT[0] + dx * Math.cos(rad) - dy * Math.sin(rad)
const tipY = PIVOT[1] + dx * Math.sin(rad) + dy * Math.cos(rad) - LIFT
const waterPath = `M${tipX.toFixed(2)} ${(tipY + 0.3).toFixed(2)}L22 13`
</script>

<template>
  <svg
    class="pour"
    :class="state"
    :width="size"
    :height="size"
    viewBox="0 0 44 44"
    role="img"
    :aria-label="state === 'running' ? '분석 중' : state === 'done' ? '분석 완료' : state === 'error' ? '분석 오류' : '대기'"
  >
    <defs>
      <linearGradient :id="id('matte')" x1="0" x2="1">
        <stop offset="0" stop-color="#0c0c0c" />
        <stop offset="0.3" stop-color="#3c3c3c" />
        <stop offset="0.55" stop-color="#262626" />
        <stop offset="1" stop-color="#0a0a0a" />
      </linearGradient>
      <linearGradient :id="id('wood')" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#946240" />
        <stop offset="1" stop-color="#4f321e" />
      </linearGradient>
      <linearGradient :id="id('ceramic')" x1="0" x2="1">
        <stop offset="0" stop-color="#d9d4cc" />
        <stop offset="0.4" stop-color="#fbfaf8" />
        <stop offset="1" stop-color="#cfc9c0" />
      </linearGradient>
      <linearGradient :id="id('coffee')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8a5228" />
        <stop offset="0.3" stop-color="#5a3216" />
        <stop offset="1" stop-color="#2f1a0b" />
      </linearGradient>
      <linearGradient :id="id('glass')" x1="0" x2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="0.35" />
        <stop offset="0.2" stop-color="#fff" stop-opacity="0.06" />
        <stop offset="1" stop-color="#fff" stop-opacity="0.2" />
      </linearGradient>
      <clipPath :id="id('server')"><path d="M14.4 25.5h15.2l-1 13.3a2 2 0 0 1-2 1.8h-9.2a2 2 0 0 1-2-1.8z" /></clipPath>
    </defs>

    <!-- 드립 주전자: 위가 좁은 무광 검정 몸통, 나무 뚜껑 손잡이·손잡이, 아래에서 올라가는 가는 구스넥 -->
    <g :transform="`translate(0 ${-LIFT})`">
    <g class="kettle">
      <path class="neck" d="M30.9 11.2C27.8 11 27.6 3.6 24.2 3.2c-.8-.1-1.3.2-1.6 1" />
      <path d="M38.8 4.6h3.4l1.4 8.6a.7.7 0 0 1-1.3.2L41.2 6.2h-2.3z" :fill="url('wood')" />
      <rect x="37.6" y="4" width="1.4" height="1.1" rx="0.3" class="collar" />
      <path d="M32.2 3.2h5.1l2.1 8.4q.2 1.2-1.1 1.2h-6.7q-1.3 0-1.1-1.2z" :fill="url('matte')" class="matte-edge" />
      <path class="body-hl" d="M33.2 4.4l-1.4 6.8" />
      <rect x="31.9" y="2.4" width="5.7" height="1" rx="0.4" class="lid" />
      <rect x="33.6" y="1" width="2.3" height="1.6" rx="0.7" :fill="url('wood')" />
    </g>
    </g>
    <!-- 물줄기 (기울인 주둥이 끝에서 원두 가운데로) -->
    <path class="water" :d="waterPath" />

    <!-- 드리퍼(도자기) · 젖은 원두 -->
    <path d="M12.5 12.4h19l-5.4 8.4h-8.2z" :fill="url('ceramic')" class="ceramic-edge" />
    <path class="rib" d="M17.5 13.8l2 5.6M22 13.8v6M26.5 13.8l-2 5.6" />
    <ellipse class="grounds" cx="22" cy="13.4" rx="8.2" ry="1.3" />
    <rect x="12.4" y="20.6" width="19.2" height="1.6" rx="0.8" :fill="url('ceramic')" class="ceramic-edge" />

    <!-- 떨어지는 방울 -->
    <ellipse class="drop d1" cx="22" cy="23.4" rx="0.9" ry="1.25" />
    <ellipse class="drop d2" cx="22" cy="23.4" rx="0.9" ry="1.25" />

    <!-- 유리 서버: 커피가 밑에서부터 쌓임 -->
    <g :clip-path="url('server')">
      <rect class="coffee" x="13" y="25.5" width="18" height="15.2" :fill="url('coffee')" />
    </g>
    <path d="M14.4 25.5h15.2l-1 13.3a2 2 0 0 1-2 1.8h-9.2a2 2 0 0 1-2-1.8z" :fill="url('glass')" class="glass" />
    <path class="glass-hl" d="M15.9 27.2l.7 10.6" />
    <path class="server-handle" d="M29.4 27.6h1.6a2.6 2.6 0 0 1 0 5.2h-2" />

    <!-- 오류 표시 -->
    <circle class="err" cx="36.5" cy="38.5" r="3.2" />
    <path class="err-x" d="M35.1 37.1l2.8 2.8M37.9 37.1l-2.8 2.8" />
  </svg>
</template>

<style scoped>
.pour {
  display: block;
  flex: none;
  overflow: visible;
}
/* 주전자·드리퍼·커피는 테마 고유 물체라 고정색 (검정 주전자는 다크 배경에서도 보이게 옅은 테두리) */
.kettle {
  transform-box: view-box;
  transform-origin: 40px 8px;
}
.matte-edge {
  stroke: #6a6a6a;
  stroke-width: 0.35;
}
.body-hl {
  stroke: #fff;
  stroke-opacity: 0.22;
  stroke-width: 0.7;
  stroke-linecap: round;
}
.lid {
  fill: #1a1a1a;
  stroke: #5a5a5a;
  stroke-width: 0.3;
}
.collar {
  fill: #cfd3d6;
}
.neck {
  fill: none;
  stroke: #1a1a1a;
  stroke-width: 0.95;
  stroke-linecap: round;
}
.water {
  fill: none;
  stroke: #a9d4ee;
  stroke-width: 0.9;
  stroke-linecap: round;
  stroke-dasharray: 2 1.2;
  opacity: 0;
}
.ceramic-edge {
  stroke: #a8a197;
  stroke-width: 0.45;
}
.rib {
  stroke: #c9c2b7;
  stroke-width: 0.45;
}
.grounds {
  fill: #5a3418;
}
.drop {
  fill: #6b3e1c;
  opacity: 0;
}
.coffee {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  transform: scaleY(0);
}
.glass {
  stroke: var(--text-3);
  stroke-width: 0.7;
  stroke-linejoin: round;
}
.glass-hl {
  stroke: #fff;
  stroke-opacity: 0.6;
  stroke-width: 0.8;
  stroke-linecap: round;
}
.server-handle {
  fill: none;
  stroke: var(--text-3);
  stroke-width: 1;
}
.err,
.err-x {
  opacity: 0;
}
.err {
  fill: var(--fail);
}
.err-x {
  stroke: #fff;
  stroke-width: 1.1;
  stroke-linecap: round;
}

/* 진행 중: 주전자를 기울여 붓고 다시 세움(3.2초) — 물줄기는 기울어 있는 동안만 → 방울 → 서버가 차오름 (4.8초마다 처음부터).
   드리퍼는 움직이지 않는다. */
.running .kettle {
  animation: pour 3.2s ease-in-out infinite;
}
.running .water {
  animation:
    water 3.2s linear infinite,
    flow 0.4s linear infinite;
}
.running .drop {
  animation: drop 1.1s ease-in infinite;
}
.running .drop.d2 {
  animation-delay: 0.55s;
}
.running .coffee {
  animation: fill 4.8s ease-out infinite;
}
.done .coffee {
  transform: scaleY(0.86);
}
.error .coffee {
  transform: scaleY(0.45);
  opacity: 0.5;
}
.error .err,
.error .err-x {
  opacity: 1;
}

/* 0~15% 기울임 → 78% 까지 부음 → 100% 까지 다시 세움 (TILT 와 같은 각도) */
@keyframes pour {
  0% {
    transform: rotate(0deg);
  }
  15%,
  78% {
    transform: rotate(-20deg);
  }
  96%,
  100% {
    transform: rotate(0deg);
  }
}
@keyframes water {
  0%,
  16% {
    opacity: 0;
  }
  19%,
  76% {
    opacity: 1;
  }
  79%,
  100% {
    opacity: 0;
  }
}
@keyframes flow {
  to {
    stroke-dashoffset: -3.2;
  }
}
@keyframes drop {
  0% {
    transform: translateY(0);
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  80% {
    transform: translateY(12px);
    opacity: 1;
  }
  100% {
    transform: translateY(13px);
    opacity: 0;
  }
}
@keyframes fill {
  0% {
    transform: scaleY(0.04);
    opacity: 1;
  }
  85% {
    transform: scaleY(0.86);
    opacity: 1;
  }
  100% {
    transform: scaleY(0.86);
    opacity: 0;
  }
}

/* 모션 줄이기: 물줄기와 방울 하나, 반쯤 찬 서버로 멈춤 (완료는 가득, 대기는 빈 서버라 구분됨) */
@media (prefers-reduced-motion: reduce) {
  .running .kettle,
  .running .water,
  .running .grounds,
  .running .drop,
  .running .coffee {
    animation: none;
  }
  .running .kettle {
    transform: rotate(-20deg);
  }
  .running .water {
    opacity: 1;
  }
  .running .drop.d1 {
    opacity: 1;
    transform: translateY(6px);
  }
  .running .coffee {
    transform: scaleY(0.5);
  }
}
</style>
