const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const ic=(name,extra='')=>'<svg class="icon '+extra+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.BookOpen)+'</svg>'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const main=$('#main'),finder=$('#finder')
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('draftlab.'+k))??f}catch{return f}}
const save=(k,v)=>{try{localStorage.setItem('draftlab.'+k,JSON.stringify(v))}catch{}}
let dark=read('dark',false),route='',timer,notice,observer,cleanup

const log=dataset
const logo='<svg viewBox="0 0 36 36" aria-hidden="true"><path fill="#fd654c" d="M1 11 17 2a2 2 0 0 1 2 0l16 9-17 9Z"/><path fill="#d82230" d="m1 18 6-3 11 6 11-6 6 3-17 10Z"/><path fill="#9a1727" d="m1 25 6-3 11 6 11-6 6 3-17 10Z"/><path fill="#bb1924" d="m1 11 17 9 17-9v3l-17 9-17-9Z"/></svg>'
const {sections}=navigation
const sectionFor=id=>sections.find(s=>s.id===id||s.pages.some(([key])=>id===key))
const nav=[['home','House','首页'],['frontier','Activity','前沿追踪'],['library','List','全部目录'],['about','CodeXml','关于项目'],
 ...sections.map(s=>[s.id,s.icon,s.name]),
 ...sections.flatMap(s=>s.pages.map(([key,t,icon])=>[key,icon,t]))]
