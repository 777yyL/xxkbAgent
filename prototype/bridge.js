// Adapt the management table to the shared, browser-local prototype catalogue.
const bridge=(()=>{
 const index=(a,v)=>a.includes(v)?a.indexOf(v):a.push(v)-1
 function init(){
  data=data.filter(d=>d.state===2)
  const [bin]=portal.read('v3.samples')
  if(bin)data=bin
  portal.all.forEach((v,i)=>{
   const d={...v,id:100+i,uid:v.id,name:v.title,f:index(folders,v.group+' / '+v.biz),t:index(types,v.type),tags:v.tags.join('，'),body:v.body||v.alias||(v.ext==='文章'?'示例正文':'')}
   if(v.state===2&&!v.keep)recycle.mark(d)
   data.push(d)
  })
 }
 function save(){
  portal.save('v3.samples',[data.filter(d=>!d.uid)])
  portal.persist(data.filter(d=>d.uid).map(d=>{
   const [group,biz]=folders[d.f].split(' / '),common=group==='通用知识'
   const type=types[d.t],kind=d.ext==='文章'?'在线文章':d.ext==='链接'?'外部链接':'文件'
   const root=folders[d.f]
   const dir=d.dir?.startsWith(root+' / ')?d.dir:root+' / '+(common?type:['标准方案','配置清单','地市案例','政策文件'][d.t]||type)
   return {...d,id:d.uid,title:d.name,group,biz,dir,type,kind,common,refs:(d.refs||[]).filter(r=>r!==root),
    tags:d.tags.split(/[,，]/).map(s=>s.trim()).filter(Boolean),size:kind==='文件'?d.size:'',
    number:d.number??0,views:d.views||0,downloads:d.downloads||0,created:d.created??11,desc:d.desc||d.memo||biz+' · '+type}
  }))
 }
 function refs(id){
  const d=get(id)
  if(!writable(d))return notice('超出维护范围')
  const choices=folders.filter(f=>inScope(f)&&f!==folders[d.f]&&!f.startsWith('通用知识'))
  if(!choices.length)return notice('维护范围内没有其他业务')
  popup('引用到其他业务','<p>原件保留在 '+esc(folders[d.f])+'。替换、下架同步生效，全景按原件去重。</p>'+choices.map((f,i)=>'<label style="display:block;padding:7px"><input type="checkbox" name="ref" value="'+i+'" '+(d.refs?.includes(f)?'checked':'')+'> '+esc(f)+'</label>').join('')+'<div class="actions"><button id="saveRefs" class="primary">保存引用</button></div>')
  $('saveRefs').onclick=()=>{
   const before=(d.refs||[]).join('、')
   d.refs=[...(d.refs||[]).filter(f=>!inScope(f)),...Array.from(document.querySelectorAll('input[name=ref]:checked'),e=>choices[e.value])]
   systemPages.record('知识管理','修改引用',d.name,before,d.refs.join('、'))
   d.log.unshift('引用目录：'+(d.refs.join('、')||'无'))
   save();$('pop').close();notice('已更新引用')
  }
 }
 return {init,save,refs}
})()
