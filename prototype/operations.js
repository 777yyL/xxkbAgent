const operations=(()=>{
 let featured=[100,101,102,103,105],pinned=[100,112,101,106],tab=0,folder=0
 function restore(){
  const ids=(key,defaults)=>(portal.read(key).ids||defaults).map(uid=>data.find(d=>d.uid===uid&&!d.state)?.id).filter(v=>v!=null)
  featured=ids('v2.featured',['k0','k1','k2','k3','k5'])
  pinned=ids('v2.pinned',['k0','k12','k1','k6'])
 }
 function persist(){
  for(const [key,a] of [['featured',featured],['pinned',pinned]])portal.save('v2.'+key,{ids:a.map(id=>get(id)?.uid).filter(Boolean)})
 }
 const live=()=>data.filter(d=>d.state===0)
 const withdraw=id=>{featured=featured.filter(i=>i!==id);pinned=pinned.filter(i=>i!==id);persist()}
 const activeSectors=()=>sectors.list.filter(x=>x.enabled)
 const entries=()=>tab===1?pinned.filter(id=>get(id)?.f===folder):featured
 function doc(d){
  const [icon,ink]=Object.hasOwn(formats,d.ext)?formats[d.ext]:['F','#789']
  return `<span class="doc" style="--ink:${ink}">${icon}</span>`
 }
 function show(t=0){
  tab=t
  featured=featured.filter(i=>get(i)?.state===0)
  pinned=pinned.filter(i=>get(i)?.state===0&&!get(i).body)
  persist()
  $('actions').innerHTML='<button class="btn" onclick="operations.preview()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect width="20" height="14" x="2" y="3" rx="2" />   <line x1="8" x2="16" y1="21" y2="21" />   <line x1="12" x2="12" y1="17" y2="21" /> </svg> 预览首页</button>'
  $('other').innerHTML=`<div class="opsTabs">${['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" /> </svg> 精选推荐','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 17v5" />   <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" /> </svg> 目录置顶','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect width="18" height="18" x="3" y="3" rx="2" />   <path d="M3 9h18" />   <path d="M9 21V9" /> </svg> 行业封面与介绍'].map((s,i)=>`<button class="${i===tab?'active':''}" onclick="operations.show(${i})">${s}<b>${[featured.length,pinned.length,activeSectors().length][i]}</b></button>`).join('')}</div><div id="opsBody"></div>`
  if(tab===2)return covers()
  const pin=tab===1,ids=entries()
  $('opsBody').innerHTML=`<div class="opsLayout"><section class="panel">
  <div class="opsListHead"><div><h2>${pin?'目录置顶文件':'首页精选推荐'}</h2><p>${pin?'置顶仅作用于所选目录的默认列表。':'选择已发布的知识，并按首页展示顺序排列。'}</p></div>
  <button class="primary" onclick="operations.add()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="M12 5v14" /> </svg> ${pin?'添加置顶':'添加推荐'}</button></div>
  ${pin?`<div class="opsGroup"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /> </svg> 选择目录<select id="opsFolder">${folders.map((name,i)=>`<option value="${i}" ${i===folder?'selected':''}>${name}（${pinned.filter(id=>get(id).f===i).length}）</option>`).join('')}</select></div>`:''}
  <div class="opsLine head"><span>序号</span><span>知识名称</span><span>排序</span><span>操作</span></div>
  ${ids.map((id,i)=>{
   const d=get(id)
   return `<div class="opsLine"><span class="opsNo">${String(i+1).padStart(2,'0')}</span>
    <button class="opsFile" onclick="details(${id})">${doc(d)}<span><strong title="${esc(d.name)}">${esc(d.name)}</strong><small>${folders[d.f]}　·　${types[d.t]}</small></span></button>
    <div class="opsBtns"><button title="上移" ${i?'':'disabled'} onclick="operations.move(${i},-1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m5 12 7-7 7 7" />   <path d="M12 19V5" /> </svg></button><button title="下移" ${i===ids.length-1?'disabled':''} onclick="operations.move(${i},1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 5v14" />   <path d="m19 12-7 7-7-7" /> </svg></button></div>
    <button onclick="operations.remove(${id})">${pin?'取消置顶':'移除'}</button></div>`
  }).join('')||'<div class="opsEmpty"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />   <path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" />   <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /> </svg> 暂未配置资料</div>'}
  <div class="opsHint"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M12 16v-4" />   <path d="M12 8h.01" /> </svg> ${pin?'用户主动排序或搜索时不应用置顶顺序。':'下架或删除的资料会自动撤出推荐。移除推荐不会删除知识原件。'}</div></section>
  <section class="panel"><div class="opsListHead"><h2>${pin?'目录展示预览':'首页展示预览'}</h2><span class="opsCap">实时预览</span></div>
  <div class="opsMock"><div class="opsBrowser"><i></i><i></i><i></i></div>${pin?'':'<div class="opsHero"></div>'}
  <div class="opsMockBody"><h3>${pin?folders[folder]:ids.length?'精选推荐':'最新更新'}</h3>
  ${(pin?[...ids.map(get),...live().filter(d=>d.f===folder&&!ids.includes(d.id))]:ids.length?ids.map(get):live()).map(d=>`<div class="opsMini">${doc(d)}${pin&&ids.includes(d.id)?'<span style="color:#2168ec"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 17v5" />   <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" /> </svg></span>':''}<span>${esc(d.name)}</span></div>`).join('')||'<p class="opsEmpty">目录内暂无已发布资料</p>'}</div></div>
  ${pin?'<p class="opsSecondary">蓝色图钉表示置顶文件。其他资料按默认顺序展示。</p>':'<button class="opsFull" onclick="operations.preview()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m15 15 6 6" />   <path d="m15 9 6-6" />   <path d="M21 16v5h-5" />   <path d="M21 8V3h-5" />   <path d="M3 16v5h5" />   <path d="m3 21 6-6" />   <path d="M3 8V3h5" />   <path d="M9 9 3 3" /> </svg> 查看完整首页</button>'}</section></div>`
  if(pin)$('opsFolder').onchange=e=>{folder=+e.target.value;show(1)}
 }
 function move(i,k){
  const target=tab?pinned:featured,ids=entries()
  const a=target.indexOf(ids[i]),b=target.indexOf(ids[i+k])
  ;[target[a],target[b]]=[target[b],target[a]]
  show(tab)
 }
 function remove(id){
  const name=tab?'取消置顶':'移除推荐'
  popup(name,`<p>确认将「${esc(get(id).name)}」${name}？知识原件及发布状态保持不变。</p><div class="taxButtons"><button class="btn" onclick="pop.close()">取消</button><button id="opsConfirm" class="primary">确认${name}</button></div>`)
  $('opsConfirm').onclick=()=>{const a=tab?pinned:featured;a.splice(a.indexOf(id),1);$('pop').close();show(tab)}
 }
 function add(){
  const target=tab?pinned:featured,chosen=new Set()
  const pool=live().filter(d=>!target.includes(d.id)&&(!tab||d.f===folder&&!d.body))
  $('drawer').innerHTML=`<form><div class="frame row"><h2>${tab?'添加置顶文件':'添加精选推荐'}</h2><button type="button" onclick="drawer.close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div>
   <div class="inner"><div class="opsFilter"><label class="search"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input id="opSearch" placeholder="搜索知识名称或标签"></label>${tab?'':'<select id="opGroup"><option value="-1">全部行业</option>'+opts(groups)+'</select>'}</div>
   <p class="subnote">${tab?folders[folder]+' · 仅展示未置顶的已发布文件':'仅展示已发布且尚未加入精选推荐的知识。'}</p><div id="opResults"></div></div>
   <div class="opsBottom"><small id="opCount">已选 0 份</small><button type="button" class="btn" onclick="drawer.close()">取消</button><button class="primary" disabled id="opSubmit">确认添加</button></div></form>`
  function render(){
   const q=$('opSearch').value.trim().toLowerCase(),group=groups[$('opGroup')?.value]
   $('opResults').innerHTML=pool.filter(d=>(d.name+d.tags).toLowerCase().includes(q)&&(!group||folders[d.f].startsWith(group))).map(d=>`<label class="opsChoice"><input type="checkbox" value="${d.id}" ${chosen.has(d.id)?'checked':''}>${doc(d)}<span><strong>${esc(d.name)}</strong><small>${folders[d.f]}　·　${types[d.t]}</small></span></label>`).join('')||'<div class="opsEmpty">暂无可添加的资料</div>'
  }
  $('opSearch').oninput=render
  if(!tab)$('opGroup').onchange=render
  $('opResults').onchange=e=>{const el=e.target;el.checked?chosen.add(+el.value):chosen.delete(+el.value);$('opCount').textContent='已选 '+chosen.size+' 份';$('opSubmit').disabled=!chosen.size}
  $('drawer').querySelector('form').onsubmit=e=>{e.preventDefault();target.push(...chosen);$('drawer').close();show(tab)}
  render();$('drawer').showModal()
 }
 function art(s){
  return `<div class="opsArt" style="--tone:${sectors.tones[s.i]};--tint:${sectors.tones[s.i]}14">${s.pic?`<img alt="自定义封面" src="${s.pic}">`:`<div><h3>${esc(s.name)}</h3><small>${sectors.amount(s)} 份资料 · ${s.children.filter(x=>x.enabled).length} 个业务</small></div>${sectors.icons[s.i]}`}</div>`
 }
 function covers(){
  $('opsBody').innerHTML=`<section class="panel opsCovers"><div class="opsListHead"><div><h2>首页行业导航</h2><p>封面和介绍与「行业与业务」共用一份配置，仅展示已启用行业。</p></div><button class="btn" onclick="go('行业与业务')">管理行业 <svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M7 7h10v10" />   <path d="M7 17 17 7" /> </svg></button></div>
  <div class="opsCardGrid">${activeSectors().map((s,i)=>`<div class="opsCover">${art(s)}<p>${esc(s.intro||'尚未填写行业介绍')}</p><div class="row"><small>${esc(s.name)} · ${s.pic?'自定义封面':'默认封面'}</small><button onclick="operations.editCover(${i})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />   <path d="m15 5 4 4" /> </svg> 编辑封面与介绍</button></div></div>`).join('')||'暂无已启用行业'}</div></section>`
 }
 function editCover(i){
  const s=activeSectors()[i],draft={...s}
  $('drawer').innerHTML=`<form><div class="frame row"><h2>编辑封面与介绍</h2><button type="button" onclick="drawer.close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div>
  <div class="inner"><h3>${esc(s.name)}</h3><div id="opPic" class="opsPic">${art(s)}</div>
  <div class="sUploader"><label class="btn"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />   <circle cx="9" cy="9" r="2" />   <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /> </svg> 选择图片<input hidden type="file" id="opFile" accept="image/png,image/jpeg,image/webp"></label><button type="button" class="edit" id="opDefault">使用默认封面</button></div>
  <label class="field">行业介绍<textarea id="opIntro" maxlength="120">${esc(s.intro)}</textarea></label>
  <div class="hint">图片仅在本次页面演示中使用。保存后可点击「预览首页」查看效果。</div></div>
  <div class="opsBottom"><button class="btn" type="button" onclick="drawer.close()">取消</button><button class="primary">保存</button></div></form>`
  $('opFile').onchange=e=>{const f=e.target.files[0];if(f){draft.pic=URL.createObjectURL(f);$('opPic').innerHTML=art(draft)}}
  $('opDefault').onclick=()=>{draft.pic='';$('opFile').value='';$('opPic').innerHTML=art(draft)}
  $('drawer').querySelector('form').onsubmit=e=>{e.preventDefault();s.pic=draft.pic;s.intro=$('opIntro').value.trim();$('drawer').close();covers()}
  $('drawer').showModal()
 }
 function preview(){
  const modal=document.createElement('dialog')
  modal.className='opsPreview'
  modal.innerHTML='<div class="row"><h2>首页预览</h2><small>仅预览当前配置，未发布至门户</small><button onclick="this.closest(\'dialog\').close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div><iframe title="门户预览" sandbox="allow-scripts"></iframe>'
  const frame=modal.querySelector('iframe')
  modal.onclose=()=>modal.remove()
  document.body.append(modal)
  frame.onload=async()=>{
   const sectorsData=await Promise.all(activeSectors().map(async s=>{
    let image=''
    if(s.pic){
     const blob=await fetch(s.pic).then(r=>r.blob())
     image=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob)})
    }
    return {image,name:s.name,intro:s.intro,count:sectors.amount(s),biz:s.children.filter(x=>x.enabled).map(x=>x.name),icon:s.i}
   }))
   frame.contentWindow?.postMessage({featured:featured.map(id=>{const {name,ext,date}=get(id);return {name,ext,date}}),sectorsData},'*')
  }
  frame.src='index.html?preview=1'
  modal.showModal()
 }
 return {restore,show,move,remove,withdraw,add,preview,editCover}
})()
