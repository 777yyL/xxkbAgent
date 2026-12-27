<script setup lang="ts">
import { onMounted, computed, ref, nextTick } from 'vue'
import { Plus, Sparkles, ArrowUp, MessageSquare, FileText, Star, Download } from '@lucide/vue'
import { api, path, type Snapshot } from './api'
import { type Item, type Answer, download } from './library'
const props = defineProps<{ initial?: string; items: Item[]; data: Snapshot }>()
const emit = defineEmits(['consumed', 'show', 'star', 'reload', 'search'])
type Turn = { question: string; context: string; result?: Answer; error?: string }
const threads = ref<Turn[][]>([[]]),
  index = ref(0),
  text = ref(props.initial || ''),
  waiting = ref(false),
  feed = ref<HTMLElement>(),
  notice = ref('')
onMounted(() => emit('consumed'))
const turns = computed(() => threads.value[index.value])
const prompts = [
  '明天拜访一所中学，帮我找智慧校园方案',
  '执法办案有哪些方案和配单？',
  '帮我找投标模板',
  '普教最近更新了什么？',
]
function switchThread(j: number) {
  index.value = j
  text.value = ''
  scroll()
}
function create() {
  if (threads.value[0].length) threads.value.unshift([])
  index.value = 0
  text.value = ''
}
async function scroll() {
  await nextTick()
  if (feed.value) feed.value.scrollTop = feed.value.scrollHeight
}
async function ask(q: string, retry?: Turn) {
  if (!q.trim() || waiting.value) return
  const chat = turns.value
  if (!retry) {
    chat.push({ question: q.trim(), context: chat.at(-1)?.result?.context || '' })
    text.value = ''
  }
  const turn = retry || chat.at(-1)!
  const context = turn.context
  turn.error = undefined
  turn.result = undefined
  waiting.value = true
  await scroll()
  try {
    turn.result = await api<Answer>('search', { q: turn.question, ask: true, context, omit: [] })
  } catch (e) {
    turn.error = (e as Error).message
  } finally {
    waiting.value = false
    await scroll()
  }
}
const sources = (a: Answer) =>
  a.items.map((h) => props.items.find((i) => i.id === h.id)).filter((i): i is Item => !!i)
async function get(i: Item) {
  try {
    await download('items/' + i.id + '/file', i.filename)
    emit('reload')
  } catch (e) {
    notice.value = (e as Error).message
  }
}
</script>
<template>
  <div class="chat">
    <div class="sessions">
      <button class="primary" @click="create"><Plus />新建对话</button><small>本次问答记录</small>
      <button
        v-for="(thread, j) in threads"
        :key="j"
        class="plain"
        @click="
          () => {
            index = j
            text = ''
            scroll()
          }
        "
        :class="{ active: index === j }"
      >
        <MessageSquare /><span>{{ thread[0]?.question || '新对话' }}</span>
      </button>
    </div>
    <section class="room">
      <div class="row">
        <Sparkles class="blue" /><b>行销助手</b><small>基于已发布资料</small><span class="spacer" /><small
          >离开问答页后清空记录</small
        >
      </div>
      <div class="feed" ref="feed">
        <div v-if="!turns.length" class="welcome">
          <Sparkles />
          <h1>今天想找什么行销资料？</h1>
          <p>描述客户需求、业务场景或产品型号，我会列出可核对的来源。</p>
          <button v-for="q in prompts" :key="q" @click="ask(q)">{{ q }}<ArrowUp /></button>
        </div>
        <article v-for="(t, j) in turns" :key="j">
          <p class="question">{{ t.question }}</p>
          <div class="reply">
            <Sparkles />
            <div>
              <p>{{ t.error || t.result?.answer || '正在查找相关资料…' }}</p>
              <div v-if="t.error || t.result" class="row">
                <button
                  v-if="t.error || t.result?.maas || t.result?.answer.includes('暂不可用')"
                  :disabled="waiting"
                  @click="ask(t.question, t)"
                >
                  重试
                </button>
                <button class="plain blue" @click="emit('search', t.question)">转到搜索</button>
              </div>
              <template v-if="t.result">
                <small v-if="sources(t.result).length > 4"
                  >共 {{ sources(t.result).length }} 份来源，仅展示前 4 份</small
                >
                <div v-for="i in sources(t.result).slice(0, 4)" :key="i.id" class="source">
                  <FileText class="blue" /><button class="plain" @click="emit('show', i)">
                    <b>{{ i.title }}</b><small>{{ path(data.nodes, i.directory_id) }} · {{ i.type }}</small>
                  </button>
                  <button
                    class="plain"
                    :aria-label="i.starred ? '取消收藏' : '收藏'"
                    @click="emit('star', i)"
                  >
                    <Star :fill="i.starred ? '#ffbf35' : 'none'" />
                  </button>
                  <button class="plain" v-if="i.kind === 'file'" aria-label="下载" @click="get(i)">
                    <Download />
                  </button>
                </div>
                <iframe
                  v-if="t.result.maas"
                  title="企业智能体"
                  :src="t.result.maas"
                  sandbox="allow-scripts allow-forms allow-same-origin"
                />
              </template>
            </div>
          </div>
        </article>
      </div>
      <small v-if="notice">{{ notice }}</small>
      <form @submit.prevent="ask(text)">
        <input
          v-model="text"
          maxlength="500"
          placeholder="输入业务、型号或客户需求"
          aria-label="向行销助手提问"
        /><button class="primary" :disabled="waiting || !text.trim()" aria-label="提问"><ArrowUp /></button>
      </form>
    </section>
  </div>
