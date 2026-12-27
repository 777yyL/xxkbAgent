const sectors=(()=>{
 const icons=['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />   <path d="m9 12 2 2 4-4" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />   <path d="M22 10v6" />   <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 18v-7" />   <path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z" />   <path d="M14 18v-7" />   <path d="M18 18v-7" />   <path d="M3 22h18" />   <path d="M6 18v-7" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M8 3.1V7a4 4 0 0 0 8 0V3.1" />   <path d="m9 15-1-1" />   <path d="m15 15 1-1" />   <path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z" />   <path d="m8 19-2 3" />   <path d="m16 19 2 3" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 12h4" />   <path d="M10 8h4" />   <path d="M14 21v-3a2 2 0 0 0-4 0v3" />   <path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />   <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 12h.01" />   <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />   <path d="M22 13a18.15 18.15 0 0 1-20 0" />   <rect width="20" height="14" x="2" y="6" rx="2" /> </svg>']
 const tones=['#246bf0','#09a881','#8359e9','#ee9132','#2495c4','#5968c9']
 const theme=i=>'--tone:'+tones[i]+';--soft:'+tones[i]+'10'
 const icon=i=>`<span class="sIcon" style="${theme(i)}">${icons[i]}</span>`
 const seed=[
 ['公安','覆盖执法办案、智慧警务、社会治理及警务实战等公安业务场景。',['执法办案','智慧警务','社会治理','警务实战'],[128,100,76,82],[0,2,1]],
 ['文教卫','汇集教育、医疗和文旅场景的建设方案、设备配单与项目案例。',['普教','智慧医疗','高教','文旅'],[116,94,74,58],[1,4]],
 ['政企','面向数字政府、智慧园区及企业服务的行销资料。',['数字政府','智慧园区','企业服务'],[124,90,84],[2,3]],
 ['交通','覆盖高速公路、城市交通与轨道交通的建设和运营场景。',['智慧高速','城市交通','轨道交通'],[102,88,70],[3,4]]]
 const list=seed.map(([name,intro,labels,counts,people],i)=>({name,intro,people,i,enabled:true,children:labels.map((v,j)=>({name:v,count:counts[j],enabled:true,subs:[4,3,2,3][j],intro:''}))}))
 let selected=list[0]
 const amount=n=>n.children?n.children.reduce((s,c)=>s+c.count,0):n.count
 const badge=n=>`<span class="pill" style="${color(n.enabled?1:3)}">${n.enabled?'已启用':'已停用'}</span>`
 const arrows=(i,len,fn)=>`<div class="actions"><button title="上移" ${i?'':'disabled'} onclick="${fn}(${i},-1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m5 12 7-7 7 7" />   <path d="M12 19V5" /> </svg></button><button title="下移" ${i===len-1?'disabled':''} onclick="${fn}(${i},1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 5v14" />   <path d="m19 12-7 7-7-7" /> </svg></button></div>`
 function show(){
  $('actions').innerHTML='<button class="btn" onclick="sectors.order()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m3 16 4 4 4-4" />   <path d="M7 20V4" />   <path d="m21 8-4-4-4 4" />   <path d="M17 4v16" /> </svg> 行业排序</button><button class="primary" onclick="sectors.editor(true)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="M12 5v14" /> </svg> 新增行业</button>'
  const s=selected
  $('other').innerHTML=`<div class="sectorGrid">${list.map((n,j)=>`<button class="sectorTile ${s===n?'selected':''}" style="${theme(n.i)}" onclick="sectors.pick(${j})"><div class="sFlex">${icon(n.i)}<b>${esc(n.name)}</b>${n.enabled?'':badge(n)}</div><p><strong>${n.children.length}</strong> 个业务　·　<strong>${amount(n)}</strong> 份资料</p>${s===n?'<span class="tick"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 6 9 17l-5-5" /> </svg></span>':''}</button>`).join('')}</div>
  ${s?`<section class="panel sectorBox" style="${theme(s.i)}">
  <div class="sectorIntro"><div class="row"><div><div class="sFlex"><h2>${esc(s.name)}${s.name.endsWith('行业')?'':'行业'}</h2>${badge(s)}</div><p>${esc(s.intro||'尚未填写行业介绍')}</p></div>
  <div class="actions"><button class="btn" onclick="sectors.editor(true,0)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />   <path d="m15 5 4 4" /> </svg> 编辑行业</button><button class="btn" title="行业操作" onclick="sectors.menu(-1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="1" />   <circle cx="19" cy="12" r="1" />   <circle cx="5" cy="12" r="1" /> </svg></button></div></div></div>
  <div class="row"><div class="sFlex"><h2>业务管理</h2><small>共 ${s.children.length} 个业务</small></div><button class="btn" style="color:#2168ec" onclick="sectors.editor(false)" ${s.enabled?'':'disabled'}><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="M12 5v14" /> </svg> 新增业务</button></div>
  <div class="sRow head"><span>业务名称</span><span>知识数量</span><span>直属子目录</span><span>启用状态</span><span>排序</span><span>操作</span></div>
  ${s.children.map((c,i)=>`<div class="sRow"><div class="sFlex"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /> </svg> ${esc(c.name)}</div><div class="sCount"><i><b style="width:${100*c.count/Math.max(1,...s.children.map(b=>b.count))}%"></b></i>${c.count}</div><span>${c.subs}</span>${badge(c)}${arrows(i,s.children.length,'sectors.shift')}<div class="actions"><button class="edit" onclick="sectors.editor(false,${i})">编辑</button><button title="业务操作" onclick="sectors.menu(${i})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="1" />   <circle cx="19" cy="12" r="1" />   <circle cx="5" cy="12" r="1" /> </svg></button></div></div>`).join('')||'<p class="subnote">暂无业务，点击「新增业务」创建第一个业务。</p>'}
  <div class="sNote"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M12 16v-4" />   <path d="M12 8h.01" /> </svg> 业务排序决定行业页的展示顺序。业务下的自定义目录请在 <button class="edit" onclick="go(\'目录管理\')">目录管理 <svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M7 7h10v10" />   <path d="M7 17 17 7" /> </svg></button></div></section>
  <section class="panel sectorBox sectorPeople"><div class="row"><h2>行业人员<small>行业归属不授予管理权限</small></h2><button class="btn" onclick="sectors.people()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />   <path d="M16 3.128a4 4 0 0 1 0 7.744" />   <path d="M22 21v-2a4 4 0 0 0-3-3.87" />   <circle cx="9" cy="7" r="4" /> </svg> 管理人员归属</button></div><div class="sStaff">${s.people.map(i=>`<div class="sFlex"><span class="avatar">${owners[i][0]}</span>${owners[i]}</div>`).join('')||'<small>暂未关联人员</small>'}</div></section>`:'<div class="panel config">暂无行业，请新增行业。</div>'}`
 }
 function pick(j){selected=list[j];show()}
 function swap(a,i,k){a.splice(i+k,0,a.splice(i,1)[0])}
 function shift(i,k){swap(selected.children,i,k);show()}
 let orderDraft=[]
 function order(){
  orderDraft=[...list];drawOrder()
 }
 function sortDraft(i,k){swap(orderDraft,i,k);drawOrder()}
 function drawOrder(){
  popup('行业排序',`<p>调整知识门户中的行业展示顺序。</p>${orderDraft.map((n,i)=>`<div class="sOrder sFlex">${icon(n.i)}${esc(n.name)}${arrows(i,list.length,'sectors.sortDraft')}</div>`).join('')}<div class="actions binButtons"><button class="btn" onclick="pop.close()">取消</button><button class="primary" id="saveOrder">保存排序</button></div>`)
  $('saveOrder').onclick=()=>{list.splice(0,list.length,...orderDraft);finish('行业顺序已更新')}
 }
 function finish(msg){$('pop').close();show();notice(msg)}
 function frame(title,html,cb){
  $('drawer').innerHTML=`<form id="sectorForm"><div class="frame row"><h2>${title}</h2><button type="button" onclick="drawer.close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div><div class="inner">${html}<div id="sError"></div></div><div class="actions end"><button class="btn" type="button" onclick="drawer.close()">取消</button><button class="primary">保存</button></div></form>`
  $('sectorForm').onsubmit=e=>{e.preventDefault();if(cb()===false)return;$('drawer').close();show();notice('已保存当前页面的示例配置')}
  $('drawer').showModal()
 }
 function editor(isGroup,index=-1){
  const n=index<0?null:isGroup?selected:selected.children[index],kind=isGroup?'行业':'业务'
  let i=n?.i??0,pic=n?.pic||''
  frame((n?'编辑':'新增')+kind,`
  ${!isGroup?`<label class="field">所属行业<input value="${esc(selected.name)}" readonly></label>`:''}
  <label class="field">${kind}名称 *<input id="sName" required maxlength="20" placeholder="请输入${kind}名称" value="${esc(n?.name||'')}"></label>
  ${isGroup?`<div class="field">行业图标<div class="sChoice">${icons.map((v,j)=>`<button type="button" class="sIcon" style="${theme(j)}" aria-label="图标 ${j+1}">${v}</button>`).join('')}</div></div>`:''}
  <label class="field">${kind}介绍<textarea maxlength="120" id="sIntro" placeholder="填写适用场景和资料范围">${esc(n?.intro||'')}</textarea></label>
  ${isGroup?`<div class="field">行业封面预览<div id="sPreview" class="sPreview"></div></div><div class="sUploader"><label class="btn"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />   <circle cx="9" cy="9" r="2" />   <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /> </svg> 上传封面<input hidden type="file" id="sFile" accept="image/png,image/jpeg,image/webp"></label><button type="button" class="edit" id="sDefault">使用默认封面</button></div>`:''}
  <div class="hint">${n?'修改名称后，原有资料与人员关联保留。':'新增后默认启用，排在同级末尾。'}${isGroup?'行业信息用于首页及行业导航。':'业务下可继续创建多级自定义目录。'}</div>`,()=>{
   const name=$('sName').value.trim(),intro=$('sIntro').value.trim()
   if(!name||name.includes('/')||(isGroup?list:selected.children).some(c=>c!==n&&c.name===name)){
    $('sError').textContent='名称不能为空、包含 / 或与同级名称重复。';return false
   }
   const fields=isGroup?{name,intro,i,pic}:{name,intro}
   if(n)Object.assign(n,fields)
   else if(isGroup){selected={...fields,enabled:true,children:[],people:[]};list.push(selected)}
   else selected.children.push({...fields,count:0,subs:0,enabled:true})
  })
  if(!isGroup)return
  function preview(){
   const el=$('sPreview')
   el.style.cssText=theme(i);el.classList.toggle('hasPic',!!pic)
   el.innerHTML=pic?`<img alt="自定义封面" src="${pic}">`:`<div class="sFlex">${icon(i)}<h3>${esc($('sName').value||'行业名称')}</h3></div><p>${esc($('sIntro').value)}</p>`
   document.querySelectorAll('.sChoice button').forEach((el,j)=>el.classList.toggle('picked',i===j))
  }
  document.querySelectorAll('.sChoice button').forEach((el,j)=>el.onclick=()=>{i=j;preview()})
  $('sFile').onchange=e=>{const f=e.target.files[0];if(f){pic=URL.createObjectURL(f);preview()}}
  $('sDefault').onclick=()=>{pic='';$('sFile').value='';preview()}
  $('sName').oninput=$('sIntro').oninput=preview;preview()
 }
 function people(){
  frame('管理行业人员',`<h3>${esc(selected.name)}</h3><div class="subnote">人员可归属多个行业。更改归属不会改变浏览或管理权限。</div>${owners.map((p,i)=>`<label class="sPeopleRow"><input type="checkbox" name="member" value="${i}" ${selected.people.includes(i)?'checked':''}><span class="avatar">${p[0]}</span>${p}<small>${list.filter(n=>n!==selected&&n.people.includes(i)).map(n=>esc(n.name)).join('、')}</small></label>`).join('')}`,()=>{selected.people=new FormData($('sectorForm')).getAll('member').map(Number)})
 }
 function menu(i){
  const n=i<0?selected:selected.children[i],kind=i<0?'行业':'业务'
  popup(n.name,`<div class="menu"><button id="sToggle"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 2v10" />   <path d="M18.4 6.6a9 9 0 1 1-12.77.04" /> </svg> ${n.enabled?'停用':'启用'}${kind}</button><button class="danger" id="sRemove"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg> 删除${kind}</button></div>`)
  function confirm(remove){
   const action=remove?'删除':n.enabled?'停用':'启用'
   const impact=i<0?n.children.length+' 个业务':n.subs+' 个直属子目录'
   const blocked=remove?(amount(n)||n.children?.length||n.subs):n.enabled?(amount(n)||n.children?.some(c=>c.enabled)):i>=0&&!selected.enabled
   const reason=remove?'请先迁移关联资料，并移除下级业务或目录。':n.enabled?'请先迁移关联资料，并停用下级业务，避免资料失去访问入口。':'请先启用所属行业。'
   popup((blocked?'暂不能':'确认')+action+kind,`<p>「${esc(n.name)}」关联 ${impact}、${amount(n)} 份资料。</p>${blocked?`<div class="hint">${reason}</div>`:`<p>${action}会影响门户导航和知识全景中的展示。${remove?'删除后无法恢复。':''}</p><div class="actions binButtons"><button class="btn" onclick="pop.close()">取消</button><button class="primary" id="sConfirm">确认${action}</button></div>`}`)
   if(blocked)return
   $('sConfirm').onclick=()=>{
    if(remove){if(i<0){list.splice(list.indexOf(n),1);selected=list[0]}else selected.children.splice(i,1)}
    else n.enabled=!n.enabled
    finish('已'+action+kind)
   }
  }
  $('sToggle').onclick=()=>confirm(false);$('sRemove').onclick=()=>confirm(true)
 }
 return {list,icons,tones,amount,show,pick,shift,order,sortDraft,editor,people,menu}
})()
