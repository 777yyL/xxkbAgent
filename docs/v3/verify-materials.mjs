import fs from 'node:fs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
// Writes test data. Use a disposable seeded instance with local identities on port 18119.
const samples = process.env.HN_QA_FILES
assert.ok(samples, 'Set HN_QA_FILES to a folder containing qa.docx, qa.pptx, qa.pdf and qa.xlsx')
assert.equal(process.env.HN_DISPOSABLE_QA, '18119')
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.setDefaultTimeout(3000)
  const l = (s) => p.locator(s).first()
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
  for (const ext of ['docx', 'pptx', 'pdf', 'xlsx']) {
    const title = '验收麒麟990' + ext
    const name = 'qa.' + ext
    const buffer = fs.readFileSync(samples + '/' + name)
    let id = (await library()).items.find((i) => i.title === title)?.id
    if (!id)
      id = (
        await request('items', {
          method: 'POST',
          multipart: {
            metadata: JSON.stringify({ title, directory_id, type_id }),
            file: { name, buffer, mimeType: 'application/octet-stream' },
          },
        })
      ).id
    const q = await b.newPage()
    q.setDefaultTimeout(8000)
    await q.goto(base + '?item=' + id)
    await q.locator('.loginrow').filter({ hasText: '赵晨' }).click()
    await q.locator('dialog.reader[open]').waitFor()
    assert.equal(await q.locator('dialog.reader h2').first().innerText(), title)
    await q.locator('iframe[title="PDF 预览"]').waitFor({ timeout: 20000 })
    if (ext === 'xlsx') {
      await q.getByRole('button', { name: 'second' }).click()
      await q.locator('dialog td').getByText('456').waitFor()
    }
    const [download] = await Promise.all([
      q.waitForEvent('download'),
      q.locator('dialog.reader button.primary').first().click(),
    ])
    assert.deepEqual(fs.readFileSync(await download.path()), buffer)
    console.log(ext, 'PASS')
    await q.close()
  }
  const item = (await library()).items.find((i) => i.title === '验收麒麟990pdf')
  const path = 'items/' + item.id
  const action = (action, h) => request(path + '/action', { method: 'POST', data: { action } }, h)
  const user = await b.newPage()
  user.setDefaultTimeout(4000)
  await user.goto(base)
  await user.locator('.loginrow').filter({ hasText: '赵晨' }).click()
  await user.locator('.sectorLink').first().waitFor()
  const uh = await auth(user)
  assert.equal(await user.getByText('管理中心', { exact: true }).count(), 0)
  const state = async (h) => (await request('library', {}, h)).items.find((i) => i.id === item.id)?.starred
  for (const h of [uh, headers]) if (await state(h)) await action('unstar', h)
  await action('star', uh)
  assert.equal(await state(headers), false)
  await action('star', headers)
  await action('unstar', headers)
  assert.equal(await state(uh), true)
  for (const h of [headers, uh]) {
    await request(path, {}, h)
    await request(path, {}, h)
    assert.ok((await p.request.get(base + 'api/' + path + '/file', { headers: h })).ok())
    const history = (await request('library', {}, h)).history.filter((i) => i.id === item.id)
    for (const a of ['view', 'download']) assert.equal(history.filter((i) => i.action === a).length, 1)
  }
  console.log('AC18 PASS')
  await action('offline')
  try {
    await user.goto(base + '?item=' + item.id)
    await user.getByText('该资料已下架或不存在').first().waitFor({ timeout: 3000 })
    assert.equal((await p.request.get(base + 'api/' + path + '/file', { headers: uh })).status(), 404)
    const result = await request(
      'search',
      { method: 'POST', data: { q: item.title, ask: false, context: '', omit: [] } },
      uh,
    )
    assert.ok(!result.items.some((i) => i.id === item.id))
    console.log('offline PASS')
  } finally {
    await action('publish')
  }
  await user.goto(base)
  const click = (sel) => user.locator(sel).filter({ hasText: item.title }).first().click({ timeout: 3000 })
  const go = (t) => user.locator('nav').getByText(t, { exact: true }).click()
  let metadata
  async function verify(page = user) {
    const d = page.locator('dialog.reader[open]')
    await d.waitFor({ timeout: 4000 })
    assert.equal(await d.locator('h2').first().innerText(), item.title)
    const desc = await d.locator('.description').first().innerText()
    metadata ??= desc
    assert.equal(desc, metadata)
    const [file] = await Promise.all([
      page.waitForEvent('download', { timeout: 4000 }),
      d.locator('button.primary').first().click(),
    ])
    assert.deepEqual(fs.readFileSync(await file.path()), fs.readFileSync(samples + '/qa.pdf'))
    await d.getByText('关闭', { exact: true }).click()
  }
  await user.getByText('最新更新', { exact: true }).first().click()
  await click('button.line')
  await verify()
  console.log('home PASS')
  await user.locator('form input:visible').fill(item.title)
  await user.locator('form input:visible').press('Enter')
  await click('.docrow .title')
  await verify()
  console.log('search PASS')
  await user.locator('.account summary').click()
  await user.locator('.account').getByText('个人中心').click()
  await click('.docrow .title')
  await verify()
  console.log('favorites PASS')
  await go('智能问答')
  const input = user.getByLabel('向行销助手提问')
  await input.fill(item.title)
  await input.press('Enter')
  await click('.source button')
  await verify()
  console.log('assistant PASS')
  await go('知识全景')
  await user.locator('.matrix td button.active').first().click()
  const [popup] = await Promise.all([
    user.waitForEvent('popup', { timeout: 5000 }),
    click('.breakdown .line'),
  ])
  await verify(popup)
  await popup.close()
  await user.locator('.breakdown .row button').click()
  for (const period of ['quarter', 'month', 'year', '30'])
    await user.getByLabel('统计周期').selectOption(period)
  await user.locator('.panorama .primary').click()
  await user.locator('.panorama:fullscreen').waitFor()
  await user.locator('.panorama .primary').click()
  await user.waitForFunction(() => !document.fullscreenElement)
  console.log('panorama PASS')
} finally {
  await b.close()
}
