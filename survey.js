import { version, clips as media, items, maps, feedback, details } from './items.js?v=540'
const api='https://siv-q04-pilot-8e53f4c.azurewebsites.net'
const clips={route:[media.route[0],'Route_540p.mp4',42],flight:[media.flight[0],'Flight_540p.mp4',5]}
const $ = s => document.querySelector(s)
const main = $('main')
let p, started, pending
function fetchWithTimeout(path,options,ms){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),ms)
  return fetch(api+path,{redirect:"error",credentials:"omit",...options,signal:controller.signal}).finally(()=>clearTimeout(timer))
}
const cache = {
  get(k){try{return sessionStorage.getItem(k)}catch{return null}},
  set(k,v){try{sessionStorage.setItem(k,v)}catch{}},
  clear(k){try{sessionStorage.removeItem(k)}catch{}}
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
function projectBrowserId(){
  const key='siv-survey:qiandaohu:browserId'
  try{
    let id=localStorage.getItem(key)
    if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)){
      id=crypto.randomUUID()
      localStorage.setItem(key,id)
    }
    if(localStorage.getItem(key)===id)return id
  }catch{
    // Storage may be blocked. Leave the optional field out.
  }
}
function intro(){
  main.innerHTML = `<div class="hero">${contours()}<div class="eyebrow">千岛湖</div>
    <h1>低空巡检航路<br><span>观看体验</span></h1><div class="meta"><span>共 11 道单选题，约需 3 分钟。</span></div></div>
    <section><h2>请帮我们改进这两段动画</h2>
    <p>先看 42 秒的航线环绕，再看 5 秒的试飞。两段共约 3.67 MB，都没有声音，可以暂停、拖动和反复观看。我们想知道哪里容易看懂，哪里还需要改进。拿不准就选“不太确定”。</p>
    <p class="small">参与自愿，提交前可随时关闭页面退出。仅用于课程研究。答卷将保存在境外的 Microsoft Azure，记录随机编号、屏幕宽度类别、回答、总用时及播放操作。为识别重复填写，本问卷会在浏览器中保存一个随机编号，随答卷提交。请勿填写姓名、学号或联系方式。</p>
    <p class="small">请每人只填写一次。</p>
    <div class="actions"><label class="check"><input type="checkbox">我已了解以上说明，自愿参与</label>
    <button disabled>开始填写　→</button></div></section>`
  $('input').onchange = e => $('button').disabled = !e.target.checked
  $('button').onclick = () => {
    started = performance.now()
    p.consent = true
    p.browserId = projectBrowserId()
    p.screen=innerWidth<900?'compact':'wide'
    show('route')
  }
  focusPage()
}
function field(k,[label,...list],n){
  const map=maps[k]
  const visual=map?`<div class="map"><img loading="eager" fetchpriority="high" width="1920" height="1080" alt="航线全景图" src="./${map[0].replace(".png",".webp")}">${map[1].map(([x,y],j)=>`<b style="left:${x}%;top:${y}%">${list[j][0]}</b>`).join('')}</div>`:''
  return `<fieldset><legend><span>${n}</span>${label}</legend>${map?'<button class="zoom" type="button" disabled aria-label="放大全景图">'+visual+'<span class="zoom-label">题图加载中…</span></button>':''}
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
    <div class="tools"><button id="again">从头看</button>${first?'<button id="end">看片尾时段</button>':''}</div>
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
  const zoom=$('.zoom'), img=zoom.querySelector('img')
  img.decode().then(()=>{
    if(!zoom.isConnected)return
    zoom.querySelector('.zoom-label').textContent='放大查看'
    zoom.disabled=false
    imageOK=true
    guide()
  }).catch(()=>{
    if(!zoom.isConnected)return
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
    if(loading){
      // A later seek supersedes the previous one while play() is pending.
      if(t!==undefined){
        if(v.readyState===0)v.onloadedmetadata=()=>{v.currentTime=t;v.onloadedmetadata=null}
        else v.currentTime=t
      }
      return
    }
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
    <button id="next" type="submit">${last?'提交答卷':'下一步'}　→</button></div><p id="guide" role="status" class="small"></p></form>`)
  if(last){
    $('textarea').value=p.comment
    $('textarea').oninput=e=>p.comment=e.target.value
  }
  $('#back').onclick=()=>last?finish():show('flight')
  function guide(){
    const left=fields.filter(k=>!p.answers[k]).length
    $('#next').disabled=left>0
    $('#guide').textContent=last&&!p.answers.issue?'选好第 10 题后，会显示对应的第 11 题。':left?'还有 '+left+' 题未答。':last?'提交后无法修改。':'本页已答完。'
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
    p.elapsed=Math.round(performance.now()-started)
    p.comment=p.comment.trim()
    cache.set(pending,JSON.stringify(p))
    submit()
  }
}
async function submit(){
  page(13,'保存答卷','正在提交…','<p>请稍候。</p>')
  try{
    const res=await fetchWithTimeout('/api/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)},30000)
    if(!res.ok || (await res.json()).id!==p.id) throw Error(res.status)
    cache.clear(pending)
    if(p.mode==='formal'){try{localStorage.setItem(pending+'-done','1')}catch{}}
    page(13,'已完成','谢谢你的参与！','<p>答卷已保存。请记下回执，方便核对。</p><p class="small">匿名回执　'+p.id.slice(0,8)+'</p>')
  }catch(e){
    const msg=['409','422'].includes(e.message)?'答卷与当前调查不匹配，请联系组织者。':'请检查网络，保留本页并重试。重复提交不会多计一份。'
    page(13,'待确认','尚未确认保存',`<p>${msg}</p><button>重新提交</button>`)
    $('button').onclick=submit
  }
}
async function boot(){
  try{
    const cfg=await (await fetchWithTimeout('/api/study',{cache:'no-store'},35000)).json()
    if(cfg.media!=='540p'||cfg.version!==version || !['pilot','formal'].includes(cfg.mode)) throw Error()

    pending='siv-azure-540-'+version+'-'+cfg.mode
    if(cfg.mode==='formal'){
      try{
        if(localStorage.getItem(pending+'-done')){
          page(13,'已完成','这台设备的当前浏览器已提交过答卷','<p>谢谢参与，无需重复填写。</p>')
          return
        }
      }catch{}
    }
    const prior=cache.get(pending)
    if(prior){
      p=JSON.parse(prior)
      page(13,'待确认','有一份答卷尚未确认保存','<button>重试提交</button>')
      $('button').onclick=submit
      return
    }
    const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
    p={id,mode:cfg.mode,version,answers:{},watch:{},comment:''}
    intro()
  }catch{
    page(0,'暂时无法开始','未能连接问卷服务，请稍后重试','<button>重新连接</button>')
    $('button').onclick=()=>location.reload()
  }
}
boot()
