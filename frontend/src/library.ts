import { ApiError } from './api'

export type Item = {
  id: string
  title: string
  summary: string
  kind: 'file' | 'article' | 'link'
  directory_id: string
  owner: string
  revision: number
  refs: string[]
  locations: string[]
  type: string
  type_id: string
  edit: boolean
  available?: boolean
  state: string
  expires_at?: string | null
  updated_at: string
  published_at: string
  deleted_at: string
  filename: string
  size_bytes: number
  views: number
  downloads: number
  download_updated?: boolean
  preview_state: string
  index_state: string
  starred: boolean
  tags: string[]
  featured: number | null
  pinned: boolean
}
export type Type = { id: string; name: string; enabled: boolean }
export type Listing = {
  items: Item[]
  types: Type[]
  retention_days: number
  history: { id: string; action: string; time: string }[]
}
export type Hit = {
  id: string
  title: string
  excerpt: string
  locator: { page?: number; sheet?: string; row?: number }
}
export type Answer = { items: Hit[]; answer: string; context: string; facets: string[]; maas: string }
export type Detail = {
  id: string
  title: string
  summary: string
  directory_id: string
  type: string | null
  kind: string
  state: string
  owner: string
  tags: string[]
  refs: string[]
  updated_at: string
  views: number
  downloads: number
  body: string
  url: string
  revision: number
  preview_state: string
  index_state: string
  preview_error: string
  attachments: { id: string; filename: string }[]
  sheets: { locator: { sheet: string; row: number }; content: string }[]
  related: Item[]
}
export const states: Record<string, string> = {
  published: '已发布',
  offline: '已下架',
  deleted: '回收站',
  ready: '就绪',
  pending: '处理中',
  failed: '失败',
  skipped: '无需转换',
}
export const size = (n: number) =>
  n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'
export const date = (v: string) => new Date(v).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })
export async function binary(route: string, body?: FormData | object, method?: string) {
  const form = body instanceof FormData
  const res = await fetch('/api/' + route, {
    headers: {
      Authorization: 'Bearer ' + sessionStorage.getItem('hnSession'),
      ...(!form && body ? { 'Content-Type': 'application/json' } : {}),
    },
    method: method || (body ? 'POST' : 'GET'),
    body: form ? body : JSON.stringify(body),
  })
  if (!res.ok) {
    const info = await res.json().catch(() => ({}))
    throw new ApiError(
      res.status,
      typeof info.detail === 'string' ? info.detail : '请求失败，请检查权限、格式或文件大小',
    )
  }
  return res
}
export function upload(metadata: object, file?: File) {
  const data = new FormData()
  data.append('metadata', JSON.stringify(metadata))
  if (file) data.append('file', file)
  return binary('items', data)
}
export async function download(route: string, name: string, body?: object) {
  const response = await binary(route, body)
  const href = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = href
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(href), 30000)
  let items: { id: string; title: string; reason: string }[] = []
  try {
    items = JSON.parse(decodeURIComponent(response.headers.get('X-Skipped-Items') || '[]'))
  } catch {
    items = []
  }
  return { skipped: Number(response.headers.get('X-Skipped') || 0), items }
}
