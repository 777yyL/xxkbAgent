const agentAdmin=(()=>{
 const {live,draft,icons}=agentSettings
 const names=['Agent Skill','MCP 服务','HiWork','WorkBuddy','其他 Coding Agent']
 const value=(c,i)=>i===0?[c.enabled[0],skillPackage.info(c).id,c.prompt]:i===1?[c.enabled[1],c.address,mcpGuide.key(c)]:c.notes[i-2]
 const changed=(a,b,i)=>JSON.stringify(value(a,i))!==JSON.stringify(value(b,i))
 const diffs=(a,b)=>names.filter((_,i)=>changed(a,b,i))
 function show(){
  const c=draft(),base=live(),dirty=diffs(c,base)
  const log=portal.read('agent.log')
  $('actions').innerHTML=(dirty.length?'<button class="btn" id="discard">放弃草稿</button>':'')+'<a class="btn" target="_blank" rel="noopener" href="agent.html#preview">'+icons.eye+'预览前台</a><button class="primary" id="publish" '+(dirty.length?'':'disabled')+'>'+icons.send+'发布更改</button>'
  const edit=i=>'<button class="editLink" data-edit-agent="'+i+'">'+icons.pencil+(i<2?'编辑配置':'编辑')+'</button>'
  const tag=i=>changed(c,base,i)?'<span class="amTag pending">待发布</span>':c.enabled[i]?'<span class="amTag">前台展示中</span>':'<span class="amTag off">已隐藏</span>'
  const cards=[0,1].map(i=>`<section class="panel">
   <div class="amHead"><div class="amIcon">${i?icons.plug:icons.blocks}</div><div><h3>${names[i]}</h3><p>${i?'为客户端提供远程工具配置':'提供 ZIP 安装包与验证提示词'}</p></div>${tag(i)}</div>
   <div class="amValue"><small>${i?'服务地址'+(new URL(c.address).hostname.endsWith('.invalid')?' · 示例':''):'Skill 安装包'}</small><b>${i?esc(c.address):esc(skillPackage.info(c).name)}</b></div>
   <div class="amLine"><small>${i?'提供地址和 JSON 配置 · 未验证连接':'ZIP · '+skillPackage.info(c).size.toLocaleString()+' 字节'}</small>${edit(i)}</div></section>`).join('')
  const rows=names.slice(2).map((n,i)=>`<div class="amGrid"><div class="client"><i class="c${i}">${['H','W','&lt;/&gt;'][i]}</i>${n}</div><p title="${esc(c.notes[i])}">${changed(c,base,i)?'【待发布】 ':''}${esc(c.notes[i])}</p>${edit(i+2)}</div>`).join('')
  $('other').innerHTML=`<div class="am">
   <div class="amInfo">${icons['shield-check']}<span>仅管理前台接入指引。智库只开放河南省已授权范围内的只读查询，隐藏指引不会撤销访问权限。</span><strong>${dirty.length?dirty.length+' 项更改待发布':'本地演示'}</strong></div>
   <div class="amCards">${cards}</div>
   ${repoPanel(base)}
   <section class="panel"><div class="amLine"><h2>客户端接入指引</h2><small>用于前台「确认接入条件」步骤</small></div>
    <div class="amGrid labels"><span>客户端</span><span>接入说明</span><span>操作</span></div>${rows}</section>
   <section class="panel"><div class="amLine"><h2>${icons.history}发布记录</h2><small>仅保存在当前浏览器</small></div>
   ${log.map(x=>'<div class="history"><small>'+esc(x.time)+'</small><span>李明</span>'+esc(x.detail)+'</div>').join('')}
   <div class="history"><small>默认配置</small><span>系统</span>初始化 Skill ZIP 包、MCP 示例地址和 3 个客户端指引<small>示例</small></div></section></div>`
  bindRepo(base)
  document.querySelectorAll('[data-edit-agent]').forEach(btn=>btn.onclick=()=>editor(+btn.dataset.editAgent,c))
  if($('discard'))$('discard').onclick=()=>confirm(false,c,base)
  $('publish').onclick=()=>confirm(true,c,base)
 }
 function editor(i,c){
  const area=(title,id,v,h)=>'<label class="field">'+title+'<textarea id="'+id+'" style="height:'+h+'px" required>'+esc(v)+'</textarea></label>'
  const enabled=i<2?'<label class="field"><input type="checkbox" id="showMethod" '+(c.enabled[i]?'checked':'')+'>在前台展示此接入方式</label>':''
  const fields=i===0?skillPackage.field(c)+area('验证提示词','skillPrompt',c.prompt,125):i===1?mcpFields(c):
   area('接入条件说明','clientNote',c.notes[i-2],180)+'<p class="hint">此说明同时用于该客户端的 Skill 和 MCP 指引。</p>'
  $('drawer').innerHTML=`<form class="amEdit"><div class="row frame"><h2>编辑 ${names[i]}</h2><button type="button" aria-label="关闭" onclick="drawer.close()">${icons.x}</button></div><div class="inner">${i===1?fields:enabled+fields+'<p class="problem" role="alert"></p>'}</div><div class="actions end"><button type="button" class="btn" onclick="drawer.close()">取消</button><button class="primary">保存草稿</button></div></form>`
  const upload=i===0?skillPackage.bind(c):null
  if(i===1)setupMcp()
  $('drawer').querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const fail=msg=>e.target.querySelector('.problem').textContent=msg
   const next=structuredClone(c)
   if(i<2)next.enabled[i]=$('showMethod').checked
   if(i===0){
    next.pkg=upload()
    next.prompt=$('skillPrompt').value.trim()
    if(!next.prompt)return fail('请填写验证提示词。')
   }else if(i===1){
    const error=mcpGuide.validate($('endpoint').value,$('serverKey').value)
    if(error)return fail(error)
    next.address=new URL($('endpoint').value).href
    next.serverKey=$('serverKey').value
   }else{
    next.notes[i-2]=$('clientNote').value.trim()
    if(!next.notes[i-2])return fail('请填写接入说明。')
   }
   portal.save('agent.draft',next)
   $('drawer').close();show();notice('已保存草稿，前台暂未更改')
  }
  $('drawer').showModal()
 }
 function confirm(publish,c,base){
  const items=diffs(c,base)
  const description=items.map(n=>{
   const i=names.indexOf(n)
   return i<2&&base.enabled[i]!==c.enabled[i]?(c.enabled[i]?'展示':'隐藏')+n:'更新'+n
  }).join('、')
  popup(publish?'发布接入指引？':'放弃全部草稿？','<p>'+esc(description)+'</p><p>'+(publish?(c.enabled.some(Boolean)?'当前浏览器中的前台将显示新配置。':'两种指引均将隐藏，前台仅显示暂无接入指引。'):'未发布的修改将丢失。')+'</p><div class="actions"><button class="btn" onclick="pop.close()">取消</button><button class="primary" id="applyAgent">'+(publish?'确认发布':'确认放弃')+'</button></div>')
  $('applyAgent').onclick=()=>{
   if(publish){
    portal.save('agent.live',c)
    portal.save('agent.log',[{time:new Date().toLocaleString('sv-SE'),detail:description},...portal.read('agent.log')])
    systemPages.record('Agent 接入管理','发布指引','Agent 接入','原配置',description)
   }
   portal.save('agent.draft',[])
   $('pop').close();show();notice(publish?'已发布到本地演示门户':'已放弃草稿')
  }
 }
 window.addEventListener('storage',e=>{
  if(e.key?.startsWith('hn.agent.')&&current==='Agent 接入管理'){
   $('drawer').close();$('pop').close();show()
  }
 })
 return {show}
})()

