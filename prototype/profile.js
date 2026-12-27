const $=id=>document.getElementById(id)
const labels=['我的收藏','最近浏览','下载记录'],keys=['stars','visits','downloads']
let tabIndex=Math.max(0,keys.indexOf(location.hash.slice(1)))
$('app').innerHTML=`<div class="profileUser"><span class="avatarLarge">李</span><div class="grow"><h2>李明</h2><small>河南省　·　行销团队　·　示例账号</small></div><div class="row" id="scores"></div></div>
<div class="portalLayout"><section class="panel portalLeft"><div id="side"></div><hr><button class="sideItem" onclick="location.href='search.html'"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg> 搜索全部知识 <svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="m12 5 7 7-7 7" /> </svg></button></section>
<section class="panel portalRight"><div class="resultsTop"><h2 id="heading"></h2><small id="desc"></small></div><div class="profileTools"><label><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg><input id="query" placeholder="搜索资料名称" oninput="draw()"></label><select id="group" onchange="draw()"><option value="">全部范围</option>${[...portal.groups,'通用知识'].map(s=>'<option>'+s+'</option>').join('')}</select></div><div id="content"></div></section></div>
<footer>个人记录仅保存在当前浏览器。下载记录来自模拟下载操作。</footer>`
function switchTab(i){tabIndex=i;history.replaceState(null,'','#'+keys[i]);$('query').value=$('group').value='';draw()}
function draw(){
 const sets=keys.map(portal.read)
 $('scores').innerHTML=labels.map((l,i)=>`<button class="score" onclick="switchTab(${i})"><span><strong>${sets[i].length}</strong><small>${l}</small></span></button>`).join('')
 $('side').innerHTML=labels.map((v,i)=>`<button class="sideItem ${i===tabIndex?'on':''}" style="justify-content:start;height:46px;font-size:15px" onclick="switchTab(${i})">${['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />   <path d="M3 3v5h5" />   <path d="M12 7v5l4 2" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 15V3" />   <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />   <path d="m7 10 5 5 5-5" /> </svg>'][i]}${v}</button>`).join('')
 $('heading').textContent=labels[tabIndex]
 $('desc').textContent=['按收藏时间倒序','同一资料只展示最近一次浏览','按模拟下载时间倒序'][tabIndex]
 $('content').innerHTML=sets[tabIndex].map(({title,titles,time,id,ids},rowIndex)=>{
 const rows=(titles||[title]).map((t,j)=>{
 const d=portal.find(ids?.[j]||id||t)
 if(d)t=d.title
 if(!t.includes($('query').value.trim())||$('group').value&&d?.group!==$('group').value)return ''
 if(!d)return `<div class="profileRow">${portal.esc(t)}　·　已不可用 ${tabIndex===0?'<button onclick="removeStar('+rowIndex+')">取消收藏</button>':''}</div>`
 return `<div class="profileRow">${portal.icon(d)}<div class="grow"><a class="entryTitle" href="${d.url}" target="_blank">${portal.esc(t)}</a><div class="pills">${d.group} / ${d.biz}　·　${d.ext}${d.size?'　·　'+d.size:''}</div></div><small>${new Date(time).toLocaleString('zh-CN',{hour12:false})}</small>${portal.controls(d)}</div>`
 }).join('')
 return rows&&titles?.length>1?'<details><summary style="cursor:pointer;padding:15px 0">批量下载 · '+titles.length+' 份文件</summary>'+rows+'</details>':rows
 }).join('')||'<div class="empty">暂无匹配的资料<br><a class="light" href="search.html">去查找资料</a></div>'
}
function removeStar(i){const a=portal.read('stars');a.splice(i,1);portal.save('stars',a);draw()}
draw();window.addEventListener('portalChange',draw);window.addEventListener('storage',draw);window.addEventListener('pageshow',draw)
