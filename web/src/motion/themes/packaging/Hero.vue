<script setup lang="ts">
// 첫 화면 그림 (높이 size, 폭 자유): 조립 라인. 리드 프레임 띠가 한 칸씩 오른쪽으로 이동하며
// 절단(다이싱 톱) → 다이 부착(픽업 헤드) → 와이어 본딩(캐필러리) → 몰딩(프레스)을 지나 검은 칩이 오른쪽으로 나간다.
// 띠는 구간마다 다른 모습(빈 패드 / 다이 / 와이어 / 몰딩)을 잘라 보여 주고, 한 주기(2.4s)에 한 칸(22) 이동한 뒤 멈춘다.
import { computed, useId } from 'vue'
import type { HeroProps } from '../../types'

const props = withDefaults(defineProps<HeroProps>(), { size: 112 })
const width = computed(() => Math.round(props.size * 2))
const uid = useId()

const P = 22
const xs = Array.from({ length: 11 }, (_, i) => 18 + i * P) // 18 … 238
const holes = Array.from({ length: 18 }, (_, i) => 43 + i * 11)
const zones = [
  { id: 'z1', x: 54, w: 41 }, // 빈 패드
  { id: 'z2', x: 95, w: 44 }, // 다이 부착됨
  { id: 'z3', x: 139, w: 44 }, // 와이어 본딩됨
  { id: 'z4', x: 183, w: 37 }, // 몰딩 완료
]
const leads = (x: number) =>
  [-5, 0, 5].map((d) => `M${x + d} 65V68M${x + d} 84V87`).join('')
const wires = (x: number) => [
  `M${x - 2} 72C${x - 2} 66 ${x - 5} 65 ${x - 5} 67.5`,
  `M${x + 2} 72C${x + 2} 66 ${x + 5} 65 ${x + 5} 67.5`,
  `M${x - 2} 80C${x - 2} 86 ${x - 5} 87 ${x - 5} 84.5`,
  `M${x + 2} 80C${x + 2} 86 ${x + 5} 87 ${x + 5} 84.5`,
]
const allWires = (x: number) => wires(x).join('')
</script>

