<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, Search, X, Trash2, Users, ShieldCheck, Folder, FileText } from '@lucide/vue'
import { api, path, roles, ancestors, type Account, type Snapshot, type Grant } from './api'
const props = defineProps<{ data: Snapshot }>()
const emit = defineEmits(['saved', 'reload'])
const modal = ref<HTMLDialogElement>(),
  draft = ref<Account>(),
  version = ref(0),
  busy = ref(false)
const query = ref(''),
  filter = ref(''),
  industry = ref(''),
  error = ref('')
const groups = computed(() => props.data.nodes.filter((n) => n.kind === 'industry'))
const label = (key: string | null) => path(props.data.nodes, key)
const people = computed(() =>
  props.data.accounts.filter(
    (a) =>
      (a.display_name + ' ' + a.oa_id).toLowerCase().includes(query.value.toLowerCase().trim()) &&
      (!industry.value || a.industries.includes(industry.value)) &&
      (!filter.value ||
        (filter.value === 'read' ? !a.grants.length : a.grants.some((g) => g.role === filter.value))),
  ),
)
const effective = computed(() => {
  const a = draft.value
  if (!a?.enabled) return '账号停用，不能登录'
  if (a.grants.some((g) => g.role === 'admin')) return '全省管理权限'
  const covered = (role: string) =>
    props.data.nodes.filter(
      (n) =>
        n.active &&
        a.grants.some(
          (g) =>
            (role === 'file' || g.role === 'directory') &&
            ancestors(props.data.nodes, n.id).some((item) => item.id === g.directory_id),
        ),
    )
  return (
    '目录维护 ' +
    covered('directory').length +
    ' 个节点，文件维护 ' +
    covered('file').filter((n) => n.kind !== 'industry').length +
    ' 个节点（含下级，已去重）'
  )
})
function edit(a?: Account) {
  draft.value = a
    ? JSON.parse(JSON.stringify(a))
    : { id: '', oa_id: '', display_name: '', enabled: true, industries: [], grants: [] }
  error.value = ''
  version.value = props.data.version
  modal.value?.showModal()
}
function adjust(g: Grant) {
  if (g.role === 'admin') g.directory_id = null
  else if (!g.directory_id) g.directory_id = props.data.nodes.find((n) => n.active)?.id || null
}
async function save() {
  if (!draft.value || busy.value) return
  busy.value = true
  try {
    await api('accounts', { ...draft.value, id: draft.value.id || null, version: version.value })
    modal.value?.close()
    emit('saved')
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <div class="summaryCards peopleCounts">
    <button
      v-for="(n, k) in { all: '全部人员', admin: '省级管理员', directory: '目录管理员', file: '文件管理员' }"
      :key="k"
      :class="{ active: (filter || 'all') === k }"
      @click="filter = k === 'all' ? '' : k"
    >
      <component :is="{ all: Users, admin: ShieldCheck, directory: Folder, file: FileText }[k]" /><span>{{
        n
      }}</span
      ><strong>{{
        data.accounts.filter((a) => k === 'all' || a.grants.some((g) => g.role === k)).length
      }}</strong>
    </button>
  </div>
  <section class="card pad">
    <div class="row filters">
      <div class="search"><Search /><input placeholder="搜索姓名或 OA 账号" v-model="query" /></div>
      <select aria-label="按行业筛选" v-model="industry">
        <option value="">全部行业</option>
        <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.name }}</option>
      </select>
      <select aria-label="按角色筛选" v-model="filter">
        <option value="">全部角色</option>
        <option v-for="(v, k) in roles" :key="k" :value="k">{{ v }}</option>
        <option value="read">使用者</option>
      </select>
      <span class="spacer"></span><button class="primary" @click="edit()"><Plus />新增人员</button>
    </div>
    <div class="overflow">
      <table>
        <thead>
          <tr>
            <th>人员 · {{ people.length }}</th>
            <th>所属行业</th>
            <th>角色与授权范围</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in people" :key="a.id">
            <td>
              <b>{{ a.display_name }}</b><br /><small>{{ a.oa_id }}</small>
            </td>
            <td>{{ a.industries.map(label).join('、') || '—' }}</td>
            <td>
              <div v-for="(g, i) in a.grants" :key="i" class="grant">
                <span class="pill">{{ roles[g.role] }}</span>{{ label(g.directory_id) }}
              </div>
              <small v-if="!a.grants.length">使用者 · 全省已发布知识</small>
            </td>
            <td>{{ a.enabled ? '启用' : '停用' }}</td>
            <td><button class="plain blue" @click="edit(a)">配置权限</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="!people.length">没有匹配的人员。</p>
  </section>
  <dialog ref="modal" @cancel="busy && $event.preventDefault()">
    <form v-if="draft" @submit.prevent="save()">
      <div class="row">
        <h2>{{ draft.id ? '配置人员权限' : '新增人员' }}</h2>
        <span class="spacer"></span
        ><button class="plain" type="button" aria-label="关闭" :disabled="busy" @click="modal?.close()">
          <X />
        </button>
      </div>
      <div class="pair">
        <label>姓名<input required maxlength="50" v-model.trim="draft.display_name" /></label>
        <label
          >OA 账号<input required maxlength="80" :disabled="!!draft.id" v-model.trim="draft.oa_id"
        /></label>
      </div>
      <label class="check"><input type="checkbox" v-model="draft.enabled" />启用账号</label>
      <h3>所属行业</h3>
      <div class="row">
        <label class="check" v-for="g in groups" :key="g.id"
          ><input type="checkbox" v-model="draft.industries" :value="g.id" />{{ g.name }}</label
        >
      </div>
      <p>行业归属不授予管理权限，未授权的人员为使用者。</p>
      <div class="row">
        <h2>直接授权</h2>
        <span class="spacer"></span>
        <button
          type="button"
          @click="
            draft.grants.push({
              role: 'file',
              directory_id: data.nodes.find((n) => n.active)?.id || null,
            })
          "
        >
          <Plus />新增授权
        </button>
      </div>
      <div class="grants" v-for="(g, i) in draft.grants" :key="i">
        <select aria-label="角色" v-model="g.role" @change="adjust(g)">
          <option v-for="(v, k) in roles" :key="k" :value="k">{{ v }}</option>
        </select>
        <select
          aria-label="授权范围"
          v-model="g.directory_id"
          :disabled="g.role === 'admin'"
          :required="g.role !== 'admin'"
        >
          <option v-if="g.role === 'admin'" :value="null">全省</option>
          <option v-for="n in data.nodes" :key="n.id" :value="n.id">
            {{ label(n.id) }}{{ n.active ? '' : '（停用）' }}
          </option>
        </select>
        <button type="button" aria-label="移除授权" class="plain danger" @click="draft.grants.splice(i, 1)">
          <Trash2 />
        </button>
      </div>
      <div class="notice">{{ effective }}</div>
      <p v-if="error" class="danger" role="alert">{{ error }}</p>
      <footer>
        <button type="button" :disabled="busy" @click="modal?.close()">取消</button
        ><button class="primary" :disabled="busy">确认保存</button>
      </footer>
    </form>
  </dialog>
</template>
