<script setup lang="ts">
// Spin coating 로더: PR 방울이 중앙에 떨어진 뒤 회전하며 가장자리까지 퍼진다 (§7.9 모션 사양).
// running: 반복 / done: 균일한 막으로 정지 / idle: 빈 웨이퍼 / error: 정지 + 흐린 막
import { useId } from 'vue'
import type { LoaderProps } from '../../types'

withDefaults(defineProps<LoaderProps>(), {
  state: 'running',
  size: 44,
})
const gid = `pr-${useId()}`
</script>

<template>
  <svg
    class="coater"
    :class="state"
    :width="size"
    :height="size"
    viewBox="0 0 44 44"
    role="img"
    :aria-label="state === 'running' ? '분석 중' : state === 'done' ? '분석 완료' : '대기'"
  >
    <defs>
      <radialGradient :id="gid" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FAC775" />
        <stop offset="70%" stop-color="#EF9F27" />
        <stop offset="100%" stop-color="#BA7517" />
      </radialGradient>
    </defs>
    <!-- 척/웨이퍼 -->
    <circle cx="22" cy="22" r="20" class="wafer" />
    <g class="rotor">
      <circle cx="22" cy="22" r="19.4" class="film" :fill="`url(#${gid})`" />
      <path class="swirl" d="M22 8.5a13.5 13.5 0 0 1 13.5 13.5M22 35.5A13.5 13.5 0 0 1 8.5 22" />
      <path class="swirl s2" d="M31 15a10 10 0 0 1 0 14M13 29a10 10 0 0 1 0-14" />
      <path class="notch" d="M20.6 41.6 22 40.2l1.4 1.4" />
    </g>
    <ellipse class="drop" cx="22" cy="22" rx="1.8" ry="2.3" />
  </svg>
</template>

<style scoped>
.coater {
  display: block;
  flex: none;
}
.wafer {
  fill: var(--wafer);
  stroke: var(--wafer-edge);
  stroke-width: 0.8;
}
.notch {
  fill: none;
  stroke: var(--wafer-edge);
  stroke-width: 0.9;
}
.film,
.rotor,
.swirl,
.drop {
  transform-box: view-box;
  transform-origin: 22px 22px;
}
.swirl {
  fill: none;
  stroke: #fff;
  stroke-width: 0.9;
  stroke-linecap: round;
  opacity: 0;
}
.drop {
  fill: #ef9f27;
  opacity: 0;
}

/* 진행 중: 방울 낙하 → 중앙에서 퍼짐 → 얇아짐 (반복) */
.running .rotor {
  animation: rotate 0.9s linear infinite;
}
.running .drop {
  animation: drop 2.6s ease-in infinite;
}
.running .film {
  animation: spread 2.6s cubic-bezier(0.2, 0.7, 0.3, 1) infinite;
}
.running .swirl {
  animation: swirl 2.6s linear infinite;
}
.running .swirl.s2 {
  animation-delay: 0.15s;
}

.done .film {
  transform: scale(1);
  opacity: 0.62;
}
.error .film {
  transform: scale(1);
  opacity: 0.22;
}
.idle .film {
  transform: scale(0);
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}
@keyframes drop {
  0% {
    transform: translateY(-16px);
    opacity: 1;
  }
  10% {
    transform: translateY(0);
    opacity: 1;
  }
  14%,
  100% {
    transform: translateY(0);
    opacity: 0;
  }
}
@keyframes spread {
  0%,
  10% {
    transform: scale(0);
    opacity: 0.95;
  }
  14% {
    transform: scale(0.14);
    opacity: 0.95;
  }
  55% {
    transform: scale(1);
    opacity: 0.85;
  }
  100% {
    transform: scale(1);
    opacity: 0.55;
  }
}
@keyframes swirl {
  0%,
  14% {
    opacity: 0;
  }
  30% {
    opacity: 0.55;
  }
  70%,
  100% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .running .rotor,
  .running .drop,
  .running .swirl {
    animation: none;
  }
  .running .film {
    animation: none;
    transform: scale(1);
    opacity: 0.62;
  }
}
</style>
