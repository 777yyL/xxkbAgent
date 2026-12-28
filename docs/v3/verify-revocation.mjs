import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
assert.equal(process.env.HN_DISPOSABLE_QA, '18119')
const reconnect = process.argv.includes('--reconnect')
let blocked = reconnect
const fallback = process.argv.includes('--no-stream')
const base = 'http://127.0.0.1:18119/'
const browser = await chromium.launch({ channel: 'chrome' })
async function login(account) {
  const p = await browser.newPage()
  p.setDefaultTimeout(5000)
  if ((fallback || reconnect) && account === 'wangxue')
    await p.route('**/api/access/events', (route) => (fallback || blocked ? route.abort() : route.continue()))
  await p.goto(base)
  await p.locator('.loginrow').filter({ hasText: account }).click()
  await p.locator('.sectorLink').first().waitFor()
  return p
}
const click = (p, t) => p.getByText(t, { exact: true }).first().click()
try {
  const admin = await login('liming')
  const headers = {
    Authorization: 'Bearer ' + (await admin.evaluate(() => sessionStorage.getItem('hnSession'))),
  }
  async function api(route, data) {
    const r = await admin.request.fetch(base + 'api/' + route, {
      headers,
      method: data ? 'POST' : 'GET',
      data,
    })
    assert.ok(r.ok(), route + ' ' + r.status())
    return r.json()
  }
  const state = await api('workspace')
  const original = state.accounts.find((a) => a.oa_id === 'wangxue')
  const id = (name) => state.nodes.find((n) => n.name === name).id
  const police = id('执法办案'),
    school = id('普教')
  assert.deepEqual(
    original.grants.map((g) => g.directory_id),
    [police],
  )
  const title = '撤权验收' + Date.now()
  const folder = (
    await api('directories', {
      version: state.version,
      action: 'create',
      kind: 'folder',
      name: title,
      parent_id: police,
    })
  ).id
  const type = (await api('taxonomy', { name: title })).id
  async function setGrants(grants) {
    await api('accounts', { ...original, grants, version: (await api('workspace')).version })
  }
  const both = [...original.grants, { role: 'file', directory_id: school }]
  await setGrants(both)
  try {
    const editor = await login('wangxue')
    let submissions = 0
    editor.on('request', (r) => {
      if (r.url() === base + 'api/items' && r.method() === 'POST') submissions++
    })
    await click(editor, '管理中心')
    await click(editor, '新增知识')
    const form = editor.locator('dialog.reader[open]')
    await click(form, '在线文章')
    const target = form.getByLabel('所属目录')
    await target.selectOption(folder)
    await form.getByLabel('资料类型').selectOption(type)
    await form.getByLabel('知识名称').fill(title)
    await form.locator('textarea[required]').fill('保留的正文')
    await click(admin, '管理中心')
    await click(admin, '人员与权限')
    await admin.locator('tr').filter({ hasText: 'wangxue' }).getByText('配置权限').click()
    const grants = admin.locator('dialog[open] .grants')
    for (const g of await grants.all()) {
      if ((await g.getByLabel('授权范围').inputValue()) === police) {
        await g.getByLabel('移除授权').click()
        break
      }
    }
    assert.equal(await grants.count(), 1)
    await click(admin, '确认保存')
    await admin.locator('dialog[open]').waitFor({ state: 'hidden' })
    const submit = async (status) => {
      const [r] = await Promise.all([
        editor.waitForResponse((r) => r.url() === base + 'api/items' && r.request().method() === 'POST'),
        click(form, '立即发布'),
      ])
      assert.equal(r.status(), status)
    }
    if (reconnect && blocked) {
      assert.equal(await target.inputValue(), folder)
      blocked = false
    }
    if (fallback) await submit(403)
    await form.locator('.danger').waitFor()
    const find = async () => (await api('library?manage=true')).items.filter((i) => i.title === title)
    assert.equal((await find()).length, 0)
    assert.equal(submissions, fallback ? 1 : 0)
    await target.locator('option[value="' + folder + '"]').waitFor({ state: 'detached' })
    assert.equal(await target.inputValue(), '')
    assert.ok(await form.getByText('立即发布').isDisabled())
    if (reconnect) console.log('Missed change reconciled PASS')
    assert.equal(await form.locator('textarea[required]').inputValue(), '保留的正文')
    await target.selectOption(school)
    await submit(200)
    await form.waitFor({ state: 'hidden' })
    assert.deepEqual(
      (await find()).map((i) => i.directory_id),
      [school],
    )
    const row = editor.locator('.docrow').filter({ hasText: title })
    await row.getByText('编辑', { exact: true }).click()
    await form.getByLabel('知识名称').fill(title + '修改')
    await Promise.all([
      admin.waitForResponse((r) => r.url().endsWith('/api/workspace')),
      admin.getByRole('button', { name: '刷新', exact: true }).click(),
    ])
    await admin.locator('tr').filter({ hasText: 'wangxue' }).getByText('配置权限').click()
    await grants.first().getByLabel('授权范围').selectOption(police)
    await click(admin, '确认保存')
    await admin.locator('dialog[open]').waitFor({ state: 'hidden' })
    if (fallback) {
      const [editResponse] = await Promise.all([
        editor.waitForResponse((r) => r.url() === base + 'api/items' && r.request().method() === 'POST'),
        click(form, '保存修改'),
      ])
      assert.equal(editResponse.status(), 403)
    }
    await form.getByText(/已无权维护/).waitFor()
    assert.ok(await form.getByText('保存修改').isDisabled())
    assert.equal((await find()).length, 1)
    await click(form, '取消')
    await click(editor, '新增知识')
    await click(form, '在线文章')
    await target.selectOption(folder)
    await form.getByLabel('资料类型').selectOption(type)
    await form.getByLabel('知识名称').fill(title + '全部撤权')
    await form.locator('textarea[required]').fill('不能发布')
    await admin.locator('tr').filter({ hasText: 'wangxue' }).getByText('配置权限').click()
    await grants.first().getByLabel('移除授权').click()
    await click(admin, '确认保存')
    await admin.locator('dialog[open]').waitFor({ state: 'hidden' })
    if (fallback) await submit(403)
    await editor.locator('.sectorLink').first().waitFor()
    assert.equal(await editor.getByText('管理中心', { exact: true }).count(), 0)
    assert.equal((await api('library?manage=true')).items.filter((i) => i.title.startsWith(title)).length, 1)
    assert.equal(submissions, fallback ? 4 : 1)
    if (!fallback) {
      await setGrants(original.grants)
      await editor.getByText('管理中心', { exact: true }).waitFor()
      console.log('Live regrant PASS')
      await click(editor, '管理中心')
      await click(editor, '批量导入')
      const destination = editor.getByLabel('导入目标')
      await destination.selectOption(folder)
      await editor.locator('input[type=file]').first().setInputFiles({
        name: '权限.txt', mimeType: 'text/plain', buffer: Buffer.from(title),
      })
      const start = editor.getByText('确认导入 1 份', { exact: true })
      assert.ok(await start.isEnabled())
      await setGrants([both[1]])
      await destination.locator('option[value="' + school + '"]').waitFor({ state: 'attached' })
      assert.ok(await start.isDisabled())
      await destination.selectOption(school)
      assert.ok(await start.isEnabled())
      console.log('Import revocation PASS')
    }
    console.log('AC23 PASS', fallback ? 'without stream' : 'before submit')
  } finally {
    await setGrants(original.grants)
    assert.deepEqual(
      (await api('workspace')).accounts.find((a) => a.id === original.id).grants,
      original.grants,
    )
    console.log('Original grants restored')
  }
} finally {
  await browser.close()
}
