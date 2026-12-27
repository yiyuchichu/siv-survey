import { clips, items, maps, feedback, details } from './items.js?v=540'
const $ = s => document.querySelector(s)
const main = $('main')
import {home} from './playback.js?v=540'
let p
function intro(){
  p={answers:{},watch:{},comment:''}
  home(main,contours(),()=>show('route'))
  focusPage()
}
function page(step, label, title, content){
  main.classList.toggle('study',step===1||step===2)
  main.innerHTML = `<div class="progress"><div style="width:${[0,0,36,55,82][step]??100}%"></div></div>
    <section><div class="eyebrow">${label}</div><h2>${title}</h2>${content}</section>`
  focusPage()
}
function focusPage(){
  window.scrollTo(0,0)
  main.focus({preventScroll:true})
}
function contours(){
  const paths = Array.from({length:39},(_,i)=>{
    const d=Array.from({length:181},(_,j)=>{
      const t=j*Math.PI/90
      const r=17+i*8+Math.sin(3*t+i*.12)*(6+i*.72)+Math.sin(5*t-i*.04)*i*.4+Math.cos(7*t)*i*.18
      return (j?'L':'M')+(435+1.23*r*Math.cos(t)+.43*r*Math.sin(t)).toFixed(1)+' '+(92+.82*r*Math.sin(t)).toFixed(1)
    }).join('')
    return `<path d="${d}Z" opacity="${i%5?.24:.54}"/>`
  }).join('')
  return `<svg aria-hidden="true" viewBox="0 0 600 220" fill="none" stroke="#a5efda" preserveAspectRatio="xMaxYMid slice">${paths}<circle cx="435" cy="92" r="5" fill="#ffd585" stroke="none"/></svg>`
}
function field(k,[label,...list],n){
  const map=maps[k]
  const visual=map?`<div class="map"><img alt="航线全景图" src="./${map[0]}">${map[1].map(([x,y],j)=>`<b style="left:${x}%;top:${y}%">${list[j][0]}</b>`).join('')}</div>`:''
  return `<fieldset><legend><span>${n}</span>${label}</legend>${map?'<button class="zoom" type="button" aria-label="放大全景图">'+visual+'放大查看</button>':''}
    <div class="choices ${n<6?'compact':''}">${list.map((v,i)=>`<label class="choice"><input type="radio" required name="${k}" value="${i+1}" ${p.answers[k]===i+1?'checked':''}>${v}</label>`).join('')}</div></fieldset>`
}
function show(key){
  const first=key==='route'
  const [name,src,duration]=clips[key]
  const record=p.watch[key]??={plays:0,seeks:0,ends:0,coverageMs:0,landscape:false}
  const fields=first?['height','window','start','pace']:['locate','ease']
  const group={...items,...feedback}
  const hint=first?'先看一遍，再按需要回看。片尾 8 秒有时间轴。':'这段镜头来自刚才的航线。可以反复看，也可以返回上一页对照。'
  page(first?1:2,first?'第 1 / 4 页　·　第 1–4 题':'第 2 / 4 页　·　第 5–6 题',name+'　·　'+duration+' 秒',
    `<div class="layout"><aside>
    <div class="player">
      <div class="frame"><video playsinline muted disablepictureinpicture preload="auto" aria-label="${name}"></video><button id="start">▶　播放</button></div>
      <div class="control"><button id="play">播放</button><input aria-label="视频进度" type="range" value="0" min="0" max="${duration}" step=".05">
      <span id="clock">0 / ${duration} 秒</span><button id="expand">放大</button></div>
    </div>
    <div class="tools"><button id="again">↺ 从头看</button>${first?'<button id="end">看片尾时段</button>':''}</div>
    <p class="small">${hint} 点画面可暂停，拖进度条可回看。手机上建议横屏放大。</p>
    <p class="err" id="error" role="status"></p></aside>
    <form>${fields.map((k,i)=>field(k,group[k],i+(first?1:5))).join('')}
    <div class="actions">${first?'':'<button type="button" class="secondary" id="back">返回上一页</button>'}
      <button id="next" type="submit">下一步　→</button></div>
    <p class="small" id="guide" role="status"></p><button type="button" class="secondary" id="review">↑ 回到视频</button></form></div>`)
  const v=$('video'),f=$('form'),slider=$('input[type=range]'),player=$('.player')
  let imageOK=false,loading=false
  $('#review').onclick=()=>player.scrollIntoView({block:'center'})
  function guide(){
    const left=fields.filter(k=>!p.answers[k]).length
    $('#guide').textContent=!record.plays?'请先播放上方或左侧的视频。':left?'这页还有 '+left+' 题，可以选最接近的选项。':!imageOK?'正在准备题图…':'本页已答完，仍可以回看和修改。'
    $('#next').disabled=!!left||!record.plays||!imageOK
  }
  if(!first){
    $('#back').onclick=()=>{leave();show('route')}
  }
  $('.zoom').onclick=()=>{
    v.pause()
    const dialog=document.createElement('dialog')
    dialog.append($('.map').cloneNode(true))
    dialog.insertAdjacentHTML('beforeend','<button>收起大图</button>')
    main.append(dialog)
    dialog.onclick=()=>dialog.close()
    dialog.onclose=()=>dialog.remove()
    dialog.showModal()
  }
  const img=$('.map img')
  img.decode().then(()=>{imageOK=true;guide()}).catch(()=>{
    $('.zoom').outerHTML='<button class="secondary" type="button" id="retry">题图未载入，点此重试</button>'
    $('#retry').onclick=()=>{leave();show(key)}
  })
  f.onchange=e=>{
    if(e.target.type==='radio') p.answers[e.target.name]=Number(e.target.value)
    guide()
  }
  const expand=()=>{
    const active=player.classList.toggle('big')
    $('#expand').textContent=active?'缩小':'放大'
    document.body.style.overflow=active?'hidden':''
  }
  $('#expand').onclick=expand
  document.onkeydown=e=>{if(e.key==='Escape'&&player.classList.contains('big')) expand()}
  function sync(){
    let t=0
    for(let i=0;i<v.played.length;i++) t+=v.played.end(i)-v.played.start(i)
    record.coverageMs=Math.max(record.coverageMs,Math.min(duration*1000,Math.round(t*1000)))
    slider.value=v.currentTime
    $('#clock').textContent=Math.floor(v.currentTime)+' / '+duration+' 秒'
    $('#play').textContent=v.ended?'重播':v.paused?'播放':'暂停'
    $('#start').hidden=!(v.paused&&v.currentTime===0)
  }
  async function playAt(t){
    if(loading) return
    loading=true
    $('#error').textContent=''
    try{
      if(v.error) v.load()
      if(t!==undefined){
        if(v.readyState===0)v.onloadedmetadata=()=>{v.currentTime=t;v.onloadedmetadata=null}
        else v.currentTime=t
      }
      await v.play()
    }catch(e){if(e.name!=='AbortError') $('#error').textContent='未能播放，请检查网络后再点播放。'}
    finally{loading=false}
  }
  $('#play').onclick=$('.frame').onclick=()=>v.paused?playAt():v.pause()
  $('#again').onclick=()=>playAt(0)
  if(first) $('#end').onclick=()=>playAt(34)
  slider.oninput=()=>{v.currentTime=Number(slider.value)}
  let newPlay=false
  v.onplaying=()=>{
    if(newPlay){record.plays++;newPlay=false;guide()}
    record.landscape ||= innerWidth>=innerHeight
    $('#error').textContent=''
    sync()
  }
  v.onplay=()=>{newPlay=true;sync()}
  v.onseeking=()=>record.seeks++
  v.ontimeupdate=v.onpause=sync
  v.onended=()=>{if(record.ends<record.plays)record.ends++;sync()}
  v.onwaiting=()=>$('#error').textContent='正在缓冲…'
  v.onerror=()=>$('#error').textContent='视频未载入，请检查网络后点击播放重试。'
  v.src='./'+src
  document.onvisibilitychange=()=>{if(document.hidden) v.pause()}
  function leave(){
    v.pause()
    sync()
    document.onvisibilitychange=document.onkeydown=null
    if(player.classList.contains('big')) expand()
    v.onplaying=v.onplay=v.onpause=v.ontimeupdate=v.onended=v.onerror=v.onwaiting=v.onseeking=null
  }
  guide()
  f.onsubmit=e=>{
    e.preventDefault()
    if($('#next').disabled)return
    leave()
    if(first) return show('flight')
    finish()
  }
}
function finish(last=false){
  const fields=last?['issue','detail']:['visibility','reading','tracking']
  const followup=()=>p.answers.issue?field('detail',details[p.answers.issue-1],11):''
  page(last?4:3,last?'第 4 / 4 页　·　第 10–11 题':'第 3 / 4 页　·　第 7–9 题',last?'下一版怎么改？':'回想刚才的画面',`<form>
    ${last?`${field('issue',feedback.issue,10)}<div id="followup" aria-live="polite">${followup()}</div>
    <label>还有哪处想改进或保留？（选填）<textarea maxlength="500" placeholder="可以写下具体画面，或你希望看到的变化。"></textarea></label>`
    :fields.map((k,i)=>field(k,feedback[k],7+i)).join('')}
    <div class="actions"><button class="secondary" type="button" id="back">上一步</button>
    <button id="next" type="submit">${last?'完成预览':'下一步'}　→</button></div><p id="guide" role="status" class="small"></p></form>`)
  if(last){
    $('textarea').value=p.comment
    $('textarea').oninput=e=>p.comment=e.target.value
  }
  $('#back').onclick=()=>last?finish():show('flight')
  function guide(){
    const left=fields.filter(k=>!p.answers[k]).length
    $('#next').disabled=left>0
    $('#guide').textContent=last&&!p.answers.issue?'选好第 10 题后，会显示对应的第 11 题。':left?'还有 '+left+' 题未答。':last?'本页为预览，答案不会上传。':'本页已答完。'
  }
  $('form').onchange=e=>{
    if(e.target.type==='radio')p.answers[e.target.name]=Number(e.target.value)
    if(e.target.name==='issue'){
      delete p.answers.detail
      $('#followup').innerHTML=followup()
    }
    guide()
  }
  guide()
  $('form').onsubmit=e=>{
    e.preventDefault()
    if($('#next').disabled)return
    if(!last)return finish(true)
    page(13,'预览结束','已走完 4 页问卷','<p>本页仅供测试，未提交答卷。</p><button>返回播放测试</button>')
    $('main button').onclick=intro
  }
}
intro()
