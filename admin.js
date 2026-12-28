'use strict'
const $=s=>document.querySelector(s)
let key='',timer,request
function statusText(text,error=false){
  $('#status').textContent=text
  $('#status').classList.toggle('error',error)
}
function logout(){
  key=''
  clearTimeout(timer)
  request?.abort()
  request=null
  $('section').hidden=true
  $('form').hidden=false
  $('form').reset()
  $('form button').disabled=false
  $('#mode').textContent=''
  document.querySelectorAll('dd,time').forEach(e=>e.textContent='—')
  statusText('密钥仅在本页打开期间使用。')
}
async function update(){
  if(!key||request)return
  clearTimeout(timer)
  const controller=request=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),35000)
  $('#refresh').disabled=$('form button').disabled=true
  statusText('正在读取统计…')
  try{
    const res=await fetch('https://siv-q04-pilot-8e53f4c.azurewebsites.net/api/summary',{
      headers:{'x-functions-key':key},cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal
    })
    if(request!==controller)return
    if([401,403].includes(res.status)){
      logout()
      statusText('密钥无效，请重新输入。',true)
      return
    }
    if(!res.ok)throw Error()
    const data=await res.json()
    if(request!==controller)return
    for(const field of ['total','browsers','repeats','unknown'])$('#'+field).textContent=data[field]
    $('#mode').textContent=(data.mode==='pilot'?'测试模式':'正式调查')+' · '+data.version
    $('#last').textContent=data.last?new Date(data.last).toLocaleString('zh-CN',{hour12:false}):'暂无提交'
    $('form').hidden=true
    $('section').hidden=false
    statusText('更新于 '+new Date().toLocaleTimeString('zh-CN',{hour12:false})+'　每 30 秒自动刷新')
  }catch{
    if(request===controller){
      if($('section').hidden)logout()
      statusText($('section').hidden?'读取失败，请检查网络后重试。':'刷新失败，当前为上次结果。30 秒后重试。',true)
    }
  }finally{
    clearTimeout(timeout)
    if(request===controller){
      request=null
      $('#refresh').disabled=$('form button').disabled=false
      if(key)timer=setTimeout(update,30000)
    }
  }
}
$('form').onsubmit=e=>{
  e.preventDefault()
  key=$('#key').value.trim()
  $('#key').value=''
  update()
}
$('#refresh').onclick=update
$('#exit').onclick=logout
window.addEventListener('pagehide',logout)
