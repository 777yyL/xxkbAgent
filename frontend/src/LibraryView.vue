<script setup lang="ts">
import ArticleBody from './ArticleBody.vue'
const browser = window
import { ref, computed, watch, nextTick, onUnmounted } from 'vue'
import {
  Search,
  Plus,
  Download,
  Star,
  Copy,
  Files,
  CircleCheck,
  CircleMinus,
  Trash2,
  PanelsTopLeft,
  Gavel,
  Award,
  ShieldCheck,
  GraduationCap,
  Landmark,
  Car,
  SlidersHorizontal,
  FolderOpen,
  Folder,
  ArrowUpRight,
  ArrowLeft,
  Link2,
  X,
  BookOpen,
  BarChart3,
  LayoutGrid,
  List,
  ChevronRight,
} from '@lucide/vue'
import Operations from './Operations.vue'
import Assistant from './Assistant.vue'
import DocumentCover from './DocumentCover.vue'
import Thumbnail from './Thumbnail.vue'
import Home from './Home.vue'
import { api, ApiError, ancestors, path, type Snapshot } from './api'
import {
  binary,
  upload,
  download,
  size,
  date,
  states,
  type Type,
  type Item,
  type Answer,
  type Listing,
  type Detail,
} from './library'
import ImportPanel from './Import.vue'
import Panorama from './Panorama.vue'
import Agent from './Agent.vue'

const props = defineProps<{ data: Snapshot; page: string }>()
const emit = defineEmits(['navigate', 'reload'])
const list = ref<Listing>({ items: [], types: [], retention_days: 30, history: [] })
const items = computed(() => list.value.items),
  types = computed(() => list.value.types)
const manage = computed(() => ['知识管理', '回收站'].includes(props.page))
const nodes = computed(() => props.data.nodes.filter((n) => n.active))
const directoryOptions = computed(() =>
  props.page === '通用知识'
    ? nodes.value.filter((n) => ancestors(nodes.value, n.id)[0]?.kind === 'common')
    : nodes.value,
)
const targets = computed(() => nodes.value.filter((n) => n.files && n.kind !== 'industry'))
const browse = computed(() => ['行业知识', '通用知识'].includes(props.page))
const me = computed(() => props.data.accounts.find((a) => a.id === props.data.actor))
const profileTabs = { 收藏: '我的收藏', view: '最近浏览', download: '下载记录' }
const expandedFilters = ref(false)
const grid = ref(true)
const exactDir = ref(false)
const recycleDays = ref(30)
const commonIntro: Record<string, string> = {
  模板库: '汇报、方案与常用表格',
  招投标资料: '标书编制、评审与公告',
  资质: '企业资质与证明文件',
  避坑指南: '项目经验与风险提示',
}
const kinds = { file: '文件', article: '在线文章', link: '外部链接' }
let initialBusiness = props.page === '行业知识'

const more = ref(false)
const trail = computed(() => ancestors(nodes.value, dir.value))
const branches = computed(() => {
  const rows: { node: Snapshot['nodes'][number]; depth: number }[] = []
  function visit(parent: string | null, depth: number) {
    for (const node of nodes.value.filter((n) => n.parent_id === parent)) {
      if (!parent && node.kind !== (props.page === '行业知识' ? 'industry' : 'common')) continue
      rows.push({ node, depth })
      if (trail.value.some((n) => n.id === node.id)) visit(node.id, depth + 1)
    }
  }
  visit(null, 0)
  return rows
})
function enter(page: string, id = '') {
  emit('navigate', page)
  nextTick(() => {
    if (props.page === page) dir.value = id
  })
}
function selectDir(id: string) {
  initialBusiness = false
  reset()
  dir.value = id
}

const label = (id: string) => path(props.data.nodes, id)
const sort = ref('最新更新'),
  dir = ref(''),
  filter = ref(''),
  q = ref(''),
  tag = ref(''),
  personal = ref('收藏'),
  state = ref(''),
  fmt = ref(''),
  since = ref(0),
  commonType = ref('')
const commonRoot = computed(() => (props.page === '通用知识' ? trail.value[0] : undefined))
const commonBranches = computed(() => {
  const root = commonRoot.value
  if (!root) return []
  const folders = nodes.value.filter((n) => n.parent_id === root.id)
  if (folders.length) return folders.map((n) => ({ id: n.id, name: n.name, type: false }))
  const ids = new Set(items.value.filter((i) => i.locations.includes(root.id)).map((i) => i.type_id))
  return types.value.filter((t) => ids.has(t.id)).map((t) => ({ id: t.id, name: t.name, type: true }))
})
function selectCommonType(id: string) {
  const root = commonRoot.value
  if (!root) return
  selectDir(root.id)
  commonType.value = id
}

const answer = ref<Answer>(),
  omit = ref<string[]>([]),
  question = ref(''),
  asked = ref(''),
  busy = ref(false),
  error = ref(''),
  hint = ref('')
const dialog = ref<HTMLDialogElement>(),
  mode = ref(''),
  chosen = ref<Item>(),
  detail = ref<Detail>(),
  pdf = ref(''),
  sheet = ref(''),
  previewState = ref(''),
  previewError = ref('')
let previewTimer: number | undefined
let listTimer: number | undefined
const sheets = computed(() => [...new Set(detail.value?.sheets.map((v) => v.locator.sheet))])
const selected = ref<string[]>([]),
  pageNo = ref(1),
  selectedTotal = ref<Record<string, number>>({})
const totalSize = computed(() => selected.value.reduce((n, id) => n + (selectedTotal.value[id] || 0), 0))
const tags = ref<Type[]>([]),
  newType = ref(''),
  refTarget = ref(''),
  bulkTarget = ref(''),
  bulkType = ref('')
const mergeDialog = ref<HTMLDialogElement>(),
  mergeFrom = ref<Type>(),
  mergeTo = ref('')
