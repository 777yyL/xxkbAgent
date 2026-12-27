<script setup lang="ts">
import { computed } from 'vue'
import type { Item } from './library'
type Bucket = { name: string; created: Item[]; updated: Item[] }
const props = defineProps<{ rows: Bucket[] }>()
const emit = defineEmits<{ select: [row: Bucket, key: 'created' | 'updated'] }>()
const series = [
  { key: 'created', label: '新增', color: '#286ef2' },
  { key: 'updated', label: '更新', color: '#10b99c' },
] as const
const top = computed(() =>
  Math.max(
    4,
    4 * Math.ceil(Math.max(...props.rows.flatMap((r) => [r.created.length, r.updated.length])) / 4),
  ),
)
const x = (index: number) => (props.rows.length > 1 ? 36 + (index * 318) / (props.rows.length - 1) : 190)
const y = (count: number) => 190 - (count * 164) / top.value
function label(name: string) {
  if (name.includes('Q')) return name.split(' ')[1]
  if (name.includes('-')) return Number(name.slice(-2)) + '月'
  return name + '年'
}
</script>
<template>
  <svg class="coveragePlot" viewBox="0 0 380 230" font-size="12" fill="#72849d" aria-label="新增和更新趋势">
    <g v-for="i in 5" :key="i" :transform="'translate(0 ' + (26 + (i - 1) * 41) + ')'">
      <path d="M32 0H358" stroke="#e3eaf5" stroke-dasharray="4 4" />
      <text x="23" y="4" text-anchor="end">{{ (top * (5 - i)) / 4 }}</text>
    </g>
    <text v-for="(row, i) in rows" :key="row.name" :x="x(i)" y="214" text-anchor="middle">
      {{ label(row.name) }}
    </text>
    <g v-for="(s, j) in series" :key="s.key">
      <polyline
        v-if="rows.length > 1"
        :points="rows.map((r, i) => x(i) + ',' + y(r[s.key].length)).join(' ')"
        fill="none"
        :stroke="s.color"
        stroke-width="2.8"
        stroke-linejoin="round"
      />
      <g
        v-for="(r, i) in rows"
        :key="r.name"
        role="button"
        tabindex="0"
        @click="emit('select', r, s.key)"
        @keydown.enter="emit('select', r, s.key)"
        @keydown.space.prevent="emit('select', r, s.key)"
      >
        <title>{{ r.name }} {{ s.label }} {{ r[s.key].length }} 份</title>
        <rect
          v-if="rows.length === 1"
          :x="146 + 46 * j"
          :y="y(r[s.key].length)"
          width="40"
          :height="190 - y(r[s.key].length)"
          rx="4"
          :fill="s.color"
        />
        <circle
          v-else
          :cx="x(i)"
          :cy="y(r[s.key].length)"
          r="3.6"
          fill="white"
          :stroke="s.color"
          stroke-width="2"
        />
      </g>
    </g>
  </svg>
</template>
<style scoped>
.coveragePlot {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
  margin: 12px auto 0;
}
.coveragePlot [role='button'] {
  cursor: pointer;
}
.coveragePlot [role='button']:hover circle {
  r: 5px;
}
:fullscreen .coveragePlot {
  height: clamp(120px, calc(34vh - 115px), 270px);
  margin-top: 0;
}
</style>
