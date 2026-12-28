'use strict'
const $=s=>document.querySelector(s)
const endpoint='https://siv-q04-pilot-8e53f4c.azurewebsites.net/api/dashboard'
let session=null,timer,busy=false,generation=0
function statusText(text,error=false){
  $('#status').textContent=text
  $('#status').classList.toggle('error',error)
}
// Only an expiring session is saved, and only when explicitly requested.
function savedSession(action,value){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('siv-qiandaohu-dashboard',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('sessions')
    open.onerror=open.onblocked=()=>reject(new Error())
    open.onsuccess=()=>{
      const db=open.result
      const tx=db.transaction('sessions',action==='get'?'readonly':'readwrite')
      const store=tx.objectStore('sessions')
      const op=action==='put'?store.put(value,'admin'):store[action]('admin')
      tx.oncomplete=()=>{db.close();resolve(op.result)}
      tx.onabort=()=>{db.close();reject(new Error())}
    }
  })
}
async function api(action,body={},token=session?.token){
  const headers={'Content-Type':'application/json'}
  if(token)headers.Authorization='Bearer '+token
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),35000)
  try{
    const res=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({action,...body}),
      cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal})
    if(!res.ok)throw Object.assign(new Error(),{status:res.status})
    return await res.json()
  }finally{clearTimeout(timeout)}
}
function lock(flag){
  busy=flag
  $('form button').disabled=$('#refresh').disabled=flag
}
function reset(){
  generation++
  clearTimeout(timer)
  session=null
  lock(false)
  $('section').hidden=true
  $('form').reset()
  $('form').hidden=false
  $('#mode').textContent=''
  document.querySelectorAll('dd,time').forEach(e=>e.textContent='—')
}
async function refresh(){
  if(!session||busy)return
  clearTimeout(timer)
  const id=generation
  lock(true)
  statusText('正在读取统计…')
  try{
    const data=await api('summary')
    if(id!==generation)return
    for(const field of ['total','browsers','repeats','unknown'])$('#'+field).textContent=data[field]
    $('#mode').textContent=(data.mode==='pilot'?'测试模式':'正式调查')+' · '+data.version
    $('#last').textContent=data.last?new Date(data.last).toLocaleString('zh-CN',{hour12:false}):'暂无提交'
    statusText('更新于 '+new Date().toLocaleTimeString('zh-CN',{hour12:false})+'　每 30 秒自动刷新'+(session.unsaved?'。此浏览器无法记住登录。':''))
  }catch(e){
    if(id!==generation)return
    if(e.status===401||e.status===403){
      reset()
      await savedSession('delete').catch(()=>{})
      statusText('登录已过期，请重新登录。',true)
    }else statusText('读取失败，30 秒后自动重试。',true)
  }finally{
    if(id===generation){
      lock(false)
      timer=setTimeout(refresh,30000)
    }
  }
}
function showStats(){
  $('form').hidden=true
  $('section').hidden=false
  lock(false)
  refresh()
}
$('form').onsubmit=async e=>{
  e.preventDefault()
  if(busy)return
  lock(true)
  const id=generation
  const remember=$('#remember').checked
  const password=$('#key').value.trim()
  $('#key').value=''
  statusText('正在登录…')
  try{
    const auth=await api('login',{password,remember})
    if(id!==generation)return
    session=auth
    if(remember)await savedSession('put',auth).catch(()=>{auth.unsaved=true})
    if(id===generation)showStats()
  }catch(e){
    if(id!==generation)return
    lock(false)
    statusText(e.status===401?'密码不正确，请重新输入。':e.status===429?'尝试次数过多，请稍后再试。':'登录失败，请检查网络后再试。',true)
  }
}
$('#refresh').onclick=refresh
$('#exit').onclick=async()=>{
  const token=session?.token
  reset()
  lock(true)
  statusText('正在退出…')
  const result=await Promise.allSettled([api('logout',{},token),savedSession('delete')])
  lock(false)
  statusText(result[0].status==='fulfilled'?'已退出。':result[1].status==='fulfilled'?'本机已退出，未能确认服务器撤销。':'未能确认退出，请清除本站数据。',result[0].status!=='fulfilled')
}
window.addEventListener('pagehide',reset)
window.addEventListener('pageshow',async()=>{
  const id=generation
  lock(true)
  const saved=await savedSession('get').catch(()=>null)
  if(id!==generation)return
  if(saved&&Date.parse(saved.expires)>Date.now()){
    session=saved
    showStats()
  }else{
    if(saved)await savedSession('delete').catch(()=>{})
    lock(false)
    statusText('请仅在私人设备上勾选。')
  }
})
