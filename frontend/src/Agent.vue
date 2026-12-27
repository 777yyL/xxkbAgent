<script setup lang="ts">
const browser = window
import { computed, ref, onMounted } from 'vue'
import { api } from './api'
import { binary, download } from './library'
const drawer = ref<HTMLDialogElement>(),
  panel = ref('Skill')
function previewGuide() {
  tab.value = config.value?.skill ? 'skill' : 'mcp'
  preview.value = true
}
function openSettings(v: string) {
  panel.value = v
  note.value = ''
  drawer.value?.showModal()
}
const props = defineProps<{ admin: boolean; settings: boolean }>()
const emit = defineEmits(['search', 'navigate'])
type Config = {
  skill: boolean
  mcp: boolean
  address: string
  identifier: string
  hiwork: string
  workbuddy: string
  other: string
  prompt: string
}
type Guide = {
  package_name?: string
  values: Config
  pending: boolean
  custom: boolean
  enabled: boolean
  sync: boolean
}
const info = ref<Guide>(),
  editing = ref(false),
  preview = ref(false),
  client = ref<'hiwork' | 'workbuddy' | 'other'>('hiwork'),
  tab = ref<'skill' | 'mcp'>('skill')
const addressOnly = ref(false)
const note = ref(''),
  busy = ref(false)
