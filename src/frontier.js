// Curated summaries and live metadata remain separate. Opening a page makes no network request.
let currentFeed=feedSnapshot, pendingFeed=null, feedNotice='', focusName='dlite'
const highlights=[
 ['dlite','无历史起草','DLite','草稿模型要记住整段对话吗？','DLite 复用主模型的多层隐藏状态，省去草稿侧历史缓存。结合消融实验，了解这种设计何时能加速解码。'],
 ['plateautree','昇腾推理','PlateauTree','草稿树越大，推理就越快吗？','在昇腾 950DT 上，研究者按硬件计算粒度安排分支。两个模型的吞吐收益差了近 10 个百分点。'],
 ['torchspec','草稿训练','TorchSpec','提取和训练，如何同时进行？','主模型按批次提供特征，训练侧按需读取。只缓存交接中的批次，减少隐藏状态占用的磁盘空间。'],
 ['draftport','模型迁移','DraftPort','换了主模型，还要从头训练吗？','先用少量数据对齐新旧主模型的特征，再复用旧草稿。论文验证了跨模型与跨分词器的迁移。']
]
function insightGraphic(id){
 if(id==='dlite')return `<div class="diagram dlCompare"><div class="between"><b>端到端解码加速比</b><small>Qwen3-8B</small></div>
  ${[['常规解码','1.00'],['DSpark','1.60'],['DLite','2.74']].map(([name,value])=>`<div class="gain"><div class="between"><span>${name}</span><strong>${value}×</strong></div><div class="track"><i style="width:${Number(value)/3*100}%"></i></div></div>`).join('')}
  <small>表 3 · SWE-bench · NVIDIA H800</small></div>`
 if(id==='plateautree')return `<div class="diagram"><div class="between"><b>端到端吞吐最高提升</b><small>Ascend 950DT</small></div>
  ${[['Muse Glimmer 1.5 30B',15.7],['Qwen3.8-27B',6]].map(([model,gain])=>`<div class="gain"><div class="between"><span>${model}</span><strong>+${gain.toFixed(1)}%</strong></div><div class="track"><i style="width:${gain/20*100}%"></i></div></div>`).join('')}
  <small>相对各自的线性投机基线 · 论文报告峰值</small></div>`
 const training=id==='torchspec'
 const steps=training?[['Cpu','主模型','提取特征'],['Layers','有限缓存','按批交接'],['Boxes','草稿模型','更新参数']]:[['Cpu','新主模型','隐藏状态'],['Workflow','映射层','少量校准'],['Boxes','已有草稿','复用权重']]
 return `<div class="diagram"><b>${training?'隐藏状态的传递路径':'草稿模型的迁移路径'}</b><div class="handoff">${steps.map(([icon,name,label])=>`<div>${ic(icon)}<b>${name}</b><small>${label}</small></div>`).join(ic('ArrowRight'))}</div><small>${training?'在线训练 · 多轮复用时也可离线重放':'DFlash · 分词器不同时先对齐字符边界'}</small></div>`
}
function switchFocus(key){
 const buttons=$$('.focusTabs button')
 const at=buttons.findIndex(b=>b.dataset.key===key)
 if(at<0)return
 focusName=key
 $('.focusTabs').style.setProperty('--at',at)
 buttons.forEach((b,i)=>{
    b.setAttribute('aria-selected',i===at)
    b.tabIndex=i===at?0:-1
    const panel=document.getElementById(b.getAttribute('aria-controls'))
    panel.inert=i!==at
    panel.classList.toggle('isActive',i===at)
 })
}
function wireFocus(){
 const tabs=$$('.focusTabs button')
 switchFocus(tabs.some(b=>b.dataset.key===focusName)?focusName:tabs[0].dataset.key)
 tabs.forEach((b,i)=>{
   b.onclick=()=>switchFocus(b.dataset.key)
   b.onkeydown=e=>{
     const next=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:tabs.length-1})[e.key]
     if(!Number.isInteger(next))return
     e.preventDefault()
     const target=tabs[(next+tabs.length)%tabs.length]
     target.focus({preventScroll:true})
     switchFocus(target.dataset.key)
   }
 })
}
function makeSpotlight(){
 const topics=highlights.slice(0,limits.featured)
 const symbols=['Layers','Cpu','Workflow','Boxes']
 const controls=topics.map(([id,label],i)=>`<button id="spot-${id}" data-key="${id}" role="tab" aria-controls="story-${id}">${ic(symbols[i]||'BookOpen')}<span>${esc(label)}</span></button>`).join('')
 const stories=topics.map(([id,,name,title,summary])=>{
   const item=frontier.items.find(f=>f.id===id)
   return `<div class="story" id="story-${id}" role="tabpanel" aria-labelledby="spot-${id}" inert>
     <div class="storyCopy">
      <div class="focusLabel"><b>${esc(name)}</b><time>${item.date}</time></div>
      <h2>${esc(title)}</h2><p>${esc(summary)}</p>
      <div class="storyLinks"><a href="#frontier/${id}">${item.translation?'阅读全文':'查看解读'} ${ic('ArrowRight')}</a>
      <a href="${esc(item.refs[0][1])}" target="_blank" rel="noopener noreferrer">论文原文 ${ic('ArrowUpRight')}</a></div>
     </div>
     ${insightGraphic(id)}
   </div>`
 }).join('')
 return `<section class="focusZone" aria-labelledby="spotTitle">
   <div class="spotHead"><h2 id="spotTitle">${ic('Activity')}本期焦点</h2>
    <div class="focusTabs" role="tablist" aria-label="切换专题" style="--count:${topics.length}">${controls}</div>
   </div>
   <div id="featureBox">${stories}</div>
 </section>`
}
function feedEntry(f){
 const infx=f.provider==='InferenceX',article=f.provider==='OpenAlex'
 const [release,...changes]=f.title.split(' · ')
 const tags=infx?['产业动态',...(f.methods||[]).slice(0,2)]:article?feedClient.keywords(f.title):[release,...changes.filter(s=>s==='预发布')]
 const title=article||infx?f.title:changes.filter(s=>s!=='预发布').join(' · ')||'投机解码更新'
 const source=article||infx?f.source:feedClient.category(f)==='industry'?f.provider.split('/')[0]:'GitHub'
 const identifier=f.url.replace(/^https:\/\/(doi\.org\/|arxiv\.org\/abs\/|github\.com\/)/,'')
 return `<a class="feedRow" target="_blank" rel="noopener noreferrer" href="${esc(f.url)}">
  <div class="feedHeading"><div class="feedTags">${tags.map(t=>'<span>'+esc(t)+'</span>').join('')}</div>${ic('ArrowUpRight')}</div>
  <div class="feedTitle">${esc(title)}</div>
  <div class="feedMeta"><span title="${esc(identifier)}">${esc(source)}</span><time datetime="${esc(f.date)}">${esc(f.date)}</time></div>
 </a>`
}
function sourcePanel(group){
 return `<section class="sources"><div class="between"><div class="streamHead"><h2>${group==='papers'?'文献速递':'版本速递'}</h2><span id="feedCount" aria-live="polite"></span></div><button id="pullFeed" class="smalllink" title="向 OpenAlex 和 GitHub 请求公开信息">${ic('RotateCcw')} 拉取最新</button></div>
 <div class="feedTools"><select aria-label="筛选原文来源" id="feedSelect"><option value="all">全部来源</option></select><span class="feedStatus" role="status"></span></div>
 <div id="feedRows" role="region" aria-label="原文列表" tabindex="0"></div>
 ${pager('原文速递')}<p class="feedNote">${group==='papers'?'部分文献未经同行评审。':'匹配发布说明中的投机解码关键词，含预发布版本。'}</p></section>`
}
function wireSources(saved,channel){
 const panel=$('.sources'),btn=$('#pullFeed'),select=$('#feedSelect'),rows=$('#feedRows')
 function choices(value){
  select.length=1
  for(const name of new Set(currentFeed.items.filter(f=>feedClient.category(f)===channel).map(f=>f.source)))select.add(new Option(name,name))
  if([...select.options].some(o=>o.value===value))select.value=value
 }
 choices(saved?.source)
 const syncMenu=filterMenu(select,'source-picker','Filters')
 const view=paginate(panel.querySelector('.pager'),limits.feed,items=>{
   rows.innerHTML=items.map(feedEntry).join('')||'<p>这个来源暂时没有匹配记录。</p>'
   rows.scrollTop=0
 })
 function draw(page=0){
  const articles=currentFeed.items.filter(f=>{
   const group=feedClient.category(f)
   return feedClient.allowed(f)&&channel===group&&(select.value==='all'||select.value===f.source)
  })
  panel.querySelector('.feedStatus').textContent=pendingFeed?'正在查询 OpenAlex 和 GitHub…':feedNotice||'同步 · '+currentFeed.checked+(currentFeed.failed?.length?' · 部分来源沿用上次结果':'')
  btn.disabled=!!pendingFeed
  panel.querySelector('#feedCount').textContent=articles.length+' 条'
  view.set(articles,page)
 }
 select.onchange=()=>{rows.scrollTop=0;draw()}
 btn.onclick=()=>{
  if(pendingFeed)return
  const old=new Set(currentFeed.items.map(i=>i.url))
  pendingFeed=feedClient.refresh(currentFeed.items).then(data=>{
   const n=data.failed.length, added=data.items.filter(r=>!old.has(r.url)).length
   if(n===feedClient.total){feedNotice='联网失败，保留上次结果 · '+currentFeed.checked;return}
   currentFeed=data
   const time=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})
   feedNotice=time+' 已查询 · 新增 '+added+' 条'+(n?' · '+n+' 个来源未更新':' · '+feedClient.total+' 个来源')
   rows.scrollTop=0;select.value='all';syncMenu()
  }).catch(()=>{feedNotice='更新失败，已保留上次结果'}).finally(()=>{pendingFeed=null})
  draw()
  pendingFeed.then(()=>draw())
 }
 draw(saved?.feedPage)
 if(saved)rows.scrollTop=saved.feed
 if(pendingFeed)pendingFeed.then(()=>draw())
 return view
}
