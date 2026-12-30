// Fixed entry points lead to searchable collections. Content volume never sets the number of controls.
const limits={
 shelf:3, featured:4, slides:3, // 双语阅读、本期焦点、首页轮播
 map:4, links:4, groups:6, directory:6, // 首页分组、组内入口、栏目、目录预览
 briefs:5, news:10, feed:12, topics:8, terms:12, papers:8, results:20 // 各列表每页数量
}
function pager(label){
 return '<nav class="pager" aria-label="'+esc(label)+'翻页" hidden><button type="button" aria-label="上一页">'+ic('ChevronRight')+'</button><span aria-live="polite"></span><select aria-label="选择页码" hidden></select><button type="button" aria-label="下一页">'+ic('ChevronRight')+'</button></nav>'
}
function paginate(host,size,paint,onTurn=()=>{}){
 const [prev,next]=host.querySelectorAll('button')
 const jump=host.querySelector('select'),counter=host.querySelector('span')
 jump.onchange=()=>show(Number(jump.value),true)
 let entries=[],page=0
 function show(i,turn){
   const pages=Math.ceil(entries.length/size)
   page=Math.max(0,Math.min(i,pages-1))
   host.hidden=pages<2
   prev.disabled=page===0
   next.disabled=page>=pages-1
   counter.textContent=(page+1)+' / '+pages
   jump.hidden=pages<=5
   counter.hidden=!jump.hidden
   if(!jump.hidden){
     if(jump.options.length!==pages)jump.replaceChildren(...Array.from({length:pages},(_,i)=>new Option((i+1)+' / '+pages,i)))
     jump.value=String(page)
   }
   paint(entries.slice(page*size,(page+1)*size),page*size)
   if(turn){
     if(host.contains(document.activeElement)&&document.activeElement.disabled)(next.disabled?prev:next).focus({preventScroll:true})
     onTurn(page)
   }
 }
 prev.onclick=()=>show(page-1,true)
 next.onclick=()=>show(page+1,true)
 return {get page(){return page},set(items,i=0){entries=items;show(i,false)}}
}
function keepView(values){
 history.replaceState({...history.state,...values},'')
}
function topOfList(){
 window.scrollTo({top:0,behavior:'instant'})
}
function matchesText(query,...fields){
 const text=fields.join(' ').toLowerCase()
 return query.trim().toLowerCase().split(/\s+/).every(word=>text.includes(word))
}
// Reusable line motifs for the three reading slots, independent of article IDs.
function shelfArt(i){
 const draw=(n,fn)=>Array.from({length:n},(_,k)=>fn(k)).join('')
 const motifs=[
   draw(12,k=>`<path d="M-3 ${11+k*2.55} C18 ${44+k*1.2} 26 ${-15+k*3.6} 57 ${15+k*2.3}"/>`),
   draw(5,k=>`<path d="M7 ${16+k*5}l19 -10 19 10 -19 10z" fill="var(--tile)"/>`),
   draw(7,x=>draw(7,y=>`<circle cx="${8+x*6}" cy="${8+y*6}" r="${(x+2*y)%5<2?2.3:1.1}" opacity="${(x+2*y)%5<2?1:.44}"/>`))
 ]
 return `<svg class="shelfArt motif${i%3}" viewBox="0 0 52 52" aria-hidden="true" fill="${i%3===2?'currentColor':'none'}" stroke="${i%3===2?'none':'currentColor'}" stroke-width="1.25">${motifs[i%3]}</svg>`
}
function paperShelf(items){
 const papers=items.filter(f=>f.paper)
 if(!papers.length)return ''
 return `<nav class="paperShelf" aria-label="双语阅读">
  <a href="#frontier/papers" class="shelfTitle">${ic('BookOpen')}双语阅读</a>
  <div class="shelfPicks">${papers.slice(0,limits.shelf).map((f,i)=>`<a href="#frontier/${f.id}" title="${esc(f.title)}">${shelfArt(i)}<div><strong>${esc(f.short)}</strong><small>${esc(f.topic||names[f.related])}</small></div>${ic('ArrowUpRight')}</a>`).join('')}</div>
  <a href="#frontier/papers" class="shelfAll">全部 ${papers.length} 篇 ${ic('ArrowRight')}</a>
 </nav>`
}
// Keep the native control as the data source. Only small, fixed sets use this menu.
let openFilter
function closeOutsideFilter(e){
 if(openFilter&&!openFilter.root.contains(e.target))openFilter.hide()
}
document.addEventListener('pointerdown',closeOutsideFilter,true)
document.addEventListener('focusin',closeOutsideFilter)
function filterMenu(select,id,icon){
 const root=document.createElement('div'),label=select.getAttribute('aria-label')
 root.className='filterMenu'
 root.innerHTML=`<button class="filterTrigger" type="button" aria-haspopup="menu" aria-controls="${id}" aria-expanded="false">
   ${ic(icon)}<span></span>${ic('ChevronDown')}</button>
   <div class="filterOptions" role="menu" id="${id}" aria-label="${esc(label)}" hidden>
   ${Array.from(select.options,o=>`<button role="menuitemradio" type="button" tabindex="-1">${esc(o.text)}${ic('Check')}</button>`).join('')}
   </div>`
 select.after(root)
 select.hidden=true
 const toggle=root.querySelector('.filterTrigger'),menu=root.querySelector('.filterOptions')
 const options=Array.from(menu.children)
 function sync(){
   const current=select.selectedOptions[0].text
   toggle.querySelector('span').textContent=current
   toggle.setAttribute('aria-label',label+'，'+current)
   options.forEach((o,i)=>o.setAttribute('aria-checked',i===select.selectedIndex))
 }
 function hide(restore=false){
   if(openFilter?.root===root)openFilter=null
   menu.hidden=true
   toggle.setAttribute('aria-expanded','false')
   if(restore)toggle.focus({preventScroll:true})
 }
 function show(){
   openFilter={root,hide}
   menu.hidden=false
   toggle.setAttribute('aria-expanded','true')
   const rect=toggle.getBoundingClientRect()
   root.classList.toggle('above',innerHeight-rect.bottom<menu.offsetHeight+12&&rect.top-$('#header').offsetHeight>menu.offsetHeight+12)
   options[select.selectedIndex].focus({preventScroll:true})
 }
 toggle.onclick=()=>menu.hidden?show():hide(true)
 root.addEventListener('focusout',e=>{
   if(e.relatedTarget&&!root.contains(e.relatedTarget))hide()
 })
 root.onkeydown=e=>{
   if(e.key==='Escape'&&!menu.hidden){e.preventDefault();e.stopPropagation();hide(true);return}
   if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
   e.preventDefault()
   if(menu.hidden){show();return}
   const n=options.length,i=options.indexOf(document.activeElement)
   const next={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[e.key]
   options[next].focus({preventScroll:true})
 }
 options.forEach((option,i)=>option.onclick=()=>{
   hide(true)
   if(select.selectedIndex===i)return
   select.selectedIndex=i
   select.dispatchEvent(new Event('change',{bubbles:true}))
 })
 select.addEventListener('change',sync)
 sync()
 return sync
}
function paperCatalog(){
 const all=frontier.items.filter(f=>f.paper)
 const saved=history.state?.paperView
 document.title='双语论文库 · DraftLab'
 main.innerHTML=`<div class="page archive">
 <nav class="crumb" aria-label="当前位置"><a href="#home">首页</a>${ic('ChevronRight')}<a href="#frontier">前沿追踪</a>${ic('ChevronRight')}<a href="#frontier/papers" aria-current="page">双语论文库</a></nav>
 <div class="archiveHead"><h1 class="title">双语论文库</h1><span role="status"></span></div>
 <div class="archiveTools"><label>${ic('Search')}<input type="search" aria-label="搜索论文" placeholder="搜索论文、作者、主题或编号"></label>
 <select aria-label="阅读类型"><option value="all">全部类型</option><option value="full">双语全文</option><option value="guide">双语导读</option></select>
 <select aria-label="排序方式"><option value="new">最新发表</option><option value="old">最早发表</option><option value="name">名称 A–Z</option></select></div>
 <div class="archiveList"></div>${pager('双语论文库')}</div>`
 const input=$('.archiveTools input'),[kind,order]=$$('.archiveTools select'),list=$('.archiveList')
 const view=paginate($('.archive .pager'),limits.papers,items=>{
   list.innerHTML=items.map(f=>`<a class="archiveRow" href="#frontier/${f.id}">
   <div class="archiveInfo"><strong>${esc(f.short)}</strong><span>${esc(f.topic||names[f.related])}</span><span>${f.paper.license?'双语全文':'双语导读'}</span><time>${f.date}</time></div>
   <h2>${esc(f.title.replace(f.short+'：',''))}</h2><p lang="en">${esc(f.paper.title)}</p>${ic('ChevronRight')}</a>`).join('')||'<div class="empty">没有匹配的论文，试试其他关键词或阅读类型。</div>'
 },topOfList)
 function draw(page=0){
   const found=all.filter(f=>(kind.value==='all'||(kind.value==='full')===!!f.paper.license)&&matchesText(input.value,f.short,f.title,f.paper.title,f.paper.authors,f.source,f.topic,f.summary,names[f.related]))
   if(order.value==='name')found.sort((a,b)=>a.short.localeCompare(b.short,'en'))
   if(order.value==='old')found.reverse()
   $('.archiveHead span').textContent=found.length+' 篇'
   view.set(found,page)
 }
 input.value=saved?.q||''
 kind.value=saved?.kind||'all'
 order.value=saved?.order||'new'
 filterMenu(kind,'paper-kind','Filters')
 filterMenu(order,'paper-order','Sort')
 input.oninput=kind.onchange=order.onchange=()=>draw()
 draw(saved?.page)
 if(saved)window.scrollTo(0,saved.y)
 list.onclick=()=>keepView({paperView:{q:input.value,kind:kind.value,order:order.value,page:view.page,y:scrollY}})
}