const config = computed(() => info.value?.values)
const json = computed(() =>
  config.value
    ? JSON.stringify(
        { mcpServers: { [config.value.identifier]: { url: config.value.address, type: 'http' } } },
        null,
        2,
      )
    : '',
)
async function load(edit = false) {
  info.value = await api<Guide>('agent?draft=' + edit)
  editing.value = edit
  preview.value = false
  tab.value = info.value.values.skill ? 'skill' : 'mcp'
}
async function run(fn: () => Promise<unknown>) {
  if (busy.value) return
  busy.value = true
  note.value = ''
  try {
    await fn()
  } catch (e) {
    note.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
onMounted(() => run(() => load(props.settings)))
async function act(action: string) {
  if (['publish', 'discard', 'sync-skill', 'sync-mcp'].includes(action) && !confirm('确认执行此操作？'))
    return
  const result = await api<{ stage: string; status: string; ms: number; tools: { name: string }[] }>(
    'agent/' + action,
    config.value,
  )
  if (action === 'test')
    note.value = [
      result.stage,
      result.status,
      result.ms + ' ms',
      result.tools.map((t) => t.name).join('、'),
    ].join(' · ')
  else if (action.startsWith('sync')) note.value = '企业仓库回执：' + JSON.stringify(result)
  else {
    await load(props.settings || action === 'save')
    note.value = '操作完成'
  }
}
async function upload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  await binary('skill', form, 'PUT')
  note.value = 'ZIP 已加入草稿，请保存并发布。'
  if (info.value) {
    info.value.pending = true
    info.value.custom = true
    info.value.package_name = file.name
  }
}
</script>
<template>
  <section v-if="!settings" class="agentBanner">
    <div class="eyebrow">河南行销智库　 /　 Agent 接入</div>
    <h1>把行业知识接入你的 Agent</h1>
    <p>在常用工具里查方案、找配单、看案例，随时回到智库核对原件。</p>
    <svg aria-hidden="true" class="network" viewBox="0 0 430 180">
      <defs>
        <linearGradient id="blue" x2="1" y2="1">
          <stop stop-color="#57adff" />
          <stop offset="1" stop-color="#174de5" />
        </linearGradient>
        <pattern id="dots" width="17" height="17" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.3" fill="#aecdf9" />
        </pattern>
      </defs>
      <rect width="430" height="180" fill="url(#dots)" />
      <g fill="none" stroke="#77aaf6" stroke-width="2">
        <path d="M75 90H220H275Q295 90 295 70T315 50H380M275 90Q295 90 295 110T315 130H380" />
        <circle cx="201" cy="90" r="64" stroke-dasharray="4 6" />
      </g>
      <g fill="#fff" stroke="#ccdefa">
        <rect x="28" y="67" width="90" height="46" rx="13" />
        <rect x="322" y="29" width="78" height="42" rx="13" />
        <rect x="322" y="109" width="78" height="42" rx="13" />
      </g>
      <g font-size="16" font-weight="600" fill="#2863c3" text-anchor="middle">
        <text x="73" y="96">Agent</text>
        <text x="361" y="56">Skill</text>
        <text x="361" y="136">MCP</text>
      </g>
      <rect x="158" y="47" width="86" height="86" rx="24" fill="url(#blue)" stroke="white" stroke-width="4" />
      <path fill="white" d="M178 70l20 9v32l-20-10zm46 0-20 9v32l20-10z" />
      <path fill="#a5daff" d="M182 65l19 9 19-9-19 2z" />
    </svg>
  </section>
  <section class="card pad agentPanel">
    <Teleport v-if="settings && editing && !preview" to="#headingActions">
      <button :disabled="busy" @click="run(() => act('save'))">保存草稿</button>
      <button class="primary" :disabled="busy" @click="run(() => act('publish'))">发布更改</button>
    </Teleport>
    <div v-if="!settings || preview || !editing" class="row">
      <h2>{{ settings ? '接入配置' : '知识查询工具' }}</h2>
      <span class="spacer" /><button
        v-if="admin"
        @click="emit('navigate', settings ? 'Agent 接入' : 'Agent 接入管理')"
      >
        {{ settings ? '返回已发布指引' : '接入管理' }}
      </button>
    </div>
    <p v-if="note" class="notice">{{ note }}</p>
    <p v-if="busy">处理中…</p>
    <template v-if="config && info">
      <p>
        只读查询 ·
        {{ info.enabled ? '已配置服务凭据，客户端需单独授权' : '尚未配置企业服务凭据' }}。仓库{{
          info.sync ? '已配置接口' : '待接入'
        }}。<button v-if="settings && editing && !preview" class="plain blue" @click="previewGuide">
          {{ info.pending ? '预览草稿' : '预览指引' }}
        </button>
      </p>
      <div v-if="editing && (preview || !settings)" class="row">
        <b>{{ info.pending ? '存在待发布草稿' : '编辑配置' }}</b><button @click="preview = !preview">
          {{ preview ? '继续编辑' : '预览指引' }}
        </button>
      </div>
      <fieldset v-if="editing && !preview" :disabled="busy" @input="note = ''">
        <div class="pair top">
          <button
            type="button"
            class="configTile"
            v-for="v in ['Skill', 'MCP']"
            :key="v"
            @click="openSettings(v)"
          >
            <span class="tileHead"
              ><strong>{{ v === 'Skill' ? 'ZIP' : 'MCP' }}</strong
              ><b>{{ v === 'Skill' ? 'Agent Skill' : 'MCP 服务' }}</b
              ><em>{{ (v === 'Skill' ? config.skill : config.mcp) ? '已启用' : '未启用' }}</em></span
            ><small>{{
              v === 'Skill'
                ? info.custom
                  ? info.package_name || '自定义压缩包'
                  : '默认工具包'
                : config.address || config.identifier
            }}</small
            ><span class="blue">编辑配置 ›</span>
          </button>
        </div>
        <dialog class="configDrawer" ref="drawer">
          <div class="pad">
            <div class="row">
              <h2>{{ panel }} 接入配置</h2>
              <span class="spacer" /><button @click="drawer?.close()">关闭</button>
            </div>
            <template v-if="panel === 'MCP'"
              ><label class="check"><input type="checkbox" v-model="config.mcp" />展示 MCP 指引</label
              ><label>服务标识<input v-model.trim="config.identifier" /></label
              ><label>HTTPS 地址<input v-model.trim="config.address" /></label
              ><button @click="run(() => act('test'))">测试 MCP</button></template
            >
            <template v-else
              ><label class="check"><input type="checkbox" v-model="config.skill" />展示 Skill 指引</label
              ><label
                >替换 Skill ZIP（根目录须含 SKILL.md）<input
                  type="file"
                  accept=".zip"
                  @change="run(() => upload($event))" /></label
            ></template>
            <p class="notice" v-if="note">{{ note }}</p>
            <footer><button class="primary" @click="run(() => act('save'))">保存草稿</button></footer>
          </div>
        </dialog>
        <section v-if="settings" class="card pad top">
          <h2>仓库同步</h2>
          <div class="row syncLine" v-for="k in ['skill', 'mcp']" :key="k">
            <b>{{ k === 'skill' ? 'Skill ZIP 包' : 'MCP 服务' }}</b><span>{{
              info.sync ? '已配置接口' : '待接入'
            }}</span
            ><span class="spacer" /><button
              class="plain blue"
              :disabled="!info.sync"
              @click="run(() => act('sync-' + k))"
            >
              立即同步
            </button>
          </div>
        </section>
        <section class="card pad top">
          <h2>客户端接入指引</h2>
          <label>验证问题<input v-model="config.prompt" /></label>
          <div class="row top">
            <label
              style="flex: 1; min-width: 180px"
              v-for="k in ['hiwork', 'workbuddy', 'other'] as const"
              :key="k"
              >{{ k }} 接入说明<textarea v-model="config[k]" />
            </label>
          </div>
          <div class="row top">
            <button
              v-for="(label, k) in {
                test: '测试 MCP',
                discard: '放弃草稿',
              }"
              :key="k"
              :disabled="String(k).startsWith('sync') && !info.sync"
              @click="run(() => act(String(k)))"
            >
              {{ label }}
            </button>
          </div>
        </section>
      </fieldset>
      <template v-else-if="config.skill || config.mcp">
        <div class="row top methods">
          <button v-if="config.skill" :class="{ active: tab === 'skill' }" @click="tab = 'skill'">
            <b>Agent Skill</b><small>下载工具包，在客户端安装知识查询技能</small></button
          ><button v-if="config.mcp" :class="{ active: tab === 'mcp' }" @click="tab = 'mcp'">
            <b>MCP 服务</b><small>连接知识查询服务，由客户端调用</small>
          </button>
        </div>
        <div class="agentColumns">
          <section class="card pad">
            <h2>配置 {{ tab === 'skill' ? 'Agent Skill' : 'MCP 服务' }}</h2>
            <div class="typeTabs top">
              <button
                class="plain"
                v-for="(label, k) in { hiwork: 'HiWork', workbuddy: 'WorkBuddy', other: '其他 Coding Agent' }"
                :key="k"
                :class="{ current: client === k }"
                @click="client = k"
              >
                {{ label }}
              </button>
            </div>
            <h3>01　选择客户端并配置</h3>
            <p>{{ config[client] }}</p>
            <button
              v-if="config.skill && tab === 'skill'"
              @click="
                run(() => download('skill?draft=' + editing, info?.package_name || 'henan-knowledge.zip'))
              "
            >
              下载 Skill ZIP
            </button>
            <div v-else-if="config.mcp">
              <p v-if="config.address.includes('example.invalid')">示例地址，接入前请替换</p>
              <div class="row">
                <button :class="{ active: !addressOnly }" @click="addressOnly = false">JSON</button
                ><button :class="{ active: addressOnly }" @click="addressOnly = true">服务地址</button>
              </div>
              <pre>{{ addressOnly ? config.address : json }}</pre>
              <button
                @click="
                  run(async () => {
                    await browser.navigator.clipboard.writeText(addressOnly ? config?.address || '' : json)
                    note = '已复制'
                  })
                "
              >
                {{ addressOnly ? '复制地址' : '复制 JSON' }}
              </button>
            </div>
          </section>
          <section class="card pad">
            <h2>接入后可以这样问</h2>
            <p>用业务问题验证配置，并核对返回的资料来源。</p>
            <div
              class="line"
              v-for="question in [config.prompt, '智慧校园有哪些方案？', '帮我找投标模板']"
              :key="question"
            >
              <b>{{ question }}</b><span class="spacer" /><button
                class="plain blue"
                v-if="!settings"
                @click="emit('search', question)"
              >
                试搜
              </button>
            </div>
            <div class="row top">
              <b>{{ config.prompt }}</b><button v-if="!settings" @click="emit('search', config.prompt)">
                在智库试搜
              </button>
            </div>
          </section>
        </div>
      </template>
      <p v-else>尚未开放接入指引，请联系管理员。</p>
    </template>
  </section>
</template>
