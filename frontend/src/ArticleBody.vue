<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ body: string }>()
// Keep HTML as text. Only explicit HTTP(S) destinations become active.
const parts = computed(() => props.body.split(/(\*\*[^*\n]+\*\*|__[^_\n]+__|!?\[[^\]\n]*\]\(https?:\/\/[^\s()]+\))/gi).map((text, index) => {
  const match = index % 2 && text.match(/^(!?)\[(.*?)\]\((.+)\)$/)
  if (match) return { kind: match[1] ? 'image' : 'link', text: match[2], url: match[3] }
  if (index % 2) return { kind: text.startsWith('**') ? 'bold' : 'italic', text: text.slice(2, -2) }
  return { kind: 'text', text }
}))
</script>
<template>
  <div class="bodytext">
    <template v-for="(part, index) in parts" :key="index">
      <strong v-if="part.kind === 'bold'">{{ part.text }}</strong>
      <em v-else-if="part.kind === 'italic'">{{ part.text }}</em>
      <img v-else-if="part.kind === 'image'" :src="part.url" :alt="part.text" loading="lazy" referrerpolicy="no-referrer" />
      <a v-else-if="part.kind === 'link'" :href="part.url" target="_blank" rel="noopener noreferrer">{{ part.text || part.url }}</a>
      <template v-else>{{ part.text }}</template>
    </template>
  </div>
</template>
<style scoped>
.bodytext { white-space: pre-wrap; overflow-wrap: anywhere }
img { display: block; max-width: 100%; margin: 12px 0 }
</style>
