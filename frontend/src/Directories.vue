<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Folder,
  FolderOpen,
  Layers,
  ChevronRight,
  ChevronDown,
  Plus,
  ArrowUp,
  ArrowDown,
  Search,
  ShieldCheck,
  X,
} from '@lucide/vue'
import {
  api,
  ancestors,
  path,
  kinds,
  roles,
  type Snapshot,
  type Action,
  type Change,
  type Kind,
  type Node,
  type Impact,
  type Inherited,
} from './api'
const props = defineProps<{ initial?: string; data: Snapshot }>()
const emit = defineEmits(['saved', 'reload'])
const nodes = computed(() => props.data.nodes)
const query = ref(''),
  selected = ref(props.initial || ''),
  expanded = ref(new Set<string>())
const find = (id: string) => nodes.value.find((n) => n.id === id)
const children = (id: string | null) => nodes.value.filter((n) => n.parent_id === id)
const current = computed(() => find(selected.value))
const trail = (id: string) => ancestors(nodes.value, id)
function choose(id: string) {
  selected.value = id
  for (const n of trail(id)) expanded.value.add(n.id)
}
watch(
  nodes,
  () => {
    if (!current.value) choose(nodes.value.find((n) => n.name === '执法办案')?.id || nodes.value[0]?.id || '')
    else choose(selected.value)
  },
  { immediate: true },
)
const tree = computed(() => {
  const matching = new Set(
    nodes.value
      .filter((n) => n.name.includes(query.value.trim()))
      .flatMap((n) => trail(n.id).map((a) => a.id)),
  )
  const out: { n: Node; depth: number; open: boolean; branch: boolean }[] = []
  function visit(n: Node, depth: number) {
    if (!matching.has(n.id)) return
    const list = children(n.id)
    const open = !!query.value || expanded.value.has(n.id)
    out.push({ n, depth, open, branch: !!list.length })
    if (open) list.forEach((c) => visit(c, depth + 1))
  }
  for (const kind of ['industry', 'common'])
    children(null)
      .filter((n) => n.kind === kind)
      .forEach((n) => visit(n, 0))
  return out
})
const targets = computed(() =>
  nodes.value.filter(
    (n) =>
      n.active &&
      n.manage &&
      n.kind !== 'industry' &&
      current.value?.parent_id !== n.id &&
      !trail(n.id).some((a) => a.id === selected.value),
  ),
)
const siblings = computed(() =>
  current.value ? children(current.value.parent_id).filter((n) => n.kind === current.value?.kind) : [],
)
const index = computed(() => siblings.value.findIndex((n) => n.id === selected.value))
const manageable = computed(
  () => props.data.admin || (current.value?.kind === 'folder' && current.value.manage),
)
const moveable = computed(
  () => props.data.admin || (manageable.value && find(current.value?.parent_id || '')?.manage),
)
const grants = computed(() =>
  props.data.accounts.flatMap((a) =>
    a.grants
      .filter((g) => g.directory_id && trail(selected.value).some((n) => n.id === g.directory_id))
      .map((g) => ({
        name: a.display_name,
        role: roles[g.role],
        source: find(g.directory_id!)?.name,
        direct: g.directory_id === selected.value,
        enabled: a.enabled,
      })),
  ),
)
const modal = ref<HTMLDialogElement>(),
  form = ref<Change>({ action: 'create' }),
  version = ref(0)
const impact = ref<Impact>(),
  error = ref(''),
  busy = ref(false)
const title = computed(
  () =>
    ({
      create: '新增' + (form.value.kind ? kinds[form.value.kind] : '目录'),
      rename: '重命名',
      move: '移动目录',
      up: '上移',
      down: '下移',
      delete: '删除',
      toggle: current.value?.enabled ? '停用' : '启用',
    })[form.value.action],
)
const sources = (list: Inherited[]) =>
  list.map((x) => (x.name ? x.name + ' · ' : '') + x.source + ' · ' + roles[x.role]).join('、') || '无'
