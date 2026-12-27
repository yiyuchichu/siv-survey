import {clips, original} from './items.js?v=540'

const sessions = {}
const seconds = ms => (ms/1000).toFixed(2)+' 秒'
export function home(main,art,preview){
  main.classList.remove('study')
  main.innerHTML=`<div class="hero testhero">${art}
    <div class="eyebrow">千岛湖　/　低空巡检航路</div>
    <h1>视频播放测试</h1><div class="meta">${original?'原片 · 约 23.21 MB':'轻量版 · 约 3.67 MB'} · 无声</div></div>
    <section class="test">
      <div class="tabs">${Object.entries(clips).map(([key,[name,,duration,info]])=>
        `<button data-clip="${key}" aria-pressed="false">${name}<small>${duration} 秒 · ${info}</small></button>`).join('')}</div>
      <div class="screen"></div>
      <p class="small" id="state" role="status"></p>
      <div class="stats"><div>首帧等待<strong id="first">—</strong></div><div>中途缓冲<strong id="count">—</strong></div><div>缓冲总时长<strong id="delay">—</strong></div></div>
      <p class="small">首次播放最有参考价值。播放中请勿拖动进度条或切换应用。重测可能会用到浏览器缓存。</p>
      <div class="actions"><button class="secondary" id="copy">复制测试结果</button><button id="preview">预览问卷　→</button></div>
      <p id="report" role="status" class="small"></p>
      <p class="small"><a class="quality" href="?quality=${original?'light':'original'}" target="_blank" rel="noopener">在新页对比${original?'轻量版（3.67 MB）':'原片（23.21 MB）'} ↗</a></p>
      <p class="small">这份测试不收集答卷，播放指标仅显示在本机。</p>
    </section>`
  const $=s=>main.querySelector(s)
  let stop=()=>{}
  function select(key){
    stop()
    const [name,file]=clips[key]
    for(const tab of main.querySelectorAll('[data-clip]'))tab.setAttribute('aria-pressed',String(tab.dataset.clip===key))
    const screen=$('.screen')
    screen.innerHTML=`<video playsinline muted preload="none" aria-label="${name}"></video>
      <button id="begin">▶　开始播放</button>`
    const v=$('video'),begin=$('#begin'),state=$('#state')
    v.src='./'+file
    const stat={first:null,stalls:0,delay:0,result:'未播放'}
    let start=null,wait=null,timer,closed=false,frameID=null
    function paint(){
      const now=performance.now()
      $('#first').textContent=stat.first===null?(start===null?'—':seconds(now-start)):seconds(stat.first)
      $('#count').textContent=stat.first===null?'—':stat.stalls+' 次'
      $('#delay').textContent=stat.first===null?'—':seconds(stat.delay+(wait===null?0:now-wait))
    }
    function status(label){stat.result=label.split(' · ')[0];state.textContent=label;paint()}
    function closeWait(){
      if(wait!==null){stat.delay+=performance.now()-wait;wait=null}
      clearInterval(timer)
      paint()
    }
    function frame(){
      if(closed||stat.first!==null||start===null)return
      stat.first=performance.now()-start
      closeWait()
      status('正在播放 · '+name)
    }
    begin.onclick=()=>{
      if(start!==null){select(key);$('#begin').click();return}
      start=performance.now()
      sessions[key]=stat
      begin.hidden=true
      v.controls=true
      status('正在加载第一帧…')
      timer=setInterval(paint,100)
      if(v.requestVideoFrameCallback)frameID=v.requestVideoFrameCallback(frame)
      v.play().catch(()=>{if(!closed)failure()})
    }
    function failure(){
      if(closed)return
      closeWait()
      status('加载失败，可切换网络后重试。')
      begin.textContent='重试播放'
      begin.hidden=false
      v.controls=false
    }
    v.onerror=failure
    v.onplaying=()=>{
      if(closed)return
      if(frameID===null)frame()
      if(stat.first!==null){closeWait();status('正在播放 · '+name)}
    }
    v.onwaiting=()=>{
      if(closed||v.paused||v.seeking||stat.first===null||wait!==null)return
      wait=performance.now()
      stat.stalls++
      timer=setInterval(paint,100)
      status('正在缓冲…')
    }
    v.onseeking=()=>{if(!closed)closeWait()}
    v.onpause=()=>{if(!closed&&stat.first!==null){closeWait();status('已暂停')}}
    v.onended=()=>{if(!closed){closeWait();status('播放完成 · '+name)}}
    stop=()=>{
      closed=true
      closeWait()
      if(frameID!==null)v.cancelVideoFrameCallback(frameID)
      if(start!==null&&!v.ended&&!v.error)stat.result='未播完'
      v.pause()
      v.removeAttribute('src')
      v.load()
    }
    $('#report').textContent=''
    status('点击播放开始计时。切换视频后仍可复制两段结果。')
  }
  for(const tab of main.querySelectorAll('[data-clip]'))tab.onclick=()=>select(tab.dataset.clip)
  $('#preview').onclick=()=>{stop();preview()}
  $('#copy').onclick=async()=>{
    const lines=Object.entries(clips).map(([k,[label]])=>{
      const r=sessions[k]
      if(!r)return label+' · 未测试'
      if(r.first===null)return label+' · '+r.result
      const delay=r.result==='正在缓冲…'?$('#delay').textContent:seconds(r.delay)
      return label+' · '+r.result+' · 首帧 '+seconds(r.first)+' · 缓冲 '+r.stalls+' 次，共 '+delay
    })
    const msg=[original?'原片 · 720p / 1080p':'轻量版 · 540p',...lines].join('\n')
    const report=$('#report')
    report.textContent=msg
    try{await navigator.clipboard.writeText(msg);report.textContent='已复制\n'+msg}catch{}
  }
  select('route')
}
