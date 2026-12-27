const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const keyFor=d=>'hn.tags.'+d.title
function tags(d){
 return JSON.parse(localStorage.getItem(keyFor(d))||'null')||d.tags||d.labels||[d.tag,['县级','硬件','郑州','建设规范','产品介绍','洛阳','选型','行业政策'][d.id]]
}
let draft=[],editing
const canTag=d=>portal.canMaintain(Number(portal.read('v2.role')),portal.find(d.key||d.title)?.dir)
function editTags(id){
 if(!canTag(items[id]))return
 editing=items[id];draft=tags(editing)
 $('entry').value='';showDraft();$('editor').showModal()
}
function showDraft(){
 $('draft').innerHTML=draft.map((s,i)=>`<button onclick="draft.splice(${i},1);showDraft()">${esc(s)} ×</button>`).join('')
}
function addTag(){
 const value=$('entry').value.trim()
 if(value&&!draft.includes(value))draft.push(value)
 $('entry').value='';showDraft()
}
function saveTags(){
 if(!canTag(editing))return
 addTag();localStorage.setItem(keyFor(editing),JSON.stringify(draft))
 $('editor').close()
 if($('articleTags')){$('articleTags').innerHTML=tagRow(editing);return}
 if(params.has('file'))return fileDetails(editing)
 refreshFilters();render()
}
function tagRow(d,short=false){
 return `<div class="tagrow">${tags(d).slice(0,short?2:undefined).map(t=>'<span>'+esc(t)+'</span>').join('')}<button ${canTag(d)?'':'hidden disabled'} title="编辑标签" onclick="editTags(${d.id})">＋ 标签</button></div>`
}
function refreshFilters(){
 const labels=[...new Set(items.flatMap(tags))]
 if(!labels.includes($('tag').value))$('tag').value=''
 const rows=[['format','文件格式',['PPTX','XLSX','PDF','DOCX']],['tag','文件标签',labels],['since','更新时间',['2026-12-16','2026-12-12','2026-11-19']]]
 $('options').innerHTML=rows.map(([id,label,arr])=>`<div class="options"><b>${label}</b>${['',...arr].map((v,i)=>`<button class="${$(id).value===v?'active':''}" data-key="${id}" data-val="${esc(v)}" onclick="choose(this)">${i? id==='since'?['近 3 天','近 7 天','近 30 天'][i-1]:esc(v):'不限'}</button>`).join('')}</div>`).join('')
 const n=rows.filter(([k])=>$(k).value).length+Number(!$('nested').checked)
 $('filterLabel').textContent=n?'筛选 · '+n:'筛选'
}
function choose(el){$(el.dataset.key).value=el.dataset.val;render()}
function preview(id){
 const url=portal.byId(items[id].key).url
 window.open(url,'_blank','noopener')
}
function card(d){
 return `<article class="item"><button class="cover" aria-label="预览 ${d.title}" onclick="preview(${d.id})">${pageSvg(d,0)}</button>
 <input ${d.size?"":"disabled hidden"} aria-label="选择资料" type="checkbox" value="${d.id}" onchange="sync()">
 <div class="caption"><button title="${d.title}" onclick="preview(${d.id})">${d.title}</button>${tagRow(d,true)}
 <div class="row"><span>${d.ext} · ${d.size}</span><span>${d.date.slice(5)}</span><button class="${favorites.has(d.title)?'saved':''}" title="收藏" onclick="favorite(this,${d.id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" /> </svg></button><button ${d.size?"":"hidden disabled"} title="下载" onclick="downloadDemo([${d.id}])"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 15V3" />   <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />   <path d="m7 10 5 5 5-5" /> </svg></button></div></div></article>`
}
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function pageSvg(d,page){
 if(d.custom)return '<div style="padding:10%;color:#184ea6;background:#eff5ff;height:100%">'+esc(d.ext)+'<br>'+esc(d.title)+'</div>'
 if(d.labels)return commonPage(d,page)
 const uid='p'+d.id+'x'+page+'x'+(++serial)
 const txt=(x,y,s,size=22,color='#203958',bold=400)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold}" fill="${color}">${s}</text>`
 const themes=[['#08265d','#1776e6'],['#126953','#31aa83'],['#133959','#4893b0'],['#173d80','#428cea'],['#282364','#5e64df'],['#4a2d51','#ec9b65'],['#16596b','#38a1a0'],['#942e27','#d6714a']]
 const [dark,light]=themes[d.sample??d.id]||themes[0],biz=businesses[g][b]
 let art=''
 if(d.ext==='XLSX'){
 const tables=[
 ['硬件配置清单','序号|设备名称|规格说明|数量|单位','01|采集终端|高清采集|12|台','02|存储设备|集中存储|2|套','03|管理工作站|双屏显示|4|台','04|交换机|千兆接入|2|台','05|显示终端|高清显示|6|台','06|配套线材|现场配套|1|批'],
 ['软件配置清单','序号|软件模块|功能说明|数量|单位','01|平台管理|权限与配置|1|套','02|数据管理|数据归档|1|套','03|视频管理|视频检索|1|套','04|工作台|业务办理|4|套']]
 art=txt(44,55,d.title,31,dark,700)+txt(45,94,tables[page][0]+'　/　示例数据',18,dark)+tables[page].slice(1).map((row,r)=>`<rect x="44" y="${112+r*45}" width="712" height="45" fill="${r?r%2?'#eef7f4':'#f9fcfb':dark}"/>`+row.split('|').map((v,c)=>txt([65,160,368,580,687][c],142+r*45,v,19,r?dark:'white')).join('')).join('')+repeat(4,i=>`<path d="M${[140,348,560,664][i]} 112v315" stroke="#b7d9d0"/>`)
 }else if(page){
 const sections=page===1?['项目背景','业务需求','实施范围']:['现场调研','方案确认','交付检查']
 const notes=page===1?['梳理现有场所、设备与系统，记录当前业务流程。','明确一线人员的使用场景和资料查询需求。','按业务区域划分建设内容，确定各项工作负责人。']:['核对点位数量、网络条件和现有资源。','与使用部门确认配置清单、功能范围和实施计划。','逐项验证设备接入、业务操作和资料归档。']
 art=txt(50,66,biz+' · '+(page===1?'需求分析':'实施步骤'),36,dark,700)+sections.map((s,i)=>txt(50,147+94*i,'0'+(i+1),32,light,700)+txt(125,142+i*94,s,25,dark,600)+txt(125,178+i*94,notes[i],21)).join('')+txt(50,424,'河南行销智库  /  示例内容',16,light)
 }else if(d.sample===3||d.sample===7){
 art=txt(400,66,'河 南 行 销 智 库    ·    业 务 参 考',20,dark,600).replace('<text','<text text-anchor="middle"')+`<path d="M68 92H732" stroke="${light}" stroke-width="4"/>`+txt(400,165,d.title,36,dark,700).replace('<text','<text text-anchor="middle"')+txt(80,244,'一、适用范围',25,dark,600)+txt(80,295,'本资料用于前期业务交流、场景调研及建设需求梳理。',22)+txt(80,340,'具体实施内容需结合现场情况及客户要求进一步确认。',22)+txt(80,402,'内部交流资料   /   示例文档',17,light)
 }else{
 art=`<defs><linearGradient id="${uid}" x2="1" y2=".6"><stop stop-color="${dark}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
 <rect width="800" height="450" fill="url(#${uid})"/>
 <circle cx="680" cy="170" r="220" fill="#ffffff0a"/><circle cx="680" cy="170" r="174" stroke="#ffffff30" fill="none"/>
 ${repeat(37,i=>{const x=i*23,y=365-105*Math.sin(i*8)**2-(i>20?80*Math.sin(i*3)**2:0);return `<rect x="${x}" y="${y}" width="21" height="250" fill="${dark}" opacity=".5"/><path d="M${x+5} ${y+7}v170m8 -170v170" stroke="#b7eaff" stroke-width="4" stroke-dasharray="3 7" opacity=".37"/>`})}
 ${repeat(15,i=>`<path d="M-50 ${395+i*5}Q330 ${290+i*11} 850 ${362-i*12}" stroke="#a2e8ff" stroke-width="1.5" opacity=".55" fill="none"/>`)}
 <path d="M56 96H125" stroke="#9fe7ff" stroke-width="6"/>`+txt(55,66,groups[g]+'行业   /   '+cats[d.type],21,'white')+txt(53,182,d.title,Math.min(49,691/d.title.length), 'white',700)+txt(56,240,'河南行销智库   ·   2026',23,'#dfefff')
 }
 return `<svg viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg"><rect width="800" height="450" fill="white"/>${art}</svg>`
}
let serial=0
let position=0,zoom=100,current
function fileDetails(d){
 $('details').innerHTML=`<h2>文件信息</h2>${[['资料类型',cats[d.type]],['文件格式',d.ext],['文件大小',d.size],['更新时间',d.date],['浏览量',d.views],['下载量',d.downloads]].map(([k,v])=>`<div class="row"><small>${k}</small>${v}</div>`).join('')}<hr><h2>文件标签</h2>${tagRow(d)}<hr><p>当前为示例文档，内容仅供体验预览功能。</p>`
 ux.enrich(portal.byId(d.key))
}
function reader(id){
 current=items[id]||items[0]
 const d=current
 portal.visit(d.key)
 document.title=d.title+' · 河南行销智库'
 $('library').hidden=true
 $('reader').hidden=false
 document.querySelector('header button.on').onclick=()=>location.href=d.labels?'common.html':'industry.html'
 const target=d.labels?'common.html?section='+d.type:'industry.html?'+new URLSearchParams({group:groups[g],biz:businesses[g][b]})
 $('reader').innerHTML=`<div class="path"><button onclick="location.href='${target}'"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m12 19-7-7 7-7" />   <path d="M19 12H5" /> </svg> 返回资料列表</button> / ${groups[g]} / ${businesses[g][b]} / 文件预览</div>
 <div class="row filebar"><h1 id="fileTitle">${d.title}.${d.ext.toLowerCase()}</h1><button class="primary" onclick="downloadDemo([${d.id}])"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 15V3" />   <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />   <path d="m7 10 5 5 5-5" /> </svg> 下载原件</button></div>
 <div class="reader"><section class="panel viewer" id="viewer"><div class="tools">
 <button id="prev" title="上一页" onclick="turn(position-1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m15 18-6-6 6-6" /> </svg></button><span id="counter"></span><button id="next" title="下一页" onclick="turn(position+1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m9 18 6-6-6-6" /> </svg></button><i></i>
 <button title="缩小" onclick="scale(-20)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" /> </svg></button><button id="zoom" onclick="zoom=100;scale(0)">100%</button><button title="放大" onclick="scale(20)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="M12 5v14" /> </svg></button><i></i>
 <button title="全屏" onclick="document.fullscreenElement?document.exitFullscreen():$('viewer').requestFullscreen()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M8 3H5a2 2 0 0 0-2 2v3" />   <path d="M21 8V5a2 2 0 0 0-2-2h-3" />   <path d="M3 16v3a2 2 0 0 0 2 2h3" />   <path d="M16 21h3a2 2 0 0 0 2-2v-3" /> </svg></button></div>
 <div class="stage"><div class="sheet" id="sheet"></div></div><div class="thumbs" id="thumbs"></div></section><div class="panel details" id="details"></div></div>`
 fileDetails(d);turn(0)
 document.addEventListener('keydown',e=>{if(!document.querySelector('dialog[open]')&&['ArrowLeft','ArrowRight'].includes(e.key))turn(position+(e.key==='ArrowRight'?1:-1))})
}
function turn(n){
 const excel=current.ext==='XLSX',count=excel?2:3
 if(n<0||n>=count)return
 position=n
 $('counter').textContent=(excel?'工作表 ':'')+(n+1)+' / '+count
 $('prev').disabled=!n;$('next').disabled=n===count-1
 $('sheet').innerHTML=pageSvg(current,n)
 $('thumbs').innerHTML=repeat(count,i=>`<button class="${i===n?'chosen':''}" onclick="turn(${i})">${excel?(current.sheets||['硬件配置','软件配置'])[i]:pageSvg(current,i)}</button>`)
}
function scale(step){
 zoom=Math.max(60,Math.min(220,zoom+step))
 $('sheet').style.width=$('zoom').textContent=zoom+'%'
}
