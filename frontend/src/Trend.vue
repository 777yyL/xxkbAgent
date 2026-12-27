<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { init, use, type ECharts } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
use([LineChart, GridComponent, LegendComponent, TooltipComponent, SVGRenderer])
const props = defineProps<{
  compact?: boolean
  labels: string[]
  series: { name: string; data: number[] }[]
}>()
const root = ref<HTMLElement>()
let chart: ECharts | undefined
function draw() {
  chart?.setOption(
    {
      animation: false,
      color: props.compact ? ['#286ef2', '#10b99c'] : ['#2768e9', '#0aab93'],
      tooltip: { trigger: 'axis', renderMode: 'richText' },
      legend: { show: !props.compact, bottom: 0 },
      grid: props.compact
        ? { left: 34, right: 18, top: 26, bottom: 32 }
        : { left: 36, right: 24, top: 25, bottom: 56 },
      xAxis: {
        type: 'category',
        data: props.labels,
        boundaryGap: !props.compact,
        ...(props.compact
          ? {
              axisTick: { show: false },
              axisLine: { show: false },
              axisLabel: {
                color: '#74869d',
                formatter: (v: string) => v.replace(/^\d{4}-0?/, '') + (v.includes('-') ? '月' : ''),
              },
            }
          : {}),
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        ...(props.compact
          ? {
              splitNumber: 4,
              splitLine: { lineStyle: { type: 'dashed', color: '#e3eaf5' } },
              axisLabel: { color: '#74869d' },
            }
          : {}),
      },
      series: props.series.map((s) => ({
        ...s,
        type: 'line',
        symbolSize: props.compact ? 7 : 9,
        smooth: props.compact ? 0 : 0.2,
        areaStyle: { opacity: props.compact ? 0 : 0.06 },
      })),
    },
    true,
  )
}
const observer = new ResizeObserver(() => chart?.resize())
onMounted(() => {
  chart = init(root.value!, undefined, { renderer: 'svg' })
  observer.observe(root.value!)
  draw()
})
watch(() => [props.labels, props.series], draw)
onUnmounted(() => {
  observer.disconnect()
  chart?.dispose()
})
</script>
<template>
  <div
    ref="root"
    class="usageChart"
    style="height: 240px; min-width: 0"
    role="img"
    :aria-label="series.map((s) => s.name + ' ' + s.data.join('、')).join('；')"
  />
</template>

<style scoped>
.usageChart :deep(svg) {
  width: 100%;
  height: 100%;
}
</style>
