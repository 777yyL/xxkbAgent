<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Layers,
  LayoutGrid,
  Files,
  Eye,
  Download,
  ShieldCheck,
  GraduationCap,
  Landmark,
  TrainFront,
  PanelsTopLeft,
  Gavel,
  Award,
  BadgeInfo,
  ChevronRight,
  Search,
} from '@lucide/vue'
import type { Node } from './api'
import { date, type Item } from './library'
const props = defineProps<{ nodes: Node[]; items: Item[]; busy: boolean }>()
defineEmits(['go', 'open', 'search', 'more'])
const query = ref('')
const latest = ref(false)
const industries = computed(() => props.nodes.filter((n) => n.kind === 'industry'))
const metrics = computed(() => [
  industries.value.length,
  props.nodes.filter((n) => n.kind === 'business').length,
  props.items.length,
  ...(['views', 'downloads'] as const).map((key) => props.items.reduce((sum, i) => sum + i[key], 0)),
])
const picks = computed(() => props.items.filter((i) => i.featured).sort((a, b) => a.featured! - b.featured!))
const popular = computed(() =>
  props.items
    .filter((i) => i.kind === 'file' && i.downloads)
    .sort((a, b) => b.downloads - a.downloads)
    .slice(0, 5),
)
const theme = (i: number) => {
  const c = ['#286efa', '#0caf96', '#8061ee', '#e88b2f', '#3986ed'][i % 5]
  return { '--c': c, '--bg': c + '10' }
}
</script>
<template>
  <div class="landing">
    <div class="hero">
      <div id="sky" />
      <div class="inside">
        <h1>汇行业之智，<span>聚实践之力</span></h1>
        <form @submit.prevent="$emit('search', query)">
          <Search class="i" /><input
            v-model.trim="query"
            maxlength="500"
            placeholder="搜索解决方案、软硬件配单、项目案例等资料"
          /><button :disabled="busy">搜 索</button>
        </form>
        <div class="hot">
          <span>热门搜索</span
          ><button
            v-for="v in ['执法办案', '普教', '标准配单', '投标资质']"
            :key="v"
            @click="$emit('search', v)"
          >
            {{ v }}</button
          ><button class="blue" @click="$emit('go', '智能问答')">问问行销助手 ↗</button>
        </div>
      </div>
    </div>
    <div class="stats panel">
      <button v-for="(n, j) in metrics" :key="j" :style="theme(j)" @click="$emit('go', '知识全景')">
        <span class="bubble"><component class="i" :is="[Layers, LayoutGrid, Files, Eye, Download][j]" /></span
        ><span
          ><small>{{ ['覆盖行业', '业务场景', '知识总量', '累计浏览', '累计下载'][j] }}</small
          ><strong>{{ n.toLocaleString() }}</strong></span
        >
      </button>
    </div>
    <div class="row heading">
      <h2>行业知识</h2>
      <button class="muted" @click="$emit('go', '行业知识')">全部行业<ChevronRight /></button>
    </div>
    <div class="cards">
      <div class="card" v-for="(n, j) in industries" :key="n.id" :style="theme(j)">
        <button class="sectorLink" @click="$emit('go', '行业知识', n.id)">
          <h3>{{ n.name }}</h3>
          <small v-if="n.cover?.description" style="display: block; width: 70%; overflow-wrap: anywhere">{{
            n.cover.description
          }}</small>
          <small
            >{{ items.filter((i) => i.locations.includes(n.id)).length }} 份资料 ·
            {{ nodes.filter((m) => m.parent_id === n.id).length }} 个业务</small
          ><img
            v-if="n.cover?.image"
            class="art"
            style="object-fit: contain; transform: none"
            :src="'data:image/jpeg;base64,' + n.cover.image"
            alt=""
          /><component
            v-else
            class="art"
            :is="[ShieldCheck, GraduationCap, Landmark, TrainFront][n.cover?.icon ?? j % 4]"
            :stroke-width="1.25"
          />
        </button>
        <div class="links">
          <button
            v-for="b in nodes.filter((m) => m.parent_id === n.id).slice(0, 2)"
            :key="b.id"
            @click="$emit('go', '行业知识', b.id)"
          >
            {{ b.name }}</button><button
            :aria-label="n.name + '全部业务'"
            @click="$emit('go', '行业知识', n.id)"
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </div>
    <div class="common panel">
      <h2>通用知识</h2>
      <button
        v-for="(n, j) in nodes.filter((m) => m.kind === 'common')"
        :key="n.id"
        :style="theme(j)"
        @click="$emit('go', '通用知识', n.id)"
      >
        <component class="i" :is="[PanelsTopLeft, Gavel, Award, BadgeInfo][j % 4]" />{{ n.name }}
      </button>
    </div>
    <div class="cols">
      <section class="panel">
        <div class="row">
          <div class="tabs">
            <button :class="{ on: !latest }" @click="latest = false">精选推荐</button
            ><button :class="{ on: latest }" @click="latest = true">最新更新</button>
          </div>
          <button class="muted" @click="$emit('more')">查看更多<ChevronRight /></button>
        </div>
        <button
          class="line"
          v-for="i in (latest ? items : picks).slice(0, 5)"
          :key="i.id"
          @click="$emit('open', i)"
        >
          <span class="file">{{
            i.kind === 'file'
              ? i.filename.split('.').pop()?.toUpperCase().slice(0, 3)
              : i.kind === 'link'
                ? '链'
                : '文'
          }}</span>{{ i.title }}<small>{{ date(i.updated_at) }}</small>
        </button>
        <p v-if="!(latest ? items : picks).length">
          {{ latest ? '暂无已发布资料' : '暂无精选推荐，可切换至最新更新。' }}
        </p>
      </section>
      <section class="panel">
        <div class="row">
          <h2>热门下载</h2>
          <small>累计下载量</small>
        </div>
        <button class="line" v-for="(i, j) in popular" :key="i.id" @click="$emit('open', i)">
          <span class="rank">{{ j + 1 }}</span>{{ i.title }}<small>{{ i.downloads }}</small>
        </button>
        <p v-if="!popular.length">暂无下载记录</p>
      </section>
    </div>
  </div>
