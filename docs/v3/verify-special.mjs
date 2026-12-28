import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
assert.equal(process.env.HN_DISPOSABLE_QA, '18119')
const temp = fs.mkdtempSync(os.tmpdir() + '/hn-browser-')
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.setDefaultTimeout(6000)
  const l = (s) => p.locator(s).first(),
    nav = (t) => p.locator('nav').getByText(t, { exact: true }).click()
  await p.goto('http://127.0.0.1:18119')
  await l('.loginrow').click()
  await l('.sectorLink').waitFor()
  const base = 'http://127.0.0.1:18119/'
  const auth = async (page) => ({
    Authorization: 'Bearer ' + (await page.evaluate(() => sessionStorage.getItem('hnSession'))),
  })
  const headers = await auth(p)
  const request = async (path, opts = {}, h = headers) => {
    const r = await p.request.fetch(base + 'api/' + path, { headers: h, ...opts })
    assert.ok(r.ok(), path + ' ' + r.status())
    return r.json()
  }
  const library = () => request('library')
  const directory_id = (await request('workspace')).nodes.find((n) => n.name === '执法办案').id
  const type_id = (await library()).types.find((n) => n.name === '解决方案').id

  const stamp = String(Date.now())
  const type = '专项' + stamp,
    tag = '组合' + stamp
  const tid = (await request('taxonomy', { method: 'POST', data: { name: type } })).id
  const school = (await request('workspace')).nodes.find((n) => n.name === '普教').id
  for (const [i, d, t, tags] of [
    [1, directory_id, tid, [tag]],
    [2, directory_id, tid, []],
    [3, school, tid, [tag]],
    [4, directory_id, type_id, [tag]],
  ]) {
    const data = { title: type + '-' + i, directory_id: d, type_id: t, kind: 'article', body: '正文', tags }
    await request('items', { method: 'POST', multipart: { metadata: JSON.stringify(data) } })
  }
  await p.reload()
  await nav('行业知识')
  const click = (t) => p.getByText(t, { exact: true }).first().click()
  await p.locator('.directoryTree button').filter({ hasText: '执法办案' }).first().click()
  await p.locator('.typeTabs button').filter({ hasText: type }).click()
  await click('筛选')
  await click(tag)
  assert.deepEqual(await p.locator('.docrow .title').allInnerTexts(), [type + '-1'])
  await click('重置')
  assert.match(await l('.typeTabs .current').innerText(), /全部资料/)
  console.log('AC06 PASS')
  await nav('知识全景')
  await p.locator('.matrix th').getByText(type).waitFor()
  await click('管理中心')
  await click('批量导入')
  const folder = temp + '/导入' + stamp
  fs.mkdirSync(folder + '/下级', { recursive: true })
  for (const [name, data] of [
    ['a', stamp],
    ['b', stamp],
    ['c', ''],
  ])
    fs.writeFileSync(folder + '/下级/' + name + '.txt', data)
  await p.locator('[webkitdirectory]').setInputFiles(folder)
  await p.getByLabel('导入目标').selectOption({ label: '公安 / 执法办案' })
  await p.getByLabel('资料类型', { exact: true }).first().selectOption({ label: type })
  await p.getByLabel('保留目录层级').check()
  await click('确认导入 3 份')
  await p.getByText('重试失败项（1 份）').waitFor()
  await p
    .getByLabel('导入目标')
    .locator('option')
    .filter({ hasText: '导入' + stamp + ' / 下级' })
    .waitFor({ state: 'attached' })
  const results = async () => (await request('batches'))[0].items.map((i) => i.result).sort()
  assert.deepEqual(await results(), ['created', 'failed', 'skipped'])
  fs.writeFileSync(folder + '/下级/c.txt', '修正' + stamp)
  await p.locator('[webkitdirectory]').setInputFiles(folder)
  await click('重试失败项（1 份）')
  await p
    .getByText(/成功 2 份/)
    .first()
    .waitFor()
  assert.deepEqual(await results(), ['created', 'created', 'skipped'])
  console.log('AC04 PASS')
  for (const [user, scope] of [
    ['wangxue', '公安 / 执法办案'],
    ['zhangwei', '公安 / '],
    ['zhaochen', ''],
  ]) {
    const page = await b.newPage()
    page.setDefaultTimeout(4500)
    await page.goto(base)
    await page.locator('.loginrow').filter({ hasText: user }).click()
    await page.locator('.sectorLink').first().waitFor()
    const admin = page.getByText('管理中心', { exact: true })
    if (scope) {
      await admin.click()
      await page.getByText('批量导入', { exact: true }).first().click()
      const options = page.getByLabel('导入目标').locator('option')
      await options.nth(1).waitFor({ state: 'attached' })
      const names = (await options.allInnerTexts()).slice(1)
      assert.ok(names.every((name) => name.startsWith(scope)))
      assert.ok(names.some((name) => name.includes('导入' + stamp + ' / 下级')))
    } else {
      assert.equal(await admin.count(), 0)
      await page.goto(base + 'admin.html#agent')
      await page.locator('.sectorLink').first().waitFor()
      assert.equal(await admin.count(), 0)
      assert.equal(await page.locator('.configTile').count(), 0)
    }
    await page.close()
  }
  console.log('AC34 PASS')
} finally {
  await b.close()
  fs.rmSync(temp, { recursive: true })
}
