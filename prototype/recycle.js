const recycle=(()=>{
 const day=86400000,today=Date.UTC(2026,11,18)
 const date=n=>new Date(today+n*day).toISOString().slice(0,10)
 let retention=30,tab=0,chosen=[],filtered=[],currentPage=1
 const trash=()=>data.filter(d=>d.state===2)
 const left=d=>d.keep-d.age
 function mark(d,age=0,by='李明'){
  Object.assign(d,{keep:retention,age,by,missing:false})
 }
 function seed(){
  mark(get(16),5,'陈静')
  const rows=[
   ['执法办案中心建设方案（初稿）',0,0,'PPTX','28.6 MB',1,0],
   ['普教智慧校园设备配置清单',1,1,'XLSX','2.3 MB',3,1],
   ['数字政府一期项目案例',2,2,'PDF','12.4 MB',8,2],
   ['智慧高速建设政策摘要',3,3,'文章','在线文章',12,3],
   ['智慧警务平台产品手册',5,0,'PDF','15.7 MB',18,0],
   ['投标文件编制参考指南',8,6,'DOCX','3.8 MB',25,4],
   ['智慧医院整体解决方案',7,0,'PPTX','31.2 MB',28,1]]
  for(const [name,f,t,ext,size,age,k] of rows){
   const d={id:data.length,name,f,t,ext,size,owner:owners[k],date:date(-age-1),state:2,tags:'示例',body:ext==='文章'?'政策摘要示例':'',log:['移至回收站','首次发布']}
   mark(d,age,owners[k]);d.missing=f===2;data.push(d)
  }
 }
 const original=d=>folders[d.f]+(d.missing?' / 一期试点':'')
 function show(){
  tab=0
  $('actions').innerHTML='<button class="btn" onclick="recycle.settings()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M14 17H5" />   <path d="M19 7h-9" />   <circle cx="17" cy="17" r="3" />   <circle cx="7" cy="7" r="3" /> </svg> 保留期限设置</button>'
  $('other').innerHTML=`<section class="binBanner">
   <svg viewBox="0 0 95 82"><defs><linearGradient id="tub" x2=".35" y2="1"><stop stop-color="#83b9ff"/><stop offset="1" stop-color="#2e75ee"/></linearGradient></defs>
   <ellipse cx="46" cy="76" rx="33" ry="4" fill="#cfe2ff"/><path d="M14 25H73L68 69Q67 76 60 76H28Q20 76 19 68Z" fill="url(#tub)"/>
   <path d="M30 36L33 63M44 36V63M58 36L55 63" stroke="#d7ebff" stroke-width="4" stroke-linecap="round"/>
   <g transform="rotate(-8 44 20)"><rect x="10" y="13" width="65" height="10" rx="5" fill="#286eea"/><path d="M32 13V9Q32 5 37 5H49Q54 5 54 9V13" stroke="#286eea" stroke-width="5" fill="none"/></g>
   <circle cx="71" cy="57" r="20" fill="#fff"/><path d="M61 54a11 11 0 1 1 1 9M61 47V55H69" stroke="#357bf5" stroke-width="3.5" stroke-linejoin="round" fill="none"/></svg>
   <div><h2>删除的知识将在回收站保留 <strong id="binDays"></strong></h2><p>到期后将永久清理。恢复的知识默认为下架状态，重新发布后才对使用者可见。</p></div>
   <button class="btn" onclick="go('知识管理')">返回知识管理 <svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="m12 5 7 7-7 7" /> </svg></button></section>
   <section class="panel binBox"><div class="binTabs" id="binTabs"></div>
   <div class="filters"><label class="search"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input id="binSearch" placeholder="搜索知识名称、原目录" oninput="recycle.render()"></label>
   <select aria-label="原行业" id="binGroup" onchange="recycle.render()"><option value="-1">全部行业</option>${opts(groups)}</select>
   <select aria-label="删除人" id="binOwner" onchange="recycle.render()"><option value="-1">全部删除人</option>${opts(owners)}</select>
   <button class="text" onclick="recycle.show()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" /> </svg> 重置</button>
   <select aria-label="排序" class="sortBin" id="sortBin" onchange="recycle.render()"><option>最近删除</option><option>最早清理</option></select></div>
   <div class="row binBulk" id="binBulk" hidden></div>
   <div class="binRow head"><input type="checkbox" aria-label="选择本页" id="binAll" onchange="recycle.all(this.checked)"><span>知识名称</span><span>原目录</span><span>删除人</span><span>删除时间</span><span>预计清理时间</span><span>操作</span></div>
   <div id="binList"></div><div class="binFooter row" id="binFooter"></div></section>`
  render()
 }
 function render(page=1){
  const list=trash(),soon=list.filter(d=>left(d)<=7)
  $('binDays').textContent=retention+' 天'
  $('binTabs').innerHTML=['全部已删除','7 天内清理'].map((name,i)=>`<button class="${tab===i?'selected':''}" onclick="recycle.filter(${i})">${name}<b>${i?soon.length:list.length}</b></button>`).join('')+'<small>示例日期　2026-12-18</small>'
  const kw=$('binSearch').value.trim().toLowerCase(),group=groups[$('binGroup').value],owner=owners[$('binOwner').value]
  const results=(tab?soon:list).filter(d=>(d.name+original(d)).toLowerCase().includes(kw)&&(!group||original(d).startsWith(group))&&(!owner||owner===d.by)).sort((a,b)=>$('sortBin').selectedIndex?left(a)-left(b):a.age-b.age)
  const pages=Math.max(1,Math.ceil(results.length/8))
  currentPage=Math.min(page,pages)
  filtered=results.slice((currentPage-1)*8,currentPage*8)
  $('binList').innerHTML=filtered.map(d=>{
   const [sym,ink]=Object.hasOwn(formats,d.ext)?formats[d.ext]:['F','#789']
   return `<div class="binRow"><input type="checkbox" aria-label="选择知识" value="${d.id}" onchange="recycle.sync()">
   <div><button class="file" onclick="details(${d.id})"><span class="doc" style="--ink:${ink}">${sym}</span><span><strong title="${esc(d.name)}">${esc(d.name)}</strong><small>${d.body?'':esc(d.ext)+'　·　'}${d.size}</small></span></button></div>
   <div title="${esc(original(d))}">${folders[d.f]}${d.missing?'<small class="missing">一期试点（已删除）</small>':''}</div>
   <span>${d.by}</span><span>${date(-d.age)}</span><div>${date(left(d))}<small class="remain ${left(d)<=7?'soon':''}">${left(d)<=7?'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M12 6v6h4" /> </svg>':''}剩余 ${left(d)} 天</small></div>
   <div class="actions"><button class="restore" onclick="recycle.restore([${d.id}])">恢复</button><button class="danger" onclick="recycle.clear([${d.id}])">永久删除</button></div></div>`
  }).join('')||'<div class="binEmpty"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg> '+(list.length?'暂无符合条件的资料':'回收站为空')+'</div>'
  $('binFooter').innerHTML=`<span>共 ${results.length} 条记录</span><div class="pages"><button ${page<=1?'disabled':''} onclick="recycle.render(${currentPage-1})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m15 18-6-6 6-6" /> </svg></button>${Array.from({length:pages},(_,i)=>`<button class="${currentPage===i+1?'chosen':''}" onclick="recycle.render(${i+1})">${i+1}</button>`).join('')}<button ${currentPage>=pages?'disabled':''} onclick="recycle.render(${currentPage+1})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m9 18 6-6-6-6" /> </svg></button></div>`
  sync()
 }
 function filter(i){tab=i;render()}
 function all(value){document.querySelectorAll('#binList input').forEach(el=>el.checked=value);sync()}
 function sync(){
  chosen=[...document.querySelectorAll('#binList input:checked')].map(e=>Number(e.value))
  $('binAll').disabled=!filtered.length
  $('binAll').checked=!!chosen.length&&chosen.length===filtered.length
  $('binAll').indeterminate=chosen.length>0&&!$('binAll').checked
  $('binBulk').hidden=!chosen.length
  $('binBulk').innerHTML=`<span>已选择 ${chosen.length} 条知识</span><div class="actions"><button id="recoverMany"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M9 14 4 9l5-5" />   <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" /> </svg> 批量恢复</button><button class="danger" id="clearMany"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg> 永久删除</button></div>`
  $('recoverMany').onclick=()=>restore(chosen)
  $('clearMany').onclick=()=>clear(chosen)
 }
 const buttons=(text,danger=false)=>`<div class="actions binButtons"><button class="btn" onclick="pop.close()">取消</button><button id="binConfirm" class="primary ${danger?'red':''}">${text}</button></div>`
 const summary=ids=>`<div class="binPrompt"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />   <path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" />   <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /> </svg> <div>${ids.length===1?esc(get(ids[0]).name):'已选 '+ids.length+' 条知识'}<small>${ids.length===1?esc(original(get(ids[0]))):ids.map(id=>esc(get(id).name)).join('、')}</small></div></div>`
 function finish(msg){bridge.save();$('pop').close();render(currentPage);notice(msg)}
 function restore(ids){
  popup('恢复知识',summary(ids)+`<div class="binLocations">${ids.map(id=>{
   const d=get(id)
   return `<label class="field">${ids.length===1?'恢复至':esc(d.name)}${d.missing?' <span class="danger">原目录已删除，请重新选择</span>':''}<select id="target${id}" required>${d.missing?'<option value="">请选择恢复目录</option>':''}${opts(folders,d.missing?-1:d.f)}</select></label>`
  }).join('')}</div><div class="hint">恢复后将保留原更新记录，并置为下架状态。请前往知识管理核对内容后重新发布。</div>`+buttons('确认恢复'))
  $('binConfirm').onclick=()=>{
   const inputs=ids.map(id=>$('target'+id))
   if(inputs.some(el=>!el.reportValidity()))return
   ids.forEach((id,i)=>{const d=get(id);systemPages.record('知识管理','恢复知识',d.name,'回收站',folders[inputs[i].value]+' · 已下架');d.state=1;if(d.f!==+inputs[i].value)d.dir=folders[inputs[i].value];d.f=+inputs[i].value;d.missing=false;d.log.unshift('已恢复至 '+folders[d.f]+'（下架）')})
   finish('已恢复 '+ids.length+' 条知识，可在知识管理中查看')
  }
 }
 function clear(ids){
  popup('永久删除知识',summary(ids)+'<div class="binWarning">永久删除后无法从回收站恢复，关联引用也将失效。本次操作仅影响当前页面的示例数据。</div><p><label><input id="ack" type="checkbox"> 我已确认所选资料不再需要</label></p>'+buttons('永久删除',true))
  $('binConfirm').disabled=true
  $('ack').onchange=e=>$('binConfirm').disabled=!e.target.checked
  $('binConfirm').onclick=()=>{if(!$('ack').checked)return;ids.forEach(id=>systemPages.record('知识管理','永久删除',get(id).name,'回收站','已删除'));data=data.filter(d=>!ids.includes(d.id));finish('已删除 '+ids.length+' 条示例知识')}
 }
 function settings(){
  popup('保留期限设置','<p>设置知识移入回收站后保留的天数。</p><label class="field">保留天数<input type="number" id="days" required min="1" max="3650" value="'+retention+'"></label><div class="hint">仅对之后移入回收站的资料生效。已删除资料的预计清理时间不变。</div>'+buttons('保存设置'))
  $('binConfirm').onclick=()=>{if(!$('days').reportValidity())return;retention=+$('days').value;finish('已更新演示设置')}
 }
 return {seed,mark,show,render,filter,all,sync,restore,clear,settings}
})()