function mcpFields(c){
 const {plug}=agentSettings.icons
 return `<div class="mcpBox">
  <label class="mcpIntro"><span class="mcpLogo">${plug}</span><span><strong>在前台展示 MCP 服务</strong><small>关闭后隐藏接入指引，已接入的客户端不受影响。</small></span>
   <input id="showMethod" role="switch" type="checkbox" ${c.enabled[1]?'checked':''}></label>
  <div class="mcpTitle"><h3>服务配置</h3><button class="btn testStart" type="button" id="startTest">▷　测试连接</button></div>
  <label class="field">MCP 服务地址 <b>*</b><input type="url" required id="endpoint" autocomplete="off" spellcheck="false" value="${esc(c.address)}"></label>
  <small>只填写 HTTPS 地址，请勿包含密钥或个人登录信息。</small>
  <label class="field">服务标识 <b>*</b><input id="serverKey" required maxlength="64" spellcheck="false" value="${esc(mcpGuide.key(c))}"></label>
  <small>用于 JSON 配置中的服务名称，建议保持稳定。</small>
  <div class="problem" role="alert"></div>
  <div class="mcpTitle"><h3>客户端配置预览</h3><span id="formatState"></span></div>
  <div class="mcpCode"><div><button type="button" aria-pressed="true" id="asJson">JSON 配置</button><button type="button" aria-pressed="false" id="asUrl">服务地址</button><button type="button" id="copyMcp"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3H16V5"/></svg><span>复制</span></button></div><pre id="mcpOutput"></pre></div>
  <small id="mcpUsage"></small>
  <div class="mcpNote">${agentSettings.icons['shield-check']}<span id="mcpImpact"></span></div>
 </div>`
}
function setupMcp(){
 const box=document.querySelector('.mcpBox')
 box.closest('form').noValidate=true
 $('startTest').onclick=()=>testView(box)
 let json=true
 function render(){
  const address=$('endpoint').value,key=$('serverKey').value
  const error=mcpGuide.validate(address,key)
  const example=!error&&new URL(address).hostname.endsWith('.invalid')
  box.querySelector('.problem').textContent=error
  $('formatState').textContent=error?'格式有误':example?'示例地址 · 未连接':'格式正确 · 未验证连接'
  $('asJson').setAttribute('aria-pressed',json)
  $('asUrl').setAttribute('aria-pressed',!json)
  $('startTest').disabled=!!error
  $('copyMcp').disabled=!!error
  $('mcpOutput').textContent=error?'修正上方配置后，即可预览。':json?mcpGuide.json({address:new URL(address).href,serverKey:key}):new URL(address).href
  $('mcpUsage').textContent=json?'供其他 Coding Agent 参考，实际字段以客户端要求为准。':'HiWork 和 WorkBuddy 的接入指引将展示此地址。'
  $('mcpImpact').textContent=!$('showMethod').checked?'发布后，前台将隐藏 MCP 接入指引。':'发布仅更新门户指引。上传至 MaaS MCP 仓库后，HiWork 才会同步。'
 }
 box.addEventListener('input',render)
 $('asJson').onclick=()=>{json=true;render()}
 $('asUrl').onclick=()=>{json=false;render()}
 $('copyMcp').onclick=async()=>{
  const text=$('mcpOutput').textContent, label=box.querySelector('#copyMcp span')
  try{await navigator.clipboard.writeText(text);label.textContent='已复制';setTimeout(()=>label.textContent='复制',1400)}
  catch{prompt('请手动复制',text)}
 }
 render()
}

