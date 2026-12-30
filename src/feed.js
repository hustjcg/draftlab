// Shared by the static site and the optional snapshot builder.
const feedClient=(()=>{
 const repos=['vllm-project/vllm','vllm-project/vllm-ascend','sgl-project/sglang','vllm-project/speculators','NVIDIA/TensorRT-LLM','ROCm/ATOM']
 const day=d=>new Date(d).toISOString().slice(0,10)
 const start=()=>day(Date.now()-90*86400000)
 const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=start()&&d<=day(Date.now())
 const topic=/speculativ|draft[-_ ]?(?:model|decod)|\b(?:dspark|dlite|dflash2?|eagle-?3|mtp|multi[- ]token prediction)\b/i
 const words=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,220)
 // Derive compact reading cues from titles only, including newly fetched papers.
 const concepts=[
  [/\b(?:speed|throughput|latency|benchmark)\b/i,'性能评测'],
  [/pareto optimality/i,'帕累托最优'],[/shared[- ]randomness/i,'共享随机性'],
  [/multi[- ]draft\b/i,'多草稿'],[/zero communication/i,'零通信'],
  [/\bonline speculative decoding\b/i,'在线解码'],[/without replacement/i,'无放回采样'],
  [/quantiz/i,'量化'],[/error compensation/i,'误差补偿'],[/dynamic precision/i,'动态精度'],
  [/disaggregated.*training/i,'分离式训练'],[/draft[- ]tree|tree[- ]based|draft trees/i,'草稿树'],
  [/hardware[- ]tile/i,'硬件对齐'],[/reproducib/i,'可复现性'],[/audit/i,'一致性审计'],
  [/pairwise/i,'成对评分'],[/block[- ]parallel/i,'块并行'],
  [/across models/i,'跨模型复用'],[/tokenizers/i,'分词器'],[/reusable/i,'草稿复用'],
  [/relaxed acceptance/i,'宽松接受条件'],[/text-to-speech/i,'语音合成'],[/distillation/i,'蒸馏'],
  [/chain.of.thought/i,'思维链'],[/reasoning/i,'推理加速'],
  [/offloading/i,'计算卸载'],[/device.edge/i,'端边协同'],[/energy.efficient/i,'能效优化'],
  [/unsure|uncertainty/i,'模型不确定性'],[/just-in-time/i,'即时解码'],
  [/path allocation/i,'路径分配'],[/manifold/i,'流形解码'],[/chemical structure/i,'化学结构识别'],
  [/pipelin/i,'流水线'],[/looped/i,'循环模型'],[/off-path/i,'路径外信息'],
  [/independence threshold/i,'独立性阈值'],[/mobile/i,'移动端'],[/diffusion/i,'扩散模型'],
  [/mixture.of.experts/i,'混合专家'],[/expert.activation/i,'专家激活'],[/routing/i,'路由策略'],[/long.video/i,'长视频'],
  [/context retrieval/i,'上下文检索'],[/megakernel/i,'MegaKernel'],
  [/draft and target models/i,'模型融合'],[/long[- ]context/i,'长上下文'],[/kv[- ]?cache/i,'KV 缓存'],[/self[- ]speculative/i,'自投机'],
  [/in parallel|parallel speculative|parallel draft/i,'并行起草'],
  [/lossless|token-identical/i,'无损解码'],[/acceptance rate/i,'接受率'],[/training.free/i,'免训练'],
  [/multi.token prediction/i,'多词元预测'],[/accelerat/i,'推理加速']
 ]
 function keywords(title){
  const names=title.match(/\b(?:Qwen\d+(?:\.\d+)?|RTX\s?\d{4}|Apple silicon|Ascend|Gumbel|MoE|DFlash2?|EAGLE-?3|DSpark|MTP|DeepSeek[-\w.]*|Llama[-\d.]*|vLLM|SGLang|llama\.cpp)\b/gi)||[]
  const method=title.match(/^([a-zA-Z][a-zA-Z0-9.-]{1,17}):\s/)?.[1]
  const tags=[]
  function add(label){
   if(!label||tags.some(t=>t.toLowerCase()===label.toLowerCase()))return
   if(tags.length&&tags.join('').length+label.length>23)return
   if(tags.length<3)tags.push(label)
  }
  add(method)
  const features=concepts.filter(([test])=>test.test(title)).map(([,label])=>label)
  add(names.shift())
  if(names.length&&features.length<=1)add(names.shift())
  features.forEach(add)
  names.forEach(add)
  if(!tags.length){
   const terms=title.match(/\b[A-Z]{2,}[A-Za-z0-9-]*\b|\b[A-Z][a-z]+[A-Z][A-Za-z0-9-]*\b/g)||[]
   terms.filter(t=>t!=='LLM'&&t!=='LLMs').forEach(add)
  }
  if(!tags.length)add('投机解码')
  return tags
 }
 async function get(url){
  const ctl=new AbortController(), timeout=setTimeout(()=>ctl.abort(),12000)
  try{
   const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal,cache:'no-store'})
   if(!r.ok)throw Error(String(r.status))
   return await r.json()
  }finally{clearTimeout(timeout)}
 }
 async function research(){
  const data=await get('https://api.openalex.org/works?filter=title.search:speculative%20decoding,from_publication_date:'+start()+',to_publication_date:'+day(Date.now())+'&sort=publication_date:desc&per_page=30&select=title,publication_date,doi')
  if(!Array.isArray(data.results))throw Error('OpenAlex')
  return data.results.flatMap(row=>{
   const date=row.publication_date,title=words(row.title)
   const doi=/^https:\/\/doi\.org\/(10\.\d{4,9}\/[a-z0-9._;()/:-]+)$/i.exec(row.doi||'')?.[1]
   if(!valid(date)||!doi||!topic.test(title))return []
   const preprint=/^10\.48550\/arxiv\.(\d{4}\.\d{4,5})$/i.exec(doi)?.[1]
   const source=preprint?'arXiv':doi.includes('/zenodo.')?'Zenodo':'DOI'
   return [{date,title,source,url:preprint?'https://arxiv.org/abs/'+preprint:'https://doi.org/'+doi,provider:'OpenAlex'}]
  })
 }
 async function release(repo){
  const data=await get('https://api.github.com/repos/'+repo+'/releases?per_page=10')
  if(!Array.isArray(data))throw Error(repo)
  return data.flatMap(row=>{
   const tag=words(row.tag_name),date=row.published_at?.slice(0,10),body=String(row.body||'')
   if(!valid(date)||row.draft||!topic.test(body)||!/^[-a-zA-Z0-9_.+]+$/.test(tag))return []
   const source=repo.split('/')[1]
   const keywords=['DSpark','DFlash','EAGLE','MTP','LiLiCorr'].filter(t=>body.toLowerCase().includes(t.toLowerCase()))
   const title=source+' '+tag+(row.prerelease?' · 预发布':'')+' · '+(keywords.join(' / ')||'投机解码更新')
   return [{date,title,source,url:'https://github.com/'+repo+'/releases/tag/'+encodeURIComponent(tag),provider:repo}]
  })
 }
 function merge(groups){
  const seen=new Set()
  return groups.flat().sort((a,b)=>b.date.localeCompare(a.date)).filter(row=>{
   if(seen.has(row.url))return false
   seen.add(row.url)
   return true
  })
 }


 const isServer=typeof window==='undefined'
 const allowed=f=>typeof f?.url==='string'&&(
  f.provider==='InferenceX'?/^https:\/\/inferencex\.semianalysis\.com\/zh\/news#[a-z0-9_-]+$/i.test(f.url):
  f.provider==='OpenAlex'?/^https:\/\/(?:doi\.org\/10\.|arxiv\.org\/abs\/)/.test(f.url):
  repos.includes(f.provider)&&f.url.startsWith('https://github.com/'+f.provider+'/releases/tag/'))
 const category=f=>f.provider==='OpenAlex'?'papers':f.provider==='InferenceX'?'infx':/^(NVIDIA|ROCm)\//.test(f.provider)?'industry':'github'
 async function news(){
  const data=await get('https://inferencex.semianalysis.com/api/v1/news?locale=zh')
  if(!Array.isArray(data.entries)||!data.entries.length)throw Error('No InferenceX news')
  return data.entries.flatMap(r=>{
   const title=words(r.title),text=title+' '+words(r.summary)
   if(!title||!valid(r.date)||(!topic.test(text)&&!/投机解码|投机推理|草稿模型|多词元预测/.test(text)))return []
   const methods=['MTP','DSpark','DFlash','EAGLE','DLite'].filter(k=>new RegExp('\\b'+k+'(?:-?\\d)?\\b','i').test(text))
   const f={title,date:r.date,source:'InferenceX',provider:'InferenceX',url:r.anchor,methods}
   if(/^https:\/\/inferencex\.semianalysis\.com\/zh\/infx\/inference(?:[/?]|$)/.test(r.url)||/^https:\/\/vllm\.ai\/blog\/[a-z0-9-]+$/i.test(r.url))f.detail=r.url
   const chips=[...new Set(text.match(/\b(?:[BH][12]00|B300|GB[23]00|MI\d{3}X)\b/ig)||[])]
   const tags=[...chips,...['AgentX','FP4','FP8','vLLM','SGLang','TokenSpeed'].filter(k=>text.toLowerCase().includes(k.toLowerCase()))]
   if(tags.length)f.context='涉及的测试条件包括 '+tags.slice(0,6).join('、')+'。'
   return allowed(f)?[f]:[]
  })
 }
 const providers=['OpenAlex',...repos,...(isServer?['InferenceX']:[])]
 async function refresh(previous=[]){
  const settled=await Promise.allSettled([research(),...repos.map(release),...(isServer?[news()]:[])])
  const failed=[]
  const groups=settled.map((r,i)=>{
   if(r.status==='rejected')failed.push(providers[i])
   return r.status==='fulfilled'?r.value:[]
  })
  // Keep recent titles even when a release drops out of the upstream window.
  const current=merge([...groups,previous.filter(f=>valid(f.date)&&allowed(f))])
  const counts=new Map()
  const items=current.filter(f=>{
   const n=(counts.get(f.provider)||0)+1
   counts.set(f.provider,n)
   return n<=(f.provider==='OpenAlex'?40:20)
  })
  return {items,failed,checked:day(Date.now()+8*3600000)}
 }
 return {refresh,keywords,total:providers.length,category,allowed}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=feedClient