<template>
  <svg :width="width" :height="size" viewBox="0 0 224 112" role="img" aria-label="패키징 조립 라인: 웨이퍼 절단, 다이 부착, 와이어 본딩, 몰딩을 거쳐 검은 칩이 완성되어 나간다" class="hero">
    <defs>
      <clipPath :id="uid + '-frame'"><rect x="4" y="4" width="216" height="104" rx="14" /></clipPath>
      <clipPath :id="uid + '-rail'"><rect x="54" y="60" width="166" height="32" /></clipPath>
      <clipPath :id="uid + '-wafer'"><circle cx="30" cy="76" r="15" /></clipPath>
      <clipPath v-for="z in zones" :id="uid + '-' + z.id" :key="z.id"><rect :x="z.x" y="56" :width="z.w" height="40" /></clipPath>
    </defs>

    <rect x="4" y="4" width="216" height="104" rx="14" class="frame" />

    <g :clip-path="`url(#${uid}-frame)`">
      <!-- 웨이퍼 + 다이싱 톱 -->
      <circle cx="30" cy="76" r="15" class="wafer" />
      <g :clip-path="`url(#${uid}-wafer)`">
        <path d="M12 64H48M12 70H48M12 76H48M12 82H48M12 88H48M18 58V94M24 58V94M30 58V94M36 58V94M42 58V94" class="street" />
      </g>
      <g class="saw">
        <line x1="30" y1="40" x2="30" y2="56" class="rod" />
        <rect x="20" y="31" width="20" height="11" rx="2" class="housing" />
        <g class="blade">
          <circle cx="30" cy="56" r="8" class="blade-rim" />
          <circle cx="30" cy="56" r="2.4" class="hub" />
        </g>
      </g>

      <!-- 리드 프레임 띠 -->
      <rect x="54" y="60" width="170" height="32" class="rail" />
      <g :clip-path="`url(#${uid}-rail)`">
        <g class="strip">
          <circle v-for="h in holes" :key="'t' + h" :cx="h" cy="62.6" r="1" class="hole" />
          <circle v-for="h in holes" :key="'b' + h" :cx="h" cy="89.4" r="1" class="hole" />
        </g>
      </g>

      <!-- 구간별 모습: 빈 패드 → 다이 → 와이어 → 몰딩 -->
      <g :clip-path="`url(#${uid}-z1)`">
        <g class="strip">
          <template v-for="x in xs" :key="x">
            <path :d="leads(x)" class="leads" />
            <rect :x="x - 8" y="68" width="16" height="16" rx="1.5" class="pad" />
          </template>
        </g>
      </g>
      <g :clip-path="`url(#${uid}-z2)`">
        <g class="strip">
          <template v-for="x in xs" :key="x">
            <path :d="leads(x)" class="leads" />
            <rect :x="x - 8" y="68" width="16" height="16" rx="1.5" class="pad" />
            <rect :x="x - 4" y="72" width="8" height="8" class="die" />
          </template>
        </g>
      </g>
      <g :clip-path="`url(#${uid}-z3)`">
        <g class="strip">
          <template v-for="x in xs" :key="x">
            <path :d="leads(x)" class="leads" />
            <rect :x="x - 8" y="68" width="16" height="16" rx="1.5" class="pad" />
            <rect :x="x - 4" y="72" width="8" height="8" class="die" />
            <path :d="allWires(x)" class="gold" />
          </template>
        </g>
      </g>
      <g :clip-path="`url(#${uid}-z4)`">
        <g class="strip">
          <template v-for="x in xs" :key="x">
            <path :d="leads(x)" class="leads cu" />
            <rect :x="x - 9" y="67" width="18" height="18" rx="1.5" class="mold" />
            <circle :cx="x - 5.5" cy="70.5" r="1" class="dot" />
          </template>
        </g>
      </g>

      <!-- 다이 부착: 픽업 헤드가 다이를 내려놓음 -->
      <rect x="80" y="72" width="8" height="8" class="die placed" />
      <g class="head">
        <line x1="84" y1="-10" x2="84" y2="67" class="rod" />
        <rect x="81" y="66" width="6" height="6" rx="1" class="nozzle" />
      </g>
      <rect x="77" y="4" width="14" height="10" rx="2" class="housing" />

      <!-- 와이어 본딩: 캐필러리 + 금 와이어 -->
      <circle cx="141" cy="22" r="5" class="spool" />
      <g class="bonded">
        <path v-for="(d, i) in wires(128)" :key="i" :d="d" pathLength="1" class="gold draw" />
      </g>
      <g class="cap">
        <line x1="128" y1="14" x2="128" y2="52" class="rod" />
        <polygon points="125,52 131,52 128.6,60 127.4,60" class="tip" />
      </g>
      <rect x="121" y="6" width="14" height="10" rx="2" class="housing" />

      <!-- 몰딩: 프레스가 내려와 검은 칩으로 -->
      <g class="chip-new">
        <path :d="leads(172)" class="leads cu" />
        <rect x="163" y="67" width="18" height="18" rx="1.5" class="mold" />
        <circle cx="166.5" cy="70.5" r="1" class="dot" />
      </g>
      <g class="press">
        <line x1="172" y1="-14" x2="172" y2="34" class="ram" />
        <rect x="160" y="34" width="24" height="10" rx="1.5" class="platen" />
      </g>
      <rect x="158" y="4" width="28" height="11" rx="2" class="housing" />

      <!-- 공정 이름 -->
      <text x="30" y="103" class="cap-text">절단</text>
      <text x="84" y="103" class="cap-text">다이 부착</text>
      <text x="128" y="103" class="cap-text">와이어 본딩</text>
      <text x="172" y="103" class="cap-text">몰딩</text>
      <text x="205" y="103" class="cap-text done">완성</text>
    </g>
  </svg>
</template>

