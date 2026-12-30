const channels=[
 ['latest','最新动态','Activity'],['research','研究文献','BookOpen'],['framework','框架发布','GitBranch'],
 ['industry','产业动态','Boxes'],['infx','InferenceX','ChartSpline']
]
function channelHeader(key){
 return `<div class="page newsPage">${crumb()}<div class="between wrap newsHead"><h1 class="title">前沿追踪</h1>
 <span>资讯同步 ${esc(currentFeed.checked)} · 精选解读 ${esc(frontier.reviewed)}</span></div>
 <nav class="channelNav" aria-label="前沿追踪栏目">${channels.map(([id,label,icon])=>`<a href="#frontier${id==='latest'?'':'/'+id}" ${key===id?'aria-current="page"':''}>${ic(icon)}${label}</a>`).join('')}</nav>`
}
const hasBrief=f=>['industry','infx'].includes(feedClient.category(f))
function briefId(f){
 if(f.provider==='InferenceX')return f.url.split('#')[1]
 return f.provider.split('/')[0]+'-'+f.url.split('/').pop()
}
function insight(f){
 return Object.hasOwn(briefNotes,briefId(f))?briefNotes[briefId(f)]:null
}
function storyHref(f){
 if(!hasBrief(f))return 'target="_blank" rel="noopener noreferrer" href="'+esc(f.url)+'"'
 return 'href="#frontier/'+feedClient.category(f)+'/'+esc(briefId(f))+'"'
}
function external(label,url){
 return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${ic('ArrowUpRight')}</a>`
}
function briefArticle(f,hubs){
 if(!f)return '<div class="briefText">近期暂无相关动态。</div>'
 const note=insight(f),source='InferenceX'
 const detail=/^https:\/\/inferencex\.semianalysis\.com\/zh\/infx\/inference(?:[/?]|$)/.test(f.detail||'')?f.detail:null
 const methods=(f.methods||[]).join('、')||'投机解码'
 const auto=`InferenceX 发布了与${methods}相关的动态。${f.context||'点击下方动态原文可查看具体条件。'}`
 const [title,text,meaning,stats,run,points]=note||[f.title,auto]
 const more=run?external('测试记录',run):f.detail?.startsWith('https://vllm.ai/blog/')?external('技术文章',f.detail):''
 return `<article class="briefText">
  <div class="briefStamp"><b>${esc(source)}</b> <time>${esc(f.date)}</time>${(f.methods||[]).slice(0,2).map(m=>'<em>'+esc(m)+'</em>').join('')}</div>
  <h2>${esc(title)}</h2>
  <p>${esc(text)}</p>
  ${points?metricPicker(points):stats?`<div class="briefStats">${stats.map(([label,value,unit])=>`<div><span>${esc(label)}</span><b>${esc(value)}</b> <small>${esc(unit)}</small></div>`).join('')}</div>`:''}
  ${meaning?`<div class="briefTake"><b>DraftLab 解读</b><p>${esc(meaning)}</p></div>`:'<small>根据来源信息自动整理</small>'}
  <div class="briefActions">${external('动态原文',f.url)}${detail?external('评测曲线',detail):''}${more}</div>
  <nav class="briefHubs" aria-label="常用来源"><b>${ic('Link')} 常用来源</b>${hubs.map(x=>external(...x)).join('')}</nav>
 </article>`
}
function vendorTimeline(entries,selected){
 const hubs=[['NVIDIA','https://github.com/NVIDIA/TensorRT-LLM/releases'],['AMD ROCm','https://github.com/ROCm/ATOM/releases'],['昇腾','https://github.com/vllm-project/vllm-ascend/releases']]
 main.innerHTML=channelHeader('industry')+`
 <section class="releasesBox">
  <div class="releasesTop"><h2>厂商发布记录 <small>${entries.length} 条</small></h2>
   <div role="group" aria-label="发布类型"><button>全部</button><button>正式版</button><button>预发布</button></div>
  </div>
  <div id="releaseRows"></div>${pager('厂商发布')}
  <nav class="briefHubs" aria-label="厂商发布页"><b>${ic('Link')} 厂商发布页</b>${hubs.map(x=>external(...x)).join('')}</nav>
 </section></div>`
 const buttons=$$('.releasesTop button'), rows=$('#releaseRows')
 const prerelease=f=>f.title.includes(' · 预发布')
 const view=paginate($('.releasesBox .pager'),limits.briefs,items=>{
  rows.innerHTML=items.map((f,i)=>{
   const note=insight(f),[release]=f.title.split(' · ')
   const [title,text,meaning]=note||[release,`${release} 的说明提到 ${f.title.split(' · ').pop()}。部署前请核对模型兼容性和已知限制。`]
   return `<details class="vendorEvent" data-brief="${esc(briefId(f))}" ${i===0?'open':''}>
    <summary><time>${esc(f.date)}</time><span><small>${esc(f.provider.split('/')[0])} · ${esc(release)} <em>${prerelease(f)?'预发布':'正式版'}</em></small>
    <strong>${esc(title)}</strong></span>${ic('ChevronDown')}</summary>
    <div class="vendorCopy"><p>${esc(text)}</p>
    ${meaning?`<div class="briefTake"><b>DraftLab 解读</b><p>${esc(meaning)}</p></div>`:'<small>根据版本信息自动整理</small>'}
    <div class="briefActions">${external('查看版本说明',f.url)}</div></div>
   </details>`
  }).join('')||'<p>近期暂无此类发布。</p>'
 },page=>{keepView({vendorPage:page});topOfList()})
 function filter(i,page=0,target){
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  const results=entries.filter(f=>!i||prerelease(f)===(i===2))
  $('.releasesTop small').textContent=results.length+' 条'
  view.set(results,target?Math.floor(results.indexOf(target)/limits.briefs):page)
  if(target){
   const row=[...rows.children].find(el=>el.dataset.brief===briefId(target))
   if(row){
    for(const el of rows.children)el.open=el===row
    if(row!==rows.firstElementChild)row.scrollIntoView({block:'center',behavior:'instant'})
   }
  }
 }
 buttons.forEach((b,i)=>b.onclick=()=>{keepView({vendorFilter:i,vendorPage:0});filter(i)})
 filter(selected?0:history.state?.vendorFilter||0,history.state?.vendorPage||0,selected)
}
function metricPicker(points){
 return `<div class="benchPicker">
  <div role="group" aria-label="选择并发请求数"><span>并发数</span>${points.map(([count])=>`<button>${count}</button>`).join('')}</div>
  <div aria-live="polite" class="briefStats"></div>
 </div>`
}
function wireMetrics(points){
 const buttons=$$('.benchPicker button')
 const fmt=x=>x.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
 function choose(i){
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  $('.benchPicker .briefStats').innerHTML=['单卡总吞吐量','P90 单用户速度'].map((label,j)=>{
   const x=points[i][j+1],width=100*x/Math.max(...points.map(row=>row[j+1]))
   return `<div><span>${label}</span><b>${fmt(x)}</b> <small>词元/秒</small><i><u style="width:${width}%"></u></i></div>`
  }).join('')
 }
 buttons.forEach((b,i)=>b.onclick=()=>choose(i))
 choose(0)
}
function briefBoard(key,section){
 const all=currentFeed.items.filter(feedClient.allowed)
 const requested=section&&all.find(f=>hasBrief(f)&&briefId(f)===section)
 // Preserve old links from when InferenceX was nested under industry.
 if(requested&&feedClient.category(requested)!==key){
  key=feedClient.category(requested)
  history.replaceState(null,'','#frontier/'+key+'/'+briefId(requested))
 }
 const latest=key==='latest'
 const entries=latest?all:all.filter(f=>feedClient.category(f)===key)
 if(key==='industry'){
  vendorTimeline(entries,requested)
 }else{
  const selected=requested||entries[0]
  const label=latest?'最新收录':'评测动态'
  const hubs=[['中文动态','https://inferencex.semianalysis.com/zh/news'],['性能看板','https://inferencex.semianalysis.com/zh/infx/inference'],['测试代码','https://github.com/SemiAnalysisAI/InferenceX']]
  const points=!latest&&selected&&insight(selected)?.[5]
  const list=`<section class="briefList" aria-label="${label}">
    <div class="between"><h2>${label}</h2><span>${entries.length} 条</span></div>
    <div id="briefRows"></div>${pager(label)}
   </section>`
  main.innerHTML=channelHeader(key)+(latest?'<div class="latestStream">'+list+'</div><div class="briefFocus">'+makeSpotlight()+'</div>'+paperShelf(frontier.items):
   '<div class="briefBoard">'+briefArticle(selected,hubs)+list+'</div>')+'</div>'
  if(latest)wireFocus()
  if(points)wireMetrics(points)
  const n=limits.briefs
  const view=paginate($('.briefList .pager'),n,items=>{
   $('#briefRows').innerHTML=items.map(f=>{
    const src=f.provider==='OpenAlex'?f.source:f.provider==='InferenceX'?'InferenceX':f.provider.split('/')[1]
    const title=insight(f)?.[0]||f.title
    return `<a ${storyHref(f)} ${!latest&&selected===f?'aria-current="true"':''} title="${esc(title)}"><span>${esc(src)}<time>${esc(f.date)}</time></span><strong>${esc(title)}</strong>${ic(hasBrief(f)?'ChevronRight':'ArrowUpRight')}</a>`
   }).join('')||'<p>近期暂无相关动态。</p>'
  },page=>keepView({briefPage:page}))
  view.set(entries,history.state?.briefPage??Math.max(0,Math.floor(entries.indexOf(selected)/n)))
 }
 if(section&&!requested){
  $('.channelNav').insertAdjacentHTML('afterend','<p>该条目已不在近期列表中，以下展示最新动态。</p>')
 }
}
