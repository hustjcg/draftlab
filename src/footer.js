function mountFooter(){
 const footer=$('#siteFooter')
 const link=([target,label])=>{
   if(target.startsWith('https://'))return `<a href="${esc(target)}" target="_blank" rel="noopener noreferrer">${esc(label)}${ic('ArrowUpRight')}</a>`
   return `<a href="#${esc(target)}">${esc(label)}</a>`
 }
 const group=([title,links])=>`<div class="footerGroup"><h2>${esc(title)}</h2>${links.map(link).join('')}</div>`
 footer.innerHTML=`<div class="footerBody">
   <nav class="footColumns" aria-label="站点导航">${navigation.footer.map(col=>`<div class="footColumn">${col.map(group).join('')}</div>`).join('')}</nav>
   <div class="footBase"><a href="#home">${logo}DraftLab</a><button type="button" id="backToTop">回到顶部 ${ic('ChevronDown')}</button></div>
 </div>`
 const back=()=>{
   const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
   window.scrollTo({top:0,behavior})
   main.focus({preventScroll:true})
 }
 main.tabIndex=-1
 $('#backToTop').onclick=back
 footer.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="#"]')
   if(!a||a.hash!==location.hash||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
   e.preventDefault()
   const section=a.hash.split('/').pop()
   const heading=/^\d+$/.test(section)&&document.getElementById('sect'+section)
   if(heading)heading.scrollIntoView()
   else back()
 })
}
