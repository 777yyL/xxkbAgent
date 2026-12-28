<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { FolderUp } from '@lucide/vue'
import { api, path, type Snapshot } from './api'
import { upload, type Type } from './library'
const props = defineProps<{ data: Snapshot; types: Type[] }>()
const emit = defineEmits(['reload'])
type Line = { row: number; path: string; error: string; result: string }
type Batch = { id: string; total: number; created_at: string; items: Line[] }
const names: Record<string, string> = {
  pending: '未处理',
  created: '新增',
  referenced: '引用',
  replaced: '替换',
  skipped: '跳过',
  failed: '失败',
  incomplete: '需补充',
}
const batches = ref<Batch[]>([]),
  bid = ref(''),
  files = ref<File[]>([]),
  dest = ref(''),
  type = ref(''),
  conflict = ref('skip'),
  nested = ref(false)
const busy = ref(false),
  message = ref(''),
  done = ref(0)
const targets = computed(() => props.data.nodes.filter((n) => n.files && n.active && n.kind !== 'industry'))
watch(targets, (allowed) => {
  if (dest.value && !allowed.some((n) => n.id === dest.value)) {
    dest.value = ''
    message.value = '导入目标已不可用，请重新选择有维护权限的目录。'
  }
})
const batch = computed(() => batches.value.find((b) => b.id === bid.value))
const count = (key: string) => batch.value?.items.filter((i) => i.result === key).length || 0
const overrides = ref<Record<string, string>>({})
const relative = (file: File) => file.webkitRelativePath || file.name
async function refresh() {
  batches.value = await api('batches')
  if (!bid.value) bid.value = batches.value[0]?.id || ''
}
onMounted(() => refresh().catch((e) => (message.value = e.message)))
function select(e: Event) {
  overrides.value = {}
  const input = e.target as HTMLInputElement
  files.value = Array.from(input.files || [])
  if (new Set(files.value.map(relative)).size !== files.value.length) {
    files.value = []
    input.value = ''
    message.value = '源文件路径重复，请选择文件夹保留相对路径或分批导入'
    return
  }
  done.value = 0
  message.value = ''
}
async function process(mode: string) {
  if (!dest.value || !files.value.length) {
    message.value = '请选择原文件和目标目录'
    return
  }
  if (mode === 'incomplete' && !type.value) {
    message.value = '请先在上方指定要补录的资料类型'
    return
  }
  busy.value = true
  done.value = 0
  message.value = ''
  try {
    if (
      conflict.value === 'replace' &&
      !confirm('确认替换所选目录内唯一匹配的同名原件？原有链接和分类将保留。')
    )
      return
    if (mode === 'new') {
      bid.value = (await api<{ id: string }>('batches', { paths: files.value.map(relative) })).id
      await refresh()
    }
    const todo = batch.value!.items.filter((i) => i.result === (mode === 'new' ? 'pending' : mode))
    const index = new Map(files.value.map((f) => [relative(f), f]))
    for (const row of todo) {
      if (!dest.value) break
      const file = index.get(row.path)
      if (!file) {
        message.value = '请重新选择同一批原文件，未匹配的行保留原状态。'
        continue
      }
      const response = await upload(
        {
          directory_id: dest.value,
          type_id: (mode === 'new' ? (overrides.value[row.path] ?? type.value) : type.value) || null,
          batch: bid.value,
          row: row.row,
          title: file.name.replace(/\.[^.]+$/, '') || file.name,
          conflict: conflict.value,
          nested: nested.value,
        },
        file,
      )
      const r = await response.json()
      row.result = r.result
      row.error = r.error
      done.value++
    }
    await refresh()
  } catch (e) {
    message.value = (e as Error).message
  } finally {
    if (nested.value && done.value) emit('reload')
    busy.value = false
  }
}
</script>
<template>
  <div class="summaryCards">
    <div v-for="(n, j) in ['选择文件', '配置目录与类型', '核对源文件', '批次对账']" :key="n" class="card pad">
      <span class="pill">{{ j + 1 }}</span>{{ n }}
    </div>
  </div>
  <section class="card pad">
    <h2>选择导入来源</h2>
    <p>选择文件或文件夹，每份最大 1 GB。默认跳过重复内容和同名文件，原件保持不变。</p>
    <fieldset :disabled="busy">
      <div class="row uploadZone">
        <div class="uploadIcon">
          <FolderUp />
          <h2>导入本地资料</h2>
          <small>支持多份文件或整个文件夹</small>
        </div>
        <label>选择多份文件<input type="file" multiple @change="select" /></label
        ><label>选择文件夹<input type="file" webkitdirectory multiple @change="select" /></label>
      </div>
      <div class="row top">
        <select v-model="dest" aria-label="导入目标">
          <option value="">选择目标目录</option>
          <option v-for="n in targets" :key="n.id" :value="n.id">{{ path(data.nodes, n.id) }}</option>
        </select>
        <select v-model="type" aria-label="资料类型">
          <option value="">暂不指定类型</option>
          <option v-for="t in types.filter((t) => t.enabled)" :key="t.id" :value="t.id">
            {{ t.name }}
          </option>
        </select>
        <select v-model="conflict">
          <option value="skip">冲突时跳过</option>
          <option value="rename">同名异文时重命名</option>
          <option value="replace">同名异文时替换</option>
          <option value="reference">相同内容时引用</option>
        </select>
        <label class="check"><input type="checkbox" v-model="nested" />保留目录层级</label>
        <button class="primary" :disabled="!files.length || !dest" @click="process('new')">
          确认导入 {{ files.length }} 份
        </button>
      </div>
      <details v-if="files.length">
        <summary>核对源文件</summary>
        <div class="line" v-for="file in files" :key="relative(file)">
          {{ relative(file) }}<span class="spacer" /><select
            :aria-label="relative(file) + ' 的资料类型'"
            v-model="overrides[relative(file)]"
          >
            <option :value="undefined">沿用批次类型</option>
            <option value="">暂不指定类型</option>
            <option v-for="t in types.filter((t) => t.enabled)" :key="t.id" :value="t.id">
              {{ t.name }}
            </option>
          </select>
        </div>
      </details>
    </fieldset>
    <p v-if="busy">本次已处理 {{ done }} 份</p>
    <p v-if="message" class="danger">{{ message }}</p>
  </section>
  <section v-if="batch" class="card pad top">
    <div class="row">
      <h2>批次对账</h2>
      <select v-model="bid" :disabled="busy">
        <option v-for="b in batches" :key="b.id" :value="b.id">
          {{ new Date(b.created_at).toLocaleString() }} · {{ b.total }} 份
        </option>
      </select>
    </div>
    <p>共 {{ batch.total }} 份　成功 {{ count('created') + count('replaced') + count('referenced') }} 份</p>
    <div class="row">
      <span v-for="(v, k) in names" class="pill" :key="k">{{ v }} {{ count(String(k)) }}</span>
    </div>
    <p v-if="count('pending') || count('failed') || count('incomplete')">
      继续时仅处理对应行。重新选择同名原文件、目标和类型后，可重试或补录。
    </p>
    <div class="row">
      <button
        v-for="m in ['pending', 'failed', 'incomplete'].filter((k) => count(k))"
        :key="m"
        :disabled="busy || !dest"
        @click="process(m)"
      >
        {{ m === 'incomplete' ? '仅补录缺失信息' : m === 'failed' ? '重试失败项' : '继续导入' }}（{{
          count(m)
        }}
        份）
      </button>
    </div>
    <table>
      <thead>
        <tr>
          <th>行号</th>
          <th>原始路径</th>
          <th>结果</th>
          <th>原因</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="l in batch.items" :key="l.row">
          <td>{{ l.row }}</td>
          <td>{{ l.path }}</td>
          <td>{{ names[l.result] }}</td>
          <td>{{ l.error }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
