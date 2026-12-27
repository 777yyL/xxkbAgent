<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
const Trend = defineAsyncComponent(() => import('./Trend.vue'))
import { computed, ref, watch } from 'vue'
import { ShieldCheck, GraduationCap, Landmark, TrainFront } from '@lucide/vue'
import { api, path, type Snapshot } from './api'
import type { Item } from './library'
const props = defineProps<{ data: Snapshot; items: Item[]; page: string }>()
const emit = defineEmits(['reload', 'action', 'navigate'])
const folder = ref('')
const tab = ref('精选推荐'),
  q = ref(''),
  selected = ref(''),
  error = ref('')
const groups = computed(() => props.data.nodes.filter((n) => n.kind === 'industry'))
const current = computed(() => groups.value.find((n) => n.id === selected.value) || groups.value[0])
const docs = (id: string) => props.items.filter((i) => i.locations.includes(id))
const rows = computed(() =>
  props.items
    .filter(
      (i) =>
        i.title.includes(q.value) &&
        (tab.value !== '目录置顶' || !folder.value || i.directory_id === folder.value),
    )
    .sort((a, b) =>
      tab.value === '精选推荐'
        ? (a.featured || 101) - (b.featured || 101)
        : Number(b.pinned) - Number(a.pinned),
    ),
)
const staff = ref<{ actor: string; channel: string; views: number; downloads: number; searches: number }[]>(
  [],
)
const days = ref(30)
const metrics = ref<{ id: string; month: string; action: string; total: number }[]>([])
const months = computed(() => [...new Set(metrics.value.map((m) => m.month))].sort())
const totals = computed(() => {
  const map = new Map<string, number>()
  for (const m of metrics.value) {
    for (const key of [m.action + ':month:' + m.month, m.action + ':item:' + m.id])
      map.set(key, (map.get(key) || 0) + m.total)
  }
  return map
})
function total(action: string, month?: string, id?: string) {
  return totals.value.get(action + (month ? ':month:' + month : ':item:' + id)) || 0
}
const hot = computed(() =>
  props.items
    .map((i) => ({
      title: i.title,
      id: i.id,
      views: total('view', undefined, i.id),
      downloads: total('download', undefined, i.id),
    }))
    .filter((r) => r.views + r.downloads)
    .sort((a, b) => b.downloads - a.downloads || b.views - a.views)
    .slice(0, 5),
)
const members = computed(() => props.data.accounts.filter((a) => a.industries.includes(current.value?.id)))
const featured = computed(() =>
  props.items.filter((i) => i.featured).sort((a, b) => a.featured! - b.featured!),
)
let request = 0
async function load() {
  const seq = ++request
  error.value = ''
  staff.value = []
  metrics.value = []
  try {
    const [users, activity] = await Promise.all([
      api<typeof staff.value>('analytics?days=' + days.value),
      api<typeof metrics.value>('metrics?days=' + days.value),
    ])
    if (seq !== request) return
    staff.value = users
    metrics.value = activity
  } catch (e) {
    if (seq === request) error.value = String(e)
  }
}
watch(
  [days, () => props.data],
  () => {
    if (props.page === '运营统计') load()
  },
  { immediate: true },
)
async function save(id: string, event: Event) {
  const f = new FormData(event.target as HTMLFormElement)
  try {
    const file = f.get('image') as File
    let image: string | null | undefined = f.has('remove') ? null : undefined
    if (file?.size) {
      if (file.size > 5000000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
        throw Error('请选择 5 MB 以内的 PNG、JPEG 或 WebP 图片')
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 192
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 192, 192)
      const scale = 192 / Math.max(bitmap.width, bitmap.height)
      const w = bitmap.width * scale,
        h = bitmap.height * scale
      ctx.drawImage(bitmap, (192 - w) / 2, (192 - h) / 2, w, h)
      bitmap.close()
      image = canvas.toDataURL('image/jpeg', 0.85).split(',')[1]
    }
    await api('industry-cover', {
      image,
      id,
      version: props.data.version,
      icon: Number(f.get('icon')),
      description: f.get('description'),
    })
    error.value = '已保存'
    emit('reload')
  } catch (e) {
    error.value = String(e)
  }
}
</script>
<template>
  <p v-if="error" class="notice">{{ error }}</p>
  <template v-if="page === '运营统计'">
    <div class="row">
      <select v-model="days">
        <option v-for="d in [7, 30, 90, 365]" :key="d" :value="d">近 {{ d }} 天</option></select
      ><span class="spacer" /><button @click="emit('navigate', '知识全景')">查看知识全景 ↗</button>
    </div>
    <div class="summaryCards">
      <div class="card pad">
        在架资料　<strong>{{ items.length }}</strong>
      </div>
      <div
        class="card pad"
        v-for="(label, k) in { views: '浏览量', downloads: '下载量', searches: '搜索量' }"
        :key="k"
      >
        {{ label }}　<strong>{{ staff.reduce((n, r) => n + r[k], 0) }}</strong>
      </div>
    </div>
    <div class="reportGrid">
      <section class="card pad">
        <h2>月度使用趋势</h2>
        <small>仅显示期间内有记录的月份</small>
        <Trend
          v-if="months.length"
          :labels="months"
          :series="[
            { name: '浏览', data: months.map((m) => total('view', m)) },
            { name: '下载', data: months.map((m) => total('download', m)) },
          ]"
        />
        <p v-if="!months.length">期间暂无记录</p>
      </section>
      <section class="card pad">
        <h2>热门资料</h2>
        <small>在架资料 · 按下载量、浏览量排序</small>
        <div v-for="i in hot" :key="i.id" class="line">
          {{ i.title }}<span class="spacer" /><small>{{ i.views }} 浏览 · {{ i.downloads }} 下载</small>
        </div>
        <p v-if="!hot.length">期间暂无记录</p>
      </section>
    </div>
    <section class="card pad overflow">
      <h2>人员使用明细</h2>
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
          <tr v-for="(r, j) in staff" :key="j">
            <td>{{ r.actor }}</td>
            <td>{{ r.channel }}</td>
            <td>
              {{ r.views }}　<progress :value="r.views" :max="Math.max(1, ...staff.map((s) => s.views))" />
            </td>
            <td>{{ r.downloads }}</td>
            <td>{{ r.searches }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!staff.length">期间暂无记录</p>
    </section>
  </template>
  <template v-else-if="page === '行业与业务'">
    <div class="summaryCards sectorCards">
      <button
        v-for="(g, j) in groups"
        :key="g.id"
        :class="{ active: g === current }"
        @click="selected = g.id"
      >
        <component
          class="blue"
          :is="[ShieldCheck, GraduationCap, Landmark, TrainFront][g.cover?.icon ?? j % 4]"
        /><b>{{ g.name }}</b
        ><small
          >{{ data.nodes.filter((n) => n.parent_id === g.id).length }} 个业务　{{
            docs(g.id).length
          }}
          份资料{{ g.active ? '' : ' · 已停用' }}</small
        >
      </button>
    </div>
    <section class="card pad" v-if="current">
      <div class="row catalogBanner">
        <h2>{{ current.name }}</h2>
        {{ current.cover?.description }}<span class="spacer" /><button
          @click="emit('navigate', '组织目录', current.id)"
        >
          管理目录
        </button>
      </div>
      <h3>业务管理</h3>
      <button
        class="line"
        v-for="n in data.nodes.filter((n) => n.parent_id === current?.id)"
        :key="n.id"
        @click="emit('navigate', '组织目录', n.id)"
      >
        {{ n.name }}<span class="spacer" /><progress
          :max="docs(current.id).length || 1"
          :value="docs(n.id).length"
        />
        {{ docs(n.id).length }} 份　{{ n.active ? '启用中' : '已停用' }}　›
      </button>
    </section>
    <section class="card pad">
      <div class="row">
        <h2>行业人员</h2>
        <span class="spacer" /><button @click="emit('navigate', '人员与权限')">管理人员</button>
      </div>
      <span class="pill" v-for="a in members" :key="a.id">{{ a.display_name }}</span><small
        v-if="!members.length"
        >暂无成员</small
      >
    </section>
  </template>
  <section v-else class="card pad">
    <div class="typeTabs">
      <button
        v-for="v in ['精选推荐', '目录置顶', '行业封面']"
        :key="v"
        class="plain"
        :class="{ current: v === tab }"
        @click="tab = v"
      >
        {{ v }}
      </button>
    </div>
    <template v-if="tab === '行业封面'"
      ><form
        class="line row"
        v-for="(g, j) in groups"
        :key="g.id + data.version"
        @submit.prevent="save(g.id, $event)"
      >
        <b>{{ g.name }}</b><img
          v-if="g.cover?.image"
          width="50"
          :src="'data:image/jpeg;base64,' + g.cover.image"
          alt="当前封面"
        /><label v-if="g.cover?.image" class="check"><input name="remove" type="checkbox" />恢复图标</label
        ><input
          name="image"
          type="file"
          aria-label="上传封面"
          accept="image/png,image/jpeg,image/webp"
          style="max-width: 210px"
        /><label
          class="check"
          v-for="(icon, k) in [ShieldCheck, GraduationCap, Landmark, TrainFront]"
          :key="k"
          ><input type="radio" name="icon" :value="k" :checked="(g.cover?.icon ?? j % 4) === k" /><component
            :is="icon" /></label
        ><input
          name="description"
          :value="g.cover?.description"
          placeholder="行业介绍"
          maxlength="48"
        /><button class="primary">保存</button>
      </form></template
    >
    <div v-else class="opGrid">
      <section>
        <h3>{{ tab === '精选推荐' ? '首页精选推荐' : '目录置顶资料' }}</h3>
        <select aria-label="置顶目录" v-if="tab === '目录置顶'" v-model="folder">
          <option value="">全部目录</option>
          <option v-for="id in new Set(items.map((i) => i.directory_id))" :key="id" :value="id">
            {{ path(data.nodes, id) }}
          </option></select
        ><input placeholder="搜索知识名称" v-model="q" />
        <div class="line" v-for="i in rows" :key="i.id">
          <b>{{ i.title }}</b><span class="spacer" /><small>{{ path(data.nodes, i.directory_id) }}</small
          ><button v-if="tab === '精选推荐'" @click="emit('action', i, 'feature')">
            {{ i.featured ? '精选 ' + i.featured : '设为精选' }}</button
          ><button v-else @click="emit('action', i, 'pin')">{{ i.pinned ? '取消置顶' : '置顶' }}</button>
        </div>
        <p v-if="!rows.length">暂无匹配资料</p>
      </section>
      <section class="pad">
        <h3>{{ tab === '精选推荐' ? '首页展示顺序' : '已置顶资料' }}</h3>
        <div
          class="line"
          v-for="(i, j) in tab === '精选推荐'
            ? featured
            : items.filter((i) => i.pinned && (!folder || i.directory_id === folder))"
          :key="i.id"
        >
          <b class="blue">{{ j + 1 }}</b>{{ i.title }}
        </div>
        <small v-if="tab === '精选推荐' ? !featured.length : !items.some((i) => i.pinned)">暂无设置</small>
      </section>
    </div>
  </section>
</template>

<style scoped>
.sectorCards {
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
}
.sectorCards button {
  display: grid;
  grid-template-columns: auto 1fr;
  text-align: left;
  gap: 12px;
}
.sectorCards small {
  grid-column: span 2;
}
.sectorCards .active {
  background: #edf4ff;
}
.reportGrid,
.opGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  align-items: start;
}
.opGrid {
  grid-template-columns: 2fr 1fr;
}
.opGrid section:last-child {
  background: #f5f8fe;
  border-radius: 12px;
  margin-top: 12px;
}
.line {
  overflow-wrap: anywhere;
}
.line small,
.line button {
  flex-shrink: 0;
}
.month {
  margin-top: 16px;
}
.month progress {
  flex: 1;
}
@media (max-width: 950px) {
  .reportGrid,
  .opGrid {
    grid-template-columns: 100%;
  }
  .line {
    flex-wrap: wrap;
  }
}
</style>
