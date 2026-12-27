const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const folders=['公安 / 执法办案','文教卫 / 普教','政企 / 数字政府','交通 / 智慧高速','通用知识 / 模板库','公安 / 智慧警务','通用知识 / 资质','文教卫 / 智慧医疗','通用知识 / 招投标资料','政企 / 智慧园区','交通 / 城市交通','通用知识 / 避坑指南']
const types=['解决方案','软硬件配单','项目案例','政策与机会点','文件模板','资质材料','经验总结']
const owners=['李明','王雪','张伟','赵晨','陈静']
const formats={PPTX:['P','#f26a3b'],PDF:['PDF','#ed5555'],XLSX:['X','#13aa78'],DOCX:['W','#387ae5'],文章:['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />   <path d="M14 2v5a1 1 0 0 0 1 1h5" />   <path d="M10 9H8" />   <path d="M16 13H8" />   <path d="M16 17H8" /> </svg>','#7863e6'],链接:['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" />   <path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" />   <path d="m9 15 6-6" /> </svg>','#158db7']}
const states=['已发布','已下架','回收站']
const source=[
 ['执法办案管理中心整体解决方案',0,0,'PPTX','32.6 MB'],
 ['普教智慧校园建设标准配单',1,1,'XLSX','2.4 MB'],
 ['数字政府一体化服务平台项目案例',2,2,'PDF','12.8 MB'],
 ['智慧高速公路建设政策解读',3,3,'文章','在线文章'],
 ['客户交流汇报通用模板',4,4,'PPTX','18.6 MB'],
 ['智慧警务大数据平台建设指南',5,0,'DOCX','3.5 MB'],
 ['企业投标资质汇编',6,5,'PDF','24.2 MB'],
 ['智慧医院信息化建设典型案例',7,2,'PDF','9.6 MB'],
 ['招标公告查询入口',8,3,'链接','外部链接'],
 ['智慧园区设备选型参考',9,1,'XLSX','2.1 MB'],
 ['城市交通信号优化案例',10,2,'PDF','8.6 MB'],
 ['项目交付常见问题与避坑指南',11,6,'文章','在线文章'],
 ['执法办案中心软硬件标准配单',0,1,'XLSX','3 MB'],
 ['普教数字化转型案例',1,2,'PDF','7.5 MB'],
 ['地市项目投标模板',8,4,'DOCX','1.2 MB'],
 ['旧版售前交流材料',4,4,'PPTX','12 MB'],
 ['行业调研报告模板',4,4,'DOCX','1.2 MB']]
