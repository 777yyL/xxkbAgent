const bulkImport=(()=>{
 let step=0,files=[],scope='',keep=true,demo=false,running=false
 const steps=['选择文件','目录与分类映射','检查并确认','导入结果']
 const sample=[
 ['标准方案/执法办案整体解决方案.pptx',0,32.6],
 ['标准方案/区县版建设方案.pptx',0,18.3,'同名异文'],
 ['配置清单/软硬件标准配置清单.xlsx',1,2.4],
 ['配置清单/设备选型参考表.xlsx',1,1.8,'内容重复'],
 ['地市案例/郑州市项目案例.pdf',2,12.8],
 ['地市案例/洛阳市项目案例.pdf',2,8.3,'',true],
 ['政策文件/智能化建设技术规范.docx',3,1.6],
 ['政策文件/行业调研纪要.docx',-1,0.8]]
 const make=(path,t,size,issue='',fail=false)=>({path,name:path.split('/').pop(),t,size,issue,fail,folder:demo?0:-1,tags:'',action:issue?'跳过':'新增'})
 const dest=d=>(folders[d.folder]||'未指定')+(keep&&d.path.includes('/')?' / '+d.path.slice(0,d.path.lastIndexOf('/')):'')
 const incomplete=d=>!inScope(folders[d.folder])||d.folder<0||(d.t<0||!enabledType(d.t))&&groups[4]!==folders[d.folder]?.split(' / ')[0]
 const subset=()=>files.filter(d=>d.path.startsWith(scope))
 function show(){
  $('other').innerHTML=`<div class="imp"><section class="panel wizard">${steps.map((s,i)=>`<span class="${i===step?'now':i<step?'done':''}"><b>${i<step?'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 6 9 17l-5-5" /> </svg>':i+1}</b>${s}</span>`).join('<i></i>')}</section><div id="importContent"></div></div>`
  if(running){$('importContent').innerHTML='<section class="panel">正在模拟导入…</section>';return}
  ;[start,map,review,review][step]()
  document.querySelector('.wizard').scrollIntoView({block:'nearest'})
 }
 function start(){
  $('importContent').innerHTML=`<section class="panel"><h2>选择导入来源</h2><p>从本地或已挂载的共享盘中选择资料，可保留原有文件夹结构。</p>
  <div class="zone">
  <svg class="art" viewBox="0 0 160 110"><defs><linearGradient id="folderBlue" x2=".3" y2="1"><stop stop-color="#7dbaff"/><stop offset="1" stop-color="#2b74ee"/></linearGradient></defs>
  <path fill="#296fea" d="M25 25Q25 16 34 16H63L74 28H128Q135 28 135 36V96H25Z"/>
  <rect x="44" y="12" width="72" height="70" rx="6" fill="#cfe4ff" transform="rotate(-9 80 50)"/>
  <rect x="59" y="5" width="58" height="72" rx="5" fill="white" transform="rotate(10 80 50)"/>
  <path d="M73 19L105 25M71 27L97 32" stroke="#a8ccff" stroke-width="4" stroke-linecap="round"/>
  <path fill="url(#folderBlue)" d="M26 40H134Q144 40 142 51L135 96Q134 103 125 103H35Q26 103 25 95L18 51Q16 40 26 40"/>
  <path d="M80 86V56M67 68L80 55 93 68" stroke="white" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M9 29H20M14 24V35M144 13H156M150 7V19" stroke="#71b4ff" stroke-width="3"/></svg>
  <h2>导入知识资料</h2><p>支持 Word、Excel、PPT、PDF 等格式，可一次选择多个文件</p>
  <div class="actions"><button class="primary" onclick="document.getElementById('folderIn').click()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" /> </svg> 选择文件夹</button><button class="btn" onclick="document.getElementById('fileIn').click()"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />   <path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" />   <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /> </svg> 选择多个文件</button></div>
  <input hidden type="file" id="folderIn" webkitdirectory multiple><input hidden type="file" id="fileIn" multiple></div>
  <div class="try"><div class="icon"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2" />   <path d="M8 10v4" />   <path d="M12 10v2" />   <path d="M16 10v6" /> </svg></div><div><h3>试用示例文件夹</h3><p>公安 / 执法办案　·　4 个文件夹，8 份资料，含重复和同名文件</p></div><button id="sample">体验导入流程 <svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="m12 5 7 7-7 7" /> </svg></button></div></section>
  <section class="panel"><h2>导入说明</h2><div class="guides">${[['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2.5a1.5 1.5 0 0 1 1.2.6l.6.8a1.5 1.5 0 0 0 1.2.6z" />   <path d="M3 8.268a2 2 0 0 0-1 1.738V19a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1" /> </svg>','保留原有目录','将文件夹映射到指定业务，可批量设置资料类型和标签。'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="m12 15 2 2 4-4" />   <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />   <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /> </svg>','检查文件冲突','区分内容重复和文件重名，确认前不会替换已有资料。'],['<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />   <path d="m9 12 2 2 4-4" /> </svg>','保护共享盘原件','本次演示只读取所选文件的名称、路径和大小，不上传或修改原件。']].map(([icon,title,text],i)=>`<div class="guide"><span class="tipIcon" style="color:${['#2168ec','#8055e9','#0b9d80'][i]};background:${['#edf4ff','#f2eeff','#e5f9f3'][i]}">${icon}</span><div><h3>${title}</h3><p>${text}</p></div></div>`).join('')}</div></section>`
  $('sample').onclick=()=>{demo=true;files=sample.map(a=>make(...a));begin()}
  for(const id of ['folderIn','fileIn'])$(id).onchange=e=>{
   if(!e.target.files.length)return
   demo=false
   files=Array.from(e.target.files,f=>make(f.webkitRelativePath||f.name,-1,(f.size/1048576).toFixed(2)))
   begin()
  }
 }
 function begin(){scope='';keep=true;step=1;show()}
 function row(d,i,check=false){
  const ext=d.name.split('.').pop().toUpperCase(),[sym,c]=Object.hasOwn(formats,ext)?formats[ext]:['F','#789']
  return `<div class="record ${check?'check':''}"><div class="file"><span class="doc" style="--ink:${c}">${sym}</span><span><strong title="${esc(d.path)}">${esc(d.name)}</strong><small class="clip">${d.size} MB　·　${esc(d.path.includes('/')?d.path.slice(0,d.path.lastIndexOf('/')):'根目录')}</small></span></div>`
 }
 const badge=(s,i)=>`<span class="pill" style="${color(i)}">${s}</span>`
 function foot(note,next){
  return `<section class="panel row foot"><small>${note}</small><div class="actions"><button class="btn" id="prevStep">${step===3?'重新开始':'上一步'}</button><button class="primary" id="nextStep">${next} <svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M5 12h14" />   <path d="m12 5 7 7-7 7" /> </svg></button></div></section>`
 }
 const field=(title,id,arr,v)=>`<label>${title}<select id="${id}"><option value="-1">不修改</option>${opts(arr,v)}</select></label>`
 function map(){
  const branches=[...new Set(files.filter(f=>f.path.includes('/')).map(f=>f.path.split('/')[0]+'/'))]
  const set=subset(),missing=files.filter(incomplete).length
  $('importContent').innerHTML=`<div class="workspace"><section class="panel tree"><h2>来源目录</h2>
  ${['',...branches].map((v,i)=>`<button data-index="${i}" class="${scope===v?'selected':''}" style="padding-left:${i?24:8}px"><svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /> </svg> <span>${i?esc(v.slice(0,-1)):demo?'执法办案':'全部文件'}</span><small>${files.filter(f=>f.path.startsWith(v)).length}</small></button>`).join('')}
  <label><input id="keep" type="checkbox" ${keep?'checked':''}> 保留原目录结构</label><p>源文件夹作为自定义目录，不会创建新的行业或业务。</p></section>
  <section class="panel"><div class="row"><h2>目录与分类映射</h2><small>当前范围 ${set.length} 份资料</small></div>
  <div class="mapFields">${field('目标目录','dest',folders,set.every(d=>d.folder===set[0].folder)?set[0].folder:-1)}${field('资料类型','category',types,-1)}<label>标签<input id="importTags" placeholder="逗号分隔"></label><button id="apply">批量应用</button></div>
  <div class="records"><div class="record head"><span>源文件</span><span>目标目录</span><span>资料类型</span><span>映射状态</span></div>
  ${set.map((d,i)=>row(d,i)+`<div><button data-edit="${i}" title="${esc(dest(d))}" class="clip link">${esc(dest(d))}</button></div><div><select aria-label="资料类型" data-row="${i}"><option value="-1">请选择</option>${opts(types,d.t)}</select></div>${incomplete(d)?badge('待补充',2):badge('已映射',1)}</div>`).join('')}</div>
  </section></div>${foot('共 '+files.length+' 份资料　·　已映射 '+(files.length-missing)+' 份　·　待补充 '+missing+' 份','检查并确认')}`
  document.querySelectorAll('[data-index]').forEach(el=>el.onclick=()=>{scope=['',...branches][el.dataset.index];map()})
  $('keep').onchange=e=>{keep=e.target.checked;map()}
  $('apply').onclick=()=>{
   for(const d of set){if(+$('dest').value>=0)d.folder=+$('dest').value;if(+$('category').value>=0)d.t=+$('category').value;if($('importTags').value)d.tags=$('importTags').value}
   map();notice('已应用至 '+set.length+' 份资料')
  }
  document.querySelectorAll('[data-row]').forEach(el=>el.onchange=()=>{set[el.dataset.row].t=+el.value;map()})
  document.querySelectorAll('[data-edit]').forEach(el=>el.onclick=()=>{
   const d=set[el.dataset.edit]
   popup('调整文件映射',`<p>${esc(d.path)}</p><label class="field">所属目录<select id="one"><option value="-1">请选择</option>${opts(folders,d.folder)}</select></label><label class="field">标签<input id="oneTags" value="${esc(d.tags)}"></label><button class="primary" id="saveOne">保存</button>`)
   $('saveOne').onclick=()=>{d.folder=+$('one').value;d.tags=$('oneTags').value;$('pop').close();map()}
  })
  $('prevStep').onclick=()=>{step=0;show()}
  $('nextStep').onclick=()=>{step=2;show()}
 }
 function action(d){
  if(incomplete(d))return '待补充'
  if(d.action==='跳过')return '跳过'
  return d.action==='重命名'?'新增':d.action
 }
 function review(){
  const done=step===3,labels=['新增','引用','替换','跳过',done?'失败':'待补充']
  if(done&&files.some(incomplete))labels.push('需补充')
  const values=files.map(d=>done?d.result:action(d))
  const counts=labels.map(l=>values.filter(v=>v===l).length)
  const ready=counts[0]+counts[1]+counts[2]
  const failed=files.filter(d=>d.result==='失败')
  $('importContent').innerHTML=`<section class="panel"><div class="result"><span class="tipIcon">${done?'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <circle cx="12" cy="12" r="10" />   <path d="m16 9-5.5 5.5L8 12" /> </svg>':'<svg   class="i"   xmlns="http://www.w3.org/2000/svg"   width="24"   height="24"   viewBox="0 0 24 24"   fill="none"   stroke="currentColor"   stroke-width="2"   stroke-linecap="round"   stroke-linejoin="round" >   <path d="M13 5h8" />   <path d="M13 12h8" />   <path d="M13 19h8" />   <path d="m3 17 2 2 4-4" />   <path d="m3 7 2 2 4-4" /> </svg>'}</span><div><h2>${done?'模拟导入完成':'检查导入清单'}</h2><p>${done?'共处理 '+files.length+' 份资料，成功 '+ready+' 份，跳过 '+counts[3]+' 份，需补充 '+(counts[5]||0)+' 份，失败 '+counts[4]+' 份。':demo?'已模拟检查文件冲突，重名和重复文件默认跳过。':'仅预览文件元数据，未执行内容查重或线上重名检查。'}</p></div></div>
  <div class="counts">${labels.map((v,i)=>`<div class="${i>=4&&counts[i]?'warn':''}">${v}<b>${counts[i]}</b></div>`).join('')}</div>
  <div class="records"><div class="record head check"><span>源文件</span><span>目标目录</span><span>${done?'处理说明':'检查结果'}</span><span>${done?'导入结果':'处理方式'}</span></div>
  ${files.map((d,i)=>{
   const issue=incomplete(d)?'缺少分类或目录':d.issue
   const choices=d.issue==='内容重复'?['跳过','引用']:['跳过','重命名','替换']
   return row(d,i,true)+`<span title="${esc(dest(d))}">${esc(dest(d))}${d.action==='重命名'?'<small class="clip">'+esc(d.name.replace(/(\\.[^.]+)$/,' (2)$1'))+'</small>':''}</span>`+
   (done?`<span>${d.result==='失败'?'模拟读取失败':issue||'已处理'}</span>`+badge(d.result,['失败','需补充'].includes(d.result)?2:d.result==='跳过'?3:1):
   badge(issue||'可导入',issue?2:1)+(incomplete(d)?'<button class="link" data-fix="'+i+'">补充信息</button>':d.issue?`<div><select aria-label="冲突处理" data-action="${i}">${choices.map(v=>`<option ${v===d.action?'selected':''}>${v}</option>`).join('')}</select></div>`:'<span>新增</span>'))+'</div>'
  }).join('')}</div></section>
  ${foot(done?'仅模拟处理结果，未写入知识库。':counts[4]?'本次将跳过待补充资料，可先返回完善分类。':'确认后模拟执行，不会修改原件。',done?(failed.length?'重试失败项':'返回知识管理'):'确认模拟导入（'+ready+'）')}`
  document.querySelectorAll('[data-fix]').forEach(el=>el.onclick=()=>{
   const d=files[el.dataset.fix];scope=d.path.includes('/')?d.path.split('/')[0]+'/':'';step=1;show()
  })
  document.querySelectorAll('[data-action]').forEach(el=>el.onchange=()=>{files[el.dataset.action].action=el.value;review()})
  $('prevStep').onclick=()=>{step=done?0:1;show()}
  if(done&&files.some(incomplete)){
   const btn=document.createElement('button')
   btn.className='btn';btn.textContent='仅补录缺失信息（'+files.filter(incomplete).length+'）'
   btn.disabled=!!failed.length
   btn.onclick=()=>{files=files.filter(incomplete);scope='';step=1;show()}
   $('nextStep').before(btn)
  }
  $('nextStep').disabled=!done&&!ready
  $('nextStep').onclick=()=>{
   if(done&&!failed.length){step=0;go('知识管理');return}
   if(running)return
   running=true
   const jobs=done?failed:files.filter(d=>!incomplete(d))
   const pending=files.filter(incomplete)
   let n=0
   function tick(){
    n=Math.min(jobs.length,n+Math.ceil(jobs.length/10))
    if(current==='批量导入')$('importContent').innerHTML=`<section class="panel"><h2>正在模拟导入</h2><p>已处理 ${n} / ${jobs.length} 份资料</p><progress value="${n}" max="${jobs.length}"></progress></section>`
    if(n<jobs.length)return setTimeout(tick,100)
    for(const d of jobs){d.result=d.fail&&!done?'失败':action(d)}
    for(const d of pending)d.result='需补充'
    running=false;step=3
    if(current==='批量导入')show()
   }
   tick()
  }
 }
 return {show}
})()