function testView(box){
 const panel=document.createElement('section')
 panel.className='diag'
 const form=box.closest('form'),footer=form.querySelector('.end')
 const endpoint=$('endpoint').value
 panel.innerHTML=`<button id="backEdit" type="button">←　返回服务配置</button>
 <div class="diagHead"><h3>连接测试</h3><select aria-label="模拟测试场景" id="scenario"><option>模拟正常连接</option><option>模拟连接超时</option><option>模拟授权失败</option><option>模拟无可用工具</option></select></div>
 <div class="target">${esc(endpoint)}</div>
 <small>原型演示 · 以下为模拟结果，不会向服务地址发送请求。</small>
 <div id="diagResult" aria-live="polite"></div>`
 box.hidden=true;footer.style.display='none'
 box.after(panel);panel.parentNode.scrollTop=0
 let timer
 function back(){
  clearTimeout(timer);panel.remove();box.hidden=false;footer.style.display='';$('startTest').focus()
 }
 $('backEdit').onclick=back
 const tools=[['search_knowledge','检索方案、配单和案例'],['get_document','查看资料详情与来源'],['get_download_link','获取原件下载入口'],['get_statistics','查询业务资料数量']]
 const stages=['连接服务地址','初始化 MCP 会话','获取工具列表']
 function run(){
  clearTimeout(timer)
  const mode=$('scenario').selectedIndex,stop=mode?mode-1:3
  const reason=['','服务在 5 秒内未响应。请核对地址、网络和服务可用性。','访问被拒绝（403）。请核对工作区授权和河南省访问范围。','服务未返回工具。请检查 MaaS 中的工具注册和授权。'][mode]
  const result=$('diagResult')
  result.innerHTML='<div class="testing">正在模拟连接测试…</div>'
  timer=setTimeout(()=>{
   if(!panel.isConnected)return
   result.innerHTML=`<div class="diagSummary ${mode?'bad':''}"><div><strong>${mode?'!　'+['','连接超时','授权失败','未发现工具'][mode]:'✓　模拟连接成功'}</strong><span>${['186 ms','5,000 ms','108 ms','151 ms'][mode]}</span></div>
   ${mode?'<p>'+reason+'</p>':''}</div>
   <div class="checks">${stages.map((s,i)=>'<div><span>'+s+'</span><b class="'+(i<stop?'ok':i===stop?'fail':'skip')+'">'+(i<stop?['已连接','已完成','发现 4 个工具'][i]:i===stop?'失败':'未执行')+'</b></div>').join('')}</div>
   ${mode?'':'<div class="diagHead"><h3>可用工具 · 4</h3><small>仅查询 · 示例</small></div><div class="toolList">'+tools.map(([k,t])=>'<div><code>'+k+'</code><span>'+t+'</span></div>').join('')+'</div>'}
   <div class="diagActions"><button type="button" class="btn" id="fixConfig">返回编辑</button><button type="button" id="retryTest" class="primary">重新测试</button></div>`
   $('retryTest').onclick=run;$('fixConfig').onclick=back
  },550)
 }
 $('scenario').onchange=run;run()
}
function repoVersion(c,i){
 return i?JSON.stringify([c.address,mcpGuide.key(c)]):skillPackage.info(c).id
}
function repoPanel(c){
 return `<section class="panel repo"><div class="amLine"><h2>仓库与同步</h2><small>模拟流程 · 仅使用门户已发布配置</small></div>
 ${['Skill','MCP'].map((n,i)=>{
  const done=portal.read('repo.'+i).version===repoVersion(c,i)
  return `<div class="repoRow"><strong>${n==='Skill'?'Skill ZIP 包':'MCP 服务'}</strong><span>MaaS ${n} 仓库 <b>${done?'已上传':'待上传'}</b></span><i>→</i><span>HiWork <b>${done?'已同步':'待同步'}</b></span><button class="editLink" data-repo="${i}">${done?'重新演示':'模拟上传'}</button></div>`
 }).join('')}</section>`
}
function bindRepo(c){
 document.querySelectorAll('[data-repo]').forEach(btn=>btn.onclick=()=>{
  const i=+btn.dataset.repo,n=i?'MCP':'Skill',v=repoVersion(c,i)
  popup('模拟上传至 MaaS '+n+' 仓库','<p style="overflow-wrap:anywhere">'+esc(i?c.address:skillPackage.info(c).name)+'</p><p class="hint" id="syncStatus">使用已发布的配置演示仓库上传和 HiWork 同步。不会向外部平台发送数据。</p><div class="actions"><button class="btn" onclick="pop.close()">关闭</button><button class="primary" id="syncGo">开始模拟</button></div>')
  const status=$('syncStatus')
  $('syncGo').onclick=async e=>{
   e.target.disabled=true
   for(const text of ['正在模拟上传至 MaaS '+n+' 仓库…','MaaS 模拟上传完成，正在同步至 HiWork…']){
    status.textContent=text
    await new Promise(resolve=>setTimeout(resolve,700))
    if(!status.isConnected||!$('pop').open)return
   }
   portal.save('repo.'+i,{version:v})
   status.textContent='模拟完成 · MaaS '+n+' 仓库已上传，HiWork 已同步。'
   e.target.hidden=true;e.target.style.display='none'
   if(current==='Agent 接入管理')agentAdmin.show()
  }
 })
}