function prepareMerge(t: Type) {
  mergeFrom.value = t
  mergeTo.value = ''
  error.value = ''
  mergeDialog.value?.showModal()
}
async function mergeTags() {
  const result = await api<{ count: number }>('tags/merge', {
    source: mergeFrom.value?.id,
    target: mergeTo.value,
  })
  mergeDialog.value?.close()
  hint.value = '已合并标签，涉及 ' + result.count + ' 份资料'
  await load()
}
const taxonomyQuery = ref('')
const taxonomyRows = computed(() =>
  (typeMode.value === 'tag' ? tags.value : types.value)
    .filter((t) => t.name.includes(taxonomyQuery.value))
    .map((t) => ({
      ...t,
      count: items.value.filter((i) =>
        typeMode.value === 'tag' ? i.tags.includes(t.name) : i.type_id === t.id,
      ).length,
    })),
)
const typeMode = ref<'tag' | 'material_type'>('material_type')
let gen = 0
let openId = new URLSearchParams(location.search).get('item')
function scheduleListRefresh() {
  if (listTimer) window.clearTimeout(listTimer)
  listTimer = undefined
  if (list.value.items.some((i) => i.preview_state === 'pending'))
    listTimer = window.setTimeout(() => {
      listTimer = undefined
      load().catch(fail)
    }, 2500)
}
async function load() {
  const seq = ++gen
  const result = await api<Listing>(
    'library?manage=' + manage.value + (props.page === '个人中心' ? '&include_unavailable=true' : ''),
  )
  if (seq !== gen) return
  list.value = result
  recycleDays.value = result.retention_days || 30
  if (initialBusiness && !dir.value) {
    dir.value =
      nodes.value.find((n) => n.kind === 'business' && result.items.some((i) => i.locations.includes(n.id)))
        ?.id ?? ''
  }
  initialBusiness = false
  pageNo.value = Math.min(pageNo.value, Math.max(1, Math.ceil(shown.value.length / pageSize.value)))
  if (props.page === '分类与标签') tags.value = await api('tags')
  if (openId) {
    const match = items.value.find((i) => i.id === openId)
    openId = null
    if (match) await show(match)
    else error.value = '该资料已下架或不存在'
  }
  scheduleListRefresh()
}
function fail(e: unknown) {
  error.value = e instanceof Error ? e.message : '服务暂不可用'
}
async function run(fn: () => Promise<unknown>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  hint.value = ''
  try {
    await fn()
  } catch (e) {
    fail(e)
    if (e instanceof ApiError && e.status === 403 && dialog.value?.open && mode.value === 'edit')
      emit('reload')
  } finally {
    busy.value = false
  }
}
function resetBrowseFilters() {
  fmt.value = tag.value = filter.value = ''
  exactDir.value = false
  since.value = 0
}
function reset() {
  since.value = 0
  commonType.value = ''
  q.value =
    dir.value =
    filter.value =
    tag.value =
    state.value =
    fmt.value =
    asked.value =
    bulkTarget.value =
    bulkType.value =
      ''
  expandedFilters.value = false
  exactDir.value = false
  more.value = false
  answer.value = undefined
  omit.value = []
  pageNo.value = 1
  sort.value = '最新更新'
}
defineExpose({ reset, search })
watch(
  () => props.page,
  (to, from) => {
    initialBusiness = to === '行业知识'
    if (to === '知识管理' || from === '知识管理') selected.value = []
    if (['知识管理', '回收站'].includes(from) !== manage.value)
      list.value = { items: [], types: [], retention_days: 30, history: [] }
    reset()
    hint.value = error.value = ''
    dialog.value?.close()
  },
)
watch(
  () => [props.data, props.page],
  () => load().catch(fail),
  { immediate: true },
)
watch(q, () => {
  if (manage.value || browse.value || props.page === '个人中心') pageNo.value = 1
  if (browse.value && answer.value && q.value !== asked.value) answer.value = undefined
})
watch(typeMode, () => {
  taxonomyQuery.value = ''
  newType.value = ''
})
watch([dir, filter, tag, state, fmt, personal, sort, since, commonType], () => (pageNo.value = 1))
const matches = computed(() => {
  const allowed = nodes.value
    .filter((n) => (props.page === '行业知识' ? n.kind === 'industry' : n.kind === 'common'))
    .map((n) => n.id)
  const hits = answer.value?.items.map((h) => h.id)
  const term = q.value.trim().toLowerCase()
  const cutoff = Date.now() - since.value * 86400000
  let result = items.value.filter((i) => {
    if (browse.value) {
      if (commonType.value && i.type_id !== commonType.value) return false
      if (since.value && Date.parse(i.updated_at) < cutoff) return false
      if (
        term &&
        !hits &&
        ![i.title, i.filename, i.summary, i.type, label(i.directory_id), ...i.tags]
          .join(' ')
          .toLowerCase()
          .includes(term)
      )
        return false
    }
    if ((props.page === '回收站') !== (i.state === 'deleted')) return false
    if (['行业知识', '通用知识'].includes(props.page) && !i.locations.some((k) => allowed.includes(k)))
      return false
    if (
      props.page === '个人中心' &&
      (personal.value === '收藏'
        ? !i.starred
        : !list.value.history.some((h) => h.id === i.id && h.action === personal.value))
    )
      return false
    if (
      (manage.value || props.page === '个人中心') &&
      q.value &&
      ![i.title, i.owner, i.filename, ...i.tags].join(' ').toLowerCase().includes(q.value.toLowerCase())
    )
      return false
    const inDir = !dir.value
      ? true
      : exactDir.value
        ? i.directory_id === dir.value || i.refs.includes(dir.value)
        : i.locations.includes(dir.value)
    return (
      (!hits || hits.includes(i.id)) &&
      inDir &&
      (!state.value || i.state === state.value) &&
      (!tag.value || i.tags.includes(tag.value)) &&
      (!fmt.value || format(i) === fmt.value)
    )
  })
  if (props.page === '个人中心' && personal.value !== '收藏') {
    const order = list.value.history.filter((h) => h.action === personal.value).map((h) => h.id)
    result.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  } else if (hits) result.sort((a, b) => hits.indexOf(a.id) - hits.indexOf(b.id))
  else if (sort.value === '最多浏览') result.sort((a, b) => b.views - a.views)
  else if (sort.value === '热门下载') result.sort((a, b) => b.downloads - a.downloads)
  else if (dir.value) result.sort((a, b) => Number(b.pinned) - Number(a.pinned))
  return result
})
const shown = computed(() =>
  matches.value.filter(
    (i) => !filter.value || (props.page === '通用知识' ? i.kind : i.type_id) === filter.value,
  ),
)
const typeTabs = computed(() =>
  props.page === '通用知识'
    ? Object.entries(kinds).map(([id, name]) => ({
        id,
        name,
        count: matches.value.filter((i) => i.kind === id).length,
      }))
    : types.value
        .map((t) => ({ ...t, count: matches.value.filter((i) => i.type_id === t.id).length }))
        .filter((t) => t.count || filter.value === t.id || (t.enabled && !items.value.some((i) => i.type_id === t.id))),
)
const expandedActions = ref('')
// Alternate artwork within a category without changing the order of the catalogue.
const coverVariants = computed(() => {
  const counts = new Map<string, number>()
  return new Map(
    items.value.map((item) => {
      const key = [item.directory_id, item.kind, item.type, format(item)].join('/')
      const index = counts.get(key) ?? 0
      counts.set(key, index + 1)
      return [item.id, index] as const
    }),
  )
})
const listViews = computed(() => props.page === '通用知识' || sort.value === '最多浏览')
const selectable = computed(() => pageItems.value.filter((i) => i.kind === 'file' || manage.value))
const pageSize = computed(() => (browse.value ? 12 : 10))
const pageItems = computed(() =>
  shown.value.slice((pageNo.value - 1) * pageSize.value, pageNo.value * pageSize.value),
)
const format = (i: Item) =>
  i.kind === 'file' ? i.filename?.split('.').pop()?.toUpperCase() : i.kind === 'article' ? '文章' : '链接'
