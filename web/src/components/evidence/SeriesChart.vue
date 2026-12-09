<script setup lang="ts">
// 리소스·DB 세션 추이 (Apache ECharts, Apache-2.0). 필요한 모듈만 등록한다.
// dataviz 원칙: 한 축, 얇은 선(2px), 기준선은 회색 점선 + 라벨, 범례는 2계열 이상일 때만, 호버 툴팁 기본.
import { computed } from 'vue'
import { use } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, MarkLineComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import VChart from 'vue-echarts'
import type { SeriesEvidence } from '@/types/agent'
import { useTheme } from '@/composables/theme'
import { fmtClock } from '@/lib/format'

use([LineChart, GridComponent, MarkLineComponent, TooltipComponent, LegendComponent, CanvasRenderer])

const props = defineProps<{ ev: SeriesEvidence }>()
const { isDark } = useTheme()

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

const option = computed(() => {
  void isDark.value // 테마가 바뀌면 색을 다시 읽는다
  const text2 = css('--text-2')
  const text3 = css('--text-3')
  const grid = css('--chart-grid')
  const ref = css('--chart-ref')
  const surface = css('--surface')
  const colors = [css('--series-1'), css('--series-2')]
  const multi = props.ev.series.length > 1
  const unit = props.ev.unit ?? ''

  return {
    animation: false,
    color: colors,
    textStyle: { fontFamily: css('--font-sans') },
    grid: { left: 8, right: 16, top: (multi ? 30 : 12) + (props.ev.markers?.length ? 18 : 0), bottom: 4, containLabel: true },
    legend: multi
      ? { top: 0, left: 0, icon: 'roundRect', itemWidth: 12, itemHeight: 3, textStyle: { color: text2, fontSize: 11 } }
      : undefined,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: ref } },
      backgroundColor: surface,
      borderColor: grid,
      textStyle: { color: css('--text'), fontSize: 12 },
      valueFormatter: (v: number) => `${v}${unit}`,
    },
    xAxis: {
      type: 'time',
      axisLine: { lineStyle: { color: grid } },
      axisTick: { show: false },
      axisLabel: { color: text3, fontSize: 10.5, hideOverlap: true, formatter: '{HH}:{mm}' },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: text3, fontSize: 10.5, formatter: `{value}${unit}` },
      splitLine: { lineStyle: { color: grid } },
    },
    series: props.ev.series.map((s, i) => ({
      name: s.name,
      type: 'line',
      data: s.points,
      showSymbol: false,
      symbolSize: 8,
      lineStyle: { width: 2 },
      emphasis: { focus: 'series' },
      step: unit === '개' ? 'end' : undefined,
      markLine:
        i === 0
          ? {
              silent: true,
              symbol: 'none',
              lineStyle: { color: ref, type: 'dashed', width: 1 },
              label: { color: text2, fontSize: 10.5, backgroundColor: surface, padding: [1, 3] },
              data: [
                ...(props.ev.threshold
                  ? [{ yAxis: props.ev.threshold.value, label: { formatter: props.ev.threshold.label, position: 'insideEndTop' } }]
                  : []),
                ...(props.ev.markers ?? []).map((m) => ({
                  xAxis: m.time,
                  label: { formatter: m.label, position: 'end', color: text2, fontSize: 10.5 },
                })),
              ],
            }
          : undefined,
    })),
  }
})

const table = computed(() => {
  const s0 = props.ev.series[0]?.points ?? []
  return s0.map(([t], idx) => [fmtClock(t), ...props.ev.series.map((s) => s.points[idx]?.[1] ?? '')])
})
</script>

<template>
  <div class="chart-wrap">
    <VChart class="chart" :option="option" autoresize />
    <details class="tbl">
      <summary>표로 보기</summary>
      <div class="scroll scroll-thin">
        <table>
          <thead>
            <tr>
              <th>시각</th>
              <th v-for="s in ev.series" :key="s.name">{{ s.name }}{{ ev.unit ? ` (${ev.unit})` : '' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in table" :key="i">
              <td v-for="(c, j) in r" :key="j">{{ c }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </div>
</template>

<style scoped>
.chart {
  height: 190px;
  width: 100%;
}
.tbl summary {
  font-size: 11.5px;
  color: var(--text-3);
  cursor: pointer;
}
.scroll {
  max-height: 160px;
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-mono);
  font-size: 11px;
}
th,
td {
  padding: 2px 6px;
  text-align: right;
  border-bottom: 1px solid var(--border);
}
th:first-child,
td:first-child {
  text-align: left;
}
</style>
