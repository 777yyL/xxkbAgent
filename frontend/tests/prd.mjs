// Run only against the disposable seeded Compose project on port 18127.
// Requires playwright-core and installed Chrome.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
page.setDefaultTimeout(6000)
const url = 'http://127.0.0.1:18127'
const shot = name => page.screenshot({path: 'prd-' + name + '.png'})
const click = text => page.getByText(text, {exact:true}).first().click()
try {
  await page.goto(url)
  await page.locator('.loginrow').filter({hasText:'李明'}).click()
  await page.locator('.account').waitFor()
  const headers = { Authorization: 'Bearer ' + await page.evaluate(() => sessionStorage.hnSession) }
  async function api(path, multipart) {
    const res = await page.request.fetch(url + '/api/' + path, {headers, method:multipart?'POST':'GET', multipart})
    if (!res.ok()) throw Error(await res.text())
    return res
  }
  const data = await (await api('workspace')).json()
  const library = await (await api('library')).json()
  const base = {directory_id:data.nodes.find(n=>n.name==='执法办案').id,type_id:library.types[0].id}
  const create = async (meta,file) => (await api('items',{
    metadata:JSON.stringify({...base,...meta}),
    ...(file && {file:{name:file+'.txt',mimeType:'text/plain',buffer:Buffer.from(file)}})
  })).json()
  const title = '回归' + Date.now()
  for(let i=0;i<5;i++) await create({kind:'article',title:title+i,body:'**重点** __示例__ [详情]('+url+') ![图]('+url+'/sample.png) <script>bad()</script>'})
  const {id} = await create({title},title)
  await api('items/'+id+'/file')
  await create({title,id,revision:1},title+'v2')
  await page.route(url+'/sample.png', route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="30"><rect width="100" height="30" fill="skyblue"/></svg>'}))
  await page.reload()
  const search = page.locator('.library form input').first()
  await search.fill('缺失XYZ998877')
  await search.press('Enter')
  await click('转入问答')
  const ask = page.getByLabel('向行销助手提问')
  assert.equal(await ask.inputValue(),'缺失XYZ998877')
  await shot('transfer')
  await ask.fill(title)
  await ask.press('Enter')
  await page.getByText(/仅展示前 4/).waitFor()
  assert.equal(await page.locator('.source').count(),4)
  await shot('sources')
  await page.locator('.source b').filter({hasText:new RegExp(title+'[0-4]')}).first().click()
  await page.locator('.bodytext strong').waitFor()
  assert.equal(await page.locator('.bodytext a').getAttribute('href'),url)
  assert.equal(await page.locator('.bodytext script').count(),0)
  await page.waitForFunction(()=>document.querySelector('.bodytext img')?.naturalWidth)
  await shot('article')
  await page.keyboard.press('Escape')
  await page.locator('.account summary').click()
  await click('个人中心')
  await click('下载记录')
  await page.getByText('资料已更新').waitFor()
  await shot('download')
  await page.locator('[title="下载"]').first().click()
  await page.getByText('资料已更新').waitFor({state:'hidden'})
} catch(e) {
  console.error((await page.locator('body').innerText()).slice(-400))
  throw e
} finally { await browser.close() }