</template>
<style scoped>
.hero {
  height: 320px;
  position: relative;
  overflow: hidden;
  background: linear-gradient(115deg, #eef6ff, #dceeff 55%, #c3dfff);
}
#sky {
  position: absolute;
  right: 0;
  height: 100%;
  width: 100%;
  top: 0;
  mask-image: linear-gradient(to right, transparent 45%, black 68%);
}
.hero .inside {
  position: relative;
  padding-top: 43px;
}
h1 {
  font-size: 34px;
  margin: 0 0 23px;
  letter-spacing: 1px;
}
h1 span {
  color: #2067e8;
}
form {
  width: 58%;
  height: 60px;
  background: white;
  border-radius: 13px;
  padding: 6px 6px 6px 20px;
  box-shadow: 0 6px 24px #457fc522;
  border: 1px solid #bed8ff;
}
form:focus-within {
  outline: 2px solid #659cff;
}
form .i {
  color: #8596ad;
  width: 22px !important;
  height: 22px !important;
}
input {
  outline: none;
  flex: 1;
  min-width: 0;
  padding: 0 14px;
  font-size: 15px;
}
input::placeholder {
  color: #8999af;
}
form button {
  height: 100%;
  padding: 0 27px;
  background: #2068eb;
  color: white !important;
  border-radius: 9px;
  font-size: 16px;
}
form button:hover {
  background: #1552c3;
}
.hot {
  display: flex;
  gap: 18px;
  margin-top: 16px;
  font-size: 13px;
  color: #526c91;
}
.hot span {
  color: #768aa6;
}
.panel,
.card {
  border-radius: 14px;
  border: 1px solid #e8edf5;
  box-shadow: 0 3px 12px #26477905;
}
.stats {
  position: relative;
  margin-top: -72px;
  height: 112px;
  justify-content: space-evenly;
  box-shadow: 0 6px 20px #365b890a;
}
.stats button {
  flex: 1;
  justify-content: center;
  gap: 15px;
  text-align: left;
}
.stats button + button {
  border-left: 1px solid #edf0f6;
}
.bubble {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: var(--bg);
  color: var(--c);
}
.bubble .i {
  width: 24px;
  height: 24px;
}
.stats strong {
  display: block;
  font: 600 27px Arial;
  margin-top: 4px;
}
.muted,
small {
  color: #708098;
  font-size: 13px;
}
.row {
  justify-content: space-between;
}
h2 {
  font-size: 20px;
  margin: 0;
  letter-spacing: 0.5px;
}
.heading {
  margin: 28px 0 16px;
}
.cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
}
.card {
  display: block;
  position: relative;
  padding: 22px;
  background: linear-gradient(110deg, white 25%, var(--bg));
  overflow: hidden;
}
.card:hover {
  box-shadow: 0 6px 18px #3a649316;
  transform: translateY(-2px);
}
.card h3 {
  margin: 0 0 7px;
  font-size: 19px;
}
.card .art {
  position: absolute;
  right: 12px;
  top: 10px;
  width: 88px;
  height: 82px;
  color: var(--c);
  transform: rotate(-9deg);
  filter: drop-shadow(0 6px 5px #3561a622);
}
.links {
  display: flex;
  gap: 9px;
  margin-top: 22px;
  color: #506077;
  font-size: 13px;
  align-items: center;
}
.links button + button {
  padding-left: 9px;
  border-left: 1px solid #dfe6ef;
}
.links button:last-child {
  margin-left: auto;
  border: 0;
  padding: 0;
}
.common {
  margin: 18px 0 24px;
  padding: 20px 24px;
}
.common h2 {
  font-size: 17px;
  padding-right: 3%;
  border-right: 1px solid #e1e7f0;
}
.common button {
  flex: 1;
  justify-content: center;
  font-size: 15px;
  gap: 12px;
}
.common .i {
  color: var(--c);
  width: 22px;
  height: 22px;
}
.cols {
  display: grid;
  grid-template-columns: 1.55fr 1fr;
  gap: 20px;
}
.cols section {
  padding: 21px 24px;
}
.tabs {
  gap: 26px;
  display: flex;
}
.tabs button {
  font-size: 17px;
  font-weight: 600;
  color: #718096;
  padding-bottom: 14px;
  position: relative;
}
.tabs .on {
  color: #1f66e4;
}
.line {
  width: 100%;
  padding: 15px 0;
  border-top: 1px solid #edf1f7;
  text-align: left;
  gap: 12px;
}
.line small {
  margin-left: auto;
}
.file {
  font: 700 12px Arial;
  color: white;
  border-radius: 4px 7px 4px 4px;
  width: 23px;
  padding: 6px 0;
  text-align: center;
}
.rank {
  font: bold italic 17px Arial;
  color: #8da2c1;
  width: 22px;
}
.line:nth-child(-n + 3) .rank {
  color: #ef8738;
}
.landing {
  line-height: 1.4;
}
button,
input {
  border: 0;
  background: none;
  padding: 0;
}
button:hover:not(:disabled) {
  background: transparent;
  color: var(--blue);
}
.panel {
  background: white;
}
.hero {
  margin-inline: calc((100% - 100vw) / 2);
  border-radius: 0;
  padding: 0;
  color: inherit;
}
#sky {
  background: url('./sky.svg') center/100% 100%;
}
.inside {
  width: 90%;
  max-width: 1320px;
  margin: auto;
}
form,
.common,
.stats {
  display: flex;
  align-items: center;
}
form input {
  padding: 0 12px;
}
form button:hover:not(:disabled) {
  background: #1552c3;
}
.sectorLink {
  display: block;
  text-align: left;
  width: 100%;
}
.card .art {
  width: 26%;
  fill: var(--bg);
}
.links,
.hot,
.common {
  flex-wrap: wrap;
}
.common button {
  min-width: 120px;
}
.on:after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  background: var(--blue);
  height: 3px;
}
.line {
  margin: 0;
  border-bottom: 0;
  border-radius: 0;
  justify-content: flex-start;
  overflow-wrap: anywhere;
}
.line small,
.file {
  flex: none;
}
.file {
  background: #356fe0;
  width: 31px;
}
.cols h2 {
  font-size: 17px;
  padding-bottom: 14px;
}
p {
  color: var(--dim);
}
@media (max-width: 1050px) {
  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
  .bubble {
    display: none;
  }
  .cols {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 700px) {
  h1 {
    font-size: 22px;
  }
  .hero {
    height: 280px;
  }
  .hero .inside {
    padding-top: 25px;
  }
  form {
    width: 100%;
    height: 50px;
  }
  .hot {
    gap: 9px;
  }
  .stats {
    height: 85px;
  }
  .stats strong {
    font-size: 17px;
  }
  .stats small {
    font-size: 11px;
  }
  .card {
    padding: 12px;
  }
  .cards {
    gap: 8px;
  }
  .card .art {
    height: 40px;
  }
  .links {
    margin-top: 10px;
  }
  .common {
    gap: 12px;
  }
  .common h2 {
    width: 100%;
    border: 0;
  }
  .common button {
    min-width: 40%;
  }
  .cols section {
    padding: 14px;
  }
  .tabs {
    gap: 10px;
  }
  .tabs button {
    font-size: 14px;
  }
}
</style>