const browseOptions = computed(() => {
  const roots = new Set(
    nodes.value
      .filter((n) => n.kind === (props.page === '行业知识' ? 'industry' : 'common'))
      .map((n) => n.id),
  )
  const pool = items.value.filter((i) =>
    dir.value ? i.locations.includes(dir.value) : i.locations.some((k) => roots.has(k)),
  )
  return {
    formats: [...new Set(pool.map(format).filter(Boolean))],
    tags: [...new Set(pool.flatMap((i) => i.tags))],
  }
})
const locate = (id: string) => answer.value?.items.find((i) => i.id === id)
function choose(i: Item) {
  selectedTotal.value[i.id] = i.size_bytes
}
async function portalSearch(term: string) {
  emit('navigate', '首页')
  await nextTick()
  if (props.page === '首页') search(term)
}
function search(term = q.value, facet = '') {
  if (!term.trim()) {
    answer.value = undefined
    return
  }
  if (facet)
    omit.value = omit.value.includes(facet) ? omit.value.filter((x) => x !== facet) : [...omit.value, facet]
  else omit.value = []
  q.value = term
  run(async () => {
    const currentPage = props.page
    const response = await api<Answer>('search', { q: term, ask: false, omit: omit.value, context: '' })
    if (currentPage !== props.page || (browse.value && q.value !== term)) return
    answer.value = response
    asked.value = term
    pageNo.value = 1
  })
}
const draft = ref({
  directory_id: '',
  type_id: '',
  kind: 'file',
  title: '',
  body: '',
  summary: '',
  url: '',
  tags: '',
})
const file = ref<File>()
function pick(e: Event) {
  file.value = (e.target as HTMLInputElement).files?.[0]
  if (!chosen.value && file.value && !draft.value.title)
    draft.value.title = file.value.name.replace(/\.[^.]+$/, '')
}
function release() {
  if (previewTimer) {
    window.clearTimeout(previewTimer)
    previewTimer = undefined
  }
  if (pdf.value) URL.revokeObjectURL(pdf.value)
  pdf.value = ''
  sheet.value = ''
  detail.value = undefined
  previewState.value = ''
  previewError.value = ''
}
onUnmounted(() => {
  release()
  if (listTimer) window.clearTimeout(listTimer)
})
async function loadPreview(i: Item) {
  try {
    const blob = await (await binary('items/' + i.id + '/file?preview=true')).blob()
    if (dialog.value?.open && chosen.value?.id === i.id) pdf.value = URL.createObjectURL(blob)
  } catch {
    if (dialog.value?.open && chosen.value?.id === i.id) {
      previewError.value = '预览文件暂不可用，可下载原件'
    }
  }
}
async function watchPreview(i: Item) {
  if (!(dialog.value?.open && chosen.value?.id === i.id)) return
  try {
    const status = await api<{ preview_state: string; preview_error?: string }>(
      'items/' + i.id + '/preview-status',
    )
    if (!(dialog.value?.open && chosen.value?.id === i.id)) return
    previewState.value = status.preview_state
    previewError.value = status.preview_error || ''
    if (status.preview_state === 'ready') {
      await loadPreview(i)
      return
    }
    if (status.preview_state === 'failed' || status.preview_state === 'skipped') return
  } catch {
    /* 继续轮询，保留手动下载入口 */
  }
  if (dialog.value?.open && chosen.value?.id === i.id)
    previewTimer = window.setTimeout(() => watchPreview(i), 2000)
}
async function retryPreview(i: Item) {
  await api('items/' + i.id + '/action', { action: 'retry' })
  if (chosen.value?.id === i.id) {
    const fresh = await api<Detail>('items/' + i.id)
    detail.value = fresh
    previewState.value = fresh.preview_state
    previewError.value = fresh.preview_error || ''
    if (fresh.preview_state === 'ready') await loadPreview(i)
    else if (fresh.preview_state === 'pending') previewTimer = window.setTimeout(() => watchPreview(i), 1200)
  }
  await load()
}
async function show(i?: Item, edit = false) {
  release()
  error.value = ''
  file.value = undefined
  chosen.value = i
  refTarget.value = ''
  mode.value = edit ? 'edit' : 'view'
  if (i) detail.value = await api<Detail>('items/' + i.id + '?edit=' + edit)
  if (edit) {
    draft.value = {
      directory_id: i?.directory_id || targets.value[0]?.id || '',
      type_id: i?.type_id || '',
      kind: i?.kind || 'file',
      title: i?.title || '',
      body: detail.value?.body || '',
      summary: i?.summary || '',
      url: detail.value?.url || '',
      tags: i?.tags.join('，') || '',
    }
  }
  await nextTick()
  if (!dialog.value?.open) dialog.value?.showModal()
  if (!edit && i) {
    sheet.value = sheets.value[0] || ''
    if (i.kind === 'file') {
      previewState.value = detail.value?.preview_state || i.preview_state || ''
      previewError.value = detail.value?.preview_error || ''
      if (previewState.value === 'ready') await loadPreview(i)
      else if (previewState.value === 'pending') previewTimer = window.setTimeout(() => watchPreview(i), 1500)
    }
  }
}
const tagInput = ref<HTMLInputElement>()
async function editTags(item: Item) {
  await show(item, true)
  tagInput.value?.focus()
}
const originalRevoked = computed(
  () => !!chosen.value && !targets.value.some((n) => n.id === chosen.value?.directory_id),
)
watch(targets, (allowed) => {
  if (!dialog.value?.open || mode.value !== 'edit') return
  if (originalRevoked.value) {
    error.value = '你已无权维护这份资料，修改未保存。'
  } else if (draft.value.directory_id && !allowed.some((n) => n.id === draft.value.directory_id)) {
    draft.value.directory_id = ''
    error.value = '原目录已不可用，内容尚未保存。请重新选择有维护权限的目录。'
  }
})
async function save() {
  const i = chosen.value,
    d = draft.value
  if (
    i &&
    file.value &&
    i.kind === 'file' &&
    !confirm('确认替换 ' + i.filename + ' → ' + file.value.name + '？所有引用同步更新。')
  )
    return
  if (
    i &&
    d.directory_id !== i.directory_id &&
    !confirm('确认将「' + i.title + '」移动至 ' + label(d.directory_id) + '？原访问链接与引用关系保留。')
  )
    return
  await upload(
    {
      ...d,
      type_id: d.type_id || null,
      id: i?.id,
      revision: detail.value?.revision,
      url: d.kind === 'link' ? d.url : null,
      tags: d.tags
        .split(/[,，]/)
        .map((x) => x.trim())
        .filter(Boolean),
    },
    file.value,
  )
  dialog.value?.close()
  hint.value = '已保存，文件预览和索引在后台生成。'
  await load()
}
async function action(i: Item, op: string, target?: string) {
  if (
    ['delete', 'purge', 'restore', 'offline', 'move'].includes(op) &&
    !confirm(
      '确认操作「' +
        i.title +
        '」？关联 ' +
        i.refs.length +
        ' 处引用。' +
        (op === 'purge' ? '永久删除后不可恢复。' : ''),
    )
  )
    return
  let rank = 0
  if (op === 'feature') {
    const n = prompt('精选顺序（1–100，0 取消）', String(i.featured || 1))
    if (n == null) return
    rank = Number(n)
  }
  await api('items/' + i.id + '/action', { action: op, target, rank })
  await load()
  hint.value = '已更新'
}
async function batch(op: string) {
  if (!confirm('将处理当前管理范围内所选资料，确认继续？')) return
  let ok = 0
  for (const i of items.value.filter((i) => selected.value.includes(i.id) && i.state !== 'deleted')) {
    await api('items/' + i.id + '/action', {
      action: op,
      target: op === 'move' ? bulkTarget.value : op === 'classify' ? bulkType.value : null,
    })
    selected.value = selected.value.filter((k) => k !== i.id)
    ok++
  }
  await load()
  hint.value = '已处理 ' + ok + ' 份'
}
async function bundle() {
  const result = await download('bundle', '河南行销资料.zip', { ids: selected.value })
  const detail = result.items.length
    ? '：' + result.items.map((x) => x.title + '（' + x.reason + '）').join('；')
    : ''
  hint.value = '已生成压缩包，跳过 ' + result.skipped + ' 份不可用资料' + detail
  selected.value = []
  await load()
}
async function renameType(t: Type, remove = false) {
  const name = remove ? t.name : prompt('新名称', t.name)?.trim()
  if (!name || (remove && !confirm('确认删除未使用的分类？'))) return
  await api('taxonomy', { category: typeMode.value, id: t.id, enabled: t.enabled, name, remove })
  await load()
}
function switchKind(k: string) {
  draft.value.kind = k
  file.value = undefined
}
function toggleAll() {
  const active = selectable.value
  const all = active.every((i) => selected.value.includes(i.id))
  for (const item of active) {
    choose(item)
    if (all) selected.value = selected.value.filter((id) => id !== item.id)
    else if (!selected.value.includes(item.id)) selected.value.push(item.id)
  }
}
async function tax(t?: Type) {
  await api('taxonomy', {
    category: typeMode.value,
    id: t?.id,
    name: t?.name || newType.value,
    enabled: !t?.enabled,
  })
  newType.value = ''
  await load()
}
const typePosition = (t: Type) => types.value.findIndex((x) => x.id === t.id)
async function moveType(t: Type, move: 'up' | 'down') {
  await api('taxonomy', {
    category: 'material_type',
    id: t.id,
    name: t.name,
    enabled: t.enabled,
    move,
  })
  await load()
}
async function saveRetention() {
  const days = Number(recycleDays.value)
  if (!Number.isInteger(days) || days < 1 || days > 3650) {
    error.value = '回收站保留天数需为 1–3650 的整数'
    return
  }
  await api('recycle', { days })
  hint.value = '回收站保留期已更新为 ' + days + ' 天'
  await load()
}
</script>
<template>
  <div class="library">
    <p v-if="error" role="alert" class="warning">{{ error }}</p>
    <div v-if="hint" class="notice">{{ hint }}</div>
    <Assistant
      v-if="page === '智能问答'"
      :initial="question"
      @consumed="question = ''"
      :items="items"
      :data="data"
      @show="(i: Item) => run(() => show(i))"
      @star="(i: Item) => run(() => action(i, i.starred ? 'unstar' : 'star'))"
      @reload="load"
      @search="portalSearch"
    />
    <Operations
      v-else-if="data.admin && ['运营统计', '首页运营', '行业与业务'].includes(page)"
      :key="page"
      :page="page"
      :data="data"
      :items="items"
      @reload="emit('reload')"
      @navigate="(n: string, id?: string) => emit('navigate', n, id)"
      @action="(i: Item, op: string) => run(() => action(i, op))"
    />
    <Agent
      v-else-if="page === 'Agent 接入管理' && data.admin"
      admin
      settings
      @navigate="emit('navigate', $event)"
    />
    <ImportPanel v-else-if="page === '批量导入'" :data="data" :types="types" @reload="emit('reload')" />
    <Panorama
      v-else-if="page === '知识全景'"
      :items="items"
      :data="data"
      :types="types"
      @show="(i: Item) => run(() => show(i))"
    />
    <section v-else-if="page === '分类与标签'" class="card pad">
      <div class="row">
        <button
          v-for="k in ['material_type', 'tag'] as const"
          :key="k"
          :class="{ active: typeMode === k }"
          @click="typeMode = k"
        >
          {{ k === 'tag' ? '标签' : '资料类型' }}
        </button>
        <span class="spacer" /><input placeholder="输入名称" v-model.trim="newType" /><button
          class="primary"
          :disabled="!newType"
          @click="run(() => tax())"
        >
          新增
        </button>
      </div>
      <div class="row filters top">
        <input v-model.trim="taxonomyQuery" placeholder="筛选名称" /><small>仅统计已发布的资料</small>
      </div>
      <div class="overflow">
        <table>
          <thead>
            <tr>
              <th>名称</th>
              <th>关联资料</th>
              <th>状态</th>
              <th style="width: 310px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in taxonomyRows" :key="t.id">
              <td>
                <b>{{ t.name }}</b>
              </td>
              <td><progress :max="items.length || 1" :value="t.count" />　{{ t.count }} 份</td>
              <td>
                <span class="pill" :class="{ warn: !t.enabled }">{{ t.enabled ? '启用中' : '已停用' }}</span>
              </td>
              <td>
                <div class="row">
                  <template v-if="typeMode === 'material_type'"
                    ><button
                      class="plain blue"
                      :disabled="typePosition(t) <= 0"
                      @click="run(() => moveType(t, 'up'))"
                    >
                      上移</button
                    ><button
                      class="plain blue"
                      :disabled="typePosition(t) >= types.length - 1"
                      @click="run(() => moveType(t, 'down'))"
                    >
                      下移
                    </button></template
                  ><button v-if="typeMode === 'tag'" class="plain blue" @click="prepareMerge(t)">合并</button
                  ><button class="plain blue" @click="run(() => renameType(t))">重命名</button
                  ><button class="plain" @click="run(() => tax(t))">{{ t.enabled ? '停用' : '启用' }}</button
                  ><button class="plain danger" @click="run(() => renameType(t, true))">删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <dialog ref="mergeDialog">
        <form class="pad" @submit.prevent="run(mergeTags)">
          <h2>合并标签</h2>
          <p>
            将「{{
              mergeFrom?.name
            }}」关联的全部资料移至目标标签，重复关联自动去重。源标签将删除，此操作无法撤销。
          </p>
          <label
            >目标标签<select v-model="mergeTo" required>
              <option value="">选择已启用标签</option>
              <option
                v-for="t in tags.filter((t) => t.enabled && t.id !== mergeFrom?.id)"
                :key="t.id"
                :value="t.id"
              >
                {{ t.name }}
              </option>
            </select></label
          >
          <p class="danger">{{ error }}</p>
          <footer>
            <button type="button" @click="mergeDialog?.close()">取消</button
            ><button class="primary" :disabled="busy || !mergeTo">确认合并</button>
          </footer>
        </form>
      </dialog>
      <p v-if="!taxonomyRows.length">暂无匹配项</p>
    </section>
    <template v-else>
      <Agent
        v-if="page === 'Agent 接入'"
        :admin="data.admin"
        :settings="false"
        @navigate="emit('navigate', $event)"
        @search="portalSearch"
      />
      <Home
        v-if="page === '首页' && !answer && !more"
        :items="items"
        :nodes="nodes"
        :busy="busy"
        @go="enter"
        @more="more = true"
        @open="(i: Item) => run(() => show(i))"
        @search="(v: string) => (v ? search(v) : (more = true))"
      />
      <form v-else-if="page === '首页'" class="query finder" @submit.prevent="search()">
        <Search /><input v-model="q" maxlength="500" placeholder="搜索全部知识" /><button
          class="primary"
          :disabled="busy"
        >
          搜索</button
        ><button type="button" @click="reset">返回首页</button>
      </form>
      <div v-if="page === '个人中心' && me" class="row catalogBanner profile">
        <span class="avatar">{{ me.display_name[0] }}</span>
        <div>
          <h2>{{ me.display_name }}</h2>
          {{ me.oa_id }} · {{ me.industries.map(label).join('、') || '河南省' }}
        </div>
        <span class="spacer" /><button
          class="plain"
          v-for="(n, k) in profileTabs"
          :key="k"
          @click="personal = k"
        >
          <b>{{
            k === '收藏'
              ? items.filter((i) => i.starred).length
              : list.history.filter((h) => h.action === k).length
          }}</b>{{ n }}
        </button>
      </div>
      <div v-if="page === '回收站'" class="row catalogBanner recycleBanner">
        <BookOpen /><b>已删除资料 · {{ items.filter((i) => i.state === 'deleted').length }} 份</b
        ><span
          >恢复后为已下架，重新发布后才会在门户显示。保留期限
          <input
            type="number"
            min="1"
            max="3650"
            aria-label="回收站保留天数"
            v-model.number="recycleDays"
            :disabled="!data.admin"
          />
          天
          <button v-if="data.admin" class="plain blue" @click="run(saveRetention)">保存</button></span
        ><small>到期后由后台自动清理，永久删除不可恢复。</small>
      </div>
      <div v-if="page === '通用知识'" class="summaryCards commonLinks">
        <button
          v-for="(n, j) in nodes.filter((n) => n.kind === 'common')"
          :key="n.id"
          :class="{ active: trail[0]?.id === n.id }"
          @click="selectDir(dir === n.id ? '' : n.id)"
        >
          <component :is="[PanelsTopLeft, Gavel, Award, ShieldCheck][j % 4]" /><span
            ><b>{{ n.name }}</b
            ><small>{{ commonIntro[n.name] || '浏览目录资料' }}</small
            ><strong>{{ items.filter((i) => i.locations.includes(n.id)).length }} 份资料　→</strong></span
          >
        </button>
      </div>
      <div v-if="commonRoot" class="subdirs">
        <button @click="selectDir('')"><ArrowLeft />全部目录</button>
        <button :class="{ active: dir === commonRoot.id && !commonType }" @click="selectDir(commonRoot.id)">
          全部{{ commonRoot.name }}
        </button>
        <button
          v-for="branch in commonBranches"
          :key="branch.id"
          :class="{ active: branch.type ? commonType === branch.id : trail.some((n) => n.id === branch.id) }"
          @click="branch.type ? selectCommonType(branch.id) : selectDir(branch.id)"
        >
          <Folder />{{ branch.name }}
        </button>
      </div>
      <div v-if="browse" class="row crumbs">
        <button class="plain" @click="emit('navigate', '首页')">首页</button>
        <ChevronRight v-if="page === '行业知识'" /><template v-else>/</template>
        <button class="plain" @click="selectDir('')">{{ page }}</button><template
          v-for="n in trail"
          :key="n.id"
        >
          <ChevronRight v-if="page === '行业知识'" /><template v-else>/</template>
          <button class="plain" @click="selectDir(n.id)">{{ n.name }}</button></template
        ><template v-if="commonRoot && commonType">
          / {{ types.find((t) => t.id === commonType)?.name }}</template
        >
      </div>
      <div v-if="page === '知识管理'" class="summaryCards">
        <button
          v-for="(title, k) in { all: '全部知识', published: '已发布', offline: '已下架', deleted: '回收站' }"
          :key="k"
          :class="{ active: (state || 'all') === k }"
          v-show="k !== 'deleted' || data.admin"
          @click="k === 'deleted' ? emit('navigate', '回收站') : (state = k === 'all' ? '' : k)"
        >
          <component
            :is="{ all: Files, published: CircleCheck, offline: CircleMinus, deleted: Trash2 }[k]"
          /><span>{{ title }}</span
          ><strong>{{
            items.filter((i) => (k === 'all' ? i.state !== 'deleted' : i.state === k)).length
          }}</strong>
        </button>
      </div>
      <div
        :class="page === '行业知识' || page === '个人中心' || page === '首页' ? 'catalog' : 'results'"
        v-if="!['首页', '智能问答', 'Agent 接入'].includes(page) || answer || more"
      >
        <div v-if="page === '个人中心'" class="card catalogTree">
          <button
            class="plain"
            v-for="(n, k) in profileTabs"
            :key="k"
            :class="{ active: personal === k }"
            @click="personal = k"
          >
            {{ n }}</button><button class="plain" @click="emit('navigate', '我的权限')">我的权限</button>
        </div>
        <div v-if="page === '首页'" class="card catalogTree">
          <h3>筛选条件</h3>
          <button class="plain" :class="{ active: !filter }" @click="filter = ''">全部类型</button
          ><button
            class="plain"
            v-for="t in typeTabs"
            :key="t.id"
            :class="{ active: filter === t.id }"
            @click="filter = t.id"
          >
            {{ t.name }}<span class="spacer" />{{ t.count }}
          </button>
        </div>
        <div v-if="page === '行业知识'" class="card catalogTree directoryTree">
          <button class="plain" @click="selectDir('')">
            <FolderOpen />{{ page === '行业知识' ? '行业' : '通用' }}目录
          </button>
          <button
            class="plain"
            v-for="{ node, depth } in branches"
            :key="node.id"
            :class="{ active: dir === node.id, rootNode: !depth, leaf: depth > 1 }"
            :style="{ paddingLeft: (depth > 1 ? 12 + (depth - 2) * 14 : 12 + depth * 18) + 'px' }"
            @click="selectDir(node.id)"
          >
            <component
              v-if="!depth"
              :is="
                (
                  { 公安: ShieldCheck, 文教卫: GraduationCap, 政企: Landmark, 交通: Car } as Record<
                    string,
                    typeof ShieldCheck
                  >
                )[node.name] || FolderOpen
              "
            />
            <ChevronRight
              v-if="depth < 2"
              :class="{ expanded: trail.some((n) => n.id === node.id) }"
            /><Folder v-else />{{ node.name }}
          </button>
        </div>
        <div class="resultBody">
          <div v-if="page === '行业知识'" class="catalogBanner">
            <h2>{{ trail.at(-1)?.name || page }}</h2>
            {{
              trail.length === 2
                ? trail[0].name + '行业　/　' + trail[1].name
                : dir
                  ? label(dir)
                  : '全部目录'
            }}　·　{{ trail.length === 2 ? '方案、配单、案例与政策资料' : shown.length + ' 份资料' }}
          </div>
          <section v-if="answer" class="card pad matchSummary">
            <div class="row">
              <b>{{ asked }}</b><button
                v-for="f in answer.facets"
                :key="f"
                :class="{ active: !omit.includes(f) }"
                @click="search(asked, f)"
              >
                {{ f }} {{ omit.includes(f) ? '+' : '×' }}</button
              ><span class="spacer" /><button
                v-if="!shown.length"
                @click="question = asked; emit('navigate', '智能问答')"
              >
                转入问答
              </button>
              <button @click="reset">清除查询</button>
            </div>
            <p>{{ answer.answer }}</p>
          </section>
          <section class="card pad">
            <div v-if="browse" class="typeTabs">
              <button class="plain" :class="{ current: !filter }" @click="filter = ''">
                全部资料 <span>{{ matches.length }}</span>
              </button>
              <button
                v-for="t in typeTabs"
                :key="t.id"
                class="plain"
                :class="{ current: filter === t.id }"
                @click="filter = t.id"
              >
                {{ t.name }} <span>{{ t.count }}</span>
              </button>
            </div>
            <div class="row filters">
              <h2 v-if="page === '个人中心'">
                {{ profileTabs[personal as keyof typeof profileTabs] }} · {{ shown.length }}
              </h2>
              <input v-if="page === '个人中心'" v-model="q" placeholder="搜索资料名称" />
              <template v-else-if="!['首页', '智能问答', 'Agent 接入'].includes(page)">
                <input
                  v-model="q"
                  :placeholder="
                    page === '行业知识'
                      ? '搜索当前目录'
                      : page === '通用知识'
                        ? '搜索通用知识、目录或标签'
                        : '搜索名称、标签、业务'
                  "
                  @keyup.enter="!manage && search()"
                /><button v-if="browse" class="findLocal" aria-label="搜索" @click="search()">
                  <Search /></button
                ><button v-else-if="!manage" @click="search()">搜索</button></template
              >
              <b v-else>{{ answer ? '匹配资料' : '知识列表' }} · {{ shown.length }}</b>
              <span class="spacer" />
              <Teleport v-if="page === '知识管理'" to="#headingActions"
                ><button @click="emit('navigate', '批量导入')"><FolderOpen />批量导入</button
                ><button class="primary" @click="run(() => show(undefined, true))">
                  <Plus />新增知识
                </button></Teleport
              >
              <button
                v-if="browse"
                class="blue"
                :aria-expanded="expandedFilters"
                @click="expandedFilters = !expandedFilters"
              >
                <SlidersHorizontal />{{ expandedFilters ? '收起筛选' : '筛选' }}
              </button>
              <label class="check" v-if="browse && dir"
                ><input type="checkbox" v-model="exactDir" />仅当前目录</label
              ><select v-if="!answer && (page !== '个人中心' || personal === '收藏')" v-model="sort">
                <option>最新更新</option>
                <option value="热门下载">{{ browse ? '最多下载' : '热门下载' }}</option>
                <option v-if="browse">最多浏览</option>
              </select>
              <div v-if="browse" class="viewSwitch">
                <button aria-label="切换列表" :aria-pressed="!grid" @click="grid = false"><List /></button
                ><button aria-label="切换卡片" :aria-pressed="grid" @click="grid = true">
                  <LayoutGrid />
                </button>
              </div>
            </div>
            <div v-if="browse && expandedFilters" class="browseOptions">
              <div>
                <b>文件格式</b><button :class="{ active: !fmt }" @click="fmt = ''">不限</button
                ><button
                  v-for="f in browseOptions.formats"
                  :key="f"
                  :class="{ active: fmt === f }"
                  @click="fmt = f || ''"
                >
                  {{ f }}
                </button>
              </div>
              <div>
                <b>文件标签</b><button :class="{ active: !tag }" @click="tag = ''">不限</button
                ><button
                  v-for="t in browseOptions.tags"
                  :key="t"
                  :class="{ active: tag === t }"
                  @click="tag = t"
                >
                  {{ t }}
                </button>
              </div>
              <div>
                <b>更新时间</b
                ><button
                  v-for="d in [0, 3, 7, 30]"
                  :key="d"
                  :class="{ active: since === d }"
                  @click="since = d"
                >
                  {{ d ? '近 ' + d + ' 天' : '不限' }}
                </button>
                <span class="spacer" /><button class="blue" @click="resetBrowseFilters">重置</button>
                <button v-if="pageItems.some((i) => i.kind === 'file')" @click="toggleAll">
                  全选 / 取消本页
                </button>
              </div>
              <select
                v-if="page === '通用知识'"
                v-model="dir"
                aria-label="目录筛选"
                @change="commonType = tag = fmt = ''"
              >
                <option value="">全部目录</option>
                <option v-for="n in directoryOptions" :key="n.id" :value="n.id">{{ label(n.id) }}</option>
              </select>
            </div>
            <div v-if="!browse" class="row filters">
              <select v-if="page !== '行业知识'" v-model="dir" aria-label="目录筛选">
                <option value="">全部目录</option>
                <option v-for="n in directoryOptions" :key="n.id" :value="n.id">{{ label(n.id) }}</option>
              </select>
              <select v-if="!browse && page !== '首页'" v-model="filter">
                <option value="">全部类型</option>
                <option v-for="t in types" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
              <select v-model="fmt">
                <option value="">全部格式</option>
                <option v-for="f in new Set(items.map(format))" :key="f">{{ f }}</option>
              </select>
              <select v-model="tag">
                <option value="">全部标签</option>
                <option v-for="t in new Set(items.flatMap((i) => i.tags))" :key="t">{{ t }}</option>
              </select>
              <select v-if="page === '知识管理'" v-model="state">
                <option value="">全部状态</option>
                <option value="published">已发布</option>
                <option value="offline">已下架</option>
              </select>
              <button class="plain" @click="reset">重置</button>
              <button
                v-if="page !== '回收站' && pageItems.some((i) => manage || i.kind === 'file')"
                class="plain blue"
                @click="toggleAll"
              >
                全选 / 取消本页
              </button>
            </div>
            <div v-if="!pageItems.length" class="empty">
              <BookOpen />
              <button v-if="browse" class="plain blue" @click="selectDir(dir)">清除筛选</button>
              <h3>{{ items.length ? '没有匹配的资料' : '当前没有资料' }}</h3>
              <p v-if="page === '首页' && !items.length && targets.length">
                进入知识管理，发布第一份资料后即可在这里查找。
              </p>
            </div>
            <div
              :class="{ docGrid: browse && grid, browseList: browse && !grid, records: page === '知识管理' }"
            >
              <div class="browseHead" v-if="browse && !grid && pageItems.length">
                <input
                  type="checkbox"
                  aria-label="全选本页文件"
                  :disabled="!selectable.length"
                  :checked="!!selectable.length && selectable.every((i) => selected.includes(i.id))"
                  @change="toggleAll"
                /><span>{{ page === '通用知识' ? '知识名称' : '资料名称' }}</span
                ><span>{{ page === '通用知识' ? '所属目录' : '资料类型' }}</span
                ><span>更新时间</span><span>{{ listViews ? '浏览量' : '下载量' }}</span
                ><span>操作</span>
              </div>
              <div v-if="page === '知识管理' && pageItems.length" class="recordHead">
                <span>知识名称</span><span>所属目录</span><span>资料类型</span><span>发布状态</span
                ><span>维护人</span><span>更新时间</span><span>操作</span>
              </div>
              <div v-for="i in pageItems" :key="i.id" class="docrow">
                <input
                  v-if="page !== '回收站' && (manage || i.kind === 'file')"
                  type="checkbox"
                  v-model="selected"
                  :value="i.id"
                  :aria-label="'选择' + i.title"
                  @change="choose(i)"
                />
                <button
                  v-if="browse && grid"
                  class="cover"
                  :data-kind="i.kind"
                  :aria-label="'预览 ' + i.title"
                  @click="run(() => show(i))"
                >
                  <Thumbnail v-if="i.preview_state === 'ready'" :id="i.id" :key="i.id + i.revision" />
                  <DocumentCover
                    :item="i"
                    :variant="coverVariants.get(i.id) ?? 0"
                    :common="page === '通用知识'"
                    :category="label(i.directory_id).split('/')[0].trim()"
                    :format="format(i) || kinds[i.kind]"
                  />
                  <em v-if="page === '通用知识'">{{ label(i.directory_id).split('/')[0].trim() }}</em>
                </button>
                <div v-else class="fileicon" :class="format(i)">{{ format(i) }}</div>
                <div class="info">
                  <button class="plain title" :disabled="i.state !== 'published'" @click="run(() => show(i))">
                    {{ i.title }}
                    <small
                      v-if="page === '个人中心' && personal === 'download' && i.download_updated"
                      class="pill"
                      >资料已更新</small
                    >
                  </button>
                  <span v-if="page === '个人中心' && i.state !== 'published'" class="pill warn"
                    >{{ states[i.state] }} · 不可用</span
                  >
                  <template v-if="browse && grid"
                    ><div class="cardTags">
                      <span v-for="t in (i.tags.length ? i.tags : [i.type]).slice(0, 2)" :key="t">{{
                        t
                      }}</span><button v-if="i.edit" @click="run(() => editTags(i))" title="编辑标签">
                        ＋ 标签
                      </button>
                    </div>
                    <small
                      class="fileMeta"
                      :title="
                        [label(i.directory_id), i.owner, i.views + ' 次浏览', i.downloads + ' 次下载'].join(
                          ' · ',
                        )
                      "
                    >
                      <span>{{
                        i.kind === 'file' ? format(i) + ' · ' + size(i.size_bytes) : kinds[i.kind]
                      }}</span>
                      <span>{{
                        date(i.updated_at)
                          .split('/')
                          .slice(-2)
                          .map((v) => v.padStart(2, '0'))
                          .join('-')
                      }}</span></small
                    ></template
                  ><template v-else>
                    <small class="listField" v-if="browse"
                      >{{ i.kind === 'file' ? format(i) + ' · ' + size(i.size_bytes) : kinds[i.kind] }}　{{
                        i.tags.join(' / ')
                      }}</small
                    >
                    <small class="description"
                      >{{ label(i.directory_id) }}　{{ i.type }} · {{ i.owner }} · {{ date(i.updated_at) }}
                      {{ i.size_bytes ? size(i.size_bytes) : '' }}</small
                    >
                    <div class="row">
                      <span v-for="t in i.tags" class="pill" :key="t">{{ t }}</span><small
                        v-if="i.refs.length"
                        >引用至 {{ i.refs.map(label).join('、') }}</small
                      >
                    </div>
                    <p v-if="answer">
                      {{ locate(i.id)?.excerpt }}
                      <small
                        >{{ locate(i.id)?.locator.sheet || '' }}
                        {{
                          locate(i.id)?.locator.page ? '第 ' + locate(i.id)?.locator.page + ' 页' : ''
                        }}</small
                      >
                    </p>
                    <small class="processing" v-if="manage"
                      >{{ states[i.state] }} · 预览{{ states[i.preview_state] }} · 文本索引{{
                        states[i.index_state]
                      }}</small
                    ><small class="description" v-if="page === '回收站' && i.expires_at"
                      >预计清理时间　{{
                        new Date(i.expires_at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
                      }}（保留 {{ list.retention_days || 30 }} 天）</small
                    >
                    <small v-else>{{ i.views }} 次浏览 · {{ i.downloads }} 次下载</small></template
                  >
                </div>
                <template v-if="browse && !grid"
                  ><span class="listField">{{
                    page === '通用知识' ? label(i.directory_id).split('/')[0] : i.type
                  }}</span
                  ><span class="listField">{{ date(i.updated_at) }}</span
                  ><span class="listField">{{ listViews ? i.views : i.downloads }}</span></template
                >
                <template v-if="page === '知识管理'">
                  <span class="recordCell">{{ label(i.directory_id) }}</span><span class="recordCell">{{
                    i.type || '未分类'
                  }}</span>
                  <span class="recordCell"
                    ><span class="pill" :class="{ online: i.state === 'published' }">{{
                      states[i.state]
                    }}</span></span
                  >
                  <span class="recordCell">{{ i.owner }}</span><span class="recordCell">{{
                    date(i.updated_at)
                  }}</span></template
                >
                <div class="row actions">
                  <template v-if="page === '回收站'"
                    ><button @click="run(() => action(i, 'restore'))">恢复为下架</button
                    ><button class="danger" @click="run(() => action(i, 'purge'))">永久删除</button></template
                  >
                  <template v-else-if="manage">
                    <button @click="run(() => show(i, true))">编辑</button>
                    <button
                      :aria-label="'更多操作 ' + i.title"
                      :aria-expanded="expandedActions === i.id"
                      @click="expandedActions = expandedActions === i.id ? '' : i.id"
                    >
                      •••
                    </button>
                    <div
                      class="row extraActions"
                      v-if="expandedActions === i.id"
                      @click="expandedActions = ''"
                    >
                      <button @click="run(() => action(i, i.state === 'published' ? 'offline' : 'publish'))">
                        {{ i.state === 'published' ? '下架' : '发布' }}
                      </button>
                      <button v-if="i.preview_state === 'failed'" @click="run(() => action(i, 'retry'))">
                        重试
                      </button>
                      <button class="danger" @click="run(() => action(i, 'delete'))">删除</button>
                      <template v-if="data.admin && i.state === 'published'"
                        ><button @click="run(() => action(i, 'feature'))">
                          {{ i.featured ? '精选 ' + i.featured : '设为精选' }}</button
                        ><button @click="run(() => action(i, 'pin'))">
                          {{ i.pinned ? '取消置顶' : '置顶' }}
                        </button></template
                      >
                    </div>
                  </template>
                  <template v-else>
                    <button
                      :title="i.starred ? '取消收藏' : '收藏'"
                      @click="run(() => action(i, i.starred ? 'unstar' : 'star'))"
                    >
                      <Star :fill="i.starred ? '#ffbf35' : 'none'" />
                    </button>
                    <button
                      v-if="i.kind === 'file' && i.state === 'published'"
                      title="下载"
                      @click="
                        run(async () => {
                          await download('items/' + i.id + '/file', i.filename)
                          await load()
                        })
                      "
                    >
                      <Download /><span v-if="!browse || !grid">下载</span></button
                    ><button
                      v-else-if="browse"
                      title="复制链接"
                      @click="
                        run(async () => {
                          await browser.navigator.clipboard.writeText(
                            browser.location.origin + '/?item=' + i.id,
                          )
                          hint = '已复制'
                        })
                      "
                    >
                      <Copy /></button
                  ></template>
                </div>
              </div>
            </div>
            <small class="catalogTotal" v-if="browse && shown.length <= pageSize"
              >共 {{ shown.length }} 份资料</small
            >
            <div class="row top" v-if="shown.length > pageSize || manage">
              <span>共 {{ shown.length }} 条记录</span><span class="spacer" /><button
                :disabled="pageNo <= 1"
                @click="pageNo--"
              >
                上一页</button
              >{{ pageNo }} / {{ Math.max(1, Math.ceil(shown.length / pageSize))
              }}<button :disabled="pageNo * pageSize >= shown.length" @click="pageNo++">下一页</button>
            </div>
          </section>
        </div>
      </div>
      <div class="tray row" v-if="selected.length && page !== '回收站'">
        <b>已选 {{ selected.length }} 份 · {{ size(totalSize) }}</b>
        <details>
          <summary>核对清单</summary>
          <button
            v-for="i in items.filter((i) => selected.includes(i.id))"
            :key="i.id"
            @click="selected = selected.filter((k) => k !== i.id)"
          >
            {{ i.title }} ×
          </button>
        </details>
        <button @click="selected = []">清空</button>
        <button v-if="!manage" class="primary" :disabled="busy" @click="run(bundle)">打包下载</button>
        <template v-if="page === '知识管理'">
          <select v-model="bulkTarget">
            <option value="">移动至…</option>
            <option v-for="n in targets" :key="n.id" :value="n.id">{{ label(n.id) }}</option></select
          ><button :disabled="!bulkTarget" @click="run(() => batch('move'))">移动</button>
          <select v-model="bulkType">
            <option value="">调整类型…</option>
            <option v-for="t in types.filter((t) => t.enabled)" :key="t.id" :value="t.id">
              {{ t.name }}
            </option></select
          ><button :disabled="!bulkType" @click="run(() => batch('classify'))">分类</button>
          <button @click="run(() => batch('offline'))">批量下架</button
          ><button class="danger" @click="run(() => batch('delete'))">批量删除</button></template
        >
      </div>
    </template>
    <div v-if="page === '通用知识' || page === '知识全景'" class="portalFoot">
      河南行销智库　·　{{ page }}　｜　{{
        page === '通用知识' ? '共 ' + shown.length + ' 份资料' : '统计范围为当前在架资料'
      }}
    </div>
    <dialog ref="dialog" class="reader" :class="{ reading: mode === 'view' }" @close="release">
      <form v-if="mode === 'edit'" @submit.prevent="run(save)">
        <div class="row">
          <h2>{{ chosen ? '编辑知识' : '新增知识' }}</h2>
          <span class="spacer" /><button type="button" class="plain" @click="dialog?.close()">
            <X />
          </button>
        </div>
        <div class="row top" v-if="!chosen">
          <button
            type="button"
            v-for="(v, k) in { file: '上传文件', article: '在线文章', link: '外部链接' }"
            :key="k"
            :class="{ active: draft.kind === k }"
            @click="switchKind(k)"
          >
            {{ v }}
          </button>
        </div>
        <label v-if="draft.kind !== 'link'" :key="draft.kind"
          >{{ draft.kind === 'article' ? '添加附件' : chosen ? '替换原件 · ' + chosen.filename : '选择原件'
          }}<input type="file" :required="!chosen && draft.kind === 'file'" @change="pick"
        /></label>
        <label>知识名称<input required maxlength="240" v-model.trim="draft.title" /></label>
        <div class="pair">
          <label
            >所属目录<select required v-model="draft.directory_id">
              <option disabled value="">请选择所属目录</option>
              <option v-for="n in targets" :key="n.id" :value="n.id">{{ label(n.id) }}</option>
            </select></label
          >
          <label
            >资料类型<select v-model="draft.type_id">
              <option value="">通用资料可不选</option>
              <option
                v-for="t in types.filter((t) => t.enabled || t.id === chosen?.type_id)"
                :key="t.id"
                :value="t.id"
              >
                {{ t.name }}
              </option>
            </select></label
          >
        </div>
        <label>知识标签<input ref="tagInput" placeholder="多个标签用逗号分隔" v-model="draft.tags" /></label>
        <label>知识简介<textarea v-model="draft.summary" /></label>
        <label v-if="draft.kind === 'article'"
          >文章正文
          <small>**粗体**　__斜体__　[链接](https://…)　![图片说明](https://…)</small>
          <textarea rows="7" required v-model="draft.body" />
        </label>
        <ArticleBody v-if="draft.kind === 'article' && draft.body" :body="draft.body" />
        <label v-if="draft.kind === 'link'">外部地址<input type="url" required v-model="draft.url" /></label>
        <p v-if="chosen?.refs.length">关联目录　{{ chosen.refs.map(label).join('、') }}</p>
        <p v-if="chosen && draft.directory_id !== chosen.directory_id" class="notice">
          主目录将由「{{ label(chosen.directory_id) }}」移动至「{{
            label(draft.directory_id)
          }}」，原访问链接与引用关系保留。
        </p>
        <p v-if="error" class="danger">{{ error }}</p>
        <footer>
          <button type="button" @click="dialog?.close()">取消</button
          ><button :disabled="busy || originalRevoked || !draft.directory_id" class="primary">
            {{ busy ? '保存中…' : chosen ? '保存修改' : '立即发布' }}
          </button>
        </footer>
      </form>
      <section v-else-if="chosen && detail" class="pad">
        <div class="row">
          <h2>{{ chosen.title }}</h2>
          <span class="spacer" /><button @click="dialog?.close()">关闭</button>
        </div>
        <p class="description">
          {{ label(chosen.directory_id) }} · {{ chosen.owner }} · 修订 {{ detail.revision }}
        </p>
        <p class="description">
          资料类型　{{ detail.type || '未分类' }}　·　标签　{{
            detail.tags?.length ? detail.tags.join('、') : '无'
          }}
        </p>
        <p class="description">
          最近更新　{{ date(detail.updated_at || chosen.updated_at) }}　·　浏览
          {{ detail.views ?? chosen.views }} 次　·　下载 {{ detail.downloads ?? chosen.downloads }} 次
        </p>
        <p v-if="chosen.refs.length" class="description">引用至　{{ chosen.refs.map(label).join('、') }}</p>
        <p v-if="chosen.summary || detail.summary">{{ chosen.summary || detail.summary }}</p>
        <div class="row">
          <button
            @click="
              run(async () => {
                await browser.navigator.clipboard.writeText(browser.location.origin + '/?item=' + chosen!.id)
                hint = '已复制'
              })
            "
          >
            <Link2 />复制链接
          </button>
          <button
            v-if="chosen.filename"
            class="primary"
            @click="run(() => download('items/' + chosen!.id + '/file', chosen!.filename))"
          >
            <Download /><span v-if="!browse || !grid">下载</span>原件
          </button>
          <a
            v-if="detail.url"
            :href="detail.url"
            target="_blank"
            rel="noopener noreferrer"
            @click="!browser.confirm('即将打开外部网站，是否继续？') && $event.preventDefault()"
            ><ArrowUpRight />{{ detail.url }}</a
          >
          <button
            v-for="a in detail.attachments"
            :key="a.id"
            @click="run(() => download('items/' + chosen!.id + '/file?attachment=' + a.id, a.filename))"
          >
            {{ a.filename }}
          </button>
        </div>
        <div v-if="detail.related?.length" class="relatedBox">
          <h3>相关资料</h3>
          <div class="row top">
            <button v-for="r in detail.related" :key="r.id" class="plain" @click="run(() => show(r))">
              <b>{{ r.title }}</b><small>{{ r.type || '未分类' }} · {{ label(r.directory_id) }}</small>
            </button>
          </div>
        </div>
        <div class="readingContent">
          <ArticleBody v-if="detail.body" :body="detail.body" />
          <div v-if="sheets.length" class="overflow">
            <div class="row top">
              <button v-for="v in sheets" :key="v" :class="{ active: v === sheet }" @click="sheet = v">
                {{ v }}
              </button>
            </div>
            <small>工作表摘录，完整内容请查看下方预览或原件。</small>
            <table>
              <tbody>
                <tr v-for="(row, j) in detail.sheets.filter((r) => r.locator.sheet === sheet)" :key="j">
                  <td v-for="(v, k) in row.content.split('\t')" :key="k">{{ v }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <iframe v-if="pdf" :src="pdf" title="PDF 预览" />
          <template v-else-if="chosen.kind === 'file'">
            <p v-if="previewState === 'failed'">
              预览失败{{ previewError ? '：' + previewError : '' }}，原件仍可下载。
              <button v-if="chosen.edit" class="plain blue" @click="run(() => retryPreview(chosen!))">
                重试预览
              </button>
            </p>
            <p v-else-if="previewState === 'pending'">预览处理中，完成后会自动显示；也可先下载原件。</p>
            <p v-else-if="previewState === 'skipped'">该文件无需预览转换，请下载原件查看。</p>
            <p v-else>{{ previewError || '预览暂不可用，可下载原件或关闭后刷新。' }}</p>
          </template>
        </div>
        <div class="row top" v-if="targets.length">
          <select v-model="refTarget">
            <option value="">选择引用目录</option>
            <option
              v-for="n in targets.filter((n) => n.id !== chosen?.directory_id)"
              :key="n.id"
              :value="n.id"
            >
              {{ label(n.id) }}
            </option>
          </select>
          <button
            :disabled="!refTarget"
            @click="
              run(async () => {
                await action(chosen!, chosen!.refs.includes(refTarget) ? 'unlink' : 'reference', refTarget)
                dialog?.close()
              })
            "
          >
            {{ chosen.refs.includes(refTarget) ? '移除引用' : '添加引用' }}
          </button>
        </div>
        <p v-if="error" class="danger">{{ error }}</p>
        <p v-if="hint">{{ hint }}</p>
      </section>
    </dialog>
  </div>
</template>
