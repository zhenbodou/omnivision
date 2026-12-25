(() => {
  const root=document.getElementById('vision-workshop')
  if(!root || !window.visionCourse)return
  const {plan,names}=window.visionCourse
  const get=id=>root.querySelector('#'+id)
  const level=get('step-select'), file=get('file-select'), output=get('file-output')
  const status=get('write-status'), button=get('make-project')
  const steps=Object.keys(names).map(Number).sort((a,b)=>a-b)
  for(const n of steps)level.add(new Option('第 '+String(n).padStart(2,'0')+' 课 · '+names[n],n))
  const requested=Number(new URLSearchParams(location.search).get('step'))
  if(steps.includes(requested))level.value=requested
  function files(n){
    const data=new Map()
    for(const p of plan)if(p.n<=n)data.set(p.path,(p.append?data.get(p.path)||'':'')+p.body)
    return data
  }
  function display(){
    const entries=files(+level.value)
    file.replaceChildren()
    for(const k of [...entries.keys()].sort())file.add(new Option(k,k))
    const recent=plan.filter(p=>p.n<=+level.value).at(-1)
    file.value=+level.value<2?'scripts/prepare.sh':recent.path
    output.textContent=entries.get(file.value)
    get('file-count').textContent=entries.size+' 份文本 · 3 张课内原图'
    status.textContent=''
  }
  level.onchange=display
  file.onchange=()=>output.textContent=files(+level.value).get(file.value)
  display()
  if(!window.showDirectoryPicker || !window.isSecureContext){
    button.disabled=true
    status.textContent='当前浏览器不能写入目录。请在电脑上用 Chrome 或 Edge 打开 HTTPS 书页。仍可查看每份文件。'
    return
  }
  async function images(data){
    for(const line of data.get('assets/SHA256SUMS').trim().split('\n')){
      const [sha,path]=line.split(/\s+/)
      const response=await fetch(path.replace('assets/','media/'))
      if(!response.ok)throw Error('无法读取课内配图 '+path)
      const bytes=await response.arrayBuffer()
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
      if(digest!==sha)throw Error('配图校验失败 '+path)
      data.set(path,bytes)
    }
  }
  button.onclick=async()=>{
    level.disabled=button.disabled=true
    try{
      const folder=await window.showDirectoryPicker({mode:'readwrite'})
      for await(const _ of folder.keys())throw Error('请选择空目录，已有文件保持不变。')
      const data=files(+level.value)
      status.textContent='正在核对书中图片…'
      await images(data)
      for(const dir of ['my-detector/examples','factory/src','factory/tests','factory/apps/server/src','runtime','results']){
        let parent=folder
        for(const part of dir.split('/'))parent=await parent.getDirectoryHandle(part,{create:true})
      }
      for(const [path,body] of data){
        const parts=path.split('/'),name=parts.pop()
        let parent=folder
        for(const part of parts)parent=await parent.getDirectoryHandle(part,{create:true})
        const f=await parent.getFileHandle(name,{create:true})
        const writer=await f.createWritable()
        await writer.write(body)
        await writer.close()
      }
      status.textContent='已写入 '+folder.name+'，共 '+data.size+' 个文件。在此目录打开终端，运行 bash scripts/prepare.sh check。'
    }catch(error){
      status.textContent=error.name==='AbortError'?'已取消选择。':error.message
    }finally{level.disabled=button.disabled=false}
  }
})()