</template>
<style scoped>
.chat {
  display: grid;
  grid-template-columns: 235px minmax(0, 1fr);
  height: calc(100dvh - 72px);
  min-height: 500px;
  background: white;
}
.sessions {
  background: #f6f9ff;
  padding: 22px 16px;
  overflow: auto;
}
.sessions button {
  width: 100%;
  padding: 11px;
}
.sessions .plain {
  justify-content: flex-start;
}
.sessions span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sessions small {
  display: block;
  margin: 28px 8px 10px;
}
.room {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 20px 4% 24px;
}
.feed {
  flex: 1;
  overflow: auto;
  margin: 15px 0;
}
.welcome,
article,
form {
  max-width: 860px;
  margin: auto;
  width: 100%;
}
.welcome {
  margin: 8vh auto;
  text-align: center;
}
.welcome > svg,
.reply > svg {
  width: 44px;
  height: 44px;
  background: linear-gradient(130deg, #387bff, #1847cc);
  border-radius: 14px;
  color: white;
  padding: 10px;
}
.welcome button {
  width: min(500px, 100%);
  margin: 10px auto;
  justify-content: space-between;
  padding: 14px 18px;
}
p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.9;
}
.question {
  background: #e8f1ff;
  border-radius: 16px 16px 2px 16px;
  margin: 18px 0 24px auto;
  width: fit-content;
  padding: 10px 18px;
  max-width: 86%;
}
.reply,
.source,
form {
  display: flex;
  gap: 12px;
}
.reply > div {
  flex: 1;
  min-width: 0;
}
.reply > svg {
  width: 32px;
  height: 32px;
  padding: 7px;
}
.reply p {
  margin: 0 0 12px;
}
.source {
  align-items: center;
  background: #f7f9fd;
  border: 1px solid #e8eef9;
  border-radius: 10px;
  padding: 8px 14px;
  margin: 8px 0;
}
.source button:first-of-type {
  flex: 1;
  align-items: flex-start;
  flex-direction: column;
  text-align: left;
  overflow-wrap: anywhere;
  gap: 3px;
}
form {
  padding: 10px;
  border: 1px solid #b2ceff;
  border-radius: 16px;
  box-shadow: 0 6px 25px #19478812;
}
form input {
  flex: 1;
  border: 0;
}
@media (max-width: 760px) {
  .chat {
    grid-template-columns: 100%;
    grid-template-rows: auto 1fr;
    height: calc(100dvh - 110px);
  }
  .sessions {
    display: flex;
    padding: 5px;
  }
  .sessions button {
    min-width: 120px;
  }
  .sessions small,
  .room small:last-child {
    display: none;
  }
  .welcome {
    margin: 10px auto;
  }
}
</style>
