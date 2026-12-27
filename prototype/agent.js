(()=>{
 const $=id=>document.getElementById(id)
 const methods=[...document.querySelectorAll('[data-method]')]
 const clients=[...document.querySelectorAll('.clients button')]
 const preview=location.hash==='#preview'&&!Number(portal.read('v2.role'))
 const config=preview?agentSettings.draft():agentSettings.live()
 if(preview)document.querySelector('.eyebrow').textContent='管理员预览　 /　 未发布的配置仅在此页展示'
 methods.forEach((b,i)=>{if(!config.enabled[i])b.style.display='none'})
 if(!config.enabled.some(Boolean)){
  document.querySelector('.columns').innerHTML='<section class="pane">暂无开放的接入指引，请联系智库管理员。</section>'
  return
 }
 const pkg=skillPackage.info(config)
 const questions=[
  ['帮我找执法办案的方案和配单，按类型列出。','执法办案 方案 配单'],
  ['普教有哪些项目案例？附上原文链接。','普教 项目案例'],
  ['哪里可以找到投标文件自查清单？','投标文件自查清单']
 ]
 let method=config.enabled.indexOf(true),client=0
 async function copy(btn,text){
  try{
   await navigator.clipboard.writeText(text)
   const prev=btn.textContent
   btn.disabled=true;btn.textContent='已复制'
   setTimeout(()=>{btn.textContent=prev;btn.disabled=false},1500)
  }catch{prompt('请手动复制',text)}
 }
 $('examples').innerHTML=questions.map(([q,k])=>'<article>'+q+'<div class="row"><a href="search.html?q='+encodeURIComponent(k)+'" target="_blank" rel="noopener">在智库试搜 ↗</a><button>复制问题</button></div></article>').join('')
 $('examples').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>copy(btn,questions[i][0]))
 const step=(i,title,desc,extra='')=>'<div class="step"><b>'+i+'</b><strong>'+title+'</strong><p>'+desc+'</p>'+extra+'</div>'
 function render(){
  methods.forEach((b,i)=>b.setAttribute('aria-pressed',i===method))
  clients.forEach((b,i)=>b.setAttribute('aria-pressed',i===client))
  const name=clients[client].textContent
  const skill=!method
  $('heading').textContent=skill?'配置 Agent Skill':'配置 MCP 服务'
  $('access').textContent=client?'请使用获准接入河南行销智库的企业环境。无法确认省份和授权范围时，停止查询。':'HiWork 沿用 OA 登录，无需在对话或配置中填写个人凭据。'
  const first=portal.esc(config.notes[client])
  const promptText=config.prompt
  const address=config.address
  const sample=new URL(address).hostname.endsWith('.invalid')
  const json=mcpGuide.json(config)
  const code=skill?promptText:client===2?json:address
  const snippet='<div class="snippet"><div class="row">'+(skill?'验证提示词':(client===2?'JSON 配置':'服务地址')+(sample?'示例 · 需替换':''))+'<button id="copyConfig">'+(skill?'复制提示词':sample?'复制示例':'复制配置')+'</button>'+(skill?'<button id="zipDownload">下载 Skill ZIP ↓</button>':'')+'</div><pre id="code"></pre></div>'
  $('steps').innerHTML=step(1,'确认接入条件',first)+
   (skill?step(2,client?'导入 Skill ZIP 包':'启用智库 Skill',client?'下载 ZIP 包，按客户端要求导入并绑定已授权的只读查询工具。':'由管理员上传至 MaaS Skill 仓库，待 HiWork 同步后启用。启用后，新建对话并发送下方提示词。',snippet):
    step(2,client?'添加远程 MCP 服务':'启用 MCP 服务',!client?'管理员将 MCP 服务上传至 MaaS MCP 仓库，待 HiWork 同步后启用。下方配置供核对。':(sample?'向管理员获取正式地址，替换下方示例后再保存。':'请在获准的企业环境中配置以下地址。')+(client===2?'合并到现有配置，保留其他服务。':'服务名称可填「河南行销智库」。'),snippet))+
   step(3,'验证查询结果','在 '+name+' 中新建对话，试问右侧问题。核对返回的标题、更新时间和来源链接，确认能从智库打开原件。')
  if(skill)$('zipDownload').onclick=()=>skillPackage.download(pkg)
  $('code').textContent=code
  $('copyConfig').onclick=e=>copy(e.currentTarget,code)
 }
 methods.forEach((b,i)=>b.onclick=()=>{method=i;render()})
 clients.forEach((b,i)=>b.onclick=()=>{client=i;render()})
 window.addEventListener('storage',e=>{if(e.key==='hn.agent.live'||preview&&e.key==='hn.agent.draft')location.reload()})
 render()
})()