let data=source.map(([name,f,t,ext,size],id)=>({name,f,t,ext,size,id,owner:owners[id%5],date:'2026-12-'+String(18-id).padStart(2,'0'),tags:['重点推荐','标准版','地市实践'][id%3],state:id===16?2:[4,11,15].includes(id)?1:0,log:['首次发布'],body:ext==='文章'?'本期聚焦行业建设背景、典型业务场景与项目推进要点。':ext==='链接'?'https://example.com/':''}))
const sections=[['内容管理',['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />   <path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" />   <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /> </svg>','知识管理'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2.5a1.5 1.5 0 0 1 1.2.6l.6.8a1.5 1.5 0 0 0 1.2.6z" />   <path d="M3 8.268a2 2 0 0 0-1 1.738V19a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1" /> </svg>','目录管理'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />   <path d="M12 10v6" />   <path d="m9 13 3-3 3 3" /> </svg>','批量导入'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg>','回收站']],['知识配置',['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect x="16" y="16" width="6" height="6" rx="1" />   <rect x="2" y="16" width="6" height="6" rx="1" />   <rect x="9" y="2" width="6" height="6" rx="1" />   <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />   <path d="M12 12V8" /> </svg>','行业与业务'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z" />   <path d="M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193" />   <circle cx="10.5" cy="6.5" r=".5" fill="currentColor" /> </svg>','分类与标签'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect width="18" height="18" x="3" y="3" rx="2" />   <path d="M3 9h18" />   <path d="M9 21V9" /> </svg>','首页运营']],['系统管理',['<svg class="i lucide lucide-plug" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M12 22v-5" /> <path d="M15 8V2" /> <path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z" /> <path d="M9 8V2" /> </svg>','Agent 接入管理'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />   <path d="M16 3.128a4 4 0 0 1 0 7.744" />   <path d="M22 21v-2a4 4 0 0 0-3-3.87" />   <circle cx="9" cy="7" r="4" /> </svg>','人员与权限'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 16v5" />   <path d="M16 14.639V21" />   <path d="M20 10.656V21" />   <path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15" />   <path d="M4 18.463V21" />   <path d="M8 14.656V21" /> </svg>','运营统计'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" />   <path d="M12 7v5l4 2" /> </svg>','操作记录']]]
const role=Number(portal.read('v2.role'))||0
const inScope=path=>portal.canMaintain(role,path)
const writable=d=>d&&inScope(folders[d.f])
const enabledType=i=>!!types[i]&&!taxonomy.retired.has(types[i])&&(taxonomy.kinds.find(x=>x.name===types[i])?.enabled??true)
const opts=(values,sel,keepDisabled=false)=>values.map((v,i)=>
 (values===folders&&!inScope(v)||values===types&&!enabledType(i)&&!(keepDisabled&&sel===i))?'':`<option value="${i}" ${i===sel?'selected':''}>${esc(v)}</option>`).join('')
const groups=[...new Set(folders.map(f=>f.split(' / ')[0]))]
const tools=['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />   <path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" />   <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="m16 9-5.5 5.5L8 12" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M8 12h8" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg>']
const inks=['#2168ec','#0ca678','#e18a28','#75859e']
const color=i=>'--ink:'+inks[i]+';--bg:'+inks[i]+'10'
let current='',desc=true,page=1,selected=[],visible=[],timer
function notice(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2400)}
function go(title){
 if(role&&!sections.some(s=>s.slice(1).some(x=>x[1]===title)))title='知识管理'
 const hash=title==='Agent 接入管理'?'#agent':systemPages.routes[title]|| (title==='首页运营'?'#operations':title==='分类与标签'?(location.hash==='#tags'?'#tags':'#types'):title==='行业与业务'?'#sectors':title==='回收站'?'#recycle':title==='目录管理'?'#directories':title==='批量导入'?'#import':'')
 if(location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash)
 current=title
 $('heading').textContent=title
 $('nav').innerHTML=sections.map(([s,...items])=>'<h3>'+s+'</h3>'+items.map(([ico,n])=>`<button class="${current===n?'on':''}" onclick="go('${n}')">${ico} ${n}</button>`).join('')).join('')
 const library=title==='知识管理'
 $('library').hidden=!library;$('other').hidden=library
 $('actions').innerHTML=title==='知识管理'?`<button class="btn" onclick="go('批量导入')"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />   <path d="M12 10v6" />   <path d="m9 13 3-3 3 3" /> </svg> 批量导入</button><button class="primary" onclick="editor()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="M12 5v14" /> </svg> 新增知识</button>`:`<button class="btn" onclick="go('知识管理')"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m12 19-7-7 7-7" />   <path d="M19 12H5" /> </svg> 返回知识管理</button>`
 $('state').hidden=title==='回收站'
 if(library)resetFilters();else config(title)
}
function resetFilters(){
 for(const [id,title,arr] of [['group','全部行业',groups],['kind','全部类型',types],['state','全部状态',states.slice(0,2)]])$(id).innerHTML='<option value="-1">'+title+'</option>'+opts(arr)
 $('search').value='';refresh()
}
function counter(i){
 if(i===3)return go('回收站')
 if(current!=='知识管理')go('知识管理')
 resetFilters();$('state').value=i-1;refresh()
}
function refresh(n=1){
 const trash=current==='回收站',state=+$('state').value
 $('metrics').innerHTML=['全部知识',...states.slice(0,role?2:3)].map((s,i)=>`<button onclick="counter(${i})" class="tile ${(trash?3:state+1)===i?'selected':''}" style="${color(i)}"><span class="icon">${tools[i]}</span><span><small>${s}</small><b>${data.filter(writable).filter(d=>i?d.state===i-1:d.state!==2).length}</b></span></button>`).join('')
 const found=data.filter(writable).filter(d=>(trash?d.state===2:d.state!==2&&(state<0||state===d.state))&&(!$('search').value||[d.name,d.tags,d.owner].join(' ').includes($('search').value.trim()))&&(+$('group').value<0||folders[d.f].startsWith(groups[$('group').value]+' /'))&&(+$('kind').value<0||d.t===+$('kind').value)).sort((a,b)=>(desc?1:-1)*b.date.localeCompare(a.date))
 const count=Math.max(1,Math.ceil(found.length/8))
 page=Math.min(n,count);visible=found.slice((page-1)*8,page*8)
 $('list').innerHTML=visible.map(d=>{
 const [icon,ink]=formats[d.ext]||['F','#789']
 return `<tr><td><input aria-label="选择资料" type="checkbox" value="${d.id}" onchange="sync()"></td>
 <td><button class="file" onclick="details(${d.id})"><span class="doc" style="--ink:${ink}">${icon}</span><span><strong title="${esc(d.name)}">${esc(d.name)}</strong><small>${d.body?'':esc(d.ext)+'　·　'}${d.size}</small></span></button></td>
 <td>${folders[d.f]}</td><td>${types[d.t]}</td><td><span class="pill" style="${color(d.state+1)}">${states[d.state]}</span></td><td>${d.owner}</td><td>${d.date}</td>
 <td>${trash?`<button class="edit" onclick="confirmState([${d.id}],1)">恢复</button>`:`<button class="edit" onclick="editor(${d.id})">编辑</button><button class="more" title="更多操作" onclick="menu(${d.id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="1" />   <circle cx="19" cy="12" r="1" />   <circle cx="5" cy="12" r="1" /> </svg></button>`}</td></tr>`
 }).join('')||'<tr><td colspan="8">没有符合条件的资料</td></tr>'
 $('pages').innerHTML=`<span>共 ${found.length} 条记录</span><div class="pages"><button ${page===1?'disabled':''} onclick="refresh(page-1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m15 18-6-6 6-6" /> </svg></button>${Array.from({length:count},(_,i)=>`<button class="${page===i+1?'chosen':''}" onclick="refresh(${i+1})">${i+1}</button>`).join('')}<button ${page===count?'disabled':''} onclick="refresh(page+1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m9 18 6-6-6-6" /> </svg></button></div>`
 sync()
}
function toggleAll(v){document.querySelectorAll('tbody input').forEach(el=>el.checked=v);sync()}
function sync(){
 selected=[...document.querySelectorAll('tbody input:checked')].map(e=>+e.value)
 $('all').checked=!!selected.length&&selected.length===visible.length;$('all').indeterminate=selected.length>0&&!$('all').checked
 $('bulk').hidden=!selected.length
 $('bulk').innerHTML='已选 '+selected.length+' 条'+(current==='回收站'?'<button onclick="confirmState(selected,1)">批量恢复</button>':'<div class="actions"><button onclick="confirmState(selected,1)">批量下架</button><button onclick="confirmState(selected,2)">移至回收站</button></div>')
}
const get=id=>data.find(d=>d.id===id)
function popup(title,html){
 $('pop').innerHTML=`<div class="row"><h2>${esc(title)}</h2><button onclick="pop.close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div>`+html
 if(!$('pop').open)$('pop').showModal()
}
function details(id){
 const d=get(id)
 popup(d.name,`<p>${folders[d.f]}　·　${types[d.t]}</p><p>${esc(d.tags)}　${d.owner}　${d.date}</p><p>${esc(d.body||d.ext+' · '+d.size)}</p><h3>更新记录</h3><p>${d.log.map(esc).join('<br>')}</p>`)
}
function menu(id){
 const d=get(id)
 popup(d.name,`<div class="menu">${d.uid&&!d.common&&role!==2?`<button onclick="bridge.refs(${id})">引用到其他业务</button>`:''}${d.body?'':`<button onclick="pop.close();editor(${id},0,true)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M14 4a1 1 0 0 1 1-1" />   <path d="M15 10a1 1 0 0 1-1-1" />   <path d="M21 4a1 1 0 0 0-1-1" />   <path d="M21 9a1 1 0 0 1-1 1" />   <path d="m3 7 3 3 3-3" />   <path d="M6 10V5a2 2 0 0 1 2-2h2" />   <rect x="3" y="14" width="7" height="7" rx="1" /> </svg> 替换文件</button>`}<button onclick="details(${id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" />   <path d="M12 7v5l4 2" /> </svg> 更新记录</button><button onclick="confirmState([${id}],${1-d.state})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M8 12h8" /> </svg> ${d.state?'重新发布':'下架知识'}</button><button class="danger" onclick="confirmState([${id}],2)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg> 移至回收站</button></div>`)
}
function confirmState(ids,state){
 if(ids.some(id=>!writable(get(id))))return notice('超出维护范围')
 const restore=current==='回收站',action=restore?'恢复为下架状态':['重新发布','下架','移至回收站'][state]
 popup('确认'+action+'？',`<p>本次操作涉及 ${ids.length} 条示例知识。${state?'普通用户将无法查看这些资料。':'资料将重新对普通用户可见。'}</p><div class="actions"><button class="btn" onclick="pop.close()">取消</button><button class="primary" id="confirm">确认${action}</button></div>`)
 $('confirm').onclick=()=>{ids.forEach(id=>{if(state===2)recycle.mark(get(id));if(state)operations.withdraw(id);systemPages.record('知识管理',action,get(id).name,states[get(id).state],states[state]);get(id).state=state;get(id).log.unshift(action)});bridge.save();$('pop').close();refresh(page);notice('已'+action)}
}
function editor(id=-1,mode=0,replace=false){
 const d=get(id),editing=!!d
 if(role===3||editing&&!writable(d))return notice('超出维护范围')
 for(const x of taxonomy.kinds)if(x.enabled&&!types.includes(x.name))types.push(x.name)
 const targets=directory.nodes().map(directory.path).map(v=>v.replace(/^行业知识 \/ /,'')).filter(v=>folders.some(f=>v.startsWith(f+' / ')))
 const paths=[...new Set([...folders,...targets,...(d?.dir?[d.dir]:[])])].filter(inScope).sort()
 const selectedPath=d?.dir||folders[d?.f||0]
 if(d?.body)mode=d.ext==='文章'?1:2
 const name=replace?'替换文件':editing?'编辑知识':'新增知识'
 $('drawer').innerHTML=`<form id="form"><div class="row frame"><h2>${name}</h2><button type="button" onclick="drawer.close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div>
 <div class="inner">${replace?'<p>原文件 · '+esc(d.name)+' · '+d.ext+' · '+d.size+'<br>'+[d.dir,...(d.refs||[])].map(esc).join('、')+'<br>同步影响 '+(1+(d.refs||[]).length)+' 个目录</p>':''}${editing?'':`<div class="switch">${['上传文件','在线文章','外部链接'].map((v,i)=>`<button type="button" class="${i===mode?'active':''}" onclick="editor(-1,${i})">${v}</button>`).join('')}</div>`}
 ${!mode&&(!editing||replace)?`<label class="drop"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 13v8" />   <path d="M5 16.75A7 7 0 1 1 15.71 9h1.79a4.5 4.5 0 0 1 1.5 8.742" />   <path d="m9 16 3-3 3 3" /> </svg> <strong id="filename">点击选择文件或拖拽到此处</strong><small>支持 Word、Excel、PPT、PDF 等格式</small><input type="file" id="upload"></label>`:''}
 <label class="field">知识名称 *<input id="title" required placeholder="默认使用文件名，可修改" value="${esc(d?.name||'')}"></label>
 <div class="pair"><label class="field">所属目录 *<input id="folder" list="paths" required placeholder="输入目录名搜索" value="${esc(selectedPath)}"><datalist id="paths">${paths.map(v=>'<option value="'+esc(v)+'"></option>').join('')}</datalist></label><label class="field">资料类型 *<select id="type">${opts(types,d?.t,true)}</select></label></div>
 <label class="field">知识标签<input id="tags" placeholder="输入自定义标签，使用逗号分隔" value="${esc(d?.tags||'')}"></label>
 ${mode===1?`<label class="field">文章正文 *<textarea required id="content">${esc(d?.body||'')}</textarea></label>`:mode===2?`<label class="field">外部地址 *<input type="url" required id="content" value="${esc(d?.body||'')}" placeholder="https://"></label>`:''}
 <label class="field">${editing?'更新说明':'知识简介'}<textarea id="memo" placeholder="请输入${editing?'本次修改内容':'资料内容及适用场景'}">${editing?'':esc(d?.memo||'')}</textarea></label>
 <div class="hint">${replace?'替换后保留原访问链接和统计，不保留旧文件版本。':editing?'保存后同步更新前台展示。':'无需审核，发布后省内全员可见。原型仅记录文件信息，不会上传文件。'}</div></div>
 <div class="actions end"><button type="button" class="btn" onclick="drawer.close()">取消</button><button class="primary">${replace?'确认替换':editing?'保存修改':'立即发布'}</button></div></form>`
 let file
 if($('upload')){
 const load=f=>{if(!f)return;file=f.size&&/\.(pptx?|docx?|xlsx?|pdf)$/i.test(f.name)?f:null;$('filename').textContent=file?f.name+' · '+(f.size/1048576).toFixed(2)+' MB':'请选择非空的 Office 或 PDF 文件';if(!editing)$('title').value=f.name.replace(/\.[^.]+$/,'')}
 $('upload').onchange=e=>load(e.target.files[0])
 const box=document.querySelector('.drop');box.ondragover=e=>e.preventDefault();box.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])}
 }
 $('form').onsubmit=e=>{
 e.preventDefault()
 if($('upload')&&!file){$('filename').textContent='请先选择文件';return}
 if(!$('title').value.trim()||/[<>"&]/.test($('title').value))return $('title').setCustomValidity('请输入名称，避免使用尖括号、引号或 &'),$('title').reportValidity(),$('title').oninput=()=>$('title').setCustomValidity('')
 if(mode===2&&!/^https?:\/\//i.test($('content').value))return alert('请填写 HTTP 或 HTTPS 地址')
 const dest=$('folder').value
 if(!$('type').value)return alert('请选择已启用的资料类型')
 if(!enabledType(+$('type').value)&&d?.t!==+$('type').value)return alert('请选择已启用的资料类型')
 if(!paths.includes(dest))return alert('请从下拉列表选择有效目录')
 const before=d?d.name+' · '+(d.dir||folders[d.f]):"未发布"
 const rec=d||{id:Math.max(...data.map(x=>x.id))+1,state:0,log:[]}
 Object.assign(rec,{name:$('title').value,dir:dest,f:folders.indexOf(dest.split(' / ').slice(0,2).join(' / ')),t:+$('type').value,tags:$('tags').value,body:$('content')?.value||'',owner:'李明',date:'2026-12-18'})
 if(file){rec.size=(file.size/1048576).toFixed(2)+' MB';rec.ext=file.name.split('.').pop().toUpperCase()}
 if(mode){rec.ext=mode===1?'文章':'链接';rec.size=mode===1?'在线文章':'外部链接'}
 systemPages.record('知识管理',name,rec.name,before,rec.name+' · '+dest+' '+$('memo').value)
 rec.log.unshift(name+' '+$('memo').value)
 rec.uid=rec.uid||crypto.randomUUID()
 rec.refs=rec.refs||[]
 rec.common=folders[rec.f].startsWith('通用知识')
 rec.dir=dest
 rec.custom=rec.custom||!editing||replace||!!mode;rec.updated=editing?11:null
 if(replace)rec.desc=$('memo').value||'已替换原件，当前仅展示文件信息。'
 if(!editing){rec.memo=$('memo').value;data.unshift(rec)}
 bridge.save();$('drawer').close();resetFilters();notice('已保存，可在前台查看')
 }
 if(!$('drawer').open)$('drawer').showModal()
}
function config(title){
 if(title==='Agent 接入管理')return agentAdmin.show()
 if(systemPages.routes[title])return systemPages.open(title)
 if(title==='首页运营')return operations.show()
 if(title==='分类与标签')return taxonomy.show(location.hash==='#tags')
 if(title==='行业与业务')return sectors.show()
 if(title==='回收站')return recycle.show()
 if(title==='目录管理')return directory.show()
 if(title==='批量导入')return bulkImport.show()

}
recycle.seed()
bridge.init()
operations.restore()
taxonomy.restore()
const switcher=document.createElement('select')
switcher.setAttribute('aria-label','演示视角')
switcher.innerHTML=opts(['管理员','目录管理员','文件管理员','使用者'],role)
switcher.style='margin-left:10px;padding:5px;border-radius:6px;color:#2459ba'
document.querySelector('header small').replaceWith(' · 维护范围 '+portal.scopes[role],switcher)
switcher.onchange=()=>{portal.save('v2.role',+switcher.value);if(switcher.value==='3')location.href='index.html';else location.reload()}
window.addEventListener('storage',e=>{if(['hn.v2.role','hn.v2.catalog','hn.v3.tree','hn.v3.taxonomy','hn.v3.audit'].includes(e.key))location.reload()})
if(role===3){document.body.hidden=true;location.replace('index.html')}
if(role===1||role===2){
 $('metrics').style.gridTemplateColumns='repeat(3,1fr)'
 sections.splice(1)
 sections[0]=sections[0].filter((x,i)=>!i||x[1]!=='回收站'&&(role===1||x[1]!=='目录管理'))
}
go(location.hash==='#agent'?'Agent 接入管理':Object.keys(systemPages.routes).find(k=>systemPages.routes[k]===location.hash)||(location.hash==='#operations'?'首页运营':['#tags','#types'].includes(location.hash)?'分类与标签':location.hash==='#sectors'?'行业与业务':location.hash==='#recycle'?'回收站':location.hash==='#import'?'批量导入':location.hash==='#directories'?'目录管理':'知识管理'))
