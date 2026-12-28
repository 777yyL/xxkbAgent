<script setup lang="ts">
import CoverageTrend from './CoverageTrend.vue'
import { computed, ref, onMounted, watch, onUnmounted } from 'vue'
import { api, path, ancestors, type Snapshot } from './api'
import { type Item, type Type } from './library'
import { Maximize, ArrowUpRight, Files, FilePlus2, RefreshCw, Eye, Download } from '@lucide/vue'
const props = defineProps<{ data: Snapshot; items: Item[]; types: Type[] }>()
const emit = defineEmits(['show'])
const group = ref(''),
  biz = ref(''),
  range = ref<'year' | 'quarter' | 'month' | number>('year'),
  root = ref<HTMLElement>(),
  title = ref(''),
  chosen = ref<Item[]>([]),
  show = ref(false)
const usage = ref<{ id: string; action: string; month: string; total: number }[]>([]),
  error = ref('')
const staff = ref<{ actor: string; channel: string; views: number; downloads: number; searches: number }[]>(
  [],
)
const grain = ref('月')
// Activity is grouped by Shanghai calendar month by the metrics endpoint.
const clock = ref(Date.now())
const localDate = (time: number) => new Date(time + 8 * 3600000).toISOString()
const today = computed(() => localDate(clock.value).slice(0, 10))
const year = computed(() => Number(today.value.slice(0, 4)))
const month = computed(() => Number(today.value.slice(5, 7)))
const quarter = computed(() => Math.ceil(month.value / 3))
const days = computed(() => (typeof range.value === 'number' ? range.value : 365))
const spanLabel = computed(() =>
  typeof range.value === 'number' ? '期间' : { year: '本年', quarter: '本季', month: '本月' }[range.value],
)
const grains = computed(() =>
  range.value === 'month' ? ['月'] : range.value === 'quarter' ? ['月', '季'] : ['月', '季', '年'],
)
const startTime = computed(() => {
  if (typeof range.value === 'number') return clock.value - range.value * 86400000
  const first =
    range.value === 'year' ? 0 : range.value === 'quarter' ? (quarter.value - 1) * 3 : month.value - 1
  return Date.UTC(year.value, first, 1) - 8 * 3600000
})
const metrics = computed(() => {
  const firstMonth = localDate(startTime.value).slice(0, 7)
  return usage.value.filter((m) => m.month >= firstMonth)
})
function period(time: number) {
  const ym = localDate(time).slice(0, 7)
  if (grain.value === '年') return ym.slice(0, 4)
  if (grain.value === '季') return ym.slice(0, 4) + ' Q' + Math.ceil(Number(ym.slice(5)) / 3)
  return ym
}
const trend = computed(() => {
  const buckets = new Map<string, { name: string; created: Item[]; updated: Item[] }>()
  const start = startTime.value
  const cursor = new Date(localDate(start).slice(0, 7) + '-01T00:00:00Z')
  while (cursor.toISOString().slice(0, 7) <= today.value.slice(0, 7)) {
    const name = period(cursor.getTime())
    buckets.set(name, { name, created: [], updated: [] })
    cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  }
  for (const i of current.value) {
    for (const kind of ['created', 'updated'] as const) {
      const t = kind === 'created' ? i.published_at : i.updated_at
      if (!t || Date.parse(t) < start || (kind === 'updated' && i.revision < 2)) continue
      const name = period(Date.parse(t))
      if (!buckets.has(name)) buckets.set(name, { name, created: [], updated: [] })
      buckets.get(name)![kind].push(i)
    }
  }
  return [...buckets.values()].sort((a, b) => a.name.localeCompare(b.name))
})
const created = computed(() => trend.value.flatMap((t) => t.created))
const updated = computed(() => trend.value.flatMap((t) => t.updated))
let requestId = 0
async function refresh() {
  const id = ++requestId
  clock.value = Date.now()
  error.value = ''
  if (!grains.value.includes(grain.value)) grain.value = '月'
  try {
    const [records, people] = await Promise.all([
      api<typeof usage.value>('metrics?days=' + days.value),
      props.data.admin ? api<typeof staff.value>('analytics?days=' + days.value) : Promise.resolve([]),
    ])
    if (id !== requestId) return
    usage.value = records
    staff.value = people
  } catch (e) {
    if (id === requestId) {
      usage.value = []
      staff.value = []
      error.value = (e as Error).message
    }
  }
}
onMounted(refresh)
watch([range, () => props.data], refresh)
const groups = computed(() => props.data.nodes.filter((n) => n.kind === 'industry' && n.active))
const businesses = computed(() =>
  props.data.nodes.filter(
    (n) => n.kind === 'business' && n.active && (!group.value || n.parent_id === group.value),
  ),
)
const visible = computed(() =>
  groups.value.flatMap((industry, index) => {
    const rows = businesses.value.filter(
      (n) => n.parent_id === industry.id && (!biz.value || biz.value === n.id),
    )
    return rows.map((n, j) => ({ ...n, industry: industry.name, index, span: j === 0 ? rows.length : 0 }))
  }),
)
const matrixRows = computed(() => [
  ...visible.value,
  { id: '', name: '去重合计', industry: '', span: 0, index: 0 },
])
const covered = computed(() =>
  props.items.filter((i) => visible.value.some((n) => i.locations.includes(n.id))),
)
const current = computed(() => (group.value || biz.value ? covered.value : props.items))
const common = computed(() =>
  props.items.filter((i) =>
    props.data.nodes.some((n) => n.kind === 'common' && i.directory_id && i.locations.includes(n.id)),
  ),
)
const columns = computed(() => {
  const core = ['解决方案', '软硬件配单', '项目案例', '政策与机会点']
  const allBusinesses = new Set(props.data.nodes.filter((n) => n.kind === 'business').map((n) => n.id))
  const used = new Set(
    props.items.filter((i) => i.locations.some((id) => allBusinesses.has(id))).map((i) => i.type_id),
  )
  const assigned = new Set(props.items.map((i) => i.type_id))
  const order = (name: string) => (core.includes(name) ? core.indexOf(name) : core.length)
  return props.types
    .filter((t) => used.has(t.id) || (t.enabled && (core.includes(t.name) || !assigned.has(t.id))))
    .sort((a, b) => order(a.name) - order(b.name))
})
function cell(id: string, type = '') {
  return covered.value.filter((i) => (!id || i.locations.includes(id)) && (!type || i.type_id === type))
}
const heatColors = ['#f1f4f9', '#e4efff', '#c6ddff', '#92bcff', '#5493f7', '#2064db']
const colors = ['#286ef2', '#10b99c', '#8564ed', '#ffa344', '#74bdea', '#d96b99', '#657ba7']
function heat(key: string, type: string) {
  if (!key || !type) return
  const n = cell(key, type).length
  return {
    backgroundColor: heatColors[n ? Math.min(n + 1, 5) : 0],
    color: n > 2 ? 'white' : n ? '#1f4d94' : '#889ab1',
  }
}
const sparks = computed(() => {
  const end = new Date(localDate(clock.value))
  const length =
    range.value === 'year'
      ? month.value
      : range.value === 'quarter'
        ? ((month.value - 1) % 3) + 1
        : range.value === 'month'
          ? 1
          : Math.min(12, Math.ceil(days.value / 30))
  const months = Array.from({ length }, (_, j) => {
    const d = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - j, 1))
    return d.toISOString().slice(0, 7)
  }).reverse()
  const ids = new Set(current.value.map((i) => i.id))
  const values = months.map((m) => [
    current.value.filter((i) => i.published_at && localDate(Date.parse(i.published_at)).slice(0, 7) <= m)
      .length,
    created.value.filter((i) => localDate(Date.parse(i.published_at)).startsWith(m)).length,
    updated.value.filter((i) => localDate(Date.parse(i.updated_at)).startsWith(m)).length,
    ...['view', 'download'].map((action) =>
      metrics.value.reduce(
        (v, r) => v + (r.month === m && r.action === action && ids.has(r.id) ? r.total : 0),
        0,
      ),
    ),
  ])
  return [0, 1, 2, 3, 4].map((k) => {
    const peak = Math.max(1, ...values.map((v) => v[k]))
    return values
      .map((v, j) => (j * 100) / Math.max(1, months.length - 1) + ',' + (38 - (32 * v[k]) / peak))
      .join(' ')
  })
})
function drill(label: string, items: Item[]) {
  title.value = label
  chosen.value = items
  show.value = true
}
function count(action: string, list = current.value) {
  return metrics.value.reduce(
    (sum, m) => sum + (m.action === action && list.some((i) => i.id === m.id) ? m.total : 0),
    0,
  )
}
const rankBy = ref<'download' | 'view'>('download')
const ranking = computed(() =>
  current.value
    .map((i) => ({ i, n: count(rankBy.value, [i]) }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 8),
)
const byIndustry = computed(() => !group.value && !biz.value)
function chooseIndustry(id: string) {
  group.value = id
  biz.value = ''
}
const totals = computed(() => {
  const entries = (byIndustry.value ? groups.value : visible.value).map((n) => ({
    id: n.id,
    name: n.name,
    list: [] as Item[],
  }))
  for (const item of covered.value) {
    const primary = ancestors(props.data.nodes, item.directory_id)
    const target =
      entries.find((e) => primary.some((n) => n.id === e.id)) ??
      entries.find((e) => item.locations.includes(e.id))
    target?.list.push(item)
  }
  return entries
})
const ring = computed(() => {
  const sum = totals.value.reduce((n, g) => n + g.list.length, 0)
  let offset = 0
  return totals.value.map((g, index) => {
    const length = sum ? (g.list.length * 100) / sum : 0
    const arc = { offset, length, color: colors[index % colors.length] }
    offset += length
    return arc
  })
})
function detail(i: Item) {
  const tab = window.open('/?item=' + encodeURIComponent(i.id), '_blank')
  if (tab) {
    tab.opener = null
    return
  }
  // Fall back to the existing detail panel when popups are blocked.
  show.value = false
  emit('show', i)
}
const fullscreen = ref(false)
function syncFullscreen() {
  fullscreen.value = document.fullscreenElement === root.value
}
onMounted(() => document.addEventListener('fullscreenchange', syncFullscreen))
onUnmounted(() => document.removeEventListener('fullscreenchange', syncFullscreen))
async function full() {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await root.value?.requestFullscreen()
}
</script>
<template>
  <div ref="root" class="panorama">
    <div class="row">
      <div>
        <h1>{{ fullscreen ? '河南行销智库 · ' : '' }}知识全景</h1>
        <small
          >河南省　/　数据截至 {{ year }} 年 {{ month }} 月
          {{ Number(today.slice(8)) }} 日　·　当前在架</small
        >
      </div>
      <span class="spacer" /><select aria-label="行业" v-model="group" @change="biz = ''">
        <option value="">全部行业</option>
        <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.name }}</option>
      </select>
      <select aria-label="业务" v-model="biz">
        <option value="">全部业务</option>
        <option v-for="b in businesses" :key="b.id" :value="b.id">{{ b.name }}</option>
      </select>
      <select aria-label="统计周期" v-model="range">
        <option value="year">{{ year }} 年度</option>
        <option value="quarter">{{ year }} 年第{{ '一二三四'[quarter - 1] }}季度</option>
        <option value="month">{{ year }} 年 {{ month }} 月</option>
        <option :value="30">近 30 天</option>
        <option :value="90">近 90 天</option>
        <option :value="365">近一年</option>
      </select>
      <button class="primary" @click="full"><Maximize />{{ fullscreen ? '退出全屏' : '全屏汇报' }}</button>
    </div>
    <p v-if="error">{{ error }}</p>
    <div class="stats">
      <button
        v-for="(c, j) in [
          {
            n: '知识总量',
            list: current,
            v: current.length,
            note: new Set(visible.map((n) => n.index)).size + ' 个行业 · ' + visible.length + ' 个业务',
          },
          { n: spanLabel + '新增', list: created, v: created.length, note: '首次发布' },
          { n: spanLabel + '更新', list: updated, v: updated.length, note: '按资料去重' },
          { n: spanLabel + '浏览量', list: current, v: count('view'), note: '次浏览' },
          { n: spanLabel + '下载量', list: current, v: count('download'), note: '次下载' },
        ]"
        :key="c.n"
        class="card"
        @click="drill(c.n, c.list)"
      >
        <small
          ><component :is="[Files, FilePlus2, RefreshCw, Eye, Download][j]" :style="{ color: colors[j] }" />{{
            c.n
          }}</small
        ><b>{{ c.v.toLocaleString('zh-CN') }}</b
        ><small>{{ c.note }}</small>
        <svg v-if="sparks[j].includes(' ')" class="spark" viewBox="0 0 100 44" aria-hidden="true">
          <defs>
            <linearGradient :id="'fade' + j" x2="0" y2="1">
              <stop :stop-color="colors[j]" stop-opacity=".24" />
              <stop offset="1" :stop-color="colors[j]" stop-opacity="0" />
            </linearGradient>
          </defs>
          <polygon :points="'0,44 ' + sparks[j] + ' 100,44'" :fill="'url(#fade' + j + ')'" />
          <polyline
            :points="sparks[j]"
            fill="none"
            :stroke="colors[j]"
            stroke-width="2"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
    <div class="pgrid">
      <section class="card matrix overflow" :style="{ '--row-count': Math.max(15, matrixRows.length) }">
        <div class="row">
          <h2>知识覆盖矩阵</h2>
          <span class="spacer" /><small>少</small
          ><i v-for="color in heatColors" :key="color" :style="{ background: color }" /><small>多</small>
        </div>
        <table :class="{ compactColumns: columns.length <= 5 }">
          <thead>
            <tr>
              <th>行业</th>
              <th>业务</th>
              <th v-for="t in columns" :key="t.id">{{ t.name }}</th>
              <th>合计</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in matrixRows" :key="b.id">
              <td
                v-if="b.span"
                :rowspan="b.span"
                class="groupName"
                :style="{
                  background: colors[b.index % colors.length] + '11',
                  color: colors[b.index % colors.length],
                }"
              >
                <button class="scopeLink" @click="chooseIndustry(groups[b.index].id)">
                  {{ b.industry }}
                </button>
              </td>
              <td :colspan="b.id ? 1 : 2">
                <button v-if="b.id" class="scopeLink" @click="biz = b.id">{{ b.name }}</button><template
                  v-else
                  >{{ b.name }}</template
                >
              </td>
              <td v-for="t in [...columns, { id: '', name: '全部' }]" :key="t.id">
                <button
                  :style="heat(b.id, t.id)"
                  :aria-label="b.name + ' ' + t.name + ' ' + cell(b.id, t.id).length + ' 份'"
                  :class="{ active: cell(b.id, t.id).length > 0 }"
                  @click="drill(b.name + ' · ' + t.name, cell(b.id, t.id))"
                >
                  {{ cell(b.id, t.id).length }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <small>截至当前 · 点击数字查看资料。跨业务引用在合计中去重，通用知识单独统计。</small>
      </section>
      <div>
        <section class="card pad">
          <div class="row">
            <h2>{{ byIndustry ? '行业' : '业务' }}知识分布</h2>
            <span class="spacer" /><small>按主目录</small>
          </div>
          <div class="distribution">
            <div class="ring">
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <circle
                  v-if="!ring.some((r) => r.length)"
                  cx="100"
                  cy="100"
                  r="85"
                  fill="none"
                  stroke="#e8eef8"
                  stroke-width="25"
                />
                <template v-for="(arc, j) in ring" :key="j">
                  <circle
                    v-if="arc.length"
                    cx="100"
                    cy="100"
                    r="85"
                    fill="none"
                    :stroke="arc.color"
                    stroke-width="25"
                    pathLength="100"
                    :stroke-dasharray="arc.length - Math.min(0.55, arc.length / 3) + ' 100'"
                    :stroke-dashoffset="-arc.offset"
                  />
                </template>
              </svg>
              <b>{{ covered.length }}<small>行业资料</small></b>
            </div>
            <div class="keys" :style="{ '--entries': totals.length }">
              <button
                class="line"
                v-for="(g, j) in totals"
                :key="g.id"
                @click="byIndustry ? chooseIndustry(g.id) : (biz = g.id)"
              >
                <i :style="{ background: colors[j % colors.length] }" />{{ g.name
                }}<span class="spacer" /><b>{{ g.list.length }}</b>
              </button>
            </div>
          </div>
          <button class="line" @click="drill('全省通用知识', common)">
            通用知识<span class="spacer" />{{ common.length }} 份
          </button>
        </section>
        <section class="card pad top trendBox">
          <div class="row">
            <h2>知识建设趋势</h2>
            <span class="spacer" />
            <div class="grain">
              <button v-for="v in grains" :key="v" :aria-pressed="grain === v" @click="grain = v">
                {{ v }}
              </button>
            </div>
          </div>
          <div class="chartKey">
            <i />新增 <b>{{ created.length }} 份</b><i />更新 <b>{{ updated.length }} 份</b>
          </div>
          <CoverageTrend
            v-if="created.length || updated.length"
            :rows="trend"
            @select="(r, k) => drill(r.name + (k === 'created' ? ' 新增' : ' 更新'), r[k])"
          />
          <p v-if="!created.length && !updated.length">期间无变化</p>
          <details v-if="created.length || updated.length">
            <summary>查看分期明细</summary>
            <div
              class="row top"
              v-for="r in trend.filter((t) => t.created.length || t.updated.length)"
              :key="r.name"
            >
              <b>{{ r.name }}</b>
              <button @click="drill(r.name + ' 新增', r.created)">新增 {{ r.created.length }}</button>
              <button @click="drill(r.name + ' 更新', r.updated)">更新 {{ r.updated.length }}</button>
              <progress :value="r.created.length + r.updated.length" :max="Math.max(1, current.length * 2)" />
            </div>
          </details>
        </section>
      </div>
    </div>
    <section class="card pad top rankBox">
      <div class="row">
        <h2>热门资料排行</h2>
        <span class="spacer" />
        <div class="grain">
          <button :aria-pressed="rankBy === 'download'" @click="rankBy = 'download'">下载量</button>
          <button :aria-pressed="rankBy === 'view'" @click="rankBy = 'view'">浏览量</button>
        </div>
      </div>
      <div class="ranks">
        <button v-for="(r, j) in ranking" :key="r.i.id" @click="detail(r.i)">
          <em>{{ String(j + 1).padStart(2, '0') }}</em><span>{{ r.i.title }}</span
          ><small>{{ r.n.toLocaleString('zh-CN') }} 次</small>
        </button>
      </div>
      <p v-if="!ranking.length">期间暂无{{ rankBy === 'download' ? '下载' : '浏览' }}记录</p>
    </section>
    <details v-if="data.admin" class="card pad top overflow staffDetail">
      <summary>全省运营明细 · 近 {{ days }} 天</summary>
      <table>
        <thead>
          <tr>
            <th>人员</th>
            <th>渠道</th>
            <th>浏览</th>
            <th>下载</th>
            <th>搜索</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in staff" :key="i">
            <td>{{ row.actor }}</td>
            <td>{{ row.channel }}</td>
            <td>{{ row.views }}</td>
            <td>{{ row.downloads }}</td>
            <td>{{ row.searches }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!staff.length">暂未产生使用记录</p>
    </details>
    <section v-if="show" class="mask" @click.self="show = false">
      <div class="card pad breakdown">
        <div class="row">
          <h2>{{ title }}（{{ chosen.length }} 份）</h2>
          <span class="spacer" /><button aria-label="关闭" @click="show = false">×</button>
        </div>
        <button class="line" v-for="i in chosen" :key="i.id" @click="detail(i)">
          <span>{{ i.title }}</span><small>{{ path(data.nodes, i.directory_id) }}</small
          ><ArrowUpRight />
        </button>
        <p v-if="!chosen.length">暂无对应资料</p>
      </div>
    </section>
  </div>
</template>