const names=Object.fromEntries(nav.map(([id,icon,name])=>[id,name]))
const rail=$('#rail'),smallScreen=matchMedia('(max-width: 960px)')
const quietUI=matchMedia('(prefers-reduced-motion: reduce)')
function closeMenu(restore=false){
 const open=document.body.classList.contains('menu')
 document.body.classList.remove('menu')
 $('#railToggle')?.setAttribute('aria-expanded','false')
 rail.inert=smallScreen.matches
 if(!open)return
 for(const node of [main,$('#siteFooter')])node.inert=false
 if(restore)$('#railToggle').focus({preventScroll:true})
}
function toggleRail(){
 if(document.body.classList.contains('menu'))return closeMenu(true)
 document.body.classList.add('menu')
 $('#railToggle').setAttribute('aria-expanded','true')
 rail.inert=false
 for(const node of [main,$('#siteFooter')])node.inert=true
 ;(rail.querySelector('[aria-current]')||rail.querySelector('a')).focus({preventScroll:true})
 revealRailLink()
}
function revealRailLink(){
 const item=rail.querySelector('[aria-current]')
 if(!item)return
 const y=item.getBoundingClientRect().top-rail.getBoundingClientRect().top
 if(y<6||y+item.offsetHeight>rail.clientHeight-6)
   rail.scrollTop+=y-Math.round(rail.clientHeight*.4)
}
function updateRail(){
 if(!rail.childElementCount){
  const row=(id,title,icon)=>`<a href="#${id}" class="railLink">${ic(icon)}<span>${esc(title)}</span></a>`
  rail.innerHTML=row('frontier','前沿追踪','Activity')+
   '<div class="railLabel">知识体系</div>'+
   sections.slice(0,limits.groups).map(s=>row(s.id,s.name,s.icon)).join('')+
   (sections.length>limits.groups?row('library','全部目录','List'):'')
 }
 const group=sectionFor(route)?.id||route
 const old=rail.querySelector('[aria-current]'),current=rail.querySelector('a[href="#'+group+'"]')
 const from=old?.getBoundingClientRect().top
 old?.removeAttribute('aria-current')
 current?.setAttribute('aria-current',group===route&&location.hash==='#'+route?'page':'location')
 if(smallScreen.matches)return
 revealRailLink()
 if(!current||old===current||quietUI.matches)return
 if(old){
   const dy=from-current.getBoundingClientRect().top
   current.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],
     {pseudoElement:'::before',duration:290,easing:'cubic-bezier(.2,.84,.25,1)'})
 }
}
const defs=[
['Token','词元','模型读写文本的基本单位。一个词元可以代表一个字、几个字或更小的片段。','intro'],
['TTFT','首个词元延迟','从发出请求到收到第一个输出词元的时间，包含排队、处理输入和网络等耗时。','bench'],
['TPOT','平均每个输出词元耗时','通常用首个词元之后的生成耗时除以后续词元数。数值越小，持续输出越快。','bench'],
['ITL','词元间延迟','观察连续词元到达的时间间隔。一次返回多个词元时，需要检查工具按词元还是按流式响应块统计。','bench'],
['Draft model','草稿模型','用较低计算成本提前生成一组候选词元的小模型。','arch'],
['Target model','主模型','定义要保持的生成分布。它并行验证候选词元，并在需要时给出修正。','intro'],
['Hidden states','隐藏状态','主模型逐层计算得到的上下文向量，记录每个位置在当前上下文中的特征。','hidden'],
['Acceptance rate','接受率','服务确认接受的草稿词元数除以提出的草稿词元总数。训练日志中同名指标是分布重合度的估算。','bench'],
['Acceptance length','平均推进长度','按本次评测口径，等于 1 加上已接受的草稿词元数除以草稿轮数。1 来自主模型补充的词元。','demo'],
['Throughput','吞吐量','一段时间内完成的工作量，输出吞吐量常用每秒生成的词元数表示。','bench'],
['Checkpoint','训练检查点','训练过程中保存的权重及相关状态。能部署的权重未必包含完整的续训信息。','train'],
['BF16','16 位浮点格式','本次训练用来表示隐藏状态，每个数值占 2 字节。','hidden'],
['Muon','矩阵优化器','用于更新二维权重矩阵，利用历史梯度和矩阵近似正交化调整更新方向。','train'],
['AdamW','自适应优化器','参考各参数的历史梯度调整步幅，并独立施加权重衰减。','train'],
['FSDP','全分片数据并行','在多个训练进程中分摊参数、梯度和优化器状态，降低每张卡的内存占用，也会引入通信。','train'],
['TP','张量并行','把同一层的矩阵计算分散到多张卡上。TP=2 表示这部分计算由两张卡协同完成。','deploy'],
['TV','总变差距离','衡量两个概率分布的差异。距离越小，两个分布的重合度越高。','train'],
['Epoch','训练轮次','按训练计划遍历一次训练集。实验中预定 1 个 epoch，暂停时完成约 92.76% 的训练批次。','lab'],
['Re-sampling','回答重采样','保留问题，由目标模型重新生成回答，使训练上下文更接近该模型实际生成的内容。','data'],
['Warmup','学习率预热','训练初期逐步提高学习率，减少参数在开始时的剧烈变化。','train']]
function toast(t){let e=$('#toast');e.innerText=t;e.style.display='block';clearTimeout(notice);notice=setTimeout(()=>e.style.display='none',1850)}
function shell(){
 document.documentElement.classList.toggle('dark',dark)
 document.body.classList.toggle('front',route==='home')
 document.body.classList.add('wide')
 const tab=['library','about'].includes(route)?route:'home'
 const link=(id,label)=>`<a class="topLink" href="#${id}" ${tab===id?'aria-current="true"':''}>${label}</a>`
 $('#header').innerHTML=`<button class="icbtn" id="railToggle" aria-label="知识栏目" aria-controls="rail" aria-expanded="false">${ic('Menu')}${ic('X')}</button>
 <a class="brand" href="#home">${logo}DraftLab</a>
 <nav class="topNav" aria-label="站点主导航">
  ${link('home','知识库')}${link('library','全部目录')}${link('about','关于项目')}
 </nav>
 <div class="topTools">
  <button class="search" id="find" aria-label="搜索知识库">${ic('Search')}<span>搜索文档和术语</span><kbd>Ctrl K</kbd></button>
  <button class="icbtn" aria-label="切换${dark?'浅':'深'}色模式" id="theme">${ic(dark?'Sun':'Moon')}</button>${repoLink()}
 </div>`
 $('#railToggle').onclick=toggleRail
 $('#theme').onclick=()=>{dark=!dark;save('dark',dark);closeMenu();shell();$('#theme').focus({preventScroll:true})}
 $('#find').onclick=()=>{closeMenu();openFinder()}
 updateRail()
}
// Use delegated input so controls created by article and demo views behave alike.
document.addEventListener('pointermove',e=>{
 if(quietUI.matches||e.pointerType!=='mouse')return
 const btn=e.target.closest('.btn')
 if(!btn)return
 const rect=btn.getBoundingClientRect()
 btn.style.setProperty('--px',(e.clientX-rect.left)+'px')
 btn.style.setProperty('--py',(e.clientY-rect.top)+'px')
})
document.addEventListener('click',e=>{
 const button=e.target.closest('.btn,.icbtn,.search,.decodeSwitch button,.seg button,.pickers button')
 if(!button||quietUI.matches)return
 button.animate([{scale:'.95'},{scale:'1.025',offset:.58},{scale:'1'}],{duration:260,easing:'ease-out'})
},true)
function plot(mini=false,idx=6){
 const w=mini?296:800,h=mini?101:232,l=mini?7:48,r=w-16,t=mini?12:26,bot=h-(mini?6:29)
 const x=v=>l+(r-l)*v/33.3,y=v=>bot-(bot-t)*v/68
 const pts=log.map(d=>x(d[1])+','+y(d[2])).join(' ')
 let svg=`<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="训练估算接受率从 3.17% 增长到 63.63%"><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".22"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".01"/></linearGradient></defs>`
 for(let n of [0,20,40,60])svg+=`<path d="M${l} ${y(n)}H${r}" stroke="var(--line)" stroke-dasharray="4 4"/>${mini?'':`<text x="36" y="${y(n)+4}" text-anchor="end" font-size="13" fill="var(--sub)">${n}%</text>`}`
 if(!mini)for(let n=0;n<=30;n+=5)svg+=`<text x="${x(n)}" y="${h-6}" text-anchor="middle" font-size="13" fill="var(--sub)">${n}</text>`
 svg+=`<polygon points="${x(.05)},${bot} ${pts} ${x(log[6][1])},${bot}" fill="url(#area)"/><polyline points="${pts}" stroke="var(--accent)" stroke-width="${mini?2.3:3}" stroke-linejoin="round" fill="none"/>`
 log.forEach((d,i)=>{svg+=`<circle cx="${x(d[1])}" cy="${y(d[2])}" r="${mini?(i===idx?4:2.8):i===idx?7:5}" fill="${i===idx?'var(--paper)':'var(--accent)'}" stroke="${i===idx?'var(--accent)':'var(--paper)'}" stroke-width="${i===idx?2.5:1.4}"/>`})
 if(!mini)svg+=`<text x="${x(log[idx][1])}" y="${y(log[idx][2])-15}" text-anchor="${idx<2?'start':idx>=5?'end':'middle'}" fill="var(--accent)" font-weight="600" font-size="16">${log[idx][2]}%</text>`
 return svg+'</svg>'+(!mini?log.map((d,i)=>`<button class="data-dot" style="left:${x(d[1])/w*100}%;top:${y(d[2])/h*100}%" aria-label="区间 ${d[0]} 步，${d[2]}%" data-i="${i}"></button>`).join(''):'')
}
function repoUrl(){
 const owner=location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i)?.[1]
 const project=location.pathname.split('/')[1]
 return owner&&/^[a-z0-9_.-]+$/i.test(project)&&project!=='index.html'?'https://github.com/'+owner+'/'+project:''
}
function repoLink(){
 const url=repoUrl()
 return url?`<a class="icbtn" href="${url}" target="_blank" rel="noopener" aria-label="GitHub 仓库">${ic('GitBranch')}</a>`:''
}
function newsMeta(f){
 const kind=f.paper?(f.paper.license?'研究论文':'双语导读'):f.kind
 return '<div class="newsMeta"><span class="newsKind">'+esc(kind)+'</span><span>'+esc(f.source)+'</span><time datetime="'+f.date+'">'+f.date+'</time></div>'
}
function newsPage(anchor,section){
 if(anchor==='papers')return paperCatalog()
 const list=frontier.items, entry=list.find(f=>f.id===anchor)
 if(entry){
   const f=entry
   if(f.paper)return openReader(f,section)
   document.title=f.title+' · 前沿追踪 · DraftLab'
   const refs=f.refs.map(([label,url])=>'<a class="newsRef" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+ic('ArrowUpRight')+'</a>').join('')
   main.innerHTML='<div class="page readingNews"><div class="between articlebar"><nav class="crumb" aria-label="当前位置"><a href="#home">首页</a>'+ic('ChevronRight')+'<a href="#frontier">前沿追踪</a>'+ic('ChevronRight')+'<a aria-current="page" href="#frontier/'+f.id+'">'+esc(f.short)+'</a></nav><button id="share" class="smalllink">'+ic('Link')+'复制链接</button></div>'+
    '<div class="reading"><article class="paper panel">'+newsMeta(f)+'<h1>'+esc(f.title)+'</h1>'+('<div class="hint">'+esc(f.summary)+'</div>'+extract(f)+
    [[f.question,f.body],['方法与变化',f.idea],['适用条件',f.limit],['实验建议',f.tip]].map(([h,t])=>'<h2>'+esc(h)+'</h2><p>'+esc(t)+'</p>').join(''))+
    '<h2>原始资料</h2>'+refs+'<div class="between next wrap"><a class="row" href="#frontier">'+ic('ArrowLeft')+'全部动态</a><a class="row" href="#'+f.related+'">相关知识 · '+esc(names[f.related])+ic('ArrowRight')+'</a></div></article><nav class="docnav" aria-label="本篇导航"><b>本篇导航</b><div id="anchors"></div></nav></div></div>'
   wirePaper(section,'frontier/'+f.id)
   return
 }
 const channel=channels.some(([id])=>id===anchor)?anchor:'latest'
 if(channel!=='research'&&channel!=='framework')return briefBoard(channel,section)
 const research=channel==='research', group=research?'papers':'github'
 const tabs=research?['全部','双语阅读','论文解读']:['版本更新']
 main.innerHTML=channelHeader(channel)+(research?makeSpotlight()+paperShelf(list):'')+'<div class="newsColumns"><section class="curated"><div class="streamHead"><h2>精选内容</h2><span id="newsCount" aria-live="polite"></span></div>'+
 '<div class="between newsTools"><div role="group" aria-label="内容类型">'+tabs.map(t=>'<button>'+t+'</button>').join('')+'</div></div>'+
 '<div class="newsList" role="region" aria-label="精选文章" tabindex="0"></div>'+pager('精选内容')+'</section>'+sourcePanel(group)+'</div></div>'
 if(research)wireFocus()
 else $('.newsTools').hidden=true
 const saved=history.state?.frontierView
 const feedView=wireSources(saved,group)
 const buttons=$$('.newsTools button'),rows=$('.newsList')
 let active=0
 const view=paginate($('.curated .pager'),limits.news,entries=>{
   rows.scrollTop=0
   rows.innerHTML=entries.map(f=>'<a class="newsRow" href="#frontier/'+f.id+'"><div>'+newsMeta(f)+'<h2>'+esc(f.title)+'</h2><p>'+esc(f.summary)+'</p></div>'+ic('ArrowRight')+'</a>').join('')
 })
 function filter(i,page=0){
   buttons.forEach((button,k)=>button.setAttribute('aria-pressed',k===i))
   const matches=list.filter(f=>(research?f.kind!=='版本更新':f.kind==='版本更新')&&(!i||f.kind===tabs[i]))
   active=i
   rows.scrollTop=0
   $('#newsCount').textContent=matches.length+' 条'
   view.set(matches,page)
 }
 buttons.forEach((b,i)=>b.onclick=()=>filter(i))
 filter(saved?.filter??0,saved?.curatedPage)
 if(saved){
   rows.scrollTop=saved.curated
   window.scrollTo({top:saved.page,behavior:'instant'})
 }
 const scrollLists=[rows,$('#feedRows')]
 const showMore=el=>el.classList.toggle('hasMore',el.scrollTop+el.clientHeight<el.scrollHeight-2)
 const resize=new ResizeObserver(entries=>entries.forEach(({target})=>showMore(target)))
 const changes=new MutationObserver(entries=>entries.forEach(({target})=>showMore(target)))
 for(const el of scrollLists){
   el.addEventListener('scroll',()=>showMore(el),{passive:true})
   resize.observe(el)
   changes.observe(el,{childList:true})
 }
 cleanup=()=>{resize.disconnect();changes.disconnect()}
 $('.newsPage').addEventListener('click',e=>{
   if(!e.target.closest('a')||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   const frontierView={filter:active,curatedPage:view.page,feedPage:feedView.page,curated:rows.scrollTop,source:$('#feedSelect').value,feed:$('#feedRows').scrollTop,page:scrollY}
   history.replaceState({...history.state,frontierView},'')
 })
}
function aboutPage(){
 const repo=repoUrl()
 return paper('关于 DraftLab',`<p>DraftLab 是一份面向大模型推理开发者和初学者的中文技术指南。读者可以从一次候选验证开始，逐步理解训练、部署与评测。</p>
 <h2>阅读路线</h2><ul><li><a href="#intro">基础原理</a> · 比较自回归生成和投机解码的计算成本。</li><li><a href="#demo">交互演示</a> · 改变首个错误位置，观察哪些词元会被保留。</li><li><a href="#lab">实验分析</a> · 对照训练估算和服务实测的统计口径。</li></ul>
 <h2>资料依据</h2><p>模型示例采用 Qwen3-8B 与 DSpark 的组合。实验页仅展示固定样本下的汇总数据，不能直接预测其他模型或服务负载下的性能。演示中的词元为教学简化。</p>
 <ul><li><a href="https://arxiv.org/abs/2211.17192" target="_blank" rel="noopener">投机解码基础论文</a></li><li><a href="https://arxiv.org/abs/2607.05147" target="_blank" rel="noopener">DSpark 论文</a></li><li><a href="https://docs.vllm.ai/" target="_blank" rel="noopener">vLLM 文档</a></li></ul>
 <h2>参与贡献</h2><p>欢迎提交勘误、补充图解或提供可复现的评测案例。请注明实验条件、统计窗口、指标分母与数据来源，移除账号、主机地址和内部路径。</p>${repo?`<a href="${repo}" class="btn primary" rel="noopener" target="_blank">查看 GitHub 仓库 ${ic('ArrowUpRight')}</a>`:'<p>项目使用 Markdown 维护文档，修改方法见源码中的 CONTRIBUTING.md。</p>'}
 <h2>数据与隐私</h2><p>搜索与交互演示在浏览器内运行。本站不需要账户，不跟踪阅读进度。浏览器仅保存主题偏好。点击“拉取最新”时，浏览器向 OpenAlex 和 GitHub 查询公开文献和版本信息，不发送站内搜索词或个人资料。刷新结果只保留在当前网页中。</p>`)
}

const lessons={
intro:['认识投机解码','为什么多用一个模型，反而可能更快？','intro',
['逐个生成的代价','如果你问“春天之后是什么季节”，模型会把输入拆成词元（Token）。常规自回归解码每一步根据已有内容生成下一个词元。要输出长答案，大模型就得反复计算很多次。','输入问题|词元 A|词元 B|词元 C|词元 D'],
['两种模型如何协作','轻量的草稿模型先提出一串候选。主模型在一次前向计算中并行检查这些候选，接受从开头连续通过的部分。如果中间某个位置被拒绝，主模型会补上一个词元，后续候选则被舍弃。','草稿提出候选|主模型并行验证|保留前缀|进入下一轮'],
['为什么不能直接用两个大模型？','如果第一个大模型已经逐个生成完候选，再让相同的大模型验证，就额外增加了一次计算。投机解码需要草稿生成足够便宜，同时主模型能接受足够长的前缀。',''],
['一个算例','假设主模型常规解码每步需 10 毫秒。草稿生成和验证一共用 15 毫秒，如果一次推进 3 个词元，就把原本需要的 30 毫秒降到了 15 毫秒。若只推进 1 个词元，反而会更慢。这里的时间只用于演示。','']],
arch:['DSpark 模型架构','用三个模块区分预测、校正与调度。','arch',
['主模型与草稿模型','在这次实验中，Qwen3-8B 有 36 层，DSpark 采用 3 层 Qwen3 架构。训练只更新草稿模型。主模型的中间特征为草稿提供上下文，最终层提供学习目标。','Qwen3-8B|第 2、18、33 层特征|DSpark|8 个候选位置'],
['半自回归生成','并行模块一次性计算多个位置的候选分数。轻量顺序模块再根据前面已经确定的词元修正后续预测，减少相邻位置互相矛盾的情况。每个后续位置都不必重新运行完整的草稿网络。','并行预测|按顺序修正|得到候选序列'],
['置信度调度','要接受第八个候选，前面七个位置也要连续通过。论文中的调度器结合各位置的置信度和硬件负载，决定送去验证的前缀长度，减少低收益的计算。训练启用了置信度头，服务实际是否动态裁剪还需核对部署配置。','预测置信度|选取前缀|主模型验证']],
hidden:['隐藏状态','主模型处理每个词元时，各层产生的中间向量。','arch',
['为什么提取中间层','同一个字放在不同句子里有不同含义。隐藏状态会随上下文改变，比单独的词元编号提供更多信息。草稿模型利用这些特征预测接下来的多个词元。','输入词元|多层计算|上下文向量'],
['这次提取了哪些层','第 2、18、33 层提供输入特征，第 36 层最终向量经输出层得到目标概率分布。训练脚本填写前三个层号，提取脚本自动追加最终层。',''],
['在线和离线的区别','在线训练时按批次提取，读取并校验后释放临时文件。离线模式预先保存全部向量，便于反复训练。本次数据若全量缓存，估算需 37.91 TiB，尚未计入额外预留空间。','']],
data:['数据准备','区分抽取对话、重新生成答案和训练预处理。','train',
['抽取约三分之一','按文件顺序遍历 32 个原始 JSONL 分片，连续三条中随机选一条，随机种子设为 42。共从 1,420,229 条原始对话抽取 473,409 条。','32 个文件|三选一抽样|473,409 条对话'],
['回答重采样','保留问题，让主模型重新生成回答，可以让训练上下文更接近部署模型的输出。本次实验沿用已有答案，没有执行这一步。因而无法单独判断重采样带来的收益。',''],
['4K 预处理','应用聊天模板、分词、生成训练掩码并限制总长度。4,096 个词元包含对话历史、问题和回答。多轮对话可以产生多条训练记录，最终得到 604,599 条，其中 544,139 条用于训练。','对话|分词与掩码|训练集和验证集']],
train:['草稿模型训练与部署','沿着在线训练的流程，跟踪一次参数更新。','train',
['从数据到监督信号','完成数据预处理后，训练器按批次请求主模型的隐藏状态。用前面几个指定层的向量作为输入，用最终层形成的概率分布作为目标。','预处理|提取隐藏状态|计算分布差异|更新草稿模型'],
['如何衡量差距','本次组合了 10% 的交叉熵损失和 90% 的总变差损失，另加置信度头损失。总变差距离（TV）越小，两个分布的重合度越高。训练日志中的接受率估算来自这个重合度。',''],
['为什么扩大训练规模','机时受限时只用 20 条记录验证流程，实际训练仅更新 4 步。扩大到约三分之一原始对话后，样本类型和更新次数同时增加，训练接受率估算逐步上升。单凭这组结果无法把提升全部归因于数据量。',''],
['保存与部署','保存草稿权重后，可用预留数据验证，随后在推理服务中加载主模型与草稿模型。中断权重可尝试用于测试。若要精确续训，还要确认检查点内的训练步数和优化器状态。','验证|部署|对照压测']],
deploy:['推理部署','把训练权重接入 vLLM，核对实际推理行为。','train',
['区分两类服务','训练期间的主模型服务用于提取隐藏状态。推理阶段的服务加载主模型和草稿权重，接收用户请求并生成答案。这两类服务的工作模式不同。','训练权重|加载双模型|发送请求|核对计数器'],
['确认部署参数','核对主模型路径、草稿权重目录、分词器、聊天模板和投机配置。本次小样本部署采用 dspark 方法和 8 个候选位置。确认服务端口与客户端请求地址一致。',''],
['从一次请求开始','服务能返回答案只说明请求链路可用。要确认投机机制实际参与了推理，采集请求前后的草稿轮数、提议词元数以及接受词元数，检查增量。','']],
bench:['性能评测','从训练估算到部署实测，判断加速收益。','bench',
['接受率和接受长度','在同一服务进程内，分别记录压测前后的计数器，用增量计算。接受率等于接受的草稿词元数除以提出的草稿词元数。平均推进长度等于 1 加上接受的词元数除以草稿轮数。',''],
['为什么 4.39 不等于实测加速比','训练末段预计每次验证推进 4.394 个词元。草稿生成和验证都需要时间。只有当一轮总耗时等于常规解码一步的耗时时，解码速度才会接近这一倍数。',''],
['公平对照','固定同一主模型、硬件、题集、输出长度和并发量。关闭投机测得基线，再开启投机做同条件复测。输出吞吐加速比等于开启后吞吐量除以基线吞吐量。还应对比首词元延迟和回答质量。','基线预热|基线压测|投机压测|比较吞吐和延迟'],
['本次案例','20 条样本训练的权重在压测中提出了 40,800 个草稿词元，接受 0 个。1/3 抽样训练的末段训练估算为 63.63%。后者需要在独立评测集上跑相同的压测，才能直接比较。','']]}
const quiz={intro:['哪种情况下投机解码更可能加速？','草稿生成成本低，连续接受的候选多','草稿模型越大越好',0,'每轮节省的主模型计算需要覆盖额外的草稿与验证成本。'],arch:['半自回归生成中的顺序模块负责什么？','重新训练主模型','根据前面的位置修正后续预测',1,'它在并行预测基础上补充了词元之间的依赖。'],train:['训练草稿模型时，谁的参数被更新？','主模型','草稿模型',1,'本次实验固定 Qwen3-8B，只更新 DSpark。'],bench:['训练接受率估算 63.63%，能直接推出加速比吗？','不能，还要对照测试吞吐与延迟','可以，速度提升了 63.63%',0,'接受率和单位时间的输出量是不同指标。']}
const nextLink={intro:['demo','逐步查看一次候选验证'],arch:['hidden','了解隐藏状态的作用'],hidden:['doc3/2','阅读 DSpark 论文中的架构设计'],data:['doc0/2','查看预处理核验方法'],train:['doc0/4','阅读训练与部署操作指南'],deploy:['doc0/5','查看部署检查示例'],bench:['lab','对照真实训练与压测记录']}
function crumb(){
 const s=sectionFor(route)
 const overview=s?.id===route
 const target=overview?'library/'+s.id:route
 const hint=overview?'在全部目录中查看「'+s.name+'」':'返回本页顶部'
 return '<nav class="crumb" aria-label="当前位置"><a href="#home">首页</a>'+ic('ChevronRight')+
 (s&&s.id!==route?'<a href="#'+s.id+'">'+esc(s.name)+'</a>'+ic('ChevronRight'):'')+
   '<a href="#'+target+'" title="'+esc(hint)+'" aria-current="page">'+esc(names[route])+'</a></nav>'
}
const heading=(title,subtitle)=>`<div class="topline"><h1 class="title">${title}</h1><p class="intro">${subtitle}</p></div>`
function paper(title,html){
return `<div class="between articlebar">${crumb()}<button id="share" class="smalllink" style="margin-bottom:18px">${ic('Link')}复制章节链接</button></div><div class="reading"><article class="paper panel"><h1>${title}</h1>${html}</article><nav class="docnav"><b>本页目录</b><div id="anchors"></div></nav></div>`}
function lesson(r){
 let [title,desc,group,...sections]=lessons[r],q=quiz[r],topic=sectionFor(r),[link,label]=nextLink[r]
 let s='<div class="hint">'+desc+'</div>'+sections.map(([h,t,steps])=>`<h2>${h}</h2><p>${t}</p>${steps?'<div class="lesson-steps">'+steps.split('|').map(z=>'<span>'+z+'</span>').join(ic('ArrowRight'))+'</div>':''}`).join('')+`<a class="linkbox" href="#${link}">${label}${ic('ArrowRight')}</a>`
 if(q)s+=`<h2>自测</h2><p>${q[0]}</p><div class="answer"><button data-answer="0">A　${q[1]}</button><button data-answer="1">B　${q[2]}</button><div class="feedback" aria-live="polite"></div></div>`
 const sibling=topic.pages[topic.pages.findIndex(([id])=>id===r)+1]
 s+='<div class="between next wrap"><a class="smalllink" href="#'+topic.id+'">'+ic('ArrowLeft')+esc(topic.name)+'</a>'+(sibling?'<a class="smalllink" href="#'+sibling[0]+'">'+esc(sibling[1])+ic('ArrowRight')+'</a>':'')+'</div>'
 return paper(title,s)
}
function wireShare(){
 $('#share').onclick=async()=>{
 const target=location.href
 try{await navigator.clipboard.writeText(target);toast(location.protocol==='file:'?'已复制本地链接，仅当前电脑可用':'已复制章节链接')}
 catch{window.prompt('复制章节链接',target)}
 }
}
function wirePaper(anchor,path=route){
 const repo=repoUrl()
 if(repo && route.startsWith('doc')){
   const slug=docs[Number(route.slice(3))].slug
   const links=document.createElement('div')
   links.className='row wrap next'
   links.innerHTML='<a class="smalllink" target="_blank" rel="noopener" href="'+repo+'/blob/main/content/'+slug+'.md">查看 Markdown 源文档 '+ic('ArrowUpRight')+'</a><a class="smalllink" target="_blank" rel="noopener" href="'+repo+'/issues/new?title='+encodeURIComponent('文档反馈 · '+$('.paper h1').textContent)+'">反馈问题 '+ic('ArrowUpRight')+'</a>'
   $('.paper').append(links)
 }

 wireShare()
 const reading=$('.paper').closest('.reading')
 const hs=$$('.readingNews .excerpt,.paper h2')
 hs.forEach((h,i)=>{h.id='sect'+i})
 $('#anchors').innerHTML=hs.map((h,i)=>`<a href="#${path}/${i}">${h.matches('.excerpt')?'原文摘录':esc(h.textContent)}</a>`).join('')
 const update=()=>{
   if(reading?.querySelector('.paper[hidden]')){
     $$('#anchors a.active').forEach(a=>a.classList.remove('active'))
     return
   }
   const threshold=$('.readerBar')?.getBoundingClientRect().bottom+28||130
   let selected=Math.max(0,hs.filter(h=>h.getBoundingClientRect().top<threshold).length-1)
   if(scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-2){
     selected=hs[Number(anchor)]?.getBoundingClientRect().top>=90?Number(anchor):hs.length-1
   }
   $$('#anchors a').forEach((a,i)=>a.classList.toggle('active',i===selected))
 }
 if(reading)reading.updateChapter=update
 window.addEventListener('scroll',update);cleanup=()=>window.removeEventListener('scroll',update);update()
 $$('.paper a[href^="#"]').forEach(a=>{let id=a.getAttribute('href').slice(1);let target=document.getElementById(id);if(target&&$('.paper').contains(target)&&target.nextElementSibling?.tagName==='H2')a.href='#'+route+'/'+hs.indexOf(target.nextElementSibling)})
 $$('.paper pre').forEach(pre=>{let box=document.createElement('div');box.className='codewrap';pre.replaceWith(box);box.append(pre);let b=document.createElement('button');b.className='icbtn copy';b.ariaLabel='复制代码';b.innerHTML=ic('Copy');box.append(b);b.onclick=async()=>{try{await navigator.clipboard.writeText(pre.innerText);toast('代码已复制')}catch{window.getSelection().selectAllChildren(pre);toast('已选中代码，请按 Ctrl+C 复制')}}})
 $$('[data-answer]').forEach(b=>b.onclick=()=>{let q=quiz[route],ok=Number(b.dataset.answer)===q[3];$$('[data-answer]').forEach(v=>v.className='');b.className=ok?'good':'bad';$('.feedback').textContent=(ok?'回答正确。':'再想一想。')+q[4]})

 if(anchor!==undefined&&hs[Number(anchor)]){
   hs[Number(anchor)].scrollIntoView()
   update()
   if(matchMedia('(max-width:960px)').matches){
     const link=$('#anchors a.active')
     if(link)$('#anchors').scrollLeft=link.offsetLeft-$('#anchors').offsetLeft
   }
 }
}
function collection(topic){
 if(!topic)return crumb()+'<h1 class="title">全部目录</h1><div class="directory"></div>'+pager('全部目录')
 return crumb()+heading(esc(topic.name),esc(topic.desc))+'<div class="topicPages"></div>'+pager('栏目')
}
function wireDirectory(anchor){
 const at=sections.findIndex(s=>s.id===anchor)
 const view=paginate($('.page .pager'),limits.groups,items=>{
 $('.directory').innerHTML=items.map(s=>
 '<section class="panel" id="directory-'+s.id+'"><h2><a class="row" href="#'+s.id+'">'+ic(s.icon)+esc(s.name)+'</a></h2>'+
 s.pages.slice(0,limits.directory).map(([key,t])=>'<a class="between item" href="#'+key+'">'+esc(t)+ic('ChevronRight')+'</a>').join('')+(s.pages.length>limits.directory?'<a class="smalllink" href="#'+s.id+'">全部 '+s.pages.length+' 篇 '+ic('ArrowRight')+'</a>':'')+'</section>').join('')
 },page=>{keepView({groupPage:page});topOfList()})
 view.set(sections,history.state?.groupPage??Math.max(0,Math.floor(at/limits.groups)))
}
function wireTopic(topic){
 const view=paginate($('.page .pager'),limits.topics,items=>{
 $('.topicPages').innerHTML=items.map(([key,t,icon,blurb])=>{
  const doc=key.startsWith('doc')?docs[Number(key.slice(3))]:null
  return '<a href="#'+key+'" class="docrow"><span class="glyph">'+ic(icon)+'</span><div><h3>'+esc(t)+'</h3><p class="sub">'+esc(blurb||doc?.summary||lessons[key]?.[1]||'')+'</p></div><span class="end">'+ic('ChevronRight')+'</span></a>'
 }).join('')
 },page=>{keepView({topicPage:page});topOfList()})
 view.set(topic.pages,history.state?.topicPage)
}
function terms(anchor){
 main.innerHTML=`<div class="page">${crumb()}${heading('术语速查','查阅常用缩写、训练参数和性能指标的中文解释。')}<input class="field" id="termq" placeholder="搜索术语，例如 TTFT、接受率、隐藏状态" aria-label="筛选术语"><div class="glossary"></div></div>`
 $('.glossary').insertAdjacentHTML('afterend',pager('术语'))
 const view=paginate($('.page .pager'),limits.terms,items=>{
  $('.glossary').innerHTML=items.map(({def:[en,cn,txt,ref],i})=>`<section class="gloss" id="term${i}"><h3>${en} <span class="sub">· ${cn}</span></h3><p class="muted">${txt}</p><a class="smalllink" href="#${ref}">${names[ref]} ${ic('ArrowRight')}</a></section>`).join('')||'<div class="empty">没有匹配的术语，试试其他关键词。</div>'
 },topOfList)
 function filter(page=0){
  const q=$('#termq').value
  view.set(defs.map((def,i)=>({def,i})).filter(({def})=>matchesText(q,...def.slice(0,3))),page)
 }
 $('#termq').oninput=()=>filter()
 filter(/^\d+$/.test(anchor)?Math.floor(Number(anchor)/limits.terms):0)
 if(anchor!==undefined){const el=document.getElementById('term'+anchor);if(el){el.classList.add('flash');el.scrollIntoView({block:'center'})}}
}
function simulator(){
 let phase=0,n=3,playing=false
 main.innerHTML=`<div class="page">${crumb()}${heading('一次投机解码，如何推进多个词元？','贪心解码示例 · 每个星期名称简化为一个词元。可改变草稿首次出错的位置。')}
 <div class="panel demo-panel"><div class="between wrap"><div><div class="sub">输入上下文</div><h3>从周一开始，依次列出一周的七天。</h3></div><label class="small">首次错误位置　<select id="mistake">${[0,1,2,3,4,5].map(i=>`<option value="${i}" ${i===3?'selected':''}>${i===5?'全部正确':'第 '+(i+1)+' 个词元'}</option>`).join('')}</select></label></div>
 <div class="line"></div><div id="tokens"></div><div class="demo-text hint" id="state" aria-live="polite"></div>
 <div class="between wrap"><div class="row wrap"><button class="btn primary" id="run"></button><button class="btn" id="step">${ic('StepForward')}下一步</button><button class="icbtn" id="restart" aria-label="重置演示">${ic('RotateCcw')}</button></div><span id="stage" class="sub"></span></div></div>
 <div class="panel" style="margin-top:18px"><h2>为什么后面的词元也要舍弃？</h2><p class="caption">每个候选都依赖前面的上下文。一旦主模型修正了某个位置，后续候选就基于旧的前缀。即使个别位置恰好相同，也不能跨过错误继续接受。</p><a class="smalllink" href="#arch">阅读 DSpark 架构 ${ic('ArrowRight')}</a></div></div>`
 const words=['周一','周二','周三','周四','周五','周六']
 const cell=(word='·',cls='void',sub='')=>`<div class="tok ${cls}"><b>${word}</b>${sub?'<small>'+sub+'</small>':''}</div>`
 function draw(){
 const row=(label,f)=>'<div class="tokenline"><span class="muted">'+label+'</span>'+words.map(f).join('')+'</div>'
 $('#tokens').innerHTML=row('草稿提议',(w,i)=>phase>=1&&i<5?cell(i===n?'周日':w,phase<2?'take':i<n?'hit':i===n?'miss':'discard',phase<2?'候选':i<n?'✓ 接受':i===n?'× 拒绝':'舍弃'):cell())+
 row('主模型验证',(w,i)=>phase>=2&&i<=n?cell(w,i===n?'take':'hit',i===n?n===5?'额外生成':'修正':'一致'):cell())+
 row('本轮输出',(w,i)=>phase===3&&i<=n?cell(w,i===n?'take':'hit',i===n?'主模型':'草稿'):cell())
 let desc=['主模型已处理输入，准备生成下一个词元。点击「播放演示」观察完整流程。','草稿模型一次提出 5 个候选。主模型将在一次前向计算中并行检查它们。',n===5?'5 个候选全部通过。主模型还能利用最后一个位置的分布额外生成一个词元。':`第 ${n+1} 个候选「周日」与主模型预测的「${words[n]}」不一致。主模型保留前 ${n} 个词元，并修正首次错误。`,`接受 ${n} 个草稿词元，加上主模型给出的 1 个，本轮共推进 ${n+1} 个词元。草稿接受率为 ${n*20}%。实际加速还取决于本轮耗时。`]
 $('#state').innerHTML='<b>'+['准备','生成草稿','并行验证','确定输出'][phase]+'</b><br>'+desc[phase]
 $('#run').innerHTML=ic(playing?'Pause':phase===3?'RotateCcw':'Play')+(playing?'暂停':phase===3?'重新播放':phase?'继续播放':'播放演示')
 $('#stage').textContent='步骤 '+phase+' / 3'
 $('#step').disabled=phase===3;$('#step').style.opacity=phase===3?.45:1
 }
 function stop(){clearInterval(timer);playing=false}
 function advance(){phase=Math.min(phase+1,3);if(phase===3)stop();draw()}
 $('#run').onclick=()=>{if(playing){stop();draw();return}if(phase===3)phase=0;playing=true;timer=setInterval(advance,1950);advance()}
 $('#step').onclick=()=>{stop();advance()}
 $('#restart').onclick=()=>{stop();phase=0;draw()}
 $('#mistake').onchange=e=>{stop();n=Number(e.target.value);phase=3;draw()};draw()
}
function lab(){
 main.innerHTML=`<div class="page">${crumb()}${heading('实验分析','Qwen3-8B × DSpark · 案例数据来自训练日志与部署压测，两个指标采用不同统计口径。')}<div class="panel"><div class="between wrap"><h2>实验数据</h2><div class="seg"><button class="on" id="big">1/3 抽样训练</button><button id="tiny">20 条样本压测</button></div></div><div id="labview"></div></div><div class="panel" style="margin-top:20px"><h2>如何验证实际加速？</h2><p class="caption">在相同硬件、题集、并发量和输出设置下，分别运行主模型基线和开启 DSpark 的推理服务，比较输出吞吐量与延迟。训练接受率只能用于观察学习趋势。</p><a class="smalllink" href="#doc1/7">阅读部署评测方案 ${ic('ArrowRight')}</a></div></div>`
 const stat=(t,v,h)=>`<div><div class="sub">${t}</div><div class="stat">${v}</div><div class="subtle">${h}</div></div>`
 function choose(big){
 $('#big').classList.toggle('on',big);$('#tiny').classList.toggle('on',!big)
 if(!big){$('#labview').innerHTML=`<div class="statgrid">${stat('实际接受率','0%','0 / 40,800 个候选')}${stat('平均推进长度','1.00','词元 / 轮')}${stat('输出吞吐量','289.18','词元 / 秒')}</div><div class="hint">只用 18 条记录训练，完成 4 次参数更新。服务提出了 5,100 轮草稿，首位均未通过，主模型每轮自行生成一个词元。</div><p class="caption">20 个请求全部成功，并发上限 4，共输出 5,120 个词元。平均首词元延迟 544.35 毫秒，平均每输出一个后续词元耗时 11.74 毫秒。缺少相同条件下的常规解码基线，无法由吞吐量单独推算加速比。</p><a class="smalllink" href="#doc1/2">阅读小样本结果分析 ${ic('ArrowRight')}</a>`;return}
 $('#labview').innerHTML=`<div id="measures" class="statgrid" aria-live="polite"></div><div class="between wrap"><strong>训练接受率估算</strong><label class="sub">训练步区间　<select id="windows">${log.map((v,i)=>'<option value="'+i+'">'+v[0]+'</option>').join('')}</select></label></div><div class="chart-area"></div><div class="sub" style="text-align:center">训练步数（万步） · 7 个区间的日志均值</div><div class="line"></div><div class="between wrap"><span class="sub">473,409 条原始对话 · 本次记录截至训练进度 92.76%</span><a class="smalllink" href="#doc1/3">查看训练复盘 ${ic('ArrowRight')}</a></div>`
 function render(i){let [,x,rate,len,loss]=log[i]
 $('#measures').innerHTML=stat('估算接受率',rate+'%','训练集分布重合度')+stat('预期推进长度',len.toFixed(3),'词元 / 次验证')+stat('平均损失',loss.toFixed(3),'区间日志均值')
 $('#windows').value=i;$('.chart-area').innerHTML=plot(false,i);$$('.data-dot').forEach(b=>b.onclick=()=>render(Number(b.dataset.i)))}
 $('#windows').onchange=e=>render(Number(e.target.value));render(6)
 }
 $('#big').onclick=()=>choose(true);$('#tiny').onclick=()=>choose(false);choose(true)
}
const index=nav.filter(v=>!v[0].startsWith('doc')).map(([key,i,t])=>[key,i,t,(lessons[key]||[]).flat().join(' ')])
frontier.items.forEach(f=>index.push(['frontier/'+f.id,'Activity',f.title,[f.source,f.kind,f.short,f.topic,f.paper?.title,f.paper?.authors,f.translation?.search,f.paper?.rows.map(r=>[r.zh,r.en].join(' ')).join(' '),f.quote,f.summary,f.body,f.idea,f.limit,f.tip,...f.refs.map(([label])=>label)].join(' ')]))
index.push(['frontier/papers','BookOpen','双语论文库','双语阅读 全部论文 中文 English'])
defs.forEach(([en,cn,txt],i)=>index.push(['terms/'+i,'BookOpenText',en+' · '+cn,txt]))
docs.forEach((d,i)=>{const template=document.createElement('template');template.innerHTML=d.html;const el=template.content;let a=['doc'+i,'FileText',d.name,''];let h=0
 for(const child of el.children){if(child.tagName==='H2'){index.push(a);a=['doc'+i+'/'+h++,'FileText',child.textContent+' · '+d.name,'']}a[3]+=child.textContent+' '}index.push(a)})
function openFinder(){
 if(finder.open)return
 finder.innerHTML=`<div class="row query">${ic('Search')}<input id="q" placeholder="搜索知识库、文档正文和术语" autocomplete="off" aria-label="搜索知识库"><button class="icbtn" id="close" aria-label="关闭">${ic('X')}</button></div><div class="results"></div>${pager('搜索结果')}`
 let at=0,q='',total=0
 const view=paginate($('#finder .pager'),limits.results,result=>{
 at=0
 $('.results').scrollTop=0
 $('.results').innerHTML='<div class="sub">'+(q?'搜索结果 · '+total:'推荐阅读')+'</div>'+result.map(([r,i,t,body],j)=>{let p=Math.max(0,body.toLowerCase().indexOf(q)-23);return `<a class="rec ${j===0?'focus':''}" href="#${r}">${ic(i)}<div><b>${esc(t)}</b><small>${esc(body.slice(p,p+110)||'打开页面')}</small></div>${ic('ArrowUpRight','end')}</a>`}).join('')+(!result.length?'<div class="empty">未找到匹配内容，试试“接受率”或“训练”。</div>':'')
 $$('.rec').forEach(a=>a.onclick=()=>finder.close())
 })
 function find(){
 q=$('#q').value.trim().toLowerCase()
 let result=q?index.filter(r=>(r[2]+' '+r[3]).toLowerCase().includes(q)).sort((a,b)=>Number(b[2].toLowerCase().includes(q))-Number(a[2].toLowerCase().includes(q))):['intro','demo','arch','lab','doc0','doc1'].map(k=>index.find(t=>t[0]===k))
 total=result.length
 view.set(result)
 }
 $('#close').onclick=()=>finder.close();finder.onclick=e=>{if(e.target===finder)finder.close()}
 $('#q').oninput=find;$('#q').onkeydown=e=>{if(e.isComposing)return;let links=$$('.rec');if(!links.length)return;if(e.key==='Enter'){links[at].click()}if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();links[at].classList.remove('focus');at=(at+(e.key==='ArrowDown'?1:-1)+links.length)%links.length;links[at].classList.add('focus');links[at].scrollIntoView({block:'nearest'})}}
 find();finder.showModal();$('#q').focus()
}
function render(){
 openFilter?.hide()
 const previous=route
 clearTimeout(notice);$("#toast").style.display="none";clearInterval(timer);cleanup?.();cleanup=null;closeMenu();if(finder.open)finder.close()
 let [r,anchor,section]=location.hash.slice(1).split('/')
 route=Object.hasOwn(names,r)||(/^doc\d+$/.test(r)&&docs[Number(r.slice(3))])?r:'home'
 shell()
 if(previous&&route!==previous&&!quietUI.matches){
   main.animate([{opacity:.62,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
     {duration:210,easing:'cubic-bezier(.2,.8,.24,1)'})
 }
 window.scrollTo(0,0);document.title=(route==='home'?'投机解码知识库':names[route]||docs[+route.slice(3)]?.name)+' · DraftLab'
 if(route==='frontier')return newsPage(anchor,section)
 if(route==='lab')return lab()
 if(route==='demo')return simulator()
 if(route==='terms')return terms(anchor)
 const topic=sections.find(s=>s.id===route)
 let html=topic?collection(topic):route==='home'?home():route==='library'?collection():route==='about'?aboutPage():lessons[route]?lesson(route):paper(docs[+route.slice(3)].name,docs[+route.slice(3)].html)
 main.innerHTML='<div class="page">'+html+'</div>'
 if(route==='library')wireDirectory(anchor)
 if(route==='library'&&sections.some(s=>s.id===anchor)&&document.getElementById('directory-'+anchor)){
   const group=document.getElementById('directory-'+anchor)
   group.classList.add('selectedGroup')
   group.scrollIntoView({block:'nearest'})
   group.querySelector('h2 a').focus({preventScroll:true})
 }
 if(topic)wireTopic(topic)
 if(route==='home')wireHome(anchor)
 if($('.paper'))wirePaper(anchor)
}
window.addEventListener('hashchange',()=>{
 const reader=$('.bilingual .reading')
 if(reader?.showDLite&&/^#frontier\/dlite(?:\/[^/]*)?$/.test(location.hash)){
  reader.showDLite(location.hash.split('/')[2])
  return
 }
 render()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu(true);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();closeMenu();openFinder()}})
$('#railShade').onclick=()=>closeMenu(true)
smallScreen.addEventListener('change',()=>{closeMenu();revealRailLink()})
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(!a)return
 closeMenu()
 if(!e.defaultPrevented&&a.closest('#anchors')&&a.hash===location.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   e.preventDefault()
   document.getElementById('sect'+a.hash.split('/').pop())?.scrollIntoView()
 }
 if((a.closest('.crumb')||a.closest('#header,#rail')&&route!=='home')&&a.hash===location.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   e.preventDefault()
   window.scrollTo(0,0)
 }
})
if('scrollRestoration'in history)history.scrollRestoration='manual'
mountFooter()
render()
