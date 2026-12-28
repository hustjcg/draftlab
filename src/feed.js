// Shared by the static site and the optional snapshot builder.
const feedClient=(()=>{
 const repos=['vllm-project/vllm','vllm-project/vllm-ascend','sgl-project/sglang','vllm-project/speculators']
 const day=d=>new Date(d).toISOString().slice(0,10)
 const start=()=>day(Date.now()-90*86400000)
 const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=start()&&d<=day(Date.now())
 const topic=/speculativ|draft[-_ ]?(?:model|decod)|\b(?:dspark|dflash2?|eagle-?3)\b/i
 const words=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,220)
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
  const data=await get('https://api.github.com/repos/'+repo+'/releases?per_page=3')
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
 async function refresh(previous=[]){
  const providers=['OpenAlex',...repos]
  const settled=await Promise.allSettled([research(),...repos.map(release)])
  const failed=[]
  const groups=settled.map((r,i)=>{
   if(r.status==='fulfilled'&&r.value.length)return r.value
   failed.push(providers[i])
   return previous.filter(item=>item.provider===providers[i])
  })
  return {items:merge(groups),failed,checked:day(Date.now())}
 }
 return {refresh,total:repos.length+1}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=feedClient
