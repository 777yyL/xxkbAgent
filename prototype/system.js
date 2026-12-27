const systemPages=(()=>{
 const routes={'人员与权限':'#people','运营统计':'#analytics','操作记录':'#audit'}
 const roleNames=['管理员','目录管理员','文件管理员','使用者']
 const palette=['#246bee','#099976','#835ae2','#647893','#e68a26']
 const tint=i=>'--ink:'+palette[i]+';--bg:'+palette[i]+'12'
 const badge=(s,i)=>`<span class="sysBadge" style="${tint(i)}">${esc(s)}</span>`
 const province=new Set([0])
 let users,period=1,logModule='',logPerson=''
 const accounts=['liming','wangxue','zhangwei','zhaochen','chenjing','liuyang','sunyu','lina']
 const entries=[
 ['12-18 15:32:18',0,'人员与权限','调整授权','王雪','目录管理员 · 文教卫','目录管理员 · 文教卫\n文件管理员 · 公安 / 执法办案'],
 ['12-18 14:26:09',2,'知识管理','替换文件','执法办案管理中心整体解决方案','方案初稿.pptx','整体解决方案.pptx'],
 ['12-18 11:40:53',0,'首页运营','添加推荐','普教智慧校园建设标准配单','未推荐','精选推荐 · 第 2 位'],
 ['12-18 09:18:42',1,'知识管理','新增知识','普教智慧校园建设标准配单','未发布','已发布'],
 ['12-17 17:05:16',2,'目录管理','移动目录','地市案例','公安 / 执法办案 / 标准方案','公安 / 执法办案'],
 ['12-17 16:22:05',0,'分类与标签','合并标签','县级、区县级','2 个标签','县级'],
 ['12-17 13:15:27',3,'知识管理','下架','智慧高速建设方案（初稿）','已发布','已下架'],
 ['12-16 10:28:42',0,'行业与业务','新增业务','智慧医疗','未配置','文教卫 / 智慧医疗'],
 ['12-15 09:10:21',4,'知识管理','新增知识','企业投标资质汇编','未发布','已发布']
 ].map(([date,user,module,action,target,before,after])=>({date:'2026-'+date,user,module,action,target,before,after}))
 let restored=false
 function restore(){
  if(restored)return
  restored=true
  entries.unshift(...portal.read('v3.audit'))
  const [staff]=portal.read('v3.staff')
  if(staff){
   province.clear()
   staff.province.forEach(i=>province.add(i))
   owners.splice(0,owners.length,...staff.owners)
   sectors.list.forEach((s,i)=>{if(staff.groups[i])s.people=staff.groups[i]})
  }
 }
 function record(module,action,target,before,after){
  restore()
  entries.unshift({date:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}),user:0,module,action,target,before,after})
  portal.save('v3.audit',[entries[0],...portal.read('v3.audit')])
 }
 function init(){
  restore()
  if(users)return
  users=[...owners,'刘洋','孙宇','李娜']
  directory.nodes()
 }
 const person=i=>`<div class="sysPerson" style="${tint(i%5)}"><span class="avatar">${users[i][0]}</span><div><b>${users[i]}</b><small>${accounts[i]}</small></div></div>`
 const metrics=arr=>`<div class="sysKPIs">${arr.map(([icon,name,value],i)=>`<div class="tile" style="${tint([0,1,2,4][i])}"><span class="icon">${icon}</span><div><small>${name}</small><b>${value.toLocaleString()}</b></div></div>`).join('')}</div>`
 function open(title){
  init()
  if(title==='人员与权限')people()
  if(title==='运营统计')analytics()
  if(title==='操作记录')audit()
 }
 function grants(i){
  const a=province.has(i)?[{role:0,id:0}]:[]
  directory.nodes().forEach(n=>n.admins.forEach((staff,k)=>{if(staff.includes(users[i]))a.push({role:k+1,id:n.id})}))
  return a
 }
 const scopes=i=>sectors.list.filter(s=>s.people.includes(i)).map(s=>s.name)
 const node=id=>directory.nodes().find(n=>n.id===id)
 const path=id=>id?directory.path(node(id)).replace(/^行业知识 \/ /,''):'河南省全部目录'
 const roles=i=>[...new Set(grants(i).map(a=>a.role))].sort()
 const report=a=>a.map(x=>roleNames[x.role]+' · '+path(x.id)).join('\n')||'使用者 · 全省已发布知识'
 function people(){
  $('actions').innerHTML='<button class="btn" onclick="systemPages.historyFor(\'人员与权限\')"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" />   <path d="M12 7v5l4 2" /> </svg> 授权记录</button><button class="primary" onclick="systemPages.edit()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M2 21a8 8 0 0 1 13.292-6" />   <circle cx="10" cy="8" r="5" />   <path d="M19 16v6" />   <path d="M22 19h-6" /> </svg> 配置授权</button>'
  $('other').innerHTML=metrics([['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />   <path d="M16 3.128a4 4 0 0 1 0 7.744" />   <path d="M22 21v-2a4 4 0 0 0-3-3.87" />   <circle cx="9" cy="7" r="4" /> </svg>','示例人员',users.length],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />   <path d="m9 12 2 2 4-4" /> </svg>','管理员',province.size],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2.5a1.5 1.5 0 0 1 1.2.6l.6.8a1.5 1.5 0 0 0 1.2.6z" />   <path d="M3 8.268a2 2 0 0 0-1 1.738V19a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1" /> </svg>','目录管理员',users.filter((_,i)=>roles(i).includes(1)).length],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M14.364 13.634a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506l4.013-4.009a1 1 0 0 0-3.004-3.004z" />   <path d="M14.487 7.858A1 1 0 0 1 14 7V2" />   <path d="M20 19.645V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l2.516 2.516" />   <path d="M8 18h1" /> </svg>','文件管理员',users.filter((_,i)=>roles(i).includes(2)).length]])+`
   <section class="panel sysPanel"><div class="sysFilters"><label class="search"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input id="personQuery" placeholder="搜索姓名或 OA 账号" oninput="systemPages.renderPeople()"></label>
   <select id="personGroup" onchange="systemPages.renderPeople()"><option value="-1">全部行业</option>${opts(sectors.list.map(s=>s.name))}</select>
   <select id="personRole" onchange="systemPages.renderPeople()"><option value="-1">全部角色</option>${opts(roleNames)}</select>
   <button class="text" onclick="systemPages.open(current)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" /> </svg> 重置</button><small class="muted">同一人可兼任多个角色</small></div>
   <div class="sysRow head"><span>姓名 / OA 账号</span><span>所属行业</span><span>管理角色</span><span>管理范围</span><span>操作</span></div><div id="personList"></div>
   <div class="sysHelp"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M12 16v-4" />   <path d="M12 8h.01" /> </svg> 行业归属用于组织人员，不授予管理权限。省内使用者可查阅所有已发布资料。</div></section>`
  renderPeople()
 }
 function renderPeople(){
  const q=$('personQuery').value.trim().toLowerCase(),group=sectors.list[$('personGroup').value],role=+$('personRole').value
  $('personList').innerHTML=users.map((u,i)=>{
   const a=grants(i),r=a.length?roles(i):[3]
   if(!(u+accounts[i]).includes(q)||group&&!group.people.includes(i)||role>=0&&!r.includes(role))return ''
   return `<div class="sysRow">${person(i)}<span>${scopes(i).map(esc).join('、')||'—'}</span><div class="sysBadges">${r.map(k=>badge(roleNames[k],k)).join('')}</div><span>${province.has(i)?'河南省全部目录':a.map(v=>esc(path(v.id))).join('、')||'—'}</span>
   <div class="sysActions"><button onclick="systemPages.edit(${i})">配置权限</button><button title="查看授权记录" onclick="systemPages.historyFor('人员与权限','${u}')"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" />   <path d="M12 7v5l4 2" /> </svg></button></div></div>`
  }).join('')||'<div class="taxEmpty">没有匹配的人员</div>'
 }
 function edit(personId=1,choose=true){
  if(arguments.length===1)choose=false
  const i=personId,ns=directory.nodes(),draft=grants(i),initial=report(draft),oldGroups=scopes(i).join('、')||'未分配'
  $('drawer').innerHTML=`<form id="grantForm"><div class="row frame"><h2>配置人员权限</h2><button type="button" onclick="drawer.close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div><div class="inner">
  ${choose?`<label class="field">选择 OA 人员<select id="account">${opts(users.map((u,j)=>u+' · '+accounts[j]),i)}</select></label>`:''}
  <div class="sysIdentity">${person(i)}<small>河南省 · OA 示例账号</small></div>
  <h3>所属行业</h3><div class="sysCheck">${sectors.list.map((s,k)=>`<label><input type="checkbox" name="aff" value="${k}" ${s.people.includes(i)?'checked':''}> ${esc(s.name)}</label>`).join('')}</div>
  <div class="row"><h3>直接授权</h3><button type="button" class="sysLink" id="grantAdd"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="M12 5v14" /> </svg> 添加授权</button></div>
  <div id="grantRows"></div><div class="sysOrigin">查看生效权限<select id="testDir">${ns.map(n=>`<option value="${n.id}" ${n.name==='标准方案'?'selected':''}>${esc(path(n.id))}</option>`).join('')}</select></div>
  <div id="effective" class="sysCap"></div><div class="sysHelp"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M12 16v-4" />   <path d="M12 8h.01" /> </svg> 移除某项授权后，其他直接授权与继承权限仍然有效。</div><p id="grantError" class="danger"></p></div>
  <div class="actions end"><button type="button" class="btn" onclick="drawer.close()">取消</button><button class="primary">保存权限</button></div></form>`
  if(choose)$('account').onchange=e=>edit(+e.target.value,true)
  function effective(){
   const target=node(+$('testDir').value),sources=draft.filter(x=>!x.id||directory.chain(target).includes(node(x.id)))
   const best=Math.min(3,...sources.map(x=>x.role))
   $('effective').innerHTML='<b>'+['省级管理、目录与文件维护','目录及文件维护','文件维护','浏览、下载及问答'][best]+'</b><br>'+ (sources.map(x=>roleNames[x.role]+' · '+(!x.id?'全省授权':x.id===target.id?'直接授权':'继承自 '+esc(path(x.id)))).join('<br>')||'默认使用者权限')
  }
  function draw(){
   $('grantRows').innerHTML=draft.map((x,j)=>`<div class="sysGrant"><select aria-label="角色">${opts(roleNames.slice(0,3),x.role)}</select><select aria-label="授权范围" ${x.role?'':'disabled'}>${x.role?ns.map(n=>`<option value="${n.id}" ${n.id===x.id?'selected':''}>${esc(path(n.id))}</option>`).join(''):'<option>河南省全部目录</option>'}</select><button title="撤销此项" type="button"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M10 11v6" />   <path d="M14 11v6" />   <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />   <path d="M3 6h18" />   <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> </svg></button></div>`).join('')||'<p class="subnote">无额外授权，保留使用者权限。</p>'
   document.querySelectorAll('.sysGrant').forEach((row,j)=>{
    row.children[0].onchange=e=>{const role=+e.target.value;draft[j]={role,id:role?draft[j].id||ns[1].id:0};draw()}
    row.children[1].onchange=e=>{draft[j].id=+e.target.value;effective()}
    row.children[2].onclick=()=>{draft.splice(j,1);draw()}
   });effective()
  }
  $('grantAdd').onclick=()=>{draft.push({role:2,id:ns[1].id});draw()}
  $('testDir').onchange=effective;draw()
  $('grantForm').onsubmit=e=>{
   e.preventDefault()
   if(new Set(draft.map(x=>x.role+'-'+x.id)).size!==draft.length){$('grantError').textContent='同一范围存在重复授权，请调整。';return}
   if(province.size===1&&province.has(i)&&!draft.some(x=>x.role===0)){
    $('grantError').textContent='请先指定另一名省级管理员，再移除此权限。'
    return
   }
   const aff=new FormData(e.target).getAll('aff').map(Number)
   sectors.list.forEach((s,j)=>{s.people=s.people.filter(k=>k!==i);if(aff.includes(j))s.people.push(i)})
   province.delete(i)
   ns.forEach(n=>n.admins=n.admins.map(a=>a.filter(u=>u!==users[i])))
   draft.forEach(x=>{if(!x.role)province.add(i);else node(x.id).admins[x.role-1].push(users[i])})
   const before=oldGroups+'\n'+initial,after=(scopes(i).join('、')||'未分配')+'\n'+report(draft)
   if(owners.length<=i)owners.push(...users.slice(owners.length,i+1))
   directory.save()
   portal.save('v3.staff',[{province:[...province],owners,groups:sectors.list.map(s=>s.people)}])
   if(before!==after)record('人员与权限','调整授权',users[i],before,after)
   $('drawer').close();people();notice('示例权限已保存')
  }
  if(!$('drawer').open)$('drawer').showModal()
 }
 function historyFor(module='',person=''){
  logModule=module;logPerson=person;go('操作记录')
 }
 function audit(){
  const modules=["人员与权限"].concat(['知识管理','目录管理','首页运营','分类与标签','行业与业务'])
  $('actions').innerHTML='<button class="btn" onclick="systemPages.historyFor(\'人员与权限\')"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />   <path d="m9 12 2 2 4-4" /> </svg> 仅看人员授权</button>'
  $('other').innerHTML=`<section class="panel sysPanel sysAudit"><div class="sysFilters"><label class="search"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input id="logQ" placeholder="搜索操作人、对象或操作" value="${esc(logPerson)}"></label>
  <select id="logM"><option value="-1">全部模块</option>${opts(modules,modules.indexOf(logModule))}</select>
  <div class="sysDate"><input type="date" aria-label="开始日期" id="fromDate">至<input type="date" aria-label="结束日期" id="toDate"></div>
  <button class="text" onclick="systemPages.historyFor()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" /> </svg> 重置</button></div>
  <div class="sysRow head"><span>操作时间</span><span>操作人</span><span>所属模块</span><span>操作类型</span><span>操作对象</span><span>操作</span></div>
  <div id="events"></div><div class="sysPages" id="auditPages"></div></section>`
  logModule='';logPerson=''
  function render(p=1){
   const q=$('logQ').value.trim().toLowerCase(),m=modules[$('logM').value],a=$('fromDate').value,b=$('toDate').value
   const subset=entries.filter(d=>(!m||m===d.module)&&d.date.slice(0,10)>=a&&(!b||d.date.slice(0,10)<=b)&&(users[d.user]+accounts[d.user]+d.action+d.target).toLowerCase().includes(q))
   $('events').innerHTML=subset.slice((p-1)*8,p*8).map(d=>`<div class="sysRow"><span>${d.date}</span><div class="sysPerson" style="${tint(d.user%5)}"><span class="avatar">${users[d.user][0]}</span>${users[d.user]}</div><span>${d.module}</span><span>${badge(d.action,({'调整授权':2,'新增知识':1,'下架':4,'移至回收站':4,'添加推荐':1})[d.action]??0)}</span><span>${esc(d.target)}</span><button class="sysLink" onclick="systemPages.detail(${entries.indexOf(d)})">查看详情</button></div>`).join('')||'<div class="taxEmpty">'+(a>b&&b?'结束日期不能早于开始日期':'无匹配记录')+'</div>'
   $('auditPages').innerHTML='<small>共 '+subset.length+' 条记录 · 北京时间</small><div class="pages">'+Array.from({length:Math.ceil(subset.length/8)},(_,i)=>`<button class="${i+1===p?'chosen':''}">${i+1}</button>`).join('')+'</div>'
   document.querySelectorAll('#auditPages button').forEach((el,j)=>el.onclick=()=>render(j+1))
  }
  document.querySelectorAll('.sysAudit input,.sysAudit select').forEach(el=>el.oninput=()=>render())
  render()
 }
 function detail(i){
  const d=entries[i]
  $('drawer').innerHTML=`<div class="row frame"><h2>操作详情</h2><button onclick="drawer.close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div><div class="inner"><div class="sysDetail">${[['操作时间',d.date],['操作人',users[d.user]+' · '+accounts[d.user]],['所属模块',d.module],['操作类型',d.action],['操作对象',d.target]].map(([k,v])=>'<label>'+k+'</label><span>'+esc(v)+'</span>').join('')}</div>
  <h3>变更内容</h3><div class="sysChange"><small>变更前</small>${esc(d.before)}</div><div class="sysChange after"><small>变更后</small>${esc(d.after)}</div><div class="sysHelp"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="M12 16v-4" />   <path d="M12 8h.01" /> </svg> 操作记录仅供追溯，不提供文件历史版本或回滚。</div></div>`
  $('drawer').showModal()
 }
 const spaces=()=>[...new Set(folders.map(f=>f.split(' / ')[0]))]
 function analytics(){
  $('actions').innerHTML='<a href="overview.html" class="btn"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />   <path d="M21.21 15.89A10 10 0 1 1 8 2.83" /> </svg> 知识全景 <svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M7 7h10v10" />   <path d="M7 17 17 7" /> </svg></a>'
  $('other').innerHTML=`<div class="sysHead"><small>示例数据截至 2026 年 12 月 18 日</small><div class="sysRange">
  <select id="statGroup"><option value="-1">全部行业</option>${opts(spaces())}</select><select id="statBiz"></select>
  <div class="seg">${['近 7 天','近 30 天','本年'].map((x,i)=>`<button onclick="systemPages.stats(${i})">${x}</button>`).join('')}</div></div></div>
  <div id="numbers"></div><div class="sysCharts"><section class="panel"><div class="row"><h2>资料使用趋势</h2><div class="sysLegend"><span><i style="background:#246bee"></i>浏览量</span><span><i style="background:#0bb495"></i>下载量</span></div></div><div id="plot"></div></section>
  <section class="panel"><div class="row"><h2 id="barTitle">行业下载分布</h2><small>单位：次</small></div><div id="bars"></div></section></div>
  <section class="panel sysPanel sysTable"><div class="row"><h2>资料使用明细</h2><div class="sysRange"><label class="search"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input id="statQ" placeholder="搜索资料名称"></label><select id="statSort"><option>下载量优先</option><option>浏览量优先</option></select></div></div>
  <div class="sysRow head"><span>知识名称</span><span>所属目录</span><span>浏览量</span><span>下载量</span><span>最近更新</span></div><div id="usage"></div></section>`
  $('statGroup').onchange=()=>{
   const g=spaces()[$('statGroup').value]
   $('statBiz').innerHTML='<option value="-1">全部业务</option>'+folders.map((f,i)=>!g||f.startsWith(g+' /')?`<option value="${i}">${f.split(' / ')[1]}</option>`:'').join('')
   stats(period)
  }
  $('statBiz').onchange=()=>stats(period)
  $('statGroup').onchange()
 }
 function stats(p){
  period=p
  document.querySelectorAll('.seg button').forEach((el,i)=>el.classList.toggle('picked',i===p))
  const g=spaces()[$('statGroup').value],b=+$('statBiz').value
  const days=[7,30,12][p],labels=Array.from({length:days},(_,i)=>p===2?i+1+'月':new Date(Date.UTC(2026,11,19-days+i)).toISOString().slice(5,10).replace('-','/'))
  const sum=a=>a.reduce((s,n)=>s+n,0)
  const rows=data.filter(d=>d.state===0&&(!g||folders[d.f].startsWith(g+' /'))&&(b<0||b===d.f)).map(d=>{
   const views=labels.map((_,j)=>{
    const t=j+30-days
    const base=32+9*Math.sin(t*1.23)+12*Math.cos(t*.61+d.id)+d.id%3*3
    return Math.max(0,Math.round(base*(1-d.id%10*.055)*(p===2?18:1)*(.68+((t*37+13)%17)/24)))
   })
   const downloads=views.map((v,j)=>d.body?0:Math.round(v*(.21+.12*Math.cos((j+30-days)*.6+d.id))))
   if(p===2){
    for(const [a,count] of [[views,d.views||0],[downloads,d.downloads||0]]){
     const n=sum(a)||1
     let acc=0
     a.forEach((v,i)=>{const end=acc+v;a[i]=Math.round(count*end/n)-Math.round(count*acc/n);acc=end})
    }
   }
   return {d,views,downloads,v:sum(views),n:sum(downloads)}
  })
  const total=k=>sum(rows.map(r=>r[k]))
  $('numbers').innerHTML=metrics([['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />   <circle cx="12" cy="12" r="3" /> </svg>','浏览量',total('v')],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 15V3" />   <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />   <path d="m7 10 5 5 5-5" /> </svg>','下载量',total('n')],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />   <path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" />   <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /> </svg>','有访问的资料',rows.filter(r=>r.v).length],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />   <path d="M14 2v5a1 1 0 0 0 1 1h5" />   <path d="m9 15 2 2 4-4" /> </svg>','有下载的资料',rows.filter(r=>r.n).length]])
  const lines=['views','downloads'].map(k=>labels.map((_,j)=>sum(rows.map(r=>r[k][j]))))
  const max=Math.max(4,Math.ceil(Math.max(...lines.flat())/40)*40)
  const x=i=>50+i*520/(days-1),y=v=>209-v*184/max
  $('plot').innerHTML=`<svg viewBox="0 0 600 250" class="sysPlot" fill="#7587a0" font-size="12">${Array.from({length:5},(_,i)=>`<path d="M47 ${25+i*46}H574" stroke="#e0e7f2" stroke-dasharray="4 4"/><text x="39" y="${29+i*46}" text-anchor="end">${max*(4-i)/4}</text>`).join('')}
  ${labels.map((l,i)=>days===30&&i%5&&i!==29?'':`<text x="${x(i)}" y="234" text-anchor="middle">${l}</text>`).join('')}
  ${lines.map((a,k)=>{
    const line=a.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ')
    return `<path d="${line}V209H50Z" fill="${palette[k]}0d"/><path d="${line}" stroke="${palette[k]}" stroke-width="2.8" stroke-linejoin="round" fill="none"/>`+a.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="white" stroke="${palette[k]}" stroke-width="1.8"><title>${labels[i]} · ${v} 次</title></circle>`).join('')
  }).join('')}</svg>`
  const key=r=>folders[r.d.f].split(' / ')[g||b>=0?1:0]
  const parts=[...new Set(rows.map(key))].map(s=>[s,sum(rows.filter(r=>key(r)===s).map(r=>r.n))]).sort((a,b)=>b[1]-a[1])
  $('barTitle').textContent=(g||b>=0?'业务':'行业')+'下载分布'
  $('bars').innerHTML=parts.map(([s,n],i)=>`<button class="sysBar"><span>${s}</span><i><b style="width:${100*n/Math.max(1,parts[0][1])}%;background:${palette[i%5]}"></b></i><strong>${n.toLocaleString()}</strong></button>`).join('')||'<p class="subnote">暂无使用数据</p>'
  document.querySelectorAll('.sysBar').forEach((el,i)=>el.onclick=()=>{
   if(!g&&b<0){$('statGroup').value=spaces().indexOf(parts[i][0]);$('statGroup').onchange()}
   else{$('statBiz').value=rows.find(r=>key(r)===parts[i][0]).d.f;stats(p)}
  })
  function usage(){
   const by=$('statSort').selectedIndex?'v':'n'
   $('usage').innerHTML=rows.filter(r=>r.d.name.includes($('statQ').value.trim())).sort((a,b)=>b[by]-a[by]).map(({d,v,n})=>{
    const [sym,c]=Object.hasOwn(formats,d.ext)?formats[d.ext]:['F','#789']
    return `<button class="sysRow" onclick="details(${d.id})"><span class="sysPerson"><span class="doc" style="--ink:${c}">${sym}</span>${esc(d.name)}</span><span>${folders[d.f]}</span><span>${v.toLocaleString()}</span><span>${n.toLocaleString()}</span><span>${d.date}</span></button>`
   }).join('')||'<div class="taxEmpty">暂无匹配资料</div>'
  }
  $('statQ').oninput=usage;$('statSort').onchange=usage;usage()
 }
 return {routes,open,record,edit,renderPeople,historyFor,detail,stats}
})()
