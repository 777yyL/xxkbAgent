// Run from the repository root. No application data is written or fetched.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const root = 'docs/v3/pixels/'
fs.mkdirSync(root + 'fixture', { recursive: true })
fs.mkdirSync(root + 'fixture-diff', { recursive: true })
const scores = {}
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 }, timezoneId: 'Asia/Shanghai' })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(pathToFileURL('prototype/overview.html').href)
  const records = await p.evaluate(() => portal.catalogue)
  assert.equal(records.length, 98)
  // The prototype keeps pin order separately from catalogue dates.
  await p.goto(pathToFileURL('prototype/industry.html').href)
  const pins = await p.evaluate(() => portal.read('v2.pinned').ids || ['k0', 'k12', 'k1', 'k6'])
  const nodes = new Map(),
    types = new Map(),
    metrics = []
  function directory(path) {
    const common = path.startsWith('通用知识 / ')
    const parts = path.split(' / ').slice(common ? 1 : 0)
    return parts.map((name, index) => {
      const id = parts.slice(0, index + 1).join('/')
      const parent_id = index ? parts.slice(0, index).join('/') : null
      nodes.set(id, {
        id,
        name,
        parent_id,
        enabled: true,
        active: true,
        files: true,
        manage: true,
        kind: common ? (index ? 'folder' : 'common') : ['industry', 'business', 'folder'][index],
      })
      return id
    })
  }
  const date = (m) => '2026-' + String(m + 1).padStart(2, '0') + '-01T04:00:00Z'
  const items = records.map((d) => {
    types.set(d.type, { id: d.type, name: d.type, enabled: true })
    for (const action of ['view', 'download'])
      metrics.push({ id: d.id, action, total: d[action + 's'], month: '2026-12' })
    return {
      id: d.id,
      pinned: pins.includes(d.id),
      kind: d.size ? 'file' : d.ext === '文章' ? 'article' : 'link',
      title: d.title,
      summary: d.desc,
      owner: d.owner,
      views: d.views,
      downloads: d.downloads,
      filename: d.title + '.' + d.ext,
      size_bytes: Math.round((parseFloat(d.size) || 0) * 1048576),
      tags: d.tags,
      type: d.type,
      type_id: d.type,
      refs: [],
      directory_id: directory(d.dir).at(-1),
      locations: d.locations.flatMap(directory),
      state: 'published',
      edit: true,
      preview_state: 'none',
      revision: d.updated === null ? 1 : 2,
      published_at: date(d.created),
      updated_at: d.date + 'T04:00:00Z',
    }
  })
  const responses = {
    workspace: {
      nodes: [...nodes.values()],
      actor: 'sample',
      admin: true,
      version: 1,
      accounts: [{ id: 'sample', display_name: '李明', grants: [{ role: 'admin' }], industries: [] }],
    },
    library: { items, types: [...types.values()], history: [] },
    analytics: [],
    metrics,
  }
  await p.route('**/api/**', (route) => {
    const endpoint = new URL(route.request().url()).pathname.slice(5)
    assert(Object.hasOwn(responses, endpoint))
    return route.fulfill({ json: responses[endpoint] })
  })
  await p.addInitScript(() => sessionStorage.setItem('hnSession', 'fixture-only'))
  await p.clock.setFixedTime(new Date('2026-12-18T04:00:00Z'))
  await p.goto('http://127.0.0.1:' + (process.argv[2] || 18089))
  await p.waitForSelector('.sectorLink')
  for (const [id, title] of Object.entries({
    industry: '行业知识',
    common: '通用知识',
    overview: '知识全景',
  })) {
    if (id === 'overview') {
      // The prototype supplies separate fields for the cover date and last revision month.
      for (const d of records)
        if (d.updated !== null) items.find((i) => i.id === d.id).updated_at = date(d.updated)
    }
    await p.locator('nav').getByText(title, { exact: true }).click()
    await p.waitForSelector(id === 'overview' ? '.coveragePlot' : '.documentArt')
    await p.mouse.move(0, 0)
    await p.waitForTimeout(300)
    if (id === 'overview') {
      const cards = await p.locator('.stats button b').allTextContents()
      console.log('Totals', cards)
      assert.deepEqual(cards, ['98', '98', '33', '140,403', '59,063'])
      assert.equal(await p.locator('.matrix tr:last-child button').last().innerText(), '86')
    } else assert.equal(await p.locator('.docGrid .cover').count(), id === 'common' ? 12 : 8)
    const image = await p.screenshot({ path: root + 'fixture/' + id + '.png' })
    const ref = fs.readFileSync(root + 'ref/' + id + '.png')
    const result = await p.evaluate(
      async (urls) => {
        const c = document.createElement('canvas'),
          ctx = c.getContext('2d')
        c.width = 1366
        c.height = 768
        const [a, b] = await Promise.all(
          urls.map(async (src) => {
            const img = new Image()
            img.src = src
            await img.decode()
            ctx.drawImage(img, 0, 0)
            return ctx.getImageData(0, 0, 1366, 768).data
          }),
        )
        const diff = ctx.createImageData(1366, 768)
        let different = 0,
          delta = 0
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
          if (d) different++
          const v = Math.max(
            Math.abs(a[i] - b[i]),
            Math.abs(a[i + 1] - b[i + 1]),
            Math.abs(a[i + 2] - b[i + 2]),
          )
          diff.data[i] = d ? 255 : 235
          diff.data[i + 1] = diff.data[i + 2] = d ? Math.max(0, 235 - 3 * v) : 241
          diff.data[i + 3] = 255
          delta += d
        }
        ctx.putImageData(diff, 0, 0)
        return {
          diff: c.toDataURL(),
          different,
          percent: +((different * 100) / 1366 / 768).toFixed(2),
          mae: +(delta / 1366 / 768 / 3).toFixed(3),
        }
      },
      [ref, image].map((buf) => 'data:image/png;base64,' + buf.toString('base64')),
    )
    const { diff, ...score } = result
    fs.writeFileSync(root + 'fixture-diff/' + id + '.png', Buffer.from(diff.split(',')[1], 'base64'))
    scores[id] = score
    console.log(id, score)
  }
  assert.deepEqual(errors, [])
  fs.writeFileSync(root + 'fixture/scores.json', JSON.stringify(scores, null, 2))
} finally {
  await browser.close()
}
