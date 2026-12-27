const $=id=>document.getElementById(id)
const topics=['明天去县公安局交流，帮我找执法办案的方案和配单','普教最近更新了哪些资料？','有没有投标前的检查清单？','客户交流汇报模板在哪里？']
const sessions=[]
let active
function start(){
 if(!active?.length&&active)return
 active=[];sessions.unshift(active);draw()
}
const bot='<span class="bot"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />   <path d="M20 2v4" />   <path d="M22 4h-4" />   <circle cx="4" cy="20" r="2" /> </svg></span>'
const suggestions=['只看项目案例','查找标准配单','查看解决方案']
function send(text){
 const q=(text||$('msg').value).trim()
 if(!q)return
 $('msg').value=''
 const previous=active.at(-1)?.biz
 const scoped=portal.intent(q).biz[0]
 const biz=scoped||(/案例|配单|方案|刚才|这些/.test(q)?previous:'')
 const types=['案例','配单','方案'].filter(v=>q.includes(v))
 let found=portal.matches(q).map(x=>x.d)
 if(biz&&!scoped)found=portal.matches(biz+' '+q).map(x=>x.d)
 if(types.length)found=found.filter(d=>types.some(t=>d.type.includes(t)))
 const direct=found.filter(d=>q.includes(d.title))
 if(direct.length)found=direct
 const docs=found.slice(0,4)
 let answer=docs.length?'在示例库中找到 '+found.length+' 份相关资料，以下是'+(found.length>4?'其中 4 份':'匹配结果')+'。点击标题可以核对原文。':'没有找到可核实的资料，无法确认相关信息。可以换一个业务名称，或到全局搜索中扩大查找范围。'
 if(docs.some(d=>d.type==='解决方案')&&docs.some(d=>d.type==='软硬件配单')&&biz==='执法办案'&&types.length===2&&types.includes('配单')&&types.includes('方案'))answer='建议先用整体解决方案介绍建设范围，再打开标准配置清单，和客户逐项确认设备及软件需求。以下是可供交流的资料。'
 if(scoped==='普教'&&!q.includes('普教')&&docs.length)answer='按「普教」查找，以下资料供参考，具体场景请核对原文。'
 if(portal.intent(q).model&&docs.length)answer='以下资料提到了该型号，兼容性请核对原文。'
 if(portal.intent(q).model&&!docs.length)answer='未找到该型号的资料，无法核实配置或兼容性。请核对完整型号，或联系资料维护人。'
 active.push({q,biz,docs,answer});draw()
}
function draw(){
 $('historyList').innerHTML=sessions.map((s,i)=>`<button class="${s===active?'current':''}" onclick="active=sessions[${i}];draw()">${portal.esc(s[0]?.q||'新建对话')}</button>`).join('')
 $('stream').innerHTML=active.length?active.map(({q,docs,answer,biz},i)=>`<div class="qTools"><span>${portal.esc(q)}</span></div><div class="answer">${bot}<div class="grow"><p>${answer}</p>
 ${docs.map(d=>`<div class="resource">${portal.icon(d)}<div class="grow"><a class="entryTitle" href="${d.url}" target="_blank">${d.title}</a><small>${d.group} / ${d.biz}　·　${d.ext}　·　${d.date}</small></div>${portal.controls(d)}</div>`).join('')}
 <a class="sysLink" style="color:#2168ec" target="_top" href="search.html?q=${encodeURIComponent(q)}">在知识库中搜索 ↗</a>
 ${biz&&i===active.length-1?'<div class="suggest">'+suggestions.map((v,j)=>`<button onclick="send(suggestions[${j}])">${v} ↗</button>`).join('')+'</div>':''}</div></div>`).join(''):`<div class="welcome">${bot}<h1>今天想找什么行销资料？</h1><small>输入行业、客户场景或资料名称，查找方案、配单和项目案例。</small><div class="prompt">${topics.map((s,i)=>`<button onclick="send(topics[${i}])">${s}</button>`).join('')}</div></div>`
 $('chat').scrollTop=$('chat').scrollHeight
}
$('examples').innerHTML=['执法办案方案与配单','普教最新资料','投标自查清单','客户交流模板'].map((s,i)=>`<button onclick="send(topics[${i}])">${s}</button>`).join('')
$('msg').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}}
start()
const query=new URLSearchParams(location.search).get('q')
if(query)send(query)
window.addEventListener('storage',e=>{if(e.key==='hn.v2.catalog')location.reload()})
parent.postMessage('demo-ready','*')
