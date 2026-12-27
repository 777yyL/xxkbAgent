const portal=(()=>{
const groups=['公安','文教卫','政企','交通'], businesses=[['执法办案','智慧警务','社会治理','警务实战'],['普教','智慧医疗','高教','文旅'],['数字政府','智慧园区','企业服务'],['智慧高速','城市交通','轨道交通']]
const records=[
['管理中心整体解决方案',1,'PPTX','32.6 MB',986,2650,'重点推荐'],
['中心软硬件标准配置清单',2,'XLSX','2.4 MB',812,1420,'标准版'],
['郑州市｜中心建设项目案例',3,'PDF','12.8 MB',568,1876,'地市实践'],
['场所智能化建设技术规范',4,'DOCX','1.6 MB',427,930,'标准版'],
['一体化平台产品介绍',1,'PPTX','26.5 MB',735,1378,'重点推荐'],
['洛阳市｜数字化升级实践',3,'PDF','8.3 MB',356,812,'地市实践'],
['中心设备选型参考表',2,'XLSX','3.2 MB',291,675,'标准版'],
['行业政策解读与市场机会',4,'PDF','5.1 MB',208,549,'重点推荐']]
const rows=[
 ['售前客户交流汇报模板',0,'汇报模板','PPTX','18.6 MB','客户交流','标准版'],
 ['投标文件自查清单',1,'投标准备','XLSX','1.2 MB','标书检查','标准版'],
 ['企业投标资质汇编',2,'企业资质','PDF','12.3 MB','资质材料','投标准备'],
 ['项目交付常见问题与避坑指南',3,'交付经验','文章','','项目交付','经验总结'],
 ['投标文件编制规范与检查清单',1,'投标准备','DOCX','2.3 MB','标书编制','注意事项'],
 ['项目阶段总结汇报模板',0,'汇报模板','PPTX','8.6 MB','项目复盘','汇报材料'],
 ['中国政府采购网',1,'公告查询','链接','','采购公告','官方网站','https://www.ccgp.gov.cn/'],
 ['产品检测报告资料索引',2,'产品证明','XLSX','1.6 MB','检测报告','产品资料'],
 ['客户需求调研记录表',0,'常用表格','DOCX','0.6 MB','需求调研','客户交流'],
 ['投标前容易遗漏的三个细节',3,'投标经验','文章','','投标准备','经验总结'],
 ['资质材料使用说明',2,'企业资质','文章','','资质材料','使用说明'],
 ['客户交流前的准备清单',3,'客户沟通','文章','','客户交流','经验总结']]
const types=['全部','解决方案','软硬件配单','项目案例','政策与机会点']
const descriptions=['面向客户交流，介绍建设背景、系统架构、功能分区及实施步骤。','按硬件与软件分表整理设备名称、规格、配置数量和单位。','结合郑州项目实践，梳理建设需求、主要应用场景和交付成果。','整理建设范围、场所要求、技术指标及验收注意事项。','介绍一体化平台的主要模块、功能特点和使用场景。','从洛阳项目案例了解数字化升级思路和现场实施经验。','按设备用途和规格整理选型参考，辅助项目初期配置。','归纳行业政策方向，整理客户交流中的需求线索。']
const catalogue=groups.flatMap((group,g)=>businesses[g].flatMap(biz=>records.map(([s,t,ext,size,downloads,views,tag],id)=>{
 const title=s.includes('｜')?s.replace('｜',biz):biz+s
 return {title,group,biz,kind:'文件',type:types[t],ext,size,downloads,views,date:'2026-12-'+(18-id),tags:[tag,['县级','硬件','郑州','建设规范','产品介绍','洛阳','选型','行业政策'][id]],desc:biz+' · '+descriptions[id],url:'industry.html?'+new URLSearchParams({group,biz,file:id})}
})))
rows.forEach(([title,k,sub,ext,size,a,c,url],id)=>catalogue.push({title,group:'通用知识',biz:['模板库','招投标资料','资质','避坑指南'][k],kind:url?'外部链接':size?'文件':'在线文章',type:sub,ext,size,downloads:size?1100-id*79:0,views:1827-id*111,date:'2026-12-'+String(18-id).padStart(2,'0'),tags:[a,c],desc:sub+' · '+a+'，'+c,url:'common.html?file='+id}))
const stored=read('v2.catalog')
const base=catalogue.map((d,i)=>{
 const common=d.group==='通用知识'
 const number=Number(new URL(d.url,location.href).searchParams.get('file'))
 const id='k'+i
 const {url,...rest}=d
 return {...rest,id,number,common,refs:[],owner:['李明','王雪','张伟','赵晨','陈静'][i%5],state:0,
   dir:[d.group,d.biz,common?d.type:['标准方案','配置清单','地市案例','政策文件'][types.indexOf(d.type)-1]].join(' / '),
   alias:common?rows[number][7]:null,created:i%12,updated:i%3===0?Math.min(11,i%12+2+i%5):null,log:['首次发布']}
})
const all=stored.length?stored:base.filter((d,i)=>d.common||i<8||i%8<8-Math.floor(i/8)%5)
function live(d){
 const common=d.group==='通用知识'
 const url=(common?'common':'industry')+'.html?'+new URLSearchParams({group:d.group,biz:d.biz,file:d.number,uid:d.id})
 return {...d,url,locations:[d.dir,...d.refs]}
}
catalogue.splice(0,catalogue.length,...all.filter(d=>!d.state).map(live))
const byId=id=>catalogue.find(d=>d.id===id)
const find=t=>byId(t)||catalogue.find(d=>d.title===t)
const within=(d,group,biz)=>d.locations.some(v=>v.split(' / ')[0]===group&&(!biz||v.split(' / ')[1]===biz))
const summary=(rows,k)=>rows.reduce((s,d)=>s+d[k],0)
const total=(k)=>summary(catalogue,k)
function read(key){try{return JSON.parse(localStorage.getItem('hn.'+key)||'[]')}catch{return []}}
const save=(key,arr)=>localStorage.setItem('hn.'+key,JSON.stringify(arr))
function persist(rows){save('v2.catalog',rows)}
const savedTitles=()=>read('stars').map(x=>find(x.id||x.title)?.title).filter(Boolean)
function update(key,title,remove){
 const d=find(title)
 if(!d)return
 const a=read(key).filter(x=>x.id?x.id!==d.id:x.title!==title)
 if(!remove)a.unshift({title:d.title,id:d.id,time:Date.now()})
 save(key,a)
}
function toggle(title){update('stars',title,savedTitles().includes(find(title)?.title))}
function visit(title){update('visits',title,false)}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function download(titles){
 const a=[...new Set(titles)].map(find).filter(d=>d?.kind==='文件')
 if(!a.length)return
 const dialog=document.createElement('dialog')
 document.body.append(dialog)
 dialog.innerHTML=`<div class="row"><h2>下载清单 · ${a.length} 份文件</h2><button onclick="this.closest('dialog').close()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M18 6 6 18" />   <path d="m6 6 12 12" /> </svg></button></div><p>共 ${a.reduce((s,d)=>s+parseFloat(d.size),0).toFixed(1)} MB</p>${a.map(d=>'<p>'+esc(d.title)+' · '+d.ext+'</p>').join('')}<small>演示操作仅写入模拟下载记录，不会下载实际文件。</small><div class="endBtns"><button class="blue">模拟下载完成</button></div>`
 dialog.onclose=()=>dialog.remove()
 dialog.querySelector('.blue').onclick=()=>{save('downloads',[{time:Date.now(),ids:a.map(d=>d.id),titles:a.map(d=>d.title)},...read('downloads')]);dialog.close();window.dispatchEvent(new CustomEvent('downloaded',{detail:a.map(d=>d.id)}));window.dispatchEvent(new Event('portalChange'))}
 dialog.showModal()
}
const glyphs={star:'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" /> </svg>',download:'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 15V3" />   <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />   <path d="m7 10 5 5 5-5" /> </svg>',arrow:'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M7 7h10v10" />   <path d="M7 17 17 7" /> </svg>',search:'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m21 21-4.34-4.34" />   <circle cx="11" cy="11" r="8" /> </svg>',book:'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 5v16" />   <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" /> </svg>'}
function icon(d){
 const [abbr,color]=({PDF:['PDF','#eb5651'],PPTX:['P','#f26a3b'],DOCX:['W','#387ae5'],XLSX:['X','#11a879'],文章:['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 5v16" />   <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" /> </svg>','#8055e9'],链接:['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" />   <path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" />   <path d="m9 15 6-6" /> </svg>','#147fba']})[d.ext]||["F","#647893"]
 return `<span class="paperIcon" style="background:${color}">${abbr}</span>`
}
function controls(d){
 const i=catalogue.indexOf(d)
 return `<div class="itemActions"><button class="${savedTitles().includes(d.title)?'gold':''}" data-star="${i}" title="收藏"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" /> </svg></button>${d.size?`<button title="下载" data-download="${i}"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M12 15V3" />   <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />   <path d="m7 10 5 5 5-5" /> </svg></button>`:`<a href="${d.url}" target="_blank" title="打开"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M7 7h10v10" />   <path d="M7 17 17 7" /> </svg></a>`}</div>`
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-star],[data-download]')
 if(!button)return
 if(button.dataset.star){toggle(catalogue[button.dataset.star].id);button.classList.toggle('gold');window.dispatchEvent(new Event('portalChange'))}
 else download([catalogue[button.dataset.download].id])
})
function keywords(q){
 const clean=q.trim().toLowerCase()
 if(!clean)return []
 const tokens=[...groups,...businesses.flat(),...types.slice(1),'方案','配单','案例','招投标','投标','模板','资质','政策','设备','普教','指南','标准','客户交流','郑州','洛阳','县级','项目交付','配套','硬件','采购','避坑']
 return [...new Set([...clean.split(/[ ，、。？]+/),...tokens.filter(v=>clean.includes(v))])].filter(Boolean)
}
const schoolTerms=['智慧校园','中小学','中学','小学','高中','初中','基础教育']
const model=q=>q.match(/(?:麒麟|骁龙|天玑|鲲鹏|昇腾|型号)\s*[-：:]?\s*\d+[a-z0-9-]*/i)?.[0]||q.match(/(?=[a-z0-9-]*\d)[a-z]+[a-z0-9-]*\d[a-z0-9-]*/i)?.[0]
function intent(q){
 const biz=businesses.flat().filter(x=>q.includes(x))
 if(schoolTerms.some(term=>q.includes(term))&&!biz.includes('普教'))biz.push('普教')
 const group=groups.filter(x=>q.includes(x))
 const category=types.slice(1).filter((_,i)=>['方案','配单','案例','政策'].some((v,j)=>j===i&&q.includes(v)))
 const terms=keywords(q)
 return {biz,group,category,terms,model:model(q)}
}
function matches(q,skip=[]){
 const spec=intent(q)
 const {biz,group,category,terms}=spec
 const active=arr=>arr.filter(v=>!skip.includes(v))
 const needle=spec.model?.toLowerCase().replace(/\s/g,'').replace(/^型号[：:-]?/,'')
 const modelPattern=needle&&new RegExp('(?<![a-z0-9-])'+needle+'(?![a-z0-9-])')
 const exact=skip.length?[]:catalogue.filter(d=>q.includes(d.title))
 return catalogue.map(d=>{
 const tags=read('tags.'+d.title)
 const labels=tags.length?tags:d.tags
 const meta=[...d.locations,d.ext,d.kind,d.type,d.desc,...labels].join(' ').toLowerCase()
 const text=d.title.toLowerCase()+' '+meta
 const score=terms.reduce((s,t)=>s+(d.title.toLowerCase().includes(t)?10:meta.includes(t)?4:0)*t.length,0)
 const has=(arr,fn)=>!active(arr).length||active(arr).some(fn)
 const scoped=has(biz,v=>d.locations.some(path=>path.split(' / ')[1]===v))&&has(group,v=>within(d,v))&&has(category,v=>d.type===v)
 const supported=!modelPattern||[d.title,meta,d.body||''].some(value=>modelPattern.test(value.toLowerCase().replace(/([\u4e00-\u9fff])\s+(?=\d)/g,'$1')))
 const ok=supported&&(exact.length?exact.includes(d):
   scoped&&(!terms.length||score||biz.length||group.length||category.length||!!modelPattern))
 return {d,score,tags:labels,ok}
 }).filter(r=>r.ok).sort((a,b)=>b.score-a.score)
}
// 演示角色的固定维护范围，按原件路径判断，引用不扩大权限。
const scopes=['全省','公安','公安 / 执法办案','']
const canMaintain=(role,path)=>role===0||!!scopes[role]&&(path===scopes[role]||path?.startsWith(scopes[role]+' / '))
return {scopes,canMaintain,intent,within,all,byId,summary,total,persist,types,catalogue,records,groups,businesses,rows,find,esc,read,save,toggle,visit,savedTitles,download,icon,controls,matches,keywords,glyphs}
})()
