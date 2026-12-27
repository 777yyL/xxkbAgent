import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read','clipboard-write'] })
  page.setDefaultTimeout(5000)
  const el = s => page.locator(s).first()
  const nav = t => page.locator('nav').getByText(t, { exact: true }).click()
  const button = name => page.getByRole('button',{name,exact:true}).first().click()
  await page.goto(process.env.PORTAL_URL || 'http://127.0.0.1:18119')
  await el('.loginrow').click()
  await nav('智能问答')
  await page.route('**/api/search', r=>r.fulfill({status:503,json:{detail:'QA unavailable'}}),{times:1})
  await el('.welcome button').click()
  await el('.reply').getByText(/QA unavailable/).waitFor()
  const question = await el('.question').innerText()
  await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/search') && r.ok()),button('重试')])
  await button('转到搜索')
  await el('.matchSummary').waitFor()
  assert.equal(await el('.matchSummary b').innerText(),question)
  console.log('AC13 OK')
  await nav('Agent 接入')
  await page.locator('.methods button').last().click()
  for (const i of [1,2,0]) {
    const tab = page.locator('.agentColumns .typeTabs button').nth(i)
    await tab.click()
    assert.match(await tab.getAttribute('class'),/current/)
  }
  for(const [mode,copy] of [['服务地址','复制地址'],['JSON','复制 JSON']]){
    await button(mode)
    const value = await el('.agentColumns pre').innerText()
    if(mode==='JSON') JSON.parse(value)
    else new URL(value)
    await button(copy)
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),value)
  }
  await el('.agentColumns .line button').click()
  await el('.matchSummary').waitFor()
  console.log('AC24 OK')
} finally { await browser.close() }
