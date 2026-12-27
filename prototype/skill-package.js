const skillPackage=(()=>{
 const sample='UEsDBBQAAAAIAH1Hk11GBwY07gIAAGIEAAAiAAAAaGVuYW4tbWFya2V0aW5nLWtub3dsZWRnZS9TS0lMTC5tZGVT227aQBB95yv4ASL19pLXfknUoBSlgSqN1Fco4ZbYGBrAAUyCCaQoLXYChBiI44+JZ7x+6i90xkurSH2xdr2755w5cyaRSMTSOwfJ7fjHZHonnTjYOdxPHqXSe4n9dObrp+TuXjK2m/zy4TD1+SiVSW/H8XIk7AFOZ6DqwlTCRhbbK1id+c4EHqag1cHJB51jOvKdDraWaJafs7mwoILa5IW5DLoW/fSfTmmLDS+YtHgxNrHnwXdF3B+L+Zi+2Gr/flSE14DuBWg29h2wl4SMvRGuas/Zb7EEaY+h8QtbJX+98J0VVkdQGEkoeus7KigFqP1EQ4UTE4xb6GWZq1rGXh7LLakcm7eoWgwYe7UV99cF3/WCxhjcM6ioQdWGQZ4qE9UHKBWF5YW6xSr+MwC0G2GvRd6Fky6BoXFDRQcuAedYiGYTJnPqfZw1A9MS1lCiCSUP3TnqCzyv8n97TguSDzkDJwPpNwESiLjOBfMBaC0xvwbtgZDBLgb9HC3eZzL7qWScCPz1MKgoXM5rrqaKWo1I6Mvvoq5EijrkCC2k0cHdGi6ifugjNC6pDbSNGJgWagr2TLKYEPzVMOwWWd2w4zs3L59TiXxTX8ie0VvhuUQN60Ww5nDI+qIWMhpdkCyhkQ2mT3QEypI8Y+lvtuKoVCQ69kvCLkJ1HZZUJi4XN3xlHUorOg0H5yy9koW7i3+FIVnauiU1oT4H7URGQCp7GSLqGgcnShDcNYPhioUaFboTDo7FjzJ54TunwnUpWaBdbRx50vH0keJGfgeKgfenf8P1LfZ2K06g2F9SqDa5tSLKyRXRMP2kQWXgbEx+SB2kT+aDWc176ijhwsPIdw1hjjlMU5M0Qd2lKeMjwqdtIS+jy5ZHofGferTloCxmXJvnBs2RNJEesoYzlTBRoWqHrPUdJcRRfefEf+xHnnmoDjhW5X7YHkL1klzhSHkWNpY0M2G7tpmrWp0CLgeJceWAafWQ3hYLYX4zwMzxB1BLAQIUAxQAAAAIAH1Hk11GBwY07gIAAGIEAAAiAAAAAAAAAAAAAACkgQAAAABoZW5hbi1tYXJrZXRpbmcta25vd2xlZGdlL1NLSUxMLm1kUEsFBgAAAAABAAEAUAAAAC4DAAAAAA=='
 const info=c=>c.pkg||{id:'sample',name:'henan-marketing-knowledge.zip',size:atob(sample).length}
 async function store(id,file){
  const db=await new Promise((ok,no)=>{
   const open=indexedDB.open('hn-agent-packages',1)
   open.onupgradeneeded=()=>open.result.createObjectStore('zip')
   open.onsuccess=()=>ok(open.result)
   open.onerror=()=>no(open.error)
  })
  try{
   return await new Promise((ok,no)=>{
    const tx=db.transaction('zip',file?'readwrite':'readonly'),z=tx.objectStore('zip')
    const r=file?z.put(file,id):z.get(id)
    tx.oncomplete=()=>ok(r.result)
    tx.onabort=()=>no(tx.error)
   })
  }finally{db.close()}
 }
 async function download(pkg){
  try{
   const blob=pkg.id==='sample'?new Blob([Uint8Array.from(atob(sample),c=>c.charCodeAt(0))],{type:'application/zip'}):await store(pkg.id)
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob);a.download=pkg.name;a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch{alert('本地安装包不可用，请联系管理员重新上传。')}
 }
 function field(c){
  return '<h3>Skill 安装包</h3><div class="zipCard"><b>ZIP</b><span id="pkgName"></span><button type="button" id="pkgGet">下载</button></div><label class="zipDrop">＋　选择新的 ZIP 包<input hidden type="file" id="pkgFile" accept=".zip"></label><p class="hint">安装包保存在本机浏览器，发布后可在门户下载。上传至 MaaS Skill 仓库后，HiWork 将同步该技能。</p>'
 }
 function bind(c){
  let pkg=info(c)
  const el=id=>document.getElementById(id)
  const update=()=>el('pkgName').textContent=pkg.name+' · '+pkg.size.toLocaleString()+' 字节'
  update()
  el('pkgGet').onclick=()=>download(pkg)
  el('pkgFile').onchange=async e=>{
   const input=e.target,file=input.files[0]
   if(!file)return
   const form=input.form,save=form.querySelector('.primary'),msg=form.querySelector('.problem')
   save.disabled=input.disabled=true
   msg.textContent=''
   try{
    const header=await file.slice(0,4).arrayBuffer()
    if(!/\.zip$/i.test(file.name)||header.byteLength!==4||new DataView(header).getUint32(0,true)!==0x04034b50)throw Error('请选择非空的 ZIP 安装包。')
    const id=crypto.randomUUID()
    await store(id,file)
    pkg={id,name:file.name,size:file.size}
    if(input.isConnected)update()
   }catch(err){msg.textContent=err.message||'安装包保存失败，请检查本地存储。'}
   finally{save.disabled=input.disabled=false;input.value=''}
  }
  return ()=>pkg
 }
 return {info,field,bind,download}
})()
