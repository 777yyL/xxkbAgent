const taxonomy=(()=>{
 const icons=['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M2 3h20" />   <path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3" />   <path d="m7 21 5-5 5 5" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />   <line x1="3" x2="21" y1="9" y2="9" />   <line x1="3" x2="21" y1="15" y2="15" />   <line x1="9" x2="9" y1="9" y2="21" />   <line x1="15" x2="15" y1="9" y2="21" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 12h.01" />   <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />   <path d="M22 13a18.15 18.15 0 0 1-20 0" />   <rect width="20" height="14" x="2" y="6" rx="2" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 18v-7" />   <path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z" />   <path d="M14 18v-7" />   <path d="M18 18v-7" />   <path d="M3 22h18" />   <path d="M6 18v-7" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />   <path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" />   <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" />   <circle cx="12" cy="8" r="6" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 5v16" />   <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /> </svg>']
 const tones=['#246bee','#099976','#835ae2','#d98027','#238abe','#dc6275','#607899','#5b66be']
 const theme=i=>'--tone:'+tones[i]+';--soft:'+tones[i]+'10'
 const dims=['业务场景','客户层级','资料属性','适用区域','自定义']
 const labels=[
 ['执法办案',0,128],['县级',1,96],['重点推荐',2,86],['标准版',2,74],['普教',0,68],['地市实践',2,56],['郑州',3,49],['区县级',1,38],['省级',1,36],['智慧警务',0,35],['洛阳',3,29],['客户交流',4,24],['市级',1,20],['标杆案例',2,18],['售前培训',4,8],['待整理',4,0]
 ].map(([name,i,count],j)=>({name,i,enabled:j!==15,owner:['李明','王雪','张伟','赵晨','陈静'][j%5],ids:new Set(Array.from({length:count},(_,n)=>j===7?n+68:n+j*11))}))
 const kinds=['解决方案','软硬件配单','项目案例','政策与机会点','文件模板','资质材料','经验总结'].map((name,i)=>({name,i,desc:['行业方案、技术架构及产品介绍','设备配置、软件授权及配套清单','项目落地案例与建设成效','政策解读、市场机会及相关指导','汇报、投标等常用文档模板','企业资质、证书及证明文件','项目复盘、风险提示与避坑指南'][i],count:[459,328,287,106,38,26,20][i],enabled:true}))
 let tags=false,dim=-1,page=1,selected=[],visible=[]
 const retired=new Set()
 function restore(){
  const [saved]=portal.read('v3.taxonomy')
  if(!saved)return
  for(const name of saved.retired||[])retired.add(name)
  kinds.splice(0,kinds.length,...saved.kinds)
  labels.splice(0,labels.length,...saved.labels.map(x=>({...x,ids:new Set(x.ids)})))
  for(const x of kinds)if(!types.includes(x.name))types.push(x.name)
 }
 function save(){
  portal.save('v3.taxonomy',[{kinds,retired:[...retired],labels:labels.map(x=>({...x,ids:[...x.ids]}))}])
 }
 const items=()=>tags?labels:kinds
 const word=()=>tags?'标签':'资料类型'
 const count=x=>tags?x.ids.size:x.count
 const chip=x=>`<span class="taxLabel" style="${theme(x.i)}"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />   <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" /> </svg> ${esc(x.name)}</span>`
 const icon=i=>`<span class="taxIcon" style="${theme(i)}">${icons[i]}</span>`
 function show(isTags=false){
  tags=isTags;dim=-1;selected=[];page=1
  history.replaceState(null,'',tags?'#tags':'#types')
  $('actions').innerHTML=`<button class="primary" onclick="taxonomy.edit()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="M12 5v14" /> </svg> 新增${word()}</button>`
  $('other').innerHTML=`<div class="panel taxPanel"><div class="taxTabs">
  <button class="${tags?'':'selected'}" onclick="taxonomy.show(false)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect width="7" height="7" x="3" y="3" rx="1" />   <rect width="7" height="7" x="14" y="3" rx="1" />   <rect width="7" height="7" x="14" y="14" rx="1" />   <rect width="7" height="7" x="3" y="14" rx="1" /> </svg> 资料类型 <b>${kinds.length}</b></button>
  <button class="${tags?'selected':''}" onclick="taxonomy.show(true)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z" />   <path d="M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193" />   <circle cx="10.5" cy="6.5" r=".5" fill="currentColor" /> </svg> 标签库 <b>${labels.length}</b></button>
  <small>${tags?'一份知识可关联多个标签':'每份行业知识选择一个主要资料类型'}</small></div>
  <div class="${tags?'taxSplit':''}">${tags?'<div class="taxGroups" id="taxGroups"></div>':''}
  <div class="${tags?'taxMain':''}">
  <div class="taxTools"><label class="search"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input id="taxQuery" placeholder="搜索${word()}名称" oninput="taxonomy.render()"></label>
  <select id="taxStatus" aria-label="启用状态" onchange="taxonomy.render()"><option>全部状态</option><option>已启用</option><option>已停用</option></select>
  <button class="text" onclick="taxonomy.show(${tags})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" /> </svg> 重置</button>
  ${tags?'<button class="btn" id="mergeTags" onclick="taxonomy.merge()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m8 6 4-4 4 4" />   <path d="M12 2v10.3a4 4 0 0 1-1.172 2.872L4 22" />   <path d="m20 22-5-5" /> </svg> 合并标签</button>':'<small class="muted">上下调整顺序可改变前台分类排列</small>'}</div>
  <div id="taxRows"></div></div></div>
  <div class="taxHint"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M12 16v-4" />   <path d="M12 8h.01" /> </svg> ${tags?'勾选两个或多个同义标签后可以合并，已关联的知识将自动去重。':'资料类型用于知识录入、门户筛选和知识覆盖矩阵。停用后保留已有资料的分类，不再用于新增选择。'}</div></div>`
  render()
 }
 function choose(i){dim=i;render()}
 function render(n=1){
  const q=$('taxQuery').value.trim().toLowerCase(),s=$('taxStatus').selectedIndex
  if(tags)$('taxGroups').innerHTML='<h3>标签分组</h3>'+['全部标签',...dims].map((d,j)=>`<button style="${theme(j-1)}" class="taxTeam ${dim===j-1?'selected':''}" onclick="taxonomy.choose(${j-1})">${j?'<i></i>':'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />   <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />   <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" /> </svg>'}${d}<b>${j?labels.filter(x=>x.i===j-1).length:labels.length}</b></button>`).join('')
  const result=items().filter(x=>(dim===-1||x.i===dim)&&x.name.toLowerCase().includes(q)&&(!s||x.enabled===(s===1)))
  const pages=Math.max(1,Math.ceil(result.length/8))
  page=Math.min(n,pages);visible=result.slice((page-1)*8,page*8)
  const heads=tags?['标签名称','标签分组','关联知识','创建人','状态','操作']:['资料类型','类型说明','关联知识','状态','排序','操作']
  const max=Math.max(1,...items().map(count))
  $('taxRows').innerHTML=`<div class="taxGrid head">${tags?'<input id="taxAll" type="checkbox" aria-label="全选本页" onchange="taxonomy.all(this.checked)">':''}${heads.map(t=>'<span>'+t+'</span>').join('')}</div>`+visible.map(x=>{
   const i=items().indexOf(x)
   return `<div class="taxGrid" style="${theme(x.i)}">
   ${tags?`<input type="checkbox" aria-label="选择标签" ${selected.includes(x)?'checked':''} onchange="taxonomy.toggle(${i},this.checked)"><span>${chip(x)}</span><span>${dims[x.i]}</span>`:`<div class="taxName">${icon(x.i)}${esc(x.name)}</div><span class="desc">${esc(x.desc||'—')}</span>`}
   <div class="taxCount"><i><b style="width:${100*count(x)/max}%"></b></i>${count(x)}</div>
   ${tags?'<span>'+x.owner+'</span>':''}
   <span class="pill" style="${color(x.enabled?1:3)}">${x.enabled?'已启用':'已停用'}</span>
   ${tags?'':`<div class="actions"><button title="上移" ${i&&!q&&!s?'':'disabled'} onclick="taxonomy.move(${i},-1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m5 12 7-7 7 7" />   <path d="M12 19V5" /> </svg></button><button title="下移" ${i<kinds.length-1&&!q&&!s?'':'disabled'} onclick="taxonomy.move(${i},1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 5v14" />   <path d="m19 12-7 7-7-7" /> </svg></button></div>`}
   <div class="actions"><button class="edit" onclick="taxonomy.edit(${i})">编辑</button><button title="更多操作" onclick="taxonomy.menu(${i})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="1" />   <circle cx="19" cy="12" r="1" />   <circle cx="5" cy="12" r="1" /> </svg></button></div></div>`
  }).join('')+(result.length?'':'<div class="taxEmpty">没有符合条件的记录</div>')+
  (pages>1?`<div class="taxPages"><small>共 ${result.length} 条记录</small><div class="pages">${Array.from({length:pages},(_,i)=>`<button class="${page===i+1?'chosen':''}" onclick="taxonomy.render(${i+1})">${i+1}</button>`).join('')}</div></div>`:'')
  if(tags){
   $('taxAll').checked=visible.length>0&&visible.every(x=>selected.includes(x))
   $('taxAll').indeterminate=!$('taxAll').checked&&visible.some(x=>selected.includes(x))
   $('taxAll').disabled=!visible.length
   $('mergeTags').disabled=selected.length<2
   if(selected.length)$('mergeTags').append(' ('+selected.length+')')
  }
 }
 function toggle(i,on){selected=on?[...selected,labels[i]]:selected.filter(x=>x!==labels[i]);render(page)}
 function all(on){selected=selected.filter(x=>!visible.includes(x));if(on)selected.push(...visible);render(page)}
 function move(i,k){systemPages.record("分类与标签","排序",kinds[i].name,String(i+1),String(i+k+1));kinds.splice(i+k,0,kinds.splice(i,1)[0]);save();render(Math.floor((i+k)/8)+1)}
 function buttons(text){return `<div class="taxButtons"><button class="btn" onclick="pop.close()">取消</button><button id="taxSave" class="primary">${text}</button></div>`}
 function finish(msg){save();$('pop').close();show(tags);notice(msg)}
 function edit(idx=-1){
  const x=items()[idx]
  let i=x?.i??Math.max(dim,0)
  popup((x?'编辑':'新增')+word(),`<p>${tags?'同名标签可直接复用，建议使用简短的业务词。':'资料类型与文件格式、存放目录独立。'}</p>
  <label class="field">${word()}名称 *<input id="taxName" maxlength="24" placeholder="请输入名称" value="${esc(x?.name||'')}"></label>
  ${tags?`<label class="field">所属分组<select id="taxDim">${opts(dims,i)}</select></label>`:`<label class="field">类型说明<textarea id="taxDesc" maxlength="80" placeholder="说明适用范围">${esc(x?.desc||'')}</textarea></label>类型图标<div class="taxChoices">${icons.map((v,j)=>`<button class="taxIcon" aria-label="选择图标 ${j+1}" style="${theme(j)}">${v}</button>`).join('')}</div>`}
  <div id="taxError"></div>${buttons('保存')}`)
  const select=j=>{i=j;document.querySelectorAll('.taxChoices button').forEach((el,k)=>el.classList.toggle('selected',k===j))}
  document.querySelectorAll('.taxChoices button').forEach((el,k)=>el.onclick=()=>select(k));select(i)
  $('taxSave').onclick=()=>{
   const name=$('taxName').value.trim()
   if(!name||items().some(r=>r!==x&&r.name.toLowerCase()===name.toLowerCase())){$('taxError').textContent=name?'名称已存在，请复用原有记录。':'请填写名称。';return}
   const fields=tags?{name,i:+$('taxDim').value}:{name,i,desc:$('taxDesc').value.trim()}
   if(!tags&&/[<>&"']/.test(name))return $('taxError').textContent='类型名称请使用文字或数字'
   systemPages.record('分类与标签',x?'编辑':'新增',name,x?.name||'无',name)
   if(!tags&&x&&name!==x.name){
    const t=types.indexOf(x.name)
    if(t>=0){types[t]=name;bridge.save()}
   }
   if(!tags){retired.delete(name);if(!types.includes(name))types.push(name)}
   if(x)Object.assign(x,fields)
   else items().push({...fields,enabled:true,...(tags?{ids:new Set(),owner:'李明'}:{count:0})})
   finish('已保存示例'+word())
   if(!x)render(Math.ceil(items().length/8))
  }
 }
 function menu(i){
  const x=items()[i],action=x.enabled?'停用':'启用'
  popup(x.name,`<div class="menu"><button id="taxSwitch"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 2v10" />   <path d="M18.4 6.6a9 9 0 1 1-12.77.04" /> </svg> ${action}${word()}</button><button id="taxRemove" class="danger"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg> 删除${word()}</button></div>`)
  $('taxSwitch').onclick=()=>{
   popup(action+word(),`<p>「${esc(x.name)}」关联 ${count(x)} 份知识。${x.enabled?'停用后原有知识保留此信息，新增知识时不可再选择。':'启用后可在录入知识时使用。'}</p>${buttons('确认'+action)}`)
   $('taxSave').onclick=()=>{systemPages.record('分类与标签',action+word(),x.name,x.enabled?'启用':'停用',action);x.enabled=!x.enabled;finish('已'+action)}
  }
  $('taxRemove').onclick=()=>{
   if(count(x)||!tags&&data.some(d=>types[d.t]===x.name))return popup('暂不能删除',`<p>「${esc(x.name)}」仍关联 ${count(x)} 份知识，请先迁移或解除关联。</p>`)
   popup('删除'+word(),`<p>确认删除「${esc(x.name)}」？</p>${buttons('确认删除')}`)
   $('taxSave').onclick=()=>{systemPages.record('分类与标签','删除'+word(),x.name,x.name,'已删除');if(!tags)retired.add(x.name);items().splice(i,1);finish('已删除')}
  }
 }
 function merge(){
  const target=selected.filter(x=>x.enabled)
  if(!target.length)return popup('无法合并','<p>请至少选择一个已启用的标签作为保留项。</p>')
  const ids=new Set(selected.flatMap(x=>[...x.ids])),total=selected.reduce((s,x)=>s+x.ids.size,0)
  popup('合并标签',`<p>已选择 ${selected.length} 个标签</p><div class="taxChips">${selected.map(chip).join('')}</div>
  <label class="field">保留标签<select id="taxTarget">${opts(target.map(x=>x.name))}</select></label>
  <div class="taxSummary"><span>合并后关联知识</span><strong>${ids.size} 份</strong></div>
  <div class="hint">将去除 ${total-ids.size} 条重复关联。其他所选标签将移除，知识原件不变。此操作无法撤销。</div>${buttons('确认合并')}`)
  $('taxSave').onclick=()=>{
   const keep=target[+$('taxTarget').value];keep.ids=ids
   selected.filter(x=>x!==keep).forEach(x=>labels.splice(labels.indexOf(x),1))
   systemPages.record('分类与标签','合并标签',keep.name,selected.map(x=>x.name).join('、'),keep.name)
   finish('已合并至「'+keep.name+'」')
  }
 }
 return {restore,retired,kinds,show,render,choose,toggle,all,move,edit,menu,merge}
})()
