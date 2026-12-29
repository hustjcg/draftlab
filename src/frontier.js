// Curated summaries and live metadata remain separate. Opening a page makes no network request.
let currentFeed=feedSnapshot, pendingFeed=null, feedNotice='', focusName='dlite'
const highlights=[
 ['dlite','无历史起草','DLite','长对话里，草稿模型也要记住全部历史吗？','DLite 复用目标模型的多层隐藏状态。读完推理流程、两阶段训练和消融实验，了解省去草稿侧历史缓存的条件。'],
 ['plateautree','昇腾推理','PlateauTree','草稿树越大，推理就越快吗？','在昇腾 950DT 上，研究者按硬件计算粒度安排分支。两个模型的吞吐收益差了近 10 个百分点。'],
 ['torchspec','草稿训练','TorchSpec','提取和训练，如何同时进行？','让主模型按批次提供特征，训练侧按需读取。只缓存正在交接的批次，减少隐藏状态对磁盘的占用。'],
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
 focusName=key
 const [id,,name,title,summary]=highlights.find(h=>h[0]===key)
 const item=frontier.items.find(f=>f.id===id)
 $$('.focusTabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===id))
 $('#featureBox').innerHTML=`<div><div class="focusLabel">${name} <span>·　${item.date}</span></div>
 <h2>${title}</h2><p>${summary}</p>${item.translation?'<div class="dlMeta">6 章正文 · 5 张图 · 5 张表 · 训练附录</div>':extract(item,true)}<a class="smalllink" href="#frontier/${id}">${item.translation?'阅读全文':'查看解读与原文'} ${ic('ArrowRight')}</a></div>${insightGraphic(id)}`
}
function makeSpotlight(){
 return `<section class="focusZone"><div class="focusTabs" role="group" aria-label="切换专题"><b>本期焦点</b>${highlights.map(([key,topic])=>`<button data-key="${key}">${topic}</button>`).join('')}</div><div id="featureBox" aria-live="polite"></div></section>`
}
function sourcePanel(){
 return `<section class="sources"><div class="between"><h2>原文速递</h2><button id="pullFeed" class="smalllink" title="向 OpenAlex 和 GitHub 请求公开信息">${ic('RotateCcw')} 拉取最新</button></div>
 <p class="feedStatus" role="status"></p>
 <div class="between"><select aria-label="筛选原文来源" id="feedSelect"><option value="all">全部来源</option><option value="papers">研究文献</option><option value="github">框架发布</option></select><span id="feedCount"></span></div>
 <div id="feedRows"></div><button id="feedMore" class="smalllink">查看更多 ${ic('ChevronDown')}</button>
 <p class="feedNote">收录 OpenAlex 索引与 4 个 GitHub 项目的公开元数据。标题直达外部来源，论文和存档可能未经同行评审。仅点击拉取时联网。</p></section>`
}
function wireSources(){
 const panel=$('.sources'),btn=$('#pullFeed'),select=$('#feedSelect'),more=$('#feedMore')
 let limit=5
 function draw(){
  const articles=currentFeed.items.filter(f=>{
   if(!/^https:\/\/(?:doi\.org\/10\.|arxiv\.org\/abs\/|github\.com\/(?:vllm-project|sgl-project)\/)/i.test(f.url))return false
   return select.value==='all'||(select.value==='papers')===(f.provider==='OpenAlex')
  })
  panel.querySelector('.feedStatus').textContent=pendingFeed?'正在查询 OpenAlex 和 GitHub…':feedNotice||'内置快照 · '+currentFeed.checked
  btn.disabled=!!pendingFeed
  panel.querySelector('#feedCount').textContent=articles.length+' 条'
  panel.querySelector('#feedRows').innerHTML=articles.slice(0,limit).map(f=>`<a class="feedRow" target="_blank" rel="noopener noreferrer" href="${esc(f.url)}"><div class="between"><span>${esc(f.source)}</span><time>${esc(f.date)}</time></div><div>${esc(f.title)} ${ic('ArrowUpRight')}</div></a>`).join('')||'<p>这个来源暂时没有匹配记录。</p>'
  more.hidden=limit>=articles.length
 }
 select.onchange=()=>{limit=5;draw()}
 more.onclick=()=>{limit+=5;draw()}
 btn.onclick=()=>{
  if(pendingFeed)return
  const old=new Set(currentFeed.items.map(i=>i.url))
  pendingFeed=feedClient.refresh(currentFeed.items).then(data=>{
   const n=data.failed.length, added=data.items.filter(r=>!old.has(r.url)).length
   if(n===feedClient.total){feedNotice='联网失败，保留上次结果 · '+currentFeed.checked;return}
   currentFeed=data
   const time=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})
   feedNotice=time+' 已查询 · 新增 '+added+' 条'+(n?' · '+n+' 个来源未更新':' · 5 个来源')
   limit=5;select.value='all'
  }).catch(()=>{feedNotice='更新失败，已保留上次结果'}).finally(()=>{pendingFeed=null})
  draw()
  pendingFeed.then(draw)
 }
 draw()
 if(pendingFeed)pendingFeed.then(draw)
}
