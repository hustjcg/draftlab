// Figures stay local. Article links point to the version and figure used here.
function paperFigure(item){
 const f=frontier.items.find(x=>x.id===item.id)
 const paper=f.refs[0][1].replace('/abs/','/html/')+'v1#'+item.fig
 const fig='图 '+item.fig.split('.F')[1]
 const license='CC '+item.license.toUpperCase()+' 4.0'
 const link='<a target="_blank" rel="noopener noreferrer" href="'+esc(paper)+'">'+esc(item.name)+' · '+fig+ic('ArrowUpRight')+'</a>'
 const credit=esc(item.authors)+'　·　<a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/'+item.license+'/4.0/">'+license+'</a>'
 const image='<img draggable="false" src="'+item.image+'" alt="'+esc(item.caption)+'">'
 return {link,credit,image,paper,fig}
}
function figureButton(a){
 const {image,fig}=paperFigure(a)
 return `<button type="button" class="plate" data-figure="${a.id}" aria-label="放大 ${esc(a.name)} ${fig}">${image}<span><span>${fig}　${esc(a.caption)}</span><b>${ic('Search')} 放大</b></span></button>`
}
function extract(f,compact=false){
 const art=gallery.find(a=>a.id===f.id)
 const label=f.kind==='论文解读'?'摘要原文':'发布说明原文'
 const source='<a target="_blank" rel="noopener noreferrer" href="'+esc(f.refs[0][1])+'">'+label+ic('ArrowUpRight')+'</a>'
 const quote='<div class="excerpt">'+source+'<blockquote lang="en" cite="'+esc(f.refs[0][1])+'">'+esc(f.quote)+'</blockquote></div>'
 if(compact||!art)return quote
 const {link,credit}=paperFigure(art)
 return quote+'<figure class="original">'+figureButton(art)+'<figcaption>'+link+'　'+credit+'</figcaption></figure><p>'+esc(art.guide)+'</p>'
}
function expandFigure(a,art=paperFigure(a)){
 const {link,image,credit}=art
 const d=document.createElement('dialog')
 d.className='viewer'
 d.setAttribute('aria-label',a.name+' 论文原图')
 d.innerHTML=`<div class="between"><b>${link}　${esc(a.caption)}</b><button class="icbtn" aria-label="关闭原图">${ic('X')}</button></div><div class="bigFig">${image}</div><p>${esc(a.guide)}</p><div class="credit">${credit}</div>`
 document.body.append(d)
 d.querySelector('button').onclick=()=>d.close()
 d.querySelector('img').onclick=()=>d.classList.toggle('zoomed')
 d.onclick=e=>{if(e.target===d)d.close()}
 d.onclose=()=>d.remove()
 d.showModal()
}
document.addEventListener('click',e=>{
 const zoom=e.target.closest('.dlZoom')
 if(zoom){
  if(zoom.dataset.paper)return zoomPaper(zoom)
  const caption=zoom.nextElementSibling
  expandFigure({name:'DLite',caption:caption.firstElementChild.textContent,guide:caption.lastChild.textContent},{
    link:'DLite',image:zoom.querySelector('img').outerHTML,
    credit:'Jiaming Xu 等 · 2026 · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'
  })
  return
 }
 const button=e.target.closest('[data-figure]')
 if(button)expandFigure(gallery.find(a=>a.id===button.dataset.figure))
})
const homeSlides=gallery.slice(0,limits.slides)
function galleryHome(){
 return `<section class="deck" tabindex="0" aria-label="论文精选" aria-roledescription="轮播">
 <div id="slide"></div>
 <div class="controls">
 <div class="pickers" role="group" aria-label="选择论文并停留，再次点击当前编号恢复自动切换">${homeSlides.map((a,i)=>`<button data-slide="${i}" aria-label="切换至 ${esc(a.name)}"><i>0${i+1}</i><span>${esc(a.name)}</span><em></em></button>`).join('')}</div>
 </div></section>`
}
function wireCarousel(){
 const deck=$('.deck'),scene=deck.closest('.scene'),picks=$$('.pickers button'),slide=$('#slide')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const period=5000
 let current=0,playing=!reduce,elapsed=0,last=performance.now(),drag=null,ignoreClick=false
 let progress
 function show(n,dir=0,axis='X'){
   current=(n+homeSlides.length)%homeSlides.length
   const a=homeSlides[current],f=frontier.items.find(x=>x.id===a.id)
   const {paper,credit}=paperFigure(a)
   slide.style.transform=''
   slide.innerHTML=`<div class="featureText">
    <div class="labTag"><a href="#frontier/${a.id}">${esc(a.name)}</a> / ${esc(a.tag)}<time>${f.date}</time></div>
    <h2>${a.title.map(esc).join('<br>')}</h2><p>${esc(a.intro)}</p>
    <div class="readLinks"><a class="btn primary" href="#frontier/${a.id}">查看解读 ${ic('ArrowRight')}</a>
    <a href="${esc(paper)}" target="_blank" rel="noopener noreferrer">论文原文 ${ic('ArrowUpRight')}</a></div>
   </div><div class="artwork">${figureButton(a)}<div class="plateCredit"><b>${esc(a.name)}</b>　·　${credit}</div></div>`
   if(dir&&!reduce)slide.animate([{opacity:.26,transform:'translate'+axis+'('+dir*10+'%)'},{opacity:1,transform:'translate'+axis+'(0)'}],{duration:440,easing:'cubic-bezier(.2,.75,.2,1)'})
   picks.forEach((b,i)=>{
     b.setAttribute('aria-pressed',i===current)
     const verb=i===current&&!playing?'恢复自动切换':'停留在此篇'
     b.title=verb
     b.setAttribute('aria-label',homeSlides[i].name+'，'+verb)
     b.querySelector('em').style.transform='scaleX(0)'
   })
   slide.setAttribute('aria-live',playing?'off':'polite')
   progress=picks[current].querySelector('em')
   if(!playing)progress.style.transform='scaleX(1)'
   elapsed=0;last=performance.now()
 }
 function tick(){
   const now=performance.now(),dt=now-last
   last=now
   if(!playing||!scene.classList.contains('inView')||drag||document.hidden||$('dialog[open]')||document.body.classList.contains('menu')||slide.contains(document.activeElement)&&document.activeElement.matches(':focus-visible'))return
   elapsed+=Math.min(dt,250)
   if(elapsed>=period)show(current+1,1)
   else progress.style.transform='scaleX('+elapsed/period+')'
 }
 const step=(dir,axis='X')=>show(current+dir,dir,axis)
 picks.forEach((b,i)=>b.onclick=()=>{
   playing=!playing&&i===current
   show(i,Math.sign(i-current))
 })
 deck.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   if(slide.contains(document.activeElement))deck.focus({preventScroll:true})
   step(e.key==='ArrowLeft'?-1:1)
 }
 slide.ondragstart=e=>e.preventDefault()
 slide.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   drag={x:e.clientX,y:e.clientY,id:e.pointerId}
   ignoreClick=false
 }
 slide.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.moved&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.25){
     slide.setPointerCapture(e.pointerId);drag.moved=true
   }
   if(drag.moved&&!reduce)slide.style.transform='translateX('+Math.max(-140,Math.min(140,dx*.56))+'px)'
 }
 function release(e){
   if(drag?.id!==e.pointerId)return
   const dx=e.clientX-drag.x
   ignoreClick=!!drag.moved
   slide.style.transform=''
   drag=null
   if(ignoreClick&&e.type==='pointerup'&&Math.abs(dx)>38)step(-Math.sign(dx))
 }
 slide.onpointerup=slide.onpointercancel=release
 // Touch capture moves from the image to its slide during a swipe.
 slide.onlostpointercapture=e=>{if(e.target===slide)release(e)}
 slide.onpointerleave=e=>{if(!drag?.moved)drag=null}
 slide.addEventListener('click',e=>{if(ignoreClick&&e.detail){e.preventDefault();e.stopPropagation();ignoreClick=false}},true)
 show(0)
 timer=setInterval(tick,40)
 return {
   canStep(dir){return current+dir>=0&&current+dir<homeSlides.length},
   step
 }
}
