const ux=(()=>{
 const $=id=>document.getElementById(id)
 const {esc,byId,find,read,save,glyphs}=portal
 const role=Number(read('v2.role'))||0
 document.documentElement.dataset.role=role
 const admin=document.querySelector('header .admin')
 if(admin){
  const link=document.createElement('button')
  link.textContent='Agent 接入'
  link.onclick=()=>location.href='agent.html'
  if(location.pathname.endsWith('/agent.html'))link.className='on'
  admin.before(link)
 }
 if(role===3&&admin){
  const button=document.createElement('button')
  button.textContent='退出使用者演示'
  button.onclick=()=>{save('v2.role',0);location.href='admin.html'}
  admin.before(button)
  admin.hidden=true
  admin.style.setProperty("display","none","important")
 }
 if(admin&&!location.pathname.endsWith('index.html')){
  admin.insertAdjacentHTML('beforebegin',`<form class="globalFind" action="search.html">${glyphs.search}<input name="q" placeholder="搜索全部知识" aria-label="搜索全部知识"></form>`)
 }
 const selected=new Set(read('v2.picks').filter(id=>byId(id)?.size))
 const tray=document.createElement('div')
 tray.id='pickTray';tray.hidden=true;document.body.append(tray)
 let shown=[]
 const entries=()=>[...selected].map(byId).filter(Boolean)
 function message(text){
  const el=document.createElement('div');el.className='tipMsg';el.textContent=text;document.body.append(el);setTimeout(()=>el.remove(),1900)
 }
 function update(){
  const files=entries(),n=files.length,hidden=files.filter(d=>!shown.includes(d.id)).length
  document.body.classList.toggle('withTray',!!n)
  tray.hidden=!n
  if(n)tray.innerHTML=`<span class="trayIcon">${glyphs.download}</span><div style="flex:1"><strong>已选 ${n} 份资料　·　${files.reduce((s,d)=>s+parseFloat(d.size),0).toFixed(1)} MB</strong><small>${hidden?'含当前列表外的 '+hidden+' 份':'切换分类或页面后保留选择'}</small></div>
  <button onclick="ux.inspect()">查看已选</button><button onclick="ux.clear()">清空</button><button class="primary" id="pack" onclick="ux.pack()">${glyphs.download} 批量下载</button>`
  document.querySelectorAll('[data-pick]').forEach(el=>{el.checked=selected.has(el.dataset.pick)})
  if($('all')){
   const n=shown.filter(id=>selected.has(id)).length
   $('all').checked=n>0&&n===shown.length;$('all').indeterminate=n>0&&n<shown.length;$('all').disabled=!shown.length
  }
 }
 function commit(){save('v2.picks',[...selected]);update()}
 function pick(id,on){if(on)selected.add(id);else selected.delete(id);commit()}
 function setPage(ids){shown=ids;update()}
 function batch(on){for(const id of shown)if(on)selected.add(id);else selected.delete(id);commit()}
 function clear(){selected.clear();commit()}
 function pack(){portal.download([...selected])}
 function inspect(){
  const box=document.createElement('dialog');document.body.append(box)
  function show(){
   box.innerHTML=`<div class="row"><h2>已选资料 · ${selected.size} 份</h2><button onclick="this.closest('dialog').close()">关闭</button></div>`+entries().map(d=>`<div class="trayRow">${portal.icon(d)}<div style="flex:1">${esc(d.title)}<small>${esc(d.biz)} · ${esc(d.ext)} · ${esc(d.size)}</small></div><button data-remove="${d.id}">移除</button></div>`).join('')+'<p><button class="vbtn primary" id="trayGo">批量下载</button></p>'
   box.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{pick(el.dataset.remove,false);if(selected.size)show();else box.close()})
   $('trayGo').onclick=()=>{box.close();pack()}
  }
  show();box.onclose=()=>box.remove();box.showModal()
 }
 window.addEventListener('downloaded',e=>{for(const id of e.detail)selected.delete(id);commit();message('已写入模拟下载记录')})
 window.addEventListener('storage',e=>{
  if(e.key==='hn.v2.picks'){selected.clear();read('v2.picks').forEach(id=>selected.add(id));update()}
  if(['hn.v2.catalog','hn.v2.role','hn.v2.featured','hn.v2.pinned'].includes(e.key))location.reload()
 })
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 document.addEventListener('change',e=>{if(e.target.dataset.pick)pick(e.target.dataset.pick,e.target.checked)})
 function missing(){
  $('library').hidden=true;$('reader').hidden=false
  $('reader').innerHTML='<div style="text-align:center;padding:100px"><h2>此资料已下架或不存在</h2><p>请联系维护人或查找其他可用资料。</p><a href="search.html">返回搜索</a></div>'
 }
 function enrich(d){
  const panel=$('details')
  if(!panel||!d)return
  const related=portal.catalogue.filter(v=>v.id!==d.id&&portal.within(v,d.group,d.biz)).sort((a,b)=>Number(a.type===d.type)-Number(b.type===d.type)).slice(0,3)
  panel.insertAdjacentHTML('afterbegin',`<h2>资料简介</h2><p>${esc(d.desc)}</p><div class="row"><small>维护人</small>${esc(d.owner)}</div><hr>`)
  panel.insertAdjacentHTML('beforeend',`<hr><h2>相关资料</h2>${related.map(v=>`<a class="related" href="${v.url}">${esc(v.title)}<small>${esc(v.type)} · ${esc(v.ext)}</small></a>`).join('')||'<small>暂无相关资料</small>'}`)
  const bar=document.querySelector('.filebar')||document.querySelector('#reader .path')
  if(!bar||$('saveStar'))return
  const actions=document.createElement('div');actions.style='display:flex;gap:8px;margin-left:auto'
  actions.innerHTML='<button class="vbtn" id="saveStar"></button><button class="vbtn" id="linkCopy">复制链接</button>'
  if(bar.querySelector('.primary'))bar.insertBefore(actions,bar.querySelector('.primary'));else bar.append(actions)
  const star=()=>$('saveStar').innerHTML=glyphs.star+(portal.savedTitles().includes(d.title)?'已收藏':'收藏')
  star();$('saveStar').onclick=()=>{portal.toggle(d.id);star()}
  $('linkCopy').onclick=async()=>{const link=new URL(d.url,location.href).href;try{await navigator.clipboard.writeText(link);message('已复制资料链接')}catch{prompt('复制资料链接',link)}}
 }
 function custom(d){
  const v=byId(d.key)
  portal.visit(v.id)
  $('library').hidden=true;$('reader').hidden=false
  $('reader').innerHTML=`<div class="path"><a href="${v.url.split('?')[0]}">返回资料列表</a></div>
  <div class="row filebar"><h1 id="fileTitle">${esc(v.title)}</h1>${v.size?'<button id="getFile" class="primary">下载原件</button>':''}</div>
  <div class="reader"><section class="panel" style="padding:48px;white-space:pre-wrap;overflow-wrap:anywhere">${v.size?'原型仅保存文件信息，暂不提供原件预览。':v.ext==='链接'&&/^https?:/.test(v.body)?'<a target="_blank" rel="noopener" href="'+esc(v.body)+'">'+esc(v.body)+' ↗</a>':esc(v.body)}</section>
  <div class="panel details" id="details">${esc(v.dir)}<p>${v.ext} · ${v.size||v.kind}</p>${v.date}</div></div>`
  if(v.size)$('getFile').onclick=()=>portal.download([v.id])
  enrich(v)
 }
 return {custom,pick,setPage,batch,clear,pack,inspect,missing,enrich,role,message}
})()
