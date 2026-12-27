export type Kind = 'industry' | 'business' | 'common' | 'folder'
export const kinds = { industry: '行业', business: '业务', common: '通用目录', folder: '目录' }
export const roles = { admin: '省级管理员', directory: '目录管理员', file: '文件管理员' }
export type Grant = { role: keyof typeof roles; directory_id: string | null }
export type User = { id: string; oa_id: string; display_name: string }
export type Identity = User & { roles: Grant['role'][] }
export type Account = User & { enabled: boolean; grants: Grant[]; industries: string[] }
export type Node = {
  id: string
  name: string
  parent_id: string | null
  cover?: { image?: string; icon: number; description: string }
  kind: Kind
  enabled: boolean
  active: boolean
  manage: boolean
  files: boolean
}
export type Snapshot = {
  admin: boolean
  actor: string
  version: number
  nodes: Node[]
  accounts: Account[]
}
export type Action = 'create' | 'rename' | 'move' | 'up' | 'down' | 'toggle' | 'delete'
export type Change = {
  action: Action
  id?: string
  kind?: Kind
  parent_id?: string | null
  name?: string
}
export type Impact = { children: number; documents: number; before: Inherited[]; after: Inherited[] }
export type Inherited = { role: Grant['role']; source: string; name?: string }
export type RecordEntry = {
  id: string
  created_at: string
  display_name: string
  action: string
  changes: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}
export async function api<T>(url: string, body?: unknown): Promise<T> {
  const token = sessionStorage.getItem('hnSession')
  const res = await fetch('/api/' + url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    method: body === undefined ? 'GET' : 'POST',
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(90000),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok)
    throw new ApiError(
      res.status,
      typeof data?.detail === 'string'
        ? data.detail
        : res.status === 422
          ? '请检查必填项、名称及账号格式'
          : '连接服务失败，请稍后重试',
    )
  return data
}

export function ancestors(nodes: Node[], key: string | null): Node[] {
  const result: Node[] = []
  while (key) {
    const node = nodes.find((n) => n.id === key)
    if (!node) break
    result.unshift(node)
    key = node.parent_id
  }
  return result
}
export function path(nodes: Node[], key: string | null) {
  if (!key) return '全省'
  return (
    ancestors(nodes, key)
      .map((n) => n.name)
      .join(' / ') || '范围已停用或不可见'
  )
}
