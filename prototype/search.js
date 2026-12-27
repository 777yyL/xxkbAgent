const $=id=>document.getElementById(id),{esc,icon,controls}=portal
const query=new URLSearchParams(location.search).get('q')||''
const industry=['全部范围',...portal.groups,'通用知识'],kinds=['全部载体','文件','在线文章','外部链接'],sorts=['相关性','最新更新','最多下载','最多浏览']
let scope=0,kind=0,sort=0,results=[]
$('app').innerHTML=`<div class="findBar"><form action="search.html"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input name="q" id="query" placeholder="搜索行业、业务或资料名称" value="${esc(query)}"><button>搜索</button></form>
<button class="light" onclick="ask()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />   <path d="M20 2v4" />   <path d="M22 4h-4" />   <circle cx="4" cy="20" r="2" /> </svg> 智能问答</button></div>
<div class="portalLayout"><aside class="panel portalLeft"><div class="row"><h2 style="font-size:17px">筛选条件</h2><button class="muted" onclick="resetSearch()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" /> </svg> 重置</button></div>
<hr><h3>知识范围</h3><div id="scope"></div><hr><h3>知识载体</h3><div id="kinds"></div><hr><h3>更多筛选</h3>
<select id="type" aria-label="资料类型"><option value="">全部资料类型</option></select>
<select id="format" aria-label="格式"><option value="">全部格式</option></select>
<select id="tag" aria-label="标签"><option value="">全部标签</option></select></aside>
<section class="panel portalRight"><div class="resultsTop"><div id="count"></div><div class="tabs" id="sorts"></div></div><div id="selection" class="row" style="padding-top:14px" hidden></div><div id="results"></div><div id="pages" class="paging"></div></section></div>`
function ask(){location.href='assistant.html?'+new URLSearchParams({q:$('query').value})}
const spec=portal.intent(query)
const facets=[...spec.group,...spec.biz,...spec.category]
const skip=new URLSearchParams(location.search).getAll('omit')
const matches=portal.matches(query,skip)
const chips=document.createElement('div')
chips.className='intentBar'
document.querySelector('.findBar').after(chips)
if(facets.length)chips.textContent='已识别'
facets.forEach(f=>{
 const btn=document.createElement('button')
 btn.textContent=f+(skip.includes(f)?' ＋':' ×')
 btn.className=skip.includes(f)?'off':''
 btn.onclick=()=>{
  const url=new URL(location.href)
  if(skip.includes(f))url.searchParams.delete('omit',f)
  else url.searchParams.append('omit',f)
  location.href=url
 }
 chips.append(btn)
})
if(spec.model&&!matches.length)chips.append('未命中该型号，无法确认相关配置。')
for(const field of ['type','format','tag']){
 const values=new Set(matches.flatMap(({d,tags})=>field==='tag'?tags:field==='type'?d.type:d.size?d.ext:[]))
 for(const val of values)$(field).add(new Option(val,val))
 $(field).onchange=()=>render()
}
function resetSearch(){scope=kind=sort=0;for(const f of ['type','format','tag'])$(f).value='';render()}
function highlight(title){
 const t=portal.keywords(query).find(x=>title.includes(x))
 return t?title.split(t).map(esc).join('<mark>'+esc(t)+'</mark>'):esc(title)
}
function render(page=1,keep=false){

 const pool=matches.filter(({d,tags})=>(!$('type').value||d.type===$('type').value)&&(!$('format').value||d.ext===$('format').value)&&(!$('tag').value||tags.includes($('tag').value)))
 const inScope=({d})=>!scope||portal.within(d,industry[scope])
 const inKind=({d})=>!kind||kinds[kind]===d.kind
 function buttons(values,field,idx,arr,key){
  return values.map((v,i)=>`<button class="sideItem ${idx===i?'on':''}" onclick="${field}=${i};render()">${v}<small>${arr.filter(({d})=>!i||(key==='group'?portal.within(d,v):d[key]===v)).length}</small></button>`).join('')
 }
 $('scope').innerHTML=buttons(industry,'scope',scope,pool.filter(inKind),'group')
 $('kinds').innerHTML=buttons(kinds,'kind',kind,pool.filter(inScope),'kind')
 results=pool.filter(inScope).filter(inKind)
 if(sort)results.sort((a,b)=>sort===1?b.d.date.localeCompare(a.d.date):sort===2?b.d.downloads-a.d.downloads:b.d.views-a.d.views)
 $('count').innerHTML='找到 <b>'+results.length+'</b> 份相关资料'
 $('sorts').innerHTML=sorts.map((s,i)=>`<button class="${sort===i?'on':''}" onclick="sort=${i};render()">${s}</button>`).join('')
 $('results').innerHTML=results.slice((page-1)*6,page*6).map(({d,tags})=>{
 const i=portal.catalogue.indexOf(d)
 return `<div class="sEntry">${d.size?`<input type="checkbox" aria-label="选择文件" data-pick="${d.id}">`:'<span style="width:15px"></span>'}${icon(d)}<div class="grow">
 <a class="entryTitle" href="${d.url}" target="_blank">${highlight(d.title)}</a>
 <p>${highlight(d.desc)}</p><div class="pills"><i class="type">${d.type}</i>${tags.slice(0,2).map(s=>'<i>'+esc(s)+'</i>').join('')}　${d.group} / ${d.biz}　·　${d.ext}　·　${d.date}</div></div>${controls(d)}</div>`
 }).join('')||'<div class="empty">未找到匹配资料，请尝试其他关键词或放宽筛选条件。<br><button class="light" onclick="resetSearch()">重置筛选</button>　<button class="light" onclick="ask()">转到智能问答</button></div>'
 ux.setPage(results.slice((page-1)*6,page*6).filter(r=>r.d.size).map(r=>r.d.id))
 const pages=Math.ceil(results.length/6)
 $('pages').innerHTML=pages>1?`<small>第 ${page} / ${pages} 页</small><div>${Array.from({length:pages},(_,i)=>Math.abs(i+1-page)<=2||!i||i+1===pages?`<button class="${page===i+1?'active':''}" onclick="render(${i+1},true);scrollTo(0,0)">${i+1}</button>`:'').join('')}</div>`:''
}
render()
