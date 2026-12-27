<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Item } from './library'
const props = defineProps<{
  item: Item
  variant: number
  category: string
  common: boolean
  format: string
}>()
const gradient = useId()
const title = computed(
  () =>
    Array.from(props.item.title).slice(0, 30).join('') +
    (Array.from(props.item.title).length > 30 ? '…' : ''),
)
const size = computed(() => Math.min(49, 690 / Array.from(title.value).length))
const year = computed(() => props.item.updated_at.slice(0, 4))
const theme = computed(() => {
  if (props.item.kind === 'link') return 'link'
  if (/^XLS/.test(props.format)) return 'table'
  if (props.common) {
    if (props.format === 'DOCX') return 'form'
    if (props.category === '资质') return 'certificate'
    if (props.category === '模板库' && props.item.kind === 'file') return 'slides'
    if (props.category === '招投标资料') return 'table'
    return 'article'
  }
  if (props.item.type?.endsWith('配单')) return 'table'
  if (
    props.item.type?.includes('政策') ||
    props.format === 'DOCX' ||
    (props.item.kind === 'article' && props.item.type === '解决方案')
  )
    return 'document'
  return 'city'
})
const palette = computed(() => {
  if (props.item.type?.includes('案例'))
    return props.variant % 2 ? ['#4a2d51', '#ec9b65'] : ['#133959', '#4893b0']
  if (props.item.type !== '解决方案') return ['#08265d', '#1776e6']
  const themes = [
    ['#08265d', '#1776e6'],
    ['#282364', '#5e64df'],
    ['#16596b', '#38a1a0'],
    ['#4a2d51', '#ec9b65'],
  ]
  return themes[props.variant % themes.length]
})
const buildings = Array.from({ length: 37 }, (_, i) => ({
  x: i * 23,
  y: 365 - 105 * Math.sin(i * 8) ** 2 - (i > 20 ? 80 * Math.sin(i * 3) ** 2 : 0),
}))
const rows = computed(() => [
  ['资料类型', props.item.type || props.format],
  ['所属目录', props.category],
  ['负责人', props.item.owner],
  ['更新日期', props.item.updated_at.slice(0, 10)],
  ['版本', String(props.item.revision)],
  ['标签', props.item.tags.join('、') || '—'],
])
</script>
<template>
  <svg viewBox="0 0 800 450" class="documentArt" aria-hidden="true">
    <g v-if="theme === 'city'" fill="white">
      <defs>
        <linearGradient :id="gradient" x2="1" y2=".6">
          <stop :stop-color="palette[0]" />
          <stop offset="1" :stop-color="palette[1]" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" :fill="'url(#' + gradient + ')'" />
      <circle cx="680" cy="170" r="220" fill="#ffffff0a" />
      <circle cx="680" cy="170" r="174" stroke="#ffffff30" fill="none" />
      <g v-for="b in buildings" :key="b.x">
        <rect :x="b.x" :y="b.y" width="21" height="250" :fill="palette[0]" opacity=".5" />
        <path
          :d="'M' + (b.x + 5) + ' ' + (b.y + 7) + 'v170m8 -170v170'"
          stroke="#b7eaff"
          stroke-width="4"
          stroke-dasharray="3 7"
          opacity=".37"
        />
      </g>
      <path
        v-for="i in 15"
        :key="i"
        :d="'M-50 ' + (390 + i * 5) + 'Q330 ' + (279 + i * 11) + ' 850 ' + (374 - i * 12)"
        stroke="#a2e8ff"
        stroke-width="1.5"
        opacity=".55"
        fill="none"
      />
      <path d="M56 96H125" stroke="#9fe7ff" stroke-width="6" />
      <text x="55" y="66" font-size="21">{{ category }}行业 / {{ item.type }}</text>
      <text x="53" y="182" :font-size="size" font-weight="700">{{ title }}</text>
      <text x="56" y="240" font-size="23" fill="#dfefff">河南行销智库 · {{ year }}</text>
    </g>
    <g v-else-if="theme === 'slides'">
      <rect width="800" height="450" :fill="variant % 2 ? '#334186' : '#123f91'" />
      <path
        v-for="i in 26"
        :key="i"
        :d="'M' + (173 + i * 12) + ' 460Q' + (666 - i * 6) + ' 315 820 ' + (-115 + i * 17)"
        fill="none"
        stroke="#7eeaff"
        opacity=".5"
        stroke-width="3"
      />
      <path d="M56 133h83" stroke="#8de4ff" stroke-width="6" />
      <text x="55" y="213" fill="white" :font-size="Math.min(47, size)" font-weight="700">{{ title }}</text>
      <text x="56" y="280" fill="#c7e5ff" font-size="24">河南行销智库 / {{ year }}</text>
    </g>
    <g v-else-if="theme === 'form'">
      <text x="54" y="111" :font-size="Math.min(size, 38)" fill="#8155dd" font-weight="700">{{ title }}</text>
      <path d="M54 145H746" stroke="#8155dd" stroke-width="3" />
      <text x="55" y="210" font-size="30" fill="#34445c" font-weight="600">{{ item.type || category }}</text>
      <g v-for="(row, j) in rows.slice(1, 4)" :key="j" :transform="'translate(55 ' + (268 + j * 54) + ')'">
        <text font-size="24" fill="#254160">0{{ j + 1 }}　{{ row.join('　') }}</text>
        <path d="M420 0H690" stroke="#c9d6ec" stroke-width="2" />
      </g>
    </g>
    <g v-else-if="theme === 'certificate'">
      <rect width="800" height="450" fill="#fffbf0" />
      <rect x="34" y="27" width="732" height="396" fill="none" stroke="#c7a361" stroke-width="4" />
      <rect x="46" y="39" width="708" height="372" fill="none" stroke="#c7a361" />
      <g transform="translate(400,115)">
        <path d="M-25 16L-40 70 -13 56 0 74 9 23 25 14 42 70 16 57 4 72" fill="#caa456" />
        <circle r="39" fill="#ebcc84" stroke="#c49b4d" stroke-width="5" />
        <path d="M0 -25L8 -8 26 -6 13 7 16 25 0 16 -16 25 -13 7 -26 -6 -8 -8Z" fill="#fff1cd" />
      </g>
      <text
        x="400"
        y="262"
        text-anchor="middle"
        :font-size="Math.min(48, size)"
        font-weight="700"
        fill="#775427"
      >
        {{ title }}
      </text>
      <text x="400" y="320" text-anchor="middle" font-size="23" fill="#99743c">资 质 目 录 / {{ year }}</text>
    </g>
    <g v-else-if="theme === 'table'" :transform="common ? 'translate(11 26)' : ''">
      <text
        x="44"
        :y="common ? 86 : 55"
        :font-size="Math.min(size, common ? 30 : 31)"
        fill="#12684f"
        font-weight="700"
      >
        {{ title }}
      </text>
      <g
        v-for="(row, j) in [['项目', '资料信息'], ...rows]"
        :key="j"
        :transform="'translate(44 ' + (112 + j * 45) + ')'"
      >
        <rect
          :width="common ? 690 : 712"
          height="45"
          :fill="
            !j
              ? common
                ? '#168463'
                : variant % 2
                  ? '#133959'
                  : '#126953'
              : j % 2
                ? common
                  ? '#e7f5ef'
                  : '#eef7f4'
                : common
                  ? '#f6fbf9'
                  : '#f9fcfb'
          "
        />
        <text
          v-for="(v, k) in row"
          :key="k"
          :x="k ? 240 : 20"
          y="31"
          font-size="22"
          :fill="j ? '#254160' : 'white'"
        >
          {{ (v || '—').slice(0, k ? 20 : 9) }}
        </text>
      </g>
    </g>
    <g v-else-if="theme === 'document'" fill="#184ea6">
      <text x="400" y="66" text-anchor="middle" font-size="20">河 南 行 销 智 库 · 业 务 参 考</text>
      <path d="M68 92H732" stroke="#428cea" stroke-width="4" />
      <text x="400" y="165" text-anchor="middle" :font-size="Math.min(36, size)" font-weight="700">
        {{ title }}
      </text>
      <text v-for="(v, j) in rows.slice(0, 4)" :key="j" x="68" :y="220 + j * 48" font-size="23">
        {{ v.join('　') }}
      </text>
    </g>
    <g v-else :fill="theme === 'link' ? '#593ca3' : '#076c66'">
      <rect width="800" height="450" :fill="theme === 'link' ? '#f0edff' : '#e2f6f2'" />
      <circle v-for="r in [220, 162]" :key="r" cx="698" cy="402" :r="r" opacity=".06" />
      <text x="48" y="180" :font-size="size" font-weight="700">{{ title }}</text>
      <text x="50" y="246" font-size="25">
        {{ (item.tags.join(' / ') || item.type || format).slice(0, 22) }}
      </text>
      <text x="48" y="375" font-size="24">
        {{ theme === 'link' ? '外部链接 ↗' : '经验分享 / ' + category }}
      </text>
      <g v-if="theme === 'link'" stroke="#8265db" fill="none" stroke-width="9">
        <circle cx="671" cy="327" r="71" />
        <ellipse cx="671" cy="327" rx="33" ry="71" />
        <path d="M600 327h142" />
      </g>
      <g v-else transform="rotate(10 665 330)">
        <rect
          x="603"
          y="256"
          width="116"
          height="144"
          rx="12"
          fill="white"
          stroke="#49b9a2"
          stroke-width="7"
        />
        <path d="M625 287h70M625 310h44M628 350l17 16 42-37" fill="none" stroke="#2ba08e" stroke-width="9" />
      </g>
    </g>
  </svg>
</template>
<style scoped>
.documentArt {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: white;
  font-weight: 400;
}
</style>
