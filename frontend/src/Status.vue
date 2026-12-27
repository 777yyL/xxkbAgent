<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { ElButton } from 'element-plus'
import 'element-plus/es/components/button/style/css'

interface Status {
  schema: string
  vector: string
  worker: boolean
}

const status = ref<Status>()
const loading = ref(false)
const checked = ref('')
async function refresh() {
  if (loading.value) return
  loading.value = true
  try {
    const res = await fetch('/api/ready', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error()
    status.value = await res.json()
  } catch {
    status.value = undefined
  } finally {
    checked.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
    loading.value = false
  }
}
onMounted(refresh)
const timer = setInterval(refresh, 15000)
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <main>
    <header>
      <svg viewBox="0 0 40 40" width="38" aria-hidden="true">
        <path fill="#2068ed" d="M1 7l17 7v24L1 30zm21 7 17-7v23l-17 8z" />
        <path fill="#64c8fd" d="M5 3l15 6 15-6-15 17z" />
      </svg>
      河南行销智库
    </header>
    <section>
      <small>河南省工作区　/　基础环境</small>
      <h1>服务运行状态</h1>
      <div aria-live="polite">
        <p v-if="!status">{{ loading ? '正在连接服务…' : '服务未就绪，请检查 API 和数据库连接。' }}</p>
        <dl v-else>
          <dt>知识服务 API</dt>
          <dd>已连接</dd>
          <dt>数据库迁移版本</dt>
          <dd>{{ status.schema }}</dd>
          <dt>向量扩展 pgvector</dt>
          <dd>{{ status.vector }}</dd>
          <dt>后台任务进程</dt>
          <dd :class="{ warn: !status.worker }">{{ status.worker ? '心跳正常' : '未收到近期心跳' }}</dd>
        </dl>
      </div>
      <footer>
        <a href="/">返回门户</a>
        <small>上次检查　{{ checked || '—' }}</small>
        <el-button type="primary" :loading="loading" @click="refresh">重新检查</el-button>
      </footer>
    </section>
  </main>
</template>

<style scoped>
:global(body) {
  margin: 0;
  background: #f3f7fd;
  color: #162f54;
  font:
    16px system-ui,
    sans-serif;
}
main {
  width: min(620px, 92%);
  margin: 9vh auto;
}
header,
footer {
  display: flex;
  align-items: center;
  gap: 12px;
}
header {
  font-size: 21px;
  font-weight: 650;
  margin-bottom: 30px;
}
section {
  padding: clamp(20px, 5vw, 42px);
  background: white;
  border-radius: 18px;
  box-shadow: 0 10px 40px #2448780c;
}
small,
dt {
  color: #516887;
}
h1 {
  margin: 8px 0 28px;
  font-size: 28px;
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  margin: 0;
}
dt,
dd {
  padding: 18px 0;
  border-top: 1px solid #e6ecf5;
}
dd {
  margin: 0;
  text-align: right;
  font-weight: 600;
}
dd:first-of-type,
dd:last-of-type {
  color: #087457;
}
p,
dd.warn:last-of-type {
  color: #a74d11;
}
footer {
  justify-content: space-between;
  margin-top: 25px;
}
</style>
