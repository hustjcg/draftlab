function dailyBrief(){
 const items=currentFeed.items.filter(feedClient.allowed).slice(0,3)
 if(!items.length)return ''
 return `<aside class="dailyBrief" aria-label="最新动态">
  ${items.map(f=>{
   const type=feedClient.category(f)
   const label=type==='infx'?'InferenceX':type==='industry'?'产业动态':type==='github'?'框架发布':'研究文献'
   return `<a ${storyHref(f)} title="${esc(f.title)}"><span><b>${label}</b> <time datetime="${esc(f.date)}">${esc(f.date.slice(5))}</time>${ic(hasBrief(f)?'ArrowRight':'ArrowUpRight')}</span><strong>${esc(insight(f)?.[0]||f.title)}</strong></a>`
  }).join('')}
 </aside>`
}
const homeLabels=['知识概要','前沿追踪','知识体系','站点导航']
function jumpTo(i){
 return `<button class="scrollCue" data-stop="${i}">${homeLabels[i]||'站点导航'}${ic('ChevronDown')}</button>`
}
function overview(){
 const examples=[
  ['草稿模型起草','一次提出多个候选词元。',['周一','周二','周日','周四'],['','','','']],
  ['主模型并行验证','从左向右，只接受连续正确的部分。',['周一','周二','周日','周四'],['yes','yes','no','unused']],
  ['确认本轮输出','保留前两个词元，主模型补上“周三”。',['周一','周二','周三'],['yes','yes','fix']]
 ]
 return `<section class="scene overview" aria-labelledby="overviewTitle">
  <div class="frame">
   <div class="cover">
    <div class="summaryText">
     <div class="overline">Speculative Decoding</div>
     <h1 id="overviewTitle">投机解码知识库</h1>
     <p>草稿模型先预测一串词元，主模型一次验证整串候选。连续通过的词元越多，主模型生成这段文字所需的轮次就越少。</p>
     <div class="overviewActions"><a class="btn primary" href="#intro">从基础开始 ${ic('ArrowRight')}</a><a class="btn" href="#demo">${ic('Play')} 交互演示</a></div>
    </div>
    <figure class="decodeArt">
     <div class="decodeTop">
      <div class="decodeSwitch" role="group" aria-label="对比解码方式">
       <button type="button" aria-pressed="true">投机解码</button>
       <button type="button" aria-pressed="false">常规解码</button>
      </div>
      <span aria-live="polite">主模型运行 <strong>1</strong> 次</span>
     </div>
     ${$('#hero-art').innerHTML}
     <figcaption>贪心解码示例 · 每个星期名称代表一个词元</figcaption>
    </figure>
   </div>
   <a class="walkthrough" href="#demo" aria-label="以星期为例，打开候选验证交互演示">
    ${examples.map(([name,desc,words,cls],i)=>`<div class="example"><h3><i>0${i+1}</i>${name}</h3>
      <div class="wordLine">${words.map((word,k)=>`<span class="${cls[k]}">${word}${cls[k]==='yes'?ic('Check'):cls[k]==='no'?ic('X'):''}</span>`).join('')}</div><p>${desc}</p></div>`).join(ic('ArrowRight'))}
   </a>
  </div>
  ${jumpTo(1)}
 </section>`
}
function home(){
 const map=sections.slice(0,limits.map).map(s=>`<div class="mapGroup">
  <a class="groupHead" href="#${s.id}">${ic(s.icon)}<h3>${esc(s.name)}</h3>${ic('ArrowUpRight')}</a>
  <p>${esc(s.desc)}</p>
  <div class="groupLinks">${s.pages.slice(0,s.pages.length>limits.links?limits.links-1:limits.links).map(([id,t])=>`<a href="#${id}">${esc(t)}</a>`).join('')}${s.pages.length>limits.links?`<a class="allInGroup" href="#${s.id}">全部 ${s.pages.length} ›</a>`:''}</div>
 </div>`).join('')
 return overview()+`
 <section class="scene research" aria-labelledby="researchTitle">
  <div class="frame">
   <div class="sceneHead"><div><div class="overline">Research</div><h2 id="researchTitle">前沿追踪</h2></div><a class="smalllink" href="#frontier">全部前沿动态 ${ic('ArrowRight')}</a></div>
   ${galleryHome()}
   ${dailyBrief()}
  </div>
  ${jumpTo(2)}
 </section>
 <section class="scene paths" aria-labelledby="mapTitle">
  <div class="frame">
   <div class="sceneHead"><div><div class="overline">Knowledge Map</div><h2 id="mapTitle">知识体系</h2></div><a class="smalllink" href="#library">全部目录 ${ic('ArrowRight')}</a></div>
   <nav class="learningMap" aria-label="知识体系">${map}</nav>
  </div>
  ${jumpTo(3)}
 </section>
 <nav class="pageDial" aria-label="首页翻页">
   <button class="goPrev" aria-label="上一屏">${ic('ChevronDown')}</button>
   <div class="pageStops">${homeLabels.map((label,i)=>`<button data-stop="${i}" aria-label="第 ${i+1} 屏，${label}">0${i+1}<span>${label}</span></button>`).join('')}</div>
   <output aria-live="polite"></output>
   <button class="goNext" aria-label="下一屏">${ic('ChevronDown')}</button>
 </nav>`
}
function wireHome(anchor){
 const footer=$('#siteFooter'),scenes=[...$$('.scene'),footer],dots=$$('.pageStops button')
 const dial=$('.pageDial'),prev=$('.goPrev'),nextPage=$('.goNext')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 // Reveal independent elements as they enter, including on screens shorter than a section.
 const layers=$$('.summaryText > *, .decodeArt, .walkthrough, .sceneHead, .research .deck, .dailyBrief, .mapGroup, .scrollCue, #siteFooter .footColumn, #siteFooter .footBase')
 const reveal=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
     target.classList.toggle('revealed',isIntersecting)
   }
 },{rootMargin:'0px 0px -1px 0px',threshold:0})
 layers.forEach(el=>{el.classList.add('revealLayer');reveal.observe(el)})
 function go(i){
  if(!scenes[i])return
  scenes[i].scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
 }
 prev.onclick=()=>go(active-1)
 nextPage.onclick=()=>go(active+1)
 function onPageKey(e){
   if(e.defaultPrevented||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||document.body.classList.contains('menu')||$('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable],#rail'))return
   const dir=({PageDown:1,PageUp:-1})[e.key]
   if(dir&&scenes[active+dir]){
     e.preventDefault()
     if(!e.repeat)go(active+dir)
   }
 }
 $$('[data-stop]').forEach(b=>b.onclick=()=>go(Number(b.dataset.stop)))
 const art=$('.decodeArt'),graphic=art.querySelector('svg')
 const specLabel=graphic.getAttribute('aria-label'),switches=$$('.decodeSwitch button')
 switches.forEach((b,i)=>b.onclick=()=>{
   if(b.getAttribute('aria-pressed')==='true')return
   switches.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)))
   art.classList.toggle('serial',i===1)
   art.querySelector('strong').textContent=i===1?'3':'1'
   graphic.setAttribute('aria-label',i===1?'常规解码由主模型依次生成周一、周二、周三，每轮生成一个词元。':specLabel)
   if(!reduced.matches)graphic.animate([{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300})
 })
 const papers=wireCarousel()
 let active=-1,blockedUntil=0,total=0,lastWheel=0,previousMode=''
 function wheel(e){
   if(e.target.closest('#rail,#header')||active<0||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||document.body.classList.contains('menu')||$('dialog[open]'))return
   const overDeck=active===1&&e.target.closest('.deck')
   const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.shiftKey
   if(!overDeck&&(horizontal||e.shiftKey))return
   const delta=horizontal?(e.deltaX||e.deltaY):e.deltaY
   if(!delta)return
   const now=performance.now(),gap=now-lastWheel
   lastWheel=now
   if(now<blockedUntil){e.preventDefault();total=0;return}
   const dir=Math.sign(delta),rect=scenes[active].getBoundingClientRect()
   const inside=dir>0?rect.bottom>innerHeight+2:rect.top<$('#header').offsetHeight-2
   // At either end, native scrolling can reveal the rest of a tall card.
   // Vertical movement changes sections. Swiping sideways browses the papers.
   const turn=overDeck&&horizontal
   if(!turn&&(inside||!scenes[active+dir]))return
   e.preventDefault()
   const mode=turn?(horizontal?'horizontal':'vertical'):'scene'
   if(mode!==previousMode||gap>150||Math.sign(total)!==dir)total=0
   previousMode=mode
   total+=delta*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
   if(Math.abs(total)<32)return
   total=0
   blockedUntil=now+(reduced.matches?175:turn?450:700)
   if(turn)papers.step(dir,horizontal?'X':'Y')
   else go(active+dir)
 }
 let gesture
 function startSwipe(e){
   gesture=null
   if(e.target.closest('#rail,#header')||e.touches.length!==1||active<0||document.body.classList.contains('menu')||$('dialog[open]'))return
   const {clientX:x,clientY:y}=e.touches[0]
   const rect=scenes[active].getBoundingClientRect()
   gesture={x,y,from:active,atTop:rect.top>=$('#header').offsetHeight-2,atEnd:rect.bottom<=innerHeight+2}
 }
 function endSwipe(e){
   if(!gesture||e.touches.length)return
   const {x,y,from,atTop,atEnd}=gesture
   gesture=null
   const dx=x-e.changedTouches[0].clientX,dy=y-e.changedTouches[0].clientY
   if(Math.abs(dy)<54||Math.abs(dy)<Math.abs(dx)*1.35)return
   const next=from+Math.sign(dy)
   if(!scenes[next]||!(dy>0?atEnd:atTop))return
   requestAnimationFrame(()=>{if(scenes[next].isConnected)go(next)})
 }
 function mark(){
   const mid=(innerHeight+$('#header').offsetHeight)/2
   const atFooter=footer.getBoundingClientRect().top<mid||scrollY+innerHeight>=document.documentElement.scrollHeight-2
   const next=atFooter?scenes.length-1:scenes.findIndex(s=>s.getBoundingClientRect().bottom>mid)
   if(next<0||next===active)return
   active=next
   dial.style.setProperty('--index',active)
   prev.disabled=active===0
   nextPage.disabled=atFooter
   prev.title=homeLabels[active-1]||'已到第一屏'
   nextPage.title=homeLabels[active+1]||'已到最后一屏'
   dial.querySelector('output').innerHTML='<strong>0'+(active+1)+'</strong> / 04'
   scenes.forEach((s,i)=>s.classList.toggle('inView',active===i))
   dots.forEach((b,i)=>{if((b.getAttribute('aria-current')==='true')!==(i===active))b.setAttribute('aria-current',String(i===active))})
 }
 function onHome(e){
  if(e.target.closest('a[href="#home"]')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){
    e.preventDefault();go(0)
  }
 }
 document.addEventListener('touchstart',startSwipe,{passive:true})
 document.addEventListener('touchend',endSwipe,{passive:true})
 window.addEventListener('wheel',wheel,{passive:false})
 window.addEventListener('scroll',mark,{passive:true})
 window.addEventListener('resize',mark)
 document.addEventListener('click',onHome)
 document.addEventListener('keydown',onPageKey)
 const initial=anchor==='footer'?footer:scenes[0]
 initial.scrollIntoView({block:'start',behavior:'instant'})
 mark()
 cleanup=()=>{
   document.removeEventListener('keydown',onPageKey)
   reveal.disconnect()
   layers.forEach(el=>el.classList.remove('revealLayer','revealed'))
   footer.classList.remove('inView')
   document.removeEventListener('touchstart',startSwipe)
   document.removeEventListener('touchend',endSwipe)
   window.removeEventListener('wheel',wheel)
   window.removeEventListener('scroll',mark)
   window.removeEventListener('resize',mark)
   document.removeEventListener('click',onHome)
 }
}
