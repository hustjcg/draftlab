// The same sequence of blocks drives both languages and keeps section links stable.
let paperLanguage='zh'
try{if(localStorage.getItem('draftlab-reader')==='en')paperLanguage='en'}catch{}
function paperShelf(items){
 const label={mmflash:'视觉语言模型',dfly2:'共享稀疏缓存',dmtp:'首词元 · 导读',freelong:'长上下文',dlite:'无历史起草',dspine:'相邻因果注入'}
 return '<nav class="paperShelf" aria-label="双语阅读"><div>双语阅读<small>中文 / English</small></div>'+Object.keys(label).map(id=>{
  const f=items.find(x=>x.id===id)
  return `<a href="#frontier/${id}"><strong>${f.short} ${ic('ArrowRight')}</strong><small>${label[id]}</small></a>`
 }).join('')+'</nav>'
}
function readerMeta(f,en=false){
 const kind=f.paper.license?(en?'Research paper':'研究论文'):(en?'Reading guide':'双语导读')
 return `<div class="newsMeta"><span class="newsKind">${kind}</span><a target="_blank" rel="noopener noreferrer" href="${esc(f.refs[0][1])}">${esc(f.source)} ↗</a><time>${f.date}</time></div>`
}
function paperLicense(p){
 return `<a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/${p.license}/4.0/">CC ${p.license.toUpperCase()} 4.0</a>`
}
function zoomPaper(btn){
 const f=frontier.items.find(x=>x.id===btn.dataset.paper)
 const image=btn.querySelector('img')
 if(!image.src)return
 expandFigure({name:f.short,caption:btn.querySelector('span').textContent,guide:image.alt},{
  link:f.short,image:`<img src="${esc(image.src)}" alt="${esc(image.alt)}">`,
  credit:esc(f.paper.authors.split(',')[0])+' et al. · '+paperLicense(f.paper)
 })
}
async function fillPaperArt(f,img){
 const file=img.dataset.file
 try{
  const bytes=Uint8Array.from(atob(f.paper.art[file].gzip),c=>c.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const reader=new FileReader()
  reader.onload=()=>{if(img.isConnected)img.src=reader.result}
  reader.readAsDataURL(new Blob([await new Response(stream).arrayBuffer()],{type:file.endsWith('.svg')?'image/svg+xml':'image/png'}))
 }catch{
  const link=document.createElement('a')
  link.href=f.refs[1][1];link.textContent='PDF ↗';link.target='_blank';link.rel='noopener'
  img.closest('button').replaceWith(link)
 }
}
function paperContents(f,en){
 const p=f.paper, lang=en?'en':'zh'
 if(!en&&f.translation)return f.translation.html
 const inline=s=>esc(s).replace(/«(\d+)»/g,(_,n)=>p.math[n])
 const originals=f.translation?[...f.translation.html.matchAll(/<img[^>]*src="([^"]+)"/g)].map(m=>m[1]):[]
 let pic=0,table=0
 return p.rows.slice(1).map((row,i,rows)=>{
  const key=`data-part="${i}"`,t=inline(row[lang]||'')
  switch(row.type){
   case 'refs':return `<h2 ${key}>${en?'References':'参考文献'}</h2><ol class="dlBib">${p.refs.map(([,ref])=>'<li>'+esc(ref)+'</li>').join('')}</ol>`
   case 'table':return `<div class="tablebox" tabindex="0" role="region" aria-label="${en?'Table':'表'} ${++table}" ${key}><table>${row.cells.map(line=>'<tr>'+line.map(([value,cs,rs,head,bold,u])=>{
     const tag=head?'th':'td'
     const text=inline(value)
     return `<${tag} colspan="${cs}" rowspan="${rs}" class="${bold?'dlChosen':''}">${u?'<u>'+text+'</u>':text}</${tag}>`
    }).join('')+'</tr>').join('')}</table></div>`
   case 'eq':return `<div class="dlEq" ${key}><div>${row.lines.map(s=>'<div>'+inline(s)+'</div>').join('')}</div></div>`
   case 'img':{
    const caption=rows.slice(i+1).find(e=>e.type==='FIGCAPTION')?.[lang]||f.short
    const src=originals[pic++]?`src="${originals[pic-1]}"`:`data-file="${esc(row.file)}" style="aspect-ratio:${p.art[row.file].ratio}"`
    return `<figure ${key}><button class="dlZoom" data-paper="${f.id}"><img ${src} alt="${esc(caption.replace(/«\d+»/g,'…'))}"><span>${en?'Enlarge figure':'放大原图'} ↗</span></button></figure>`
   }
   case 'FIGCAPTION':return `<div class="paperCaption" ${key}>${t}</div>`
   case 'H6':return row.i===1?`<h2 ${key}>${t}</h2>`:`<h4 ${key}>${t}</h4>`
   case 'H2':case 'H3':case 'H4':case 'H5':return `<${row.type} ${key}>${t}</${row.type}>`
   default:return `<p ${key}>${t}</p>`
  }
 }).join('')
}
function openReader(f,section){
 const path='frontier/'+f.id,p=f.paper
 main.innerHTML=`<div class="page readingNews bilingual">
 <div class="between articlebar"><nav class="crumb" aria-label="当前位置"><a href="#home">首页</a>${ic('ChevronRight')}<a href="#frontier">前沿追踪</a>${ic('ChevronRight')}<a aria-current="page" href="#${path}">${f.short}</a></nav>
 <button id="share" class="smalllink">${ic('Link')}复制链接</button></div>
 <div class="reading"><article class="paper panel">
 <div class="readerBar"><div id="readerTag"></div><div class="language" role="group" aria-label="阅读语言 / Language"><button lang="zh-CN" data-lang="zh">中文</button><button lang="en" data-lang="en">English</button></div></div>
 <div id="readingBody"></div>
 <div class="between next wrap"><a class="row" href="#frontier">${ic('ArrowLeft')}全部动态</a><a class="row" href="#${f.related}">相关知识 · ${esc(names[f.related])}${ic('ArrowRight')}</a></div></article>
 <nav class="docnav" aria-label="本篇导航"><b>本篇导航</b><div id="anchors"></div></nav></div></div>`
 function display(anchor){
  const en=paperLanguage==='en',title=en?p.rows[0].en:f.title
  const lang=en?'en':'zh-CN'
  document.title=title+' · DraftLab'
  $('#readerTag').innerHTML=readerMeta(f,en)
  $$('.language button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===paperLanguage))
  const byline=p.license?
   (en?'Source and Chinese adaptation · '+paperLicense(p)+'. English text reformatted. Chinese translation prepared with AI, edited for brevity and not reviewed by the authors.':'原作与译文采用 '+paperLicense(p)+' 许可。DraftLab 使用 AI 翻译、精简表述并重排版，图内标注、表格数据和参考文献沿用原文。译文未经作者审校。'):
   (en?'An independent DraftLab guide. The four-position example is illustrative.':'DraftLab 独立导读。四位置算例为教学示例。')
  const original=`<a href="${f.refs[1][1]}" target="_blank" rel="noopener noreferrer">${esc(p.title)} ↗</a>`
  const header=!en&&f.translation?'':`<div class="paperCredit">${!en||!p.license?original+'<br>':''}${esc(p.authors)}<div>${byline}</div></div>`
  const links=f.refs.map(([name,url],i)=>`<a class="newsRef" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(en?['arXiv','Paper (PDF)','Code',f.id==='mmflash'?'Project page':'Model weights'][i]||name:name)}${ic('ArrowUpRight')}</a>`).join('')
  const body=$('#readingBody')
  body.lang=lang
  body.innerHTML=`<h1>${esc(title)}</h1>${header}<div class="dlText ${!en&&f.translation?'':'paperRows'}">${paperContents(f,en)}</div><h2>${en?'Sources':'原始资料'}</h2>${links}`
  $$('.dlZoom img[data-file]').forEach(img=>fillPaperArt(f,img))
  wirePaper(anchor,path)
 }
 display(section)
 $$('.language button').forEach(b=>b.onclick=()=>{
  if(b.dataset.lang===paperLanguage)return
  const top=$('.readerBar').getBoundingClientRect().bottom+12
  const block=$$('[data-part]').find(el=>el.getBoundingClientRect().bottom>top)
  const current=$$('#readingBody h2').filter(h=>h.getBoundingClientRect().top<=top+8).pop()
  const old=(f.translation||!current)?current:block||current
  const offset=old?.getBoundingClientRect().top
  paperLanguage=b.dataset.lang
  try{localStorage.setItem('draftlab-reader',paperLanguage)}catch{}
  cleanup?.();display()
  const next=old?.id?document.getElementById(old.id):old&&document.querySelector('[data-part="'+old.dataset.part+'"]')
  if(next)window.scrollBy({top:next.getBoundingClientRect().top-offset,behavior:'instant'})
 })
}
