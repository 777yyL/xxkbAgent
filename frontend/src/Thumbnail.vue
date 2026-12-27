<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { binary } from './library'
const props = defineProps<{ id: string }>()
const url = ref('')
let closed = false
onMounted(async () => {
  try {
    const blob = await (await binary('items/' + props.id + '/thumbnail')).blob()
    if (!closed && blob.type === 'image/jpeg') url.value = URL.createObjectURL(blob)
  } catch {
    /* Keep the title cover for unavailable previews. */
  }
})
onUnmounted(() => {
  closed = true
  if (url.value) URL.revokeObjectURL(url.value)
})
</script>
<template><img v-if="url" :src="url" alt="资料首页缩略图" /></template>
<style scoped>
img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
  background: white;
}
</style>