<style scoped>
.frame { fill: var(--surface-2); stroke: var(--border); }
.wafer { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1; }
.street { fill: none; stroke: var(--border); stroke-width: 0.7; }
.housing { fill: var(--surface-3); stroke: var(--border-strong); stroke-width: 1; }
.blade-rim { fill: var(--surface); stroke: var(--text-3); stroke-width: 2.4; stroke-dasharray: 2 1.6; }
.hub { fill: var(--accent); }
.rail { fill: var(--surface-3); stroke: var(--border); stroke-width: 0.8; }
.hole { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 0.5; }
.leads { fill: none; stroke: var(--border-strong); stroke-width: 1.3; stroke-linecap: round; }
.leads.cu { stroke: var(--pkg-lead); }
.pad { fill: var(--surface); stroke: var(--border-strong); stroke-width: 0.8; }
.die { fill: var(--pkg-die); stroke: var(--pkg-die-edge); stroke-width: 0.6; }
.gold { fill: none; stroke: var(--pkg-wire); stroke-width: 0.9; stroke-linecap: round; }
.draw { stroke-dasharray: 1; stroke-dashoffset: 0; }
.mold { fill: var(--pkg-mold); stroke: var(--pkg-mold-edge); stroke-width: 0.8; }
.dot { fill: var(--pkg-mold-edge); }
.rod { stroke: var(--text-3); stroke-width: 2; }
.nozzle { fill: var(--accent); }
.tip { fill: var(--accent); }
.spool { fill: none; stroke: var(--pkg-wire); stroke-width: 2.5; }
.ram { stroke: var(--text-3); stroke-width: 3; }
.platen { fill: var(--border-strong); stroke: var(--text-3); stroke-width: 0.8; }
.cap-text { font-size: 7px; fill: var(--text-3); text-anchor: middle; }
.cap-text.done { fill: var(--accent-ink); font-weight: 600; }

/* 움직임: 한 주기 2.4s — 0~30% 띠가 한 칸 이동, 나머지는 장비가 작업 */
.strip, .placed, .head, .bonded, .draw, .cap, .chip-new, .press { animation-duration: 2.4s; animation-iteration-count: infinite; animation-timing-function: ease-in-out; }
.strip { animation-name: strip; }
.placed { animation-name: place; }
.head { transform: translateY(-14px); animation-name: head; }
.bonded { animation-name: carry; }
.draw { animation-name: bond; }
.cap { animation-name: cap; }
.chip-new { animation-name: mold; }
.press { animation-name: press; }
.saw { animation: sweep 3.6s ease-in-out infinite alternate; }
.blade { transform-box: fill-box; transform-origin: center; animation: spin 2.4s linear infinite; }

@keyframes strip {
  0% { transform: translateX(0); }
  30%, 100% { transform: translateX(22px); }
}
@keyframes carry {
  0% { transform: translateX(0); opacity: 1; }
  30% { transform: translateX(22px); opacity: 1; }
  30.5% { transform: translateX(22px); opacity: 0; }
  31% { transform: translateX(0); opacity: 0; }
  33%, 100% { transform: translateX(0); opacity: 1; }
}
@keyframes place {
  0% { transform: translate(0, 0); opacity: 1; }
  30% { transform: translate(22px, 0); opacity: 1; }
  30.5% { transform: translate(22px, 0); opacity: 0; }
  31% { transform: translate(0, -14px); opacity: 0; }
  34% { transform: translate(0, -14px); opacity: 1; }
  46%, 100% { transform: translate(0, 0); opacity: 1; }
}
@keyframes head {
  0%, 34% { transform: translateY(-14px); }
  46%, 56% { transform: translateY(0); }
  68%, 100% { transform: translateY(-14px); }
}
@keyframes bond {
  0%, 31% { stroke-dashoffset: 0; }
  31.5%, 42% { stroke-dashoffset: 1; }
  72%, 100% { stroke-dashoffset: 0; }
}
@keyframes cap {
  0%, 42% { transform: translateY(0); }
  50% { transform: translateY(6px); }
  57% { transform: translateY(0); }
  65% { transform: translateY(6px); }
  72%, 100% { transform: translateY(0); }
}
@keyframes mold {
  0% { transform: translateX(0); opacity: 1; }
  30% { transform: translateX(22px); opacity: 1; }
  30.5% { transform: translateX(22px); opacity: 0; }
  31%, 50% { transform: translateX(0); opacity: 0; }
  52%, 100% { transform: translateX(0); opacity: 1; }
}
@keyframes press {
  0%, 36% { transform: translateY(0); }
  46%, 58% { transform: translateY(21px); }
  70%, 100% { transform: translateY(0); }
}
@keyframes sweep {
  from { transform: translateX(-6px); }
  to { transform: translateX(6px); }
}
@keyframes spin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .strip, .placed, .head, .bonded, .draw, .cap, .chip-new, .press, .saw, .blade { animation: none; }
}
</style>
