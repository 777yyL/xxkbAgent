import { createApp } from 'vue'

async function boot() {
  const page = location.pathname === '/status' ? await import('./Status.vue') : await import('./App.vue')
  createApp(page.default).mount('#app')
}
boot()
