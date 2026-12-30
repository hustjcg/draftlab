// The article and the two navigation groups stay mounted across DLite routes.
const dliteSections=['methods','flow','source']
const dlitePaper='#frontier/dlite'
function addDLiteTools(en){
 const nav=$('.bilingual .docnav')
 nav.setAttribute('aria-label','DLite 阅读导航')
 let guides=nav.querySelector('.dlGuides')
 if(!guides){
  guides=document.createElement('div')
  guides.className='dlGuides'
  nav.prepend(guides)
 }
 const labels=en?['Drafting methods','Inference steps','Code walkthrough']:['四种起草方式','推理分步演示','架构与源码导读']
 guides.innerHTML='<b>交互导读</b><div>'+dliteSections.map((key,i)=>
  `<a href="${dlitePaper}/${key}" data-guide="${key}">${ic(['Layers','Play','CodeXml'][i])}<span>${labels[i]}</span></a>`
 ).join('')+'</div>'
}

function mountDLiteReader(section){
 const reader=$('.bilingual .reading'),article=reader.querySelector('.paper')
 const panel=document.createElement('section')
 panel.className='dlStudy panel'
 panel.hidden=true
 article.after(panel)
 const nav=reader.querySelector('.docnav')
 const mainTitle=()=>$('#readingBody h1').textContent+' · DraftLab'
 let paperHash=dlitePaper

 function show(key){
  const index=dliteSections.indexOf(key)
  const links=nav.querySelectorAll('[data-guide]')
  for(const a of links){
   a.classList.toggle('active',a.dataset.guide===key)
   if(a.dataset.guide===key)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
  }
  if(index<0){
   panel.hidden=true
   panel.replaceChildren()
   article.hidden=false
   document.title=mainTitle()
   const target=document.getElementById('sect'+key)
   if(Number.isFinite(history.state?.dlRestore)){
    window.scrollTo({top:history.state.dlRestore,behavior:'instant'})
   }else if(target){
    target.scrollIntoView({behavior:'instant'})
   }else window.scrollTo({top:0,behavior:'instant'})
   reader.updateChapter()
   return
  }
  // Preserve the sticky column's distance from the top even when switching from mid-paper.
  const railTop=parseFloat(getComputedStyle(nav).top)
  const guideTop=Number.isFinite(railTop)
   ? Math.min(scrollY,Math.max(0,reader.getBoundingClientRect().top+scrollY-railTop))
   : 0
  const title=['图 2 · 四种起草方式','图 3 · 推理分步演示','架构与源码导读'][index]
  document.title=title+' · DLite · DraftLab'
  panel.innerHTML=`<div class="dlStudyHead"><h1>${title}</h1><a href="${paperHash}">${ic('ArrowLeft')}返回论文</a></div><div class="dlComponent"></div>`
  panel.querySelector('a').onclick=e=>{
   if(history.state?.dlGuide&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
    e.preventDefault()
    history.back()
   }
  }
  // Shadow DOM keeps lesson styles local while normal document flow determines height.
  const host=panel.querySelector('.dlComponent')
  dliteLessons[index](host.attachShadow({mode:'open'}))
  article.hidden=true
  panel.hidden=false
  reader.updateChapter()
  window.scrollTo({top:guideTop,behavior:'instant'})
 }
 nav.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  if(a.dataset.guide){
   if(location.hash===a.hash)return
   if(panel.hidden){
    paperHash=location.hash
    history.replaceState({...history.state,dlRestore:scrollY},'')
    history.pushState({dlGuide:true},'',a.hash)
   }else history.replaceState(history.state,'',a.hash)
  }else if(location.hash!==a.hash){
   history.pushState(null,'',a.hash)
  }else history.replaceState(null,'',a.hash)
  show(a.hash.split('/')[2])
 })
 reader.showDLite=show
 if(dliteSections.includes(section))show(section)
}
