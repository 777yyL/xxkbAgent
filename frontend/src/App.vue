<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, nextTick } from 'vue'
import {
  BookOpen,
  Search,
  Sparkles,
  ChevronDown,
  Home,
  Library,
  ChartColumn,
  MessageSquare,
  Star,
  Settings,
  Plug,
  UploadCloud,
  Trash2,
  Tags,
  Users,
  FolderTree,
  ScrollText,
  PanelTop,
  RefreshCw,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Activity,
} from '@lucide/vue'
import {
  api,
  ApiError,
  roles,
  kinds,
  path,
  type Grant,
  type Identity,
  type Snapshot,
  type RecordEntry,
} from './api'
import { watchAccess } from './accessEvents'
import LibraryView from './LibraryView.vue'
import Directories from './Directories.vue'
import People from './People.vue'
import './style.css'
import './alignment.css'

const users = ref<Identity[]>([]),
  data = ref<Snapshot>(),
  logs = ref<RecordEntry[]>([])
const page = ref('首页'),
  error = ref(''),
  busy = ref(false),
  message = ref('')
const me = computed(() => data.value?.accounts.find((a) => a.id === data.value?.actor))
const managerRole = computed(() => {
  if (data.value?.admin) return '省级管理员'
  const names = [...new Set((me.value?.grants || []).map((g) => roles[g.role]))]
  return names.join('、') || '使用者'
})
const items = computed(() => [
  { name: '首页', icon: Home },
  { name: '行业知识', icon: Library },
  { name: '通用知识', icon: BookOpen },
  { name: '知识全景', icon: ChartColumn },
  { name: '智能问答', icon: MessageSquare },
  { name: 'Agent 接入', icon: Plug },
  { name: '个人中心', icon: Star },
  ...(me.value?.grants.length
    ? [
        { name: '知识管理', icon: Settings },
        { name: '批量导入', icon: UploadCloud },
      ]
    : []),
  ...(me.value?.grants.some((g) => g.role === 'admin' || g.role === 'directory')
    ? [{ name: '组织目录', icon: FolderTree }]
    : []),
  ...(data.value?.admin
    ? [
        { name: '回收站', icon: Trash2 },
        { name: '分类与标签', icon: Tags },
        { name: '行业与业务', icon: Library },
        { name: '首页运营', icon: PanelTop },
        { name: '运营统计', icon: ChartColumn },
        { name: 'Agent 接入管理', icon: Plug },
        { name: '人员与权限', icon: Users },
        { name: '操作记录', icon: ScrollText },
      ]
    : []),
  { name: '我的权限', icon: ShieldCheck },
])
const portal = computed(() => items.value.slice(0, 6))
const sections = [
  { title: '内容管理', names: ['知识管理', '组织目录', '批量导入', '回收站'] },
  { title: '知识配置', names: ['行业与业务', '分类与标签', '首页运营'] },
  { title: '系统管理', names: ['Agent 接入管理', '人员与权限', '运营统计', '操作记录'] },
]
const management = computed(() =>
  sections.flatMap((section) => section.names.flatMap((name) => items.value.filter((i) => i.name === name))),
)
const term = ref('')
async function globalSearch() {
  if (!term.value.trim() || busy.value) return
  const query = term.value.trim()
  navigate('首页')
  await nextTick()
  library.value?.search(query)
  term.value = ''
}
const inAdmin = computed(() => management.value.some((item) => item.name === page.value))
const menu = ref<HTMLDetailsElement>()
const library = ref<InstanceType<typeof LibraryView>>()
const initial = (name: string) => name.slice(-2)
let timer: number
let stream: AbortController | undefined
function startAccessStream() {
  const token = sessionStorage.getItem('hnSession')
  if (stream || !token) return
  const { signal } = (stream = new AbortController())
  void watchAccess(token, signal, async (revision) => {
    while (busy.value && !signal.aborted) await new Promise((resolve) => setTimeout(resolve, 50))
    if (signal.aborted || (revision && revision === data.value?.version)) return
    await run(async () => {
      const previous = inAdmin.value
      await refresh()
      if (previous && !inAdmin.value) {
        message.value = '管理权限已变更，已返回首页'
        clearTimeout(timer)
        timer = window.setTimeout(() => (message.value = ''), 4000)
      }
    })
    if (error.value) throw new Error(error.value)
  })
}
onUnmounted(() => stream?.abort())
async function refresh() {
  if (!sessionStorage.getItem('hnSession')) {
    try {
      users.value = await api<Identity[]>('local/users')
      return
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 403) throw e
      const result = await api<{ token: string }>('oa/session', {})
      sessionStorage.setItem('hnSession', result.token)
    }
  }
  data.value = await api<Snapshot>('workspace')
  startAccessStream()
  if (!items.value.some((i) => i.name === page.value)) page.value = '首页'
  logs.value = page.value === '操作记录' ? await api<RecordEntry[]>('audit') : []
}
async function run(task: () => Promise<void>) {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try {
    await task()
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      clear()
      users.value = await api<Identity[]>('local/users').catch(() => [])
    }
    error.value = e instanceof Error ? e.message : '服务不可用'
  } finally {
    busy.value = false
  }
}
function clear() {
  stream?.abort()
  stream = undefined
  sessionStorage.removeItem('hnSession')
  data.value = undefined
  logs.value = []
  users.value = []
  message.value = ''
  auditQuery.value = auditModule.value = auditDate.value = ''
  page.value = '首页'
}
function login(id: string) {
  run(async () => {
    const result = await api<{ token: string }>('local/login/' + id, {})
    sessionStorage.setItem('hnSession', result.token)
    await refresh()
  })
}
function logout() {
  run(async () => {
    try {
      await api('logout', {})
    } finally {
      clear()
      await refresh()
    }
  })
}
function saved() {
  message.value = '已保存'
  clearTimeout(timer)
  timer = window.setTimeout(() => (message.value = ''), 2400)
  run(refresh)
}
const directory = ref('')
function navigate(name: string, id = '') {
  directory.value = id
  if (busy.value) return
  if (menu.value) menu.value.open = false
  if (name === page.value) library.value?.reset()
  page.value = name
  window.scrollTo(0, 0)
  run(refresh)
}
const auditQuery = ref(''),
  auditDate = ref(''),
  auditModule = ref('')
