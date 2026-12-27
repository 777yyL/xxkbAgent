const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
const groups=['通用知识'],cats=['模板库','招投标资料','资质','避坑指南'],businesses=[cats],g=0
const icons=['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <rect width="18" height="18" x="3" y="3" rx="2" />   <path d="M3 9h18" />   <path d="M9 21V9" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m14 13-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381" />   <path d="m16 16 6-6" />   <path d="m21.5 10.5-8-8" />   <path d="m8 8 6-6" />   <path d="m8.5 7.5 8 8" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" />   <circle cx="12" cy="8" r="6" /> </svg>','<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />   <path d="m9 12 2 2 4-4" /> </svg>']
const colors=['#286ef0','#8155dd','#db862a','#0ba58b']
const descriptions=['汇报、方案与常用表格','标书编制、评审与公告','企业资质与证明文件','项目经验与风险提示']
const kinds=['全部资料','文件','在线文章','外部链接']
const rows=portal.rows
const items=portal.catalogue.filter(d=>d.common).map((d,id)=>({...d,key:d.id,id,type:cats.indexOf(d.biz),sub:d.type,labels:d.tags,url:d.alias,kind:d.size?1:d.ext==='文章'?2:3,sheets:['资料清单','核对记录']}))
let b=-1,folder='',category=0,tiles=true,visible=[],checked=new Set(),favorites=new Set()
function loadStars(){favorites=new Set(items.filter(d=>portal.savedTitles().includes(d.title)).map(d=>d.id))}
loadStars()
function section(n,sub=''){
 b=n;folder=sub
 $('trail').textContent=n<0?'':' / '+cats[n]+(sub?' / '+sub:'')
 $('collections').innerHTML=cats.map((s,i)=>`<button class="${i===b?'chosen':''}" style="--ink:${colors[i]};--bg:${colors[i]}15;--border:${colors[i]}24" onclick="section(${i})"><span><b>${s}</b><small>${descriptions[i]}</small><strong>${items.filter(d=>d.type===i).length} 份资料　→</strong></span>${icons[i]}</button>`).join('')
 $('subdirs').innerHTML=n<0?'':`<button onclick="section(-1)"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m12 19-7-7 7-7" />   <path d="M19 12H5" /> </svg> 全部目录</button><button class="${!sub?'active':''}" onclick="section(b)">全部${cats[n]}</button>`+[...new Set(items.filter(d=>d.type===n).map(d=>d.sub))].map(s=>`<button class="${sub===s?'active':''}" onclick="section(b,'${s}')"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /> </svg> ${s}</button>`).join('')
 if(!params.has('file'))history.replaceState(null,'',n<0?'common.html':'common.html?'+new URLSearchParams({section:n,sub}))
 reset()
}
function reset(){
 $('query').value=$('format').value=$('tag').value=$('since').value=''
 category=0;render()
}
function render(){
 refreshFilters()
 const q=$('query').value.trim().toLowerCase()
 const pool=items.filter(d=>(b<0||b===d.type)&&(!folder||d.sub===folder)&&(!$('format').value||$('format').value===d.ext)&&(!$('tag').value||tags(d).includes($('tag').value))&&d.date>=$('since').value&&[d.title,cats[d.type],d.sub,d.ext,...tags(d)].join(' ').toLowerCase().includes(q))
 $('categories').innerHTML=kinds.map((k,i)=>`<button class="${category===i?'on':''}" onclick="category=${i};render()">${k}<span>${pool.filter(d=>!i||d.kind===i).length}</span></button>`).join('')
 visible=pool.filter(d=>!category||d.kind===category)
 const key=['','downloads','views'][$('sort').selectedIndex]
 if(key)visible.sort((x,y)=>y[key]-x[key])
 document.querySelectorAll('.toggle button').forEach((el,i)=>el.classList.toggle('active',i===+tiles))
 const list=visible.map(d=>{
  const check=d.kind===1?`<input type="checkbox" aria-label="选择文件" value="${d.id}" onchange="sync()">`:'<span></span>'
  const actions=`<button title="收藏" class="${favorites.has(d.id)?'saved':''}" onclick="favorite(this,${d.id})"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" /> </svg></button>`+(d.kind===1?`<button title="下载" onclick="downloadDemo([${d.id}])"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 15V3" />   <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />   <path d="m7 10 5 5 5-5" /> </svg></button>`:`<button title="打开详情" onclick="preview(${d.id})">${d.url?'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M15 3h6v6" />   <path d="M10 14 21 3" />   <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /> </svg>':'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 5v16" />   <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" /> </svg>'}</button>`)
  const meta=d.size?d.ext+' · '+d.size:kinds[d.kind]
  if(tiles)return `<article class="item"><button class="cover" onclick="preview(${d.id})" aria-label="打开${d.title}">${pageSvg(d,0)}<span class="kind">${cats[d.type]}</span></button>${check}
  <div class="caption"><button onclick="preview(${d.id})" title="${d.title}">${d.title}</button>${tagRow(d,true)}<div class="row"><span>${meta}</span><span>${d.date.slice(5)}</span>${actions}</div></div></article>`
  return `<div class="grid">${check}<button class="name" onclick="preview(${d.id})"><span class="doc" style="--ink:${colors[d.type]}">${d.ext[0]}</span><span>${d.title}<small>${meta}　·　${tags(d).map(esc).join(' / ')}</small></span></button><span>${cats[d.type]}</span><span>${d.date}</span><span>${d.views}</span><div class="actions">${actions}</div></div>`
 }).join('')
 $('results').innerHTML=!list?'<div class="empty">当前目录没有匹配资料　<button onclick="reset()">清除筛选</button></div>':tiles?'<div class="tiles">'+list+'</div>':'<div class="grid head"><input id="all" type="checkbox" aria-label="全选文件" onchange="selectAll(this.checked)">知识名称<span>所属目录</span><span>更新时间</span><span>浏览量</span>操作</div>'+list
 document.querySelectorAll('#results input:not(#all)').forEach(el=>{
  el.dataset.pick=items[+el.value].key
  el.removeAttribute('onchange')
 })
 ux.setPage(visible.filter(d=>d.size).map(d=>d.key))
 $('total').textContent='共 '+visible.length+' 份资料'
 $('batch').hidden=true
}
function selectAll(v){ux.batch(v)}
function favorite(el,id){portal.toggle(items[id].key);favorites.has(id)?favorites.delete(id):favorites.add(id);el.classList.toggle('saved')}
function info(t,html){$('title').textContent=t;$('body').innerHTML=html;$('modal').showModal()}
function downloadDemo(ids){portal.download(ids.map(i=>items[i].key))}
function overview(){location.href='overview.html'}
const notes={
 3:[['需求确认','将每项需求对应到验收场景，记录确认人和日期。客户提出变更时，先确认工期、费用及验收范围的影响。'],['现场准备','开工前与现场负责人逐项核对供电、网络、机柜和施工时间窗口。提前标记仍需协调的事项。'],['交接验收','按照确认的清单留存测试结果、问题处理记录和交接材料，确保未完成事项有人跟进。']],
 9:[['版本','先确认招标文件是否发布过补充说明，并更新内部检查表。'],['签章','逐页比对项目要求，交叉核对签字、盖章和日期。'],['提交','预留文件打包、上传和检查时间，保存提交记录。']],
 10:[['核对用途','确认客户要求的证明材料及适用主体。'],['检查文件','确认名称、页码和扫描件清晰度，发现问题联系维护人。'],['使用记录','按项目整理使用清单，方便后续复核。']],
 11:[['明确目标','确认参会人员、客户关注的问题以及本次交流需要达成的结论。'],['准备材料','根据交流时间筛选方案、案例和配单，提前核对演示环境。'],['记录后续事项','会后整理需求清单，明确跟进人和反馈时间。']]
}
function readText(d){
 portal.visit(d.key)
 $('library').hidden=true;$('reader').hidden=false;document.title=d.title+' · 河南行销智库'
 $('reader').innerHTML=`<div class="path"><button onclick="location.href='common.html?section=${d.type}'"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m12 19-7-7 7-7" />   <path d="M19 12H5" /> </svg> 返回${cats[d.type]}</button> / ${d.sub} / ${kinds[d.kind]}</div>
 <div class="reader"><article class="panel readText"><h1>${d.title}</h1><small>河南行销智库　·　${d.date} 更新　·　${d.views} 次浏览</small>
 ${d.url?`<div class="lead">可前往中国政府采购网查找采购公告。将打开外部网站，内容由目标站点提供。</div><p>${d.url}</p><a class="primary" href="${d.url}" target="_blank" rel="noopener noreferrer">访问原网站 ↗</a>`:`<div class="lead">${notes[d.number].map(([title],i)=>'0'+(i+1)+'　'+title).join('　　 ')}</div>${notes[d.number].map(([title,body],i)=>'<h2>'+ (i+1)+' . '+title+'</h2><p>'+body+'</p>').join('')}`}
 </article><div id="details" class="panel details"><h2>资料信息</h2><p>${cats[d.type]} / ${d.sub}</p><hr><h2>知识标签</h2><div id="articleTags">${tagRow(d)}</div><hr><p>示例内容，仅供体验浏览流程。</p></div></div>`
 ux.enrich(portal.byId(d.key))
}
function commonPage(d,p){
 const text=(x,y,s,size=22,fill='#254160',weight=400)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}">${s}</text>`
 const accent=colors[d.type]
 let art=''
 if(d.ext==='XLSX'){
  const lines=p?['核对事项','资料完整性','文件名称','项目名称','日期及版本','复核记录']:d.id===1?['检查项目','文件版本','资质材料','技术响应','商务报价','签字盖章']:['报告名称','设备检测报告','产品测试记录','软件测试报告','检测结果汇总','附件清单']
  art=text(55,112,d.title+'　/　'+d.sheets[p],30,'#12684f',700)+lines.map((s,i)=>`<rect x="55" y="${138+i*45}" width="690" height="45" fill="${i?i%2?'#e7f5ef':'#f6fbf9':'#168463'}"/>`+[i||'序号',s,i?'待确认':'状态',i?'项目组':'负责人'].map((v,j)=>text([72,183,438,608][j],168+45*i,v,21,i?'#205747':'white')).join('')).join('')
 }else if(d.id===2&&!p){
  art='<rect width="800" height="450" fill="#fffbf0"/><rect x="34" y="27" width="732" height="396" fill="none" stroke="#c7a361" stroke-width="4"/><rect x="46" y="39" width="708" height="372" fill="none" stroke="#c7a361"/><g transform="translate(400,115)"><path d="M-25 16L-40 70 -13 56 0 74 9 23 25 14 42 70 16 57 4 72" fill="#caa456"/><circle r="39" fill="#ebcc84" stroke="#c49b4d" stroke-width="5"/><path d="M0 -25L8 -8 26 -6 13 7 16 25 0 16 -16 25 -13 7 -26 -6 -8 -8Z" fill="#fff1cd"/></g>'+text(208,262,d.title,48,'#775427',700)+text(280,320,'资 质 目 录   /   示 例',23,'#99743c')
 }else if(p||d.ext==='DOCX'){
  const section=d.id===2?['企业基础资料','资质附件']:d.id===8?['调研对象','跟进计划']:d.id===4?['商务文件','技术文件']:['项目概况','行动计划']
  art=text(54,111,d.title,38,accent,700)+`<path d="M54 145H746" stroke="${accent}" stroke-width="3"/>`+text(55,210,section[Math.max(0,p-1)],30,'#34445c',600)+['项目名称与背景','材料清单与说明','负责人及时间安排'].map((v,i)=>text(55,268+i*54,'0'+(i+1)+'　'+v,24)+'<path d="M350 '+(268+i*54)+'h390" stroke="#c9d6ec" stroke-width="2"/>').join('')
 }else if(d.ext==='PPTX'){
  art=`<rect width="800" height="450" fill="${d.id?'#334186':'#123f91'}"/>`+repeat(26,i=>`<path d="M${185+i*12} 460Q${660-i*6} 315 820 ${-98+i*17}" fill="none" stroke="#7eeaff" opacity=".5" stroke-width="3"/>`)+text(55,213,d.title,47,'white',700)+text(56,280,'河南行销智库   /   2026',24,'#c7e5ff')+'<path d="M56 133h83" stroke="#8de4ff" stroke-width="6"/>'
 }else{
  const c=d.url?'#593ca3':'#076c66'
  art=`<rect width="800" height="450" fill="${d.url?'#f0edff':'#e2f6f2'}"/><circle cx="698" cy="402" r="220" fill="${c}" opacity=".06"/><circle cx="698" cy="402" r="162" fill="${c}" opacity=".06"/>`
  art+=text(48,180,d.title,Math.min(49,710/d.title.length),c,700)+text(50,246,d.url?'www.ccgp.gov.cn':notes[d.number].map(x=>x[0]).join('   /   '),25,c)
  art+=text(48,375,d.url?'官方网站　↗':'经验分享   /   '+d.sub,24,c,500)
  art+=d.url?'<g stroke="#8265db" fill="none" stroke-width="9"><circle cx="671" cy="327" r="71"/><ellipse cx="671" cy="327" rx="33" ry="71"/><path d="M600 327h142"/></g>':'<g transform="rotate(10 665 330)"><rect x="603" y="256" width="116" height="144" rx="12" fill="white" stroke="#49b9a2" stroke-width="7"/><path d="M625 287h70M625 310h44M628 350l17 16 42-37" fill="none" stroke="#2ba08e" stroke-width="9"/></g>'
 }
 return '<svg viewBox="0 0 800 450"><rect width="800" height="450" fill="white"/>'+art+'</svg>'
}
const docId=items.find(d=>params.has('uid')?d.key===params.get('uid'):d.number===Number(params.get('file')))
if(params.has('file')&&(!docId||!portal.byId(docId.key)||params.has('uid')&&params.get('uid')!==docId.key))ux.missing()
else if(params.has('file')&&docId){
 b=docId.type
 if(docId.custom)ux.custom(docId);else if(docId.kind===1)reader(docId.id);else readText(docId)
}else{
 const i=params.has('section')?Number(params.get('section')):-1
 section(cats[i]?i:-1,items.some(d=>d.type===i&&d.sub===params.get('sub'))?params.get('sub'):'')
}
window.addEventListener('storage',e=>{if(!/stars|tags/.test(e.key))return;if(current)fileDetails(current);else if($('articleTags'))$('articleTags').innerHTML=tagRow(docId);else {loadStars();render()}})
