const agent=document.getElementById('agent'),fallback=document.getElementById('fallback')
agent.hidden=true
const params=new URLSearchParams(location.search)
agent.src='conversation.html?'+new URLSearchParams({q:params.get('q')||''})
function offline(){
 fallback.innerHTML='智能问答暂时无法加载。<button onclick="location.reload()">重新加载</button><a href="search.html">返回资料搜索</a>'
}
const timer=setTimeout(offline,5000)
window.addEventListener('message',e=>{
 if(e.source!==agent.contentWindow||e.data!=='demo-ready')return
 clearTimeout(timer);fallback.hidden=true;agent.hidden=false
})
