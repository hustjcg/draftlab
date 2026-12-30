// Enhancements are mounted after rendering, keeping the paper and its section IDs intact.
function addDLiteTools(body,en){
 const labels=en?['Fig. 2 · Drafting methods','Fig. 3 · Walkthrough','Code walkthrough']:['图 2 · 四种起草方式','图 3 · 推理分步演示','架构与源码导读']
 const icons=['Layers','Play','CodeXml']
 const button=i=>`<button type="button" data-lesson="${i}" aria-haspopup="dialog">${ic(icons[i])}<span>${labels[i]}</span>${ic('ChevronRight')}</button>`
 const bar=document.createElement('div')
 bar.className='dlTools'
 bar.innerHTML=labels.map((_,i)=>button(i)).join('')
 body.querySelector('h1').after(bar)
 const pictures=[...body.querySelectorAll('.dlText figure .dlZoom')]
 for(const i of [1,2]){
  const figure=pictures[i]?.closest('figure')
  if(!figure)continue
  const caption=figure.nextElementSibling?.matches('.paperCaption')?figure.nextElementSibling:figure
  const tools=document.createElement('div')
  tools.className='dlInline'
  tools.innerHTML=button(i-1)+(i===2?button(2):'')
  caption.after(tools)
 }
 const buttons=body.querySelectorAll('[data-lesson]')
 for(const b of buttons){
  if(en)b.title='Interactive guide in Chinese'
  b.onclick=()=>openDLiteLesson(+b.dataset.lesson,labels,en)
 }
}
function openDLiteLesson(index,labels,en){
 const tabNames=en?['Fig. 2 · Methods','Fig. 3 · Steps','Code']:['图 2 · 起草对比','图 3 · 分步演示','源码导读']
 const dialog=document.createElement('dialog')
 dialog.className='dlLesson'
 dialog.setAttribute('aria-label',en?'DLite interactive guides in Chinese':'DLite 交互导读')
 dialog.innerHTML=`<div class="dlLessonBar"><b>DLite</b><div role="group" aria-label="${en?'Guides in Chinese':'选择导读'}">${tabNames.map(label=>`<button type="button">${label}</button>`).join('')}</div>
 <button class="dlClose" aria-label="${en?'Return to paper':'返回论文'}" autofocus>${ic('X')}</button></div>`
 const tabs=[...dialog.querySelectorAll('[role=group] button')]
 function load(i){
  tabs.forEach((t,k)=>t.setAttribute('aria-pressed',i===k))
  // Replace the browsing context so hidden canvases cannot keep animating.
  dialog.querySelector('iframe')?.remove()
  const frame=document.createElement('iframe')
  frame.title=labels[i]
  frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads')
  frame.srcdoc=dliteLessons[i]
  dialog.append(frame)
 }
 tabs.forEach((t,i)=>t.onclick=()=>{if(t.getAttribute('aria-pressed')!=='true')load(i)})
 dialog.querySelector('.dlClose').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 const onEscape=e=>{
  if(e.source===dialog.querySelector('iframe')?.contentWindow&&e.data==='dlite:escape')dialog.close()
 }
 window.addEventListener('message',onEscape)
 const remove=()=>{window.removeEventListener('message',onEscape);window.removeEventListener('hashchange',remove);dialog.remove()}
 dialog.onclose=remove
 window.addEventListener('hashchange',remove,{once:true})
 // Route changes remove the dialog and its frame together with the article.
 document.querySelector('#readingBody').append(dialog)
 load(index)
 dialog.showModal()
}