async function open(action: Action, kind?: Kind) {
  if (busy.value) return
  error.value = ''
  impact.value = undefined
  version.value = props.data.version
  const n = current.value
  form.value =
    action === 'create'
      ? { action, kind, parent_id: kind === 'common' || kind === 'industry' ? null : n?.id, name: '' }
      : { action, id: n?.id, ...(action === 'rename' ? { name: n?.name } : {}) }
  modal.value?.showModal()
  if (action === 'move') form.value.parent_id = targets.value[0]?.id
  if (['move', 'delete', 'toggle'].includes(action)) await submit(true)
}
async function submit(preview = false) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const body = { ...form.value, version: version.value, preview }
    if (preview) {
      impact.value = undefined
      impact.value = await api<Impact>('directories', body)
      return
    }
    const result = await api<{ id: string }>('directories', body)
    selected.value = body.action === 'delete' ? current.value?.parent_id || '' : result.id
    query.value = ''
    modal.value?.close()
    emit('saved')
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
function collapse() {
  expanded.value.clear()
  query.value = ''
}
</script>
<template>
  <div class="directories">
    <section class="card tree">
      <div class="row">
        <h2>目录树</h2>
        <span class="spacer"></span><button class="plain" @click="collapse">折叠全部</button>
      </div>
      <label class="search"><Search /><input placeholder="搜索目录名称" v-model="query" /></label>
      <div class="scroll">
        <template v-for="({ n, depth, branch, open: opened }, i) in tree" :key="n.id">
          <div class="treehead" v-if="depth === 0 && (i === 0 || tree[i - 1].n.kind !== n.kind)">
            {{ n.kind === 'industry' ? '行业知识' : '通用知识' }}
          </div>
          <div
            class="branch"
            :class="{ active: selected === n.id }"
            :style="{ paddingLeft: depth * 16 + 'px' }"
          >
            <button
              class="fold"
              :aria-label="'展开或折叠' + n.name"
              :disabled="!branch"
              @click="opened ? expanded.delete(n.id) : expanded.add(n.id)"
            >
              <component v-if="branch" :is="opened ? ChevronDown : ChevronRight" />
            </button>
            <button class="pick" @click="choose(n.id)">
              <component :is="n.kind === 'industry' ? Layers : opened ? FolderOpen : Folder" />
              {{ n.name }} <small v-if="!n.active">停用</small>
            </button>
          </div>
        </template>
        <p v-if="!tree.length">没有匹配的目录</p>
      </div>
      <div class="row treeactions" v-if="data.admin">
        <button @click="open('create', 'industry')"><Plus />行业</button>
        <button @click="open('create', 'common')"><Plus />通用目录</button>
      </div>
    </section>
    <div v-if="current" class="panels">
      <section class="card pad">
        <small>{{ path(nodes, selected) }}</small>
        <div class="row top catalogBanner">
          <Folder class="blue" />
          <h2 class="large">{{ current.name }}</h2>
          <span class="pill">{{ kinds[current.kind] }}</span>
          <span class="pill warn" v-if="!current.active">已停用</span>
          <span class="spacer"></span>
          <button
            v-if="current.active && (current.kind === 'industry' ? data.admin : current.manage)"
            class="primary"
            @click="open('create', current.kind === 'industry' ? 'business' : 'folder')"
          >
            <Plus />新增{{ current.kind === 'industry' ? '业务' : '子目录' }}
          </button>
        </div>
        <div class="row tools" v-if="manageable">
          <button @click="open('rename')">重命名</button>
          <button
            v-if="current.kind === 'folder' && moveable"
            @click="open('move')"
            :disabled="!targets.length"
          >
            移动
          </button>
          <button v-if="moveable" @click="open('up')" :disabled="index <= 0"><ArrowUp />上移</button>
          <button v-if="moveable" @click="open('down')" :disabled="index === siblings.length - 1">
            <ArrowDown />下移
          </button>
          <button v-if="data.admin" @click="open('toggle')">
            {{ current.enabled ? '停用' : '启用' }}
          </button>
          <button v-if="moveable" class="danger" @click="open('delete')">删除</button>
        </div>
        <h3>{{ current.kind === 'industry' ? '业务管理' : '直属下级' }} · {{ children(selected).length }}</h3>
        <button v-for="n in children(selected)" :key="n.id" class="line" @click="choose(n.id)">
          <Folder class="blue" /><b>{{ n.name }}</b
          ><span class="spacer"></span>
          <small>{{ n.active ? children(n.id).length + ' 个下级' : '已停用' }}</small><ChevronRight />
        </button>
        <p v-if="!children(selected).length">当前目录还没有下级。</p>
      </section>
      <section class="card pad">
        <h2 class="row"><ShieldCheck class="blue" />目录权限</h2>
        <p>
          我的权限　{{
            !current.active
              ? '目录已停用'
              : current.manage
                ? '目录及文件维护'
                : current.files
                  ? '文件维护'
                  : '只读'
          }}
        </p>
        <template v-if="data.admin">
          <div class="line" v-for="(g, i) in grants" :key="i">
            {{ g.name }} {{ g.enabled ? '' : '（停用）' }}<span class="pill">{{ g.role }}</span>
            <small>{{ g.direct ? '直接授权' : '继承自 ' + g.source }}</small>
          </div>
          <small>省级管理员覆盖全省。可在「人员与权限」中调整授权。</small>
        </template>
      </section>
    </div>
  </div>
  <dialog ref="modal" @cancel="busy && $event.preventDefault()">
    <form @submit.prevent="submit()">
      <div class="row">
        <h2>{{ title }}</h2>
        <span class="spacer"></span
        ><button class="plain" type="button" aria-label="关闭" :disabled="busy" @click="modal?.close()">
          <X />
        </button>
      </div>
      <p>{{ form.action === 'create' && !form.parent_id ? '河南省' : path(nodes, selected) }}</p>
      <label v-if="['create', 'rename'].includes(form.action)"
        >名称<input maxlength="64" required v-model.trim="form.name" placeholder="请输入名称"
      /></label>
      <label v-if="form.action === 'move'"
        >目标目录
        <select v-model="form.parent_id" :disabled="busy" @change="submit(true)">
          <option v-for="n in targets" :key="n.id" :value="n.id">{{ path(nodes, n.id) }}</option>
        </select>
      </label>
      <div class="notice" v-if="impact">
        涉及 {{ impact.children }} 个下级、{{ impact.documents }} 份资料（含引用）。
        <template v-if="form.action === 'move'"
          ><br />原继承授权　{{ sources(impact.before) }}<br />新继承授权　{{ sources(impact.after)
          }}<br />直接授权随目录保留。</template
        >
        <template v-if="form.action === 'delete'">仅可删除空目录，删除后不可恢复。</template>
      </div>
      <p class="danger" role="alert" v-if="error">{{ error }}</p>
      <footer>
        <button type="button" :disabled="busy" @click="modal?.close()">取消</button>
        <button
          class="primary"
          :disabled="busy || (['move', 'delete', 'toggle'].includes(form.action) && !impact)"
        >
          确认{{ title }}
        </button>
      </footer>
    </form>
  </dialog>
</template>
