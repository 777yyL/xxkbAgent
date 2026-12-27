const directory=(()=>{
 const tree=new Map(),expanded=new Set(),roles=['目录管理员','文件管理员']
 let next=0,active,root,common
 function add(parent,name,qty=0,fixed=false){
  const node={id:++next,parent,name,qty,fixed,children:[],admins:[[],[]]}
  tree.set(node.id,node)
  if(parent)parent.children.push(node)
  return node
 }
 const chain=n=>n?[...chain(n.parent),n]:[]
 const path=n=>chain(n).map(x=>x.name).join(' / ')
 const total=n=>n.qty+n.children.reduce((s,c)=>s+total(c),0)
 const descendants=n=>n.children.reduce((s,c)=>s+1+descendants(c),0)
 const staff=(n,k)=>chain(n).flatMap(x=>x.admins[k].map(person=>({person,source:x}))).reverse().filter((r,i,a)=>a.findIndex(v=>r.person===v.person)===i)
 const relative=n=>path(n).replace(/^行业知识 \/ /,'')
 const allowed=n=>!role||role===1&&inScope(relative(n))
 function save(){
  if(!root)init()
  const encode=({parent,children,...rest})=>({...rest,children:children.map(encode)})
  portal.save('v3.tree',[encode(root),encode(common)])
 }
 function linked(prefix){
  return data.filter(d=>d.dir===prefix||d.dir?.startsWith(prefix+' / '))
 }
 function relocate(n,change,action){
  const before=relative(n),docs=linked(before)
  change()
  const after=relative(n),key=after.split(' / ').slice(0,2).join(' / ')
  if(docs.length){
   if(!folders.includes(key))folders.push(key)
   for(const d of docs){
    d.dir=after+d.dir.slice(before.length)
    d.f=folders.indexOf(key)
    d.common=key.startsWith('通用知识')
   }
   bridge.save()
  }
  save()
  systemPages.record('目录管理',action,n.name,before,after)
 }
 function init(){
  const saved=portal.read('v3.tree')
  if(saved.length){
   function load(n,parent){
    n.parent=parent;tree.set(n.id,n);next=Math.max(next,n.id)
    n.children.forEach(c=>load(c,n))
    return n
   }
   root=load(saved[0],null);common=load(saved[1],null)
   active=root.children[0].children[0]
   expanded.add(common.id)
   return
  }
  root=add(null,'行业知识',0,true);expanded.add(root.id)
  const branches=[['公安','执法办案','智慧警务','社会治理','警务实战'],['文教卫','普教','智慧医疗','高教','文旅'],['政企','数字政府','智慧园区','企业服务'],['交通','智慧高速','城市交通','轨道交通']]
  const values=[[0,100,76,82],[116,94,74,58],[124,90,84],[102,88,70]]
  branches.forEach(([name,...list],i)=>{
   const p=add(root,name,0,true);p.admins[0]=[owners[i]]
   list.forEach((v,j)=>{
    const node=add(p,v,values[i][j],true)
    if(i||j)return
    active=node;expanded.add(p.id);expanded.add(node.id)
    node.admins[0]=[owners[2]];node.admins[1]=[owners[1]]
    const a=add(node,'标准方案',22);add(a,'省级方案',12);add(a,'区县方案',18)
    add(node,'配置清单',32)
    const c=add(node,'地市案例',9);add(c,'郑州',12);add(c,'洛阳',7)
    add(node,'政策文件',16)
   })
  })
  common=add(null,'通用知识',0,true);expanded.add(common.id);common.admins[1]=[owners[4]]
  ;['模板库','招投标资料','资质','避坑指南'].forEach((v,i)=>add(common,v,[32,28,26,20][i]))
 }
 function show(){
  if(!root)init()
  $('actions').innerHTML='<button class="primary" id="createDir" onclick="directory.edit()"> <svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 10v6" />   <path d="M9 13h6" />   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /> </svg> 新建子目录</button>'
  $('other').innerHTML=`<div class="dirLayout"><section class="panel dirTree"><div class="row"><h2>目录树</h2><button class="text" title="折叠全部" onclick="directory.collapse()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 12H8" />   <path d="M12 22v-6" />   <path d="M12 8V2" />   <path d="m15 19-3-3-3 3" />   <path d="m15 5-3 3-3-3" />   <path d="M16 12h-2" />   <path d="M22 12h-2" />   <path d="M4 12H2" /> </svg></button></div>
  <label class="search"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input id="dirQuery" placeholder="搜索目录名称" oninput="directory.renderTree()"></label><div id="nodes"></div></section><div id="dirDetail"></div></div>`
  select(active.id)
 }
 function renderTree(){
  const q=$('dirQuery').value.trim()
  const matches=n=>n.name.includes(q)||n.children.some(matches)
  function branch(n,level){
   if(q&&!matches(n))return ''
   const open=expanded.has(n.id)||q
   return `<div class="dnode ${n===active?'chosen':''} ${level?'':'root'}" style="padding-left:${level*15}px">
   ${n.children.length?`<button aria-label="展开或折叠" class="fold" onclick="directory.toggle(${n.id})">${open?'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m6 9 6 6 6-6" /> </svg>':'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m9 18 6-6-6-6" /> </svg>'}</button>`:'<span class="fold"></span>'}
   <button class="pick" onclick="directory.select(${n.id})">${level?(n===active?'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" /> </svg>':'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /> </svg>'):(n===root?'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />   <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />   <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" /> </svg>':'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m16 6 4 14" />   <path d="M12 6v14" />   <path d="M8 8v12" />   <path d="M4 4v16" /> </svg>')}<span>${esc(n.name)}</span><small>${total(n).toLocaleString()}</small></button></div>`+(open?n.children.map(c=>branch(c,level+1)).join(''):'')
  }
  $('nodes').innerHTML=(role?branch(root.children[0],0):branch(root,0)+branch(common,0))||'<div class="empty">未找到目录</div>'
 }
 function toggle(id){expanded.has(id)?expanded.delete(id):expanded.add(id);renderTree()}
 function collapse(){expanded.clear();$('dirQuery').value='';renderTree()}
 const canAdd=n=>allowed(n)&&(n===common||!n.fixed||n.parent?.parent===root)
 function select(id){
  if(!allowed(tree.get(id)))return
  active=tree.get(id)
  chain(active).forEach(n=>expanded.add(n.id))
  $('dirQuery').value=''
  renderTree()
  const n=active
  $('createDir').disabled=!canAdd(n)
  $('createDir').title=canAdd(n)?'在当前目录下创建':'行业和业务请在「行业与业务」中维护'
  $('dirDetail').innerHTML=`<section class="panel dirInfo">
  <div class="trail">${chain(n).filter(allowed).map(c=>`<button onclick="directory.select(${c.id})">${esc(c.name)}</button>`).join('<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m9 18 6-6-6-6" /> </svg>')}</div>
  <div class="summary"><svg class="icon" viewBox="0 0 60 52"><path fill="#3576eb" d="M1 8Q1 3 6 3H22L29 10H52Q57 10 57 15V43H1Z"/><rect x="6" y="13" width="46" height="27" rx="3" fill="#d2e7ff"/><path fill="#519bf9" d="M4 20H56Q60 20 59 25L56 45Q56 49 51 49H7Q2 49 2 45L0 25Q0 20 4 20"/></svg>
  <div><h2>${esc(n.name)}</h2><small>${n.children.length} 个直属子目录　·　${total(n)} 条知识（含下级）</small></div>
  <div class="actions">${n.fixed?'':`<button class="btn" onclick="directory.menu(${id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="1" />   <circle cx="19" cy="12" r="1" />   <circle cx="5" cy="12" r="1" /> </svg> 更多</button>`}<button class="btn" ${role?'hidden disabled':''} onclick="directory.permissions()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m14.305 19.53.923-.382" />   <path d="m15.228 16.852-.923-.383" />   <path d="m16.852 15.228-.383-.923" />   <path d="m16.852 20.772-.383.924" />   <path d="m19.148 15.228.383-.923" />   <path d="m19.53 21.696-.382-.924" />   <path d="M2 21a8 8 0 0 1 10.434-7.62" />   <path d="m20.772 16.852.924-.383" />   <path d="m20.772 19.148.924.383" />   <circle cx="10" cy="8" r="5" />   <circle cx="18" cy="18" r="3" /> </svg> 管理权限</button></div></div>
  <div class="row dHead"><h2>子目录 <small>${n.children.length}</small></h2><small>通过上下箭头调整顺序</small></div>
  <div class="dirRow top"><span>目录名称</span><span>子目录</span><span>知识数量</span><span>排序</span><span>操作</span></div>
  ${n.children.map((c,i)=>`<div class="dirRow"><button class="folderName" onclick="directory.select(${c.id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /> </svg> <span>${esc(c.name)}</span></button><span>${c.children.length}</span><span>${total(c)}</span><div class="actions order"><button title="上移" ${i?'':'disabled'} onclick="directory.order(${i},-1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m5 12 7-7 7 7" />   <path d="M12 19V5" /> </svg></button><button title="下移" ${i===n.children.length-1?'disabled':''} onclick="directory.order(${i},1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 5v14" />   <path d="m19 12-7 7-7-7" /> </svg></button></div><div class="actions">${c.fixed?`<button onclick="directory.select(${c.id})">查看</button>`:`<button onclick="directory.edit(${c.id})">重命名</button><button onclick="directory.move(${c.id})">移动</button><button class="more" title="更多操作" onclick="directory.menu(${c.id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="1" />   <circle cx="19" cy="12" r="1" />   <circle cx="5" cy="12" r="1" /> </svg></button>`}</div></div>`).join('')||'<div class="empty">暂无子目录</div>'}</section>
  <section class="panel rights"><div class="row"><h2>目录权限</h2><small>当前目录及下级目录生效</small></div><div class="roles">${roles.map((r,k)=>`<div class="role">${r}${staff(n,k).map(({person,source})=>`<div class="staff"><span class="avatar">${person[0]}</span><b>${person}</b><span class="origin ${source===n?'direct':''}">${source===n?'直接授权':'继承自 '+esc(source.name)}</span></div>`).join('')||'<p>暂无授权</p>'}</div>`).join('')}</div>
  <div class="hint"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M12 16v-4" />   <path d="M12 8h.01" /> </svg> 省内使用者可查看已发布知识，管理权限仅用于目录和文件维护。</div></section>`
 }
 function order(i,step){
  if(!allowed(active))return
  const a=active.children
  a.splice(i+step,0,a.splice(i,1)[0]);save()
  systemPages.record('目录管理','排序',path(a[i+step]),String(i+1),String(i+step+1));select(active.id)
 }
 function edit(id){
  const n=tree.get(id),parent=n?n.parent:active
  if(!canAdd(parent)||n?.fixed)return
  popup(n?'重命名目录':'新建子目录',`<form id="dirForm"><p>上级目录　${esc(path(parent))}</p><label class="field">目录名称<input id="dirName" maxlength="40" required placeholder="请输入目录名称" value="${esc(n?.name||'')}"></label><div id="dirError"></div><div class="actions"><button type="button" class="btn" onclick="pop.close()">取消</button><button class="primary">确认保存</button></div></form>`)
  $('dirName').focus()
  $('dirForm').onsubmit=e=>{
   e.preventDefault()
   const v=$('dirName').value.trim()
   if(!v||v.includes('/'))return $('dirError').textContent='请输入有效名称，不能包含 /'
   if(parent.children.some(c=>c!==n&&c.name===v))return $('dirError').textContent='同级目录名称已存在'
   if(n)relocate(n,()=>{n.name=v},'重命名')
   else{
    add(parent,v);save()
    systemPages.record('目录管理','创建目录',v,'无',path(parent)+' / '+v)
   }
   $('pop').close();select(active.id);notice('目录已保存')
  }
 }
 function menu(id){
  const n=tree.get(id)
  popup(n.name,`<div class="menu"><button onclick="directory.edit(${id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />   <path d="m15 5 4 4" /> </svg> 重命名</button><button onclick="directory.move(${id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M2 13h8" />   <path d="M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1" />   <path d="m7 16 3-3-3-3" /> </svg> 移动目录</button><button class="danger" onclick="directory.remove(${id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg> 删除目录</button></div>`)
 }
 function remove(id){
  const n=tree.get(id)
  if(!allowed(n)||n.fixed)return
  if(linked(relative(n)).length||total(n)||n.children.length)return popup('无法删除非空目录','<p>请先移走子目录、知识原件及引用，再删除此目录。</p>')
  popup('删除空目录',`<p>确认删除「${esc(n.name)}」及其直接授权？</p><button id="doRemove" class="primary">确认删除</button>`)
  $('doRemove').onclick=()=>{n.parent.children.splice(n.parent.children.indexOf(n),1);tree.delete(id);save();systemPages.record('目录管理','删除目录',n.name,path(n),'已删除');$('pop').close();select(n.parent.id)}
 }
 function move(id){
  const n=tree.get(id)
  if(!allowed(n)||n.fixed)return
  const targets=[...tree.values()].filter(t=>canAdd(t)&&t!==n.parent&&!chain(t).includes(n)&&!t.children.some(x=>x.name===n.name))
  popup('移动目录',`<p>当前位置　${esc(path(n))}</p><label class="field">目标目录<select id="targetDir">${targets.map(t=>`<option value="${t.id}">${esc(path(t))}</option>`).join('')}</select></label><div class="hint" id="impact"></div><p>下级目录将随之移动。直接授权保持不变，继承权限按目标位置重新计算。</p><div class="actions"><button class="btn" onclick="pop.close()">取消</button><button class="primary" id="doMove">确认移动</button></div>`)
  const target=()=>tree.get(+$('targetDir').value)
  $('targetDir').onchange=()=>{
   const dest=target()
   $('doMove').disabled=!dest
   $('impact').innerHTML=dest?`影响 ${descendants(n)} 个下级目录、${total(n)} 条知识<br>`+roles.map((r,k)=>{
    const people=p=>staff(p,k).map(a=>a.person).join('、')||'无'
    return r+'：'+people(n)+' → '+people({...n,parent:dest})
   }).join('<br>'):'暂无可用目标目录'
  }
  $('targetDir').onchange()
  $('doMove').onclick=()=>{
   if(!targets.includes(target()))return
   relocate(n,()=>{
    n.parent.children.splice(n.parent.children.indexOf(n),1)
    n.parent=target();n.parent.children.push(n)
   },'移动目录')
   $('pop').close();select(n.id)
  }
 }
 function permissions(){
  if(role)return
  const n=active
  $('drawer').innerHTML=`<form id="dirPermissions"><div class="row frame"><h2>管理目录权限</h2><button type="button" onclick="drawer.close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div>
  <div class="inner"><h3>${esc(path(n))}</h3><div class="subnote">本次授权覆盖当前目录、${descendants(n)} 个下级目录及 ${total(n)} 条知识。</div>
  <div class="hint">继承的授权需到来源目录调整。取消直接授权后，其他有效授权仍会保留。</div>
  ${roles.map((r,k)=>`<div class="permGroup"><h3>${r}</h3>${owners.map((p,i)=>{
   const inherited=staff(n.parent,k).find(a=>a.person===p)
   const direct=n.admins[k].includes(p)
   return `<label><input type="checkbox" name="role${k}" value="${i}" ${inherited||direct?'checked':''} ${inherited&&!direct?'disabled':''}><span class="avatar">${p[0]}</span>${p}<small>${direct?'直接授权 ':''}${inherited?'继承自 '+esc(inherited.source.name):''}</small></label>`
  }).join('')}</div>`).join('')}</div>
  <div class="actions end"><button class="btn" type="button" onclick="drawer.close()">取消</button><button class="primary">保存权限</button></div></form>`
  $('dirPermissions').onsubmit=e=>{
   e.preventDefault()
   const fd=new FormData(e.target)
   const before=n.admins.map(a=>a.join("、")).join(" / ")
   n.admins=roles.map((_,k)=>fd.getAll('role'+k).map(i=>owners[i]))
   save()
   systemPages.record('目录管理','调整授权',path(n),before,n.admins.map(a=>a.join('、')).join(' / '))
   $('drawer').close();select(n.id);notice('目录权限已更新')
  }
  $('drawer').showModal()
 }
 return {save,nodes:()=>{if(!root)init();return [...tree.values()]},path,chain,staff,show,renderTree,toggle,collapse,select,order,edit,remove,menu,move,permissions}
})()