function moduleName(entry: RecordEntry) {
  if (entry.action.includes('封面')) return '首页运营'
  const row = entry.changes.after || entry.changes.before
  if (row && 'oa_id' in row) return '人员与权限'
  if (row && 'kind' in row) return '组织目录'
  if (entry.action.includes('分类') || entry.action.includes('标签')) return '分类与标签'
  if (entry.action.includes('接入') || entry.action.includes('Agent')) return 'Agent 接入'
  return '知识管理'
}
const filteredLogs = computed(() =>
  logs.value.filter(
    (l) =>
      (!auditModule.value || moduleName(l) === auditModule.value) &&
      (!auditDate.value ||
        new Date(l.created_at).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }) ===
          auditDate.value) &&
      [l.action, l.display_name, describe(l.changes.before), describe(l.changes.after)]
        .join(' ')
        .toLowerCase()
        .includes(auditQuery.value.toLowerCase()),
  ),
)
function describe(row: Record<string, unknown> | null) {
  if (!row || !data.value) return '无'
  const nodes = data.value.nodes
  if ('title' in row)
    return [
      row.title,
      row.state,
      row.action,
      row.filename,
      row.description,
      row.icon === undefined ? null : '封面 ' + (Number(row.icon) + 1),
      row.directory ? path(nodes, String(row.directory)) : null,
    ]
      .filter(Boolean)
      .join(' · ')
  if ('oa_id' in row) {
    const grants = (row.grants as Grant[]).map((g) => roles[g.role] + ' · ' + path(nodes, g.directory_id))
    const groups = (row.industries as string[]).map((id) => path(nodes, id))
    return [
      row.display_name,
      row.oa_id,
      row.enabled ? '启用' : '停用',
      '所属行业　' + (groups.join('、') || '未分配'),
      '授权　' + (grants.join('、') || '使用者'),
    ].join('　')
  }
  return [
    kinds[row.kind as keyof typeof kinds],
    row.name,
    row.enabled ? '启用' : '停用',
    '上级　' + (row.parent_id ? path(nodes, row.parent_id as string) : '根目录'),
    '顺序　' + (Number(row.position) + 1),
  ].join('　')
}
onMounted(() => run(refresh))
function returnToLogin() {
  clear()
  run(refresh)
}
</script>
<template>
  <header class="mast" :class="{ office: inAdmin }">
    <button class="brand plain" @click="navigate('首页')">
      <svg width="37" height="38" viewBox="0 0 40 40">
        <path fill="#2068ed" d="M1 7l17 7v24L1 30zm21 7 17-7v23l-17 8z" />
        <path fill="#64c8fd" d="M5 3l15 6 15-6-15 17z" />
        <path fill="#164bc3" d="M1 18l17 10v10L1 30z" /></svg
      >河南行销智库
    </button>
    <template v-if="me">
      <b v-if="inAdmin">管理中心</b>
      <nav v-else>
        <button
          v-for="item in portal"
          :key="item.name"
          class="plain"
          :class="{ current: page === item.name }"
          @click="navigate(item.name)"
        >
          <Sparkles v-if="item.name === '智能问答'" />{{ item.name }}
        </button>
      </nav>
      <form class="globalFind" v-if="!inAdmin && page !== '首页'" @submit.prevent="globalSearch">
        <Search /><input
          placeholder="搜索全部知识"
          aria-label="搜索全部知识"
          maxlength="500"
          v-model="term"
        />
      </form>
      <span v-else class="spacer" />
      <button class="plain" v-if="inAdmin" @click="navigate('首页')">← 返回知识门户</button>
      <button class="plain" v-else-if="management.length" @click="navigate(management[0].name)">
        <Settings />管理中心
      </button>
      <span class="operator" v-if="inAdmin"
        >{{ me.display_name }} · {{ managerRole }}</span
      >
      <details
        ref="menu"
        class="account"
        @keydown.esc="menu!.open = false"
        @focusout="!menu?.contains($event.relatedTarget as Node) && menu?.removeAttribute('open')"
      >
        <summary>
          <span class="avatar">{{ me.display_name[0] }}</span><ChevronDown />
        </summary>
        <div class="card">
          <strong>{{ me.display_name }}</strong>
          <button class="plain" @click="navigate('个人中心')"><Star />个人中心</button>
          <button class="plain" @click="navigate('我的权限')"><ShieldCheck />我的权限</button>
          <button class="plain" @click="run(refresh)"><RefreshCw />刷新</button>
          <button class="plain" @click="logout"><LogOut />切换账号</button>
        </div>
      </details>
    </template>
    <span v-else-if="users.length" class="local">本地开发</span>
  </header>
  <div v-if="error" class="warning" role="alert">
    {{ error }} <button @click="run(refresh)">刷新</button>
    <button v-if="!data" @click="returnToLogin">返回登录</button>
  </div>
  <div v-if="message" class="toast" role="status">{{ message }}</div>
  <main v-if="!data" class="login card">
    <div class="symbol"><PanelTop /></div>
    <h1>选择本地体验账号</h1>
    <p>仅供开发验证，切换账号可查看不同的维护范围。</p>
    <button v-for="u in users" :key="u.id" class="loginrow" @click="login(u.id)" :disabled="busy">
      <span class="avatar">{{ initial(u.display_name) }}</span>{{ u.display_name }}
      <small>{{ u.oa_id }}</small><span class="spacer"></span
      ><span class="pill">{{ u.roles.map((r) => roles[r]).join('、') || '使用者' }}</span
      ><ChevronRight />
    </button>
    <p v-if="!users.length && !busy && !error">暂无可用账号，请检查本地初始化状态。</p>
    <a href="/status"><Activity />运行状态</a>
  </main>
  <div v-else-if="me" :class="inAdmin ? 'shell' : 'portal'">
    <aside v-if="inAdmin">
      <template v-for="section in sections" :key="section.title">
        <small v-if="management.some((i) => section.names.includes(i.name))">{{ section.title }}</small>
        <button
          v-for="item in management.filter((i) => section.names.includes(i.name))"
          :key="item.name"
          :class="{ active: page === item.name }"
          @click="navigate(item.name)"
        >
          <component :is="item.icon" />{{ item.name === '组织目录' ? '目录管理' : item.name }}
        </button>
      </template>
      <a href="/status"><Activity />运行状态</a>
    </aside>
    <main :data-page="page">
      <div v-if="inAdmin || ['我的权限'].includes(page)" class="row heading">
        <h1>{{ page === '组织目录' ? '目录管理' : page }}</h1>
        <span class="spacer"></span>
        <div id="headingActions" class="row" v-if="page === '知识管理' || page === 'Agent 接入管理'" />
        <span v-else class="muted">{{
          data.admin ? '省级管理员' : me.grants.length ? '已按授权范围开放' : '使用者 · 只读'
        }}</span>
        <button v-if="page !== '知识管理'" class="plain" @click="run(refresh)" :disabled="busy">
          <RefreshCw />刷新
        </button>
      </div>
      <LibraryView
        ref="library"
        v-if="!['组织目录', '人员与权限', '我的权限', '操作记录'].includes(page)"
        :data="data"
        :page="page"
        @navigate="navigate"
        @reload="run(refresh)"
      />
      <Directories
        :initial="directory"
        v-else-if="page === '组织目录'"
        :data="data"
        @saved="saved"
        @reload="run(refresh)"
      />
      <People
        v-else-if="page === '人员与权限' && data.admin"
        :data="data"
        @saved="saved"
        @reload="run(refresh)"
      />
      <section v-else-if="page === '我的权限'" class="card pad">
        <h2>{{ me.display_name }} · {{ me.oa_id }}</h2>
        <p>所属行业　{{ me.industries.map((id) => path(data!.nodes, id)).join('、') || '未分配' }}</p>
        <p>全省已发布知识可阅读。下方授权覆盖该范围及下级目录。</p>
        <div v-for="g in me.grants" :key="g.role + g.directory_id" class="line">
          <b>{{ roles[g.role] }}</b>{{ path(data.nodes, g.directory_id) }}
        </div>
        <div v-if="!me.grants.length">使用者，无维护权限</div>
      </section>
      <section v-else-if="data.admin" class="card pad">
        <h2>最近 100 条变更</h2>
        <div class="row filters">
          <input placeholder="搜索对象、操作人或动作" v-model.trim="auditQuery" /><select
            v-model="auditModule"
            aria-label="操作模块"
          >
            <option value="">全部模块</option>
            <option v-for="m in new Set(logs.map(moduleName))" :key="m">{{ m }}</option></select
          ><input type="date" aria-label="操作日期" v-model="auditDate" /><button
            @click="auditQuery = auditModule = auditDate = ''"
          >
            重置</button
          ><small>共 {{ filteredLogs.length }} 条 · 北京时间</small>
        </div>
        <p v-if="!filteredLogs.length">没有符合条件的变更记录。</p>
        <details class="auditEntry" v-for="l in filteredLogs" :key="l.id">
          <summary>
            {{ new Date(l.created_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) }}　<b>{{
              l.display_name
            }}</b
            >　<span class="pill">{{ moduleName(l) }}</span
            >{{ l.action }}　{{
              l.changes.after?.title ||
              l.changes.after?.name ||
              l.changes.before?.title ||
              l.changes.before?.name ||
              l.changes.after?.display_name
            }}
          </summary>
          <div class="notice">
            变更前　{{ describe(l.changes.before) }}<br />变更后　{{ describe(l.changes.after) }}
          </div>
        </details>
      </section>
    </main>
  </div>
</template>
