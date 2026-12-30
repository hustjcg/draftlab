// Offline build. Only tracked site sources and the Markdown manifest enter the page.
const fs = require('node:fs')
const path = require('node:path')
const {marked} = require('./vendor/marked.cjs')
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n/g,'\n')
const manifest = JSON.parse(read('content/manifest.json'))
const trend = JSON.parse(read('content/trend.json'))
const docs = manifest.map(({slug,summary})=>{
  if(!/^[a-z0-9-]+$/.test(slug)) throw Error('Invalid slug')
  const file=read('content/'+slug+'.md').trim()
  const title=file.match(/^# (.+)\n/)[1]
  const content=file.slice(title.length+2)
  if(/<\s*\/?\s*[a-z]|!\[|\]\((?!https:\/\/)/i.test(content)) throw Error('Only text and HTTPS links are accepted in '+slug)
  const html=marked.parse(content,{gfm:true})
    .replaceAll('<table>','<div class="tablebox"><table>').replaceAll('</table>','</table></div>')
    .replaceAll('<a href="https:', '<a target="_blank" rel="noopener noreferrer" href="https:')
  if(/<(img|iframe|script|object)|href="(?!https:\/\/)/i.test(html)) throw Error('Check HTML in '+slug)
  return {slug,summary,name:title,html}
})
const json = value=>JSON.stringify(value).replaceAll('<','\\u003c')
const navigation=JSON.parse(read('content/navigation.json'))
const icons=JSON.parse(read('src/icons.json'))
const pages=new Set(['intro','arch','hidden','demo','data','train','deploy','bench','lab','terms',...docs.map((_,i)=>'doc'+i)])
const used=new Set(['home','library','about'])
for(const s of navigation.sections){
  if(!/^[a-z]+$/.test(s.id)||pages.has(s.id)||used.has(s.id)||!icons[s.icon]||!s.pages.length) throw Error('Invalid section '+s.id)
  used.add(s.id)
  for(const [key,title,icon] of s.pages){
    if(!pages.has(key)||used.has(key)||!title||!icons[icon]) throw Error('Invalid or duplicate page '+key)
    used.add(key)
  }
}
for(const key of pages) if(!used.has(key)) throw Error('Missing navigation entry '+key)
const frontier=JSON.parse(read('content/frontier.json'))
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&new Date(d).toISOString().slice(0,10)===d
const ids=new Set()
if(!validDate(frontier.reviewed)||!frontier.items.length)throw Error('Check frontier date and items')
for(const item of frontier.items){
  if(item.id==='papers'||!/^[a-z0-9-]+$/.test(item.id)||ids.has(item.id)||!pages.has(item.related))throw Error('Check frontier id or related page '+item.id)
  ids.add(item.id)
  if(!validDate(item.date)||item.date>frontier.reviewed||!['版本更新','论文解读','双语阅读'].includes(item.kind))throw Error('Check frontier metadata '+item.id)
  const keys=['source','title','short','summary']
  if(item.kind==='双语阅读'){
    const base='content/papers/'+item.id
    const p=item.paper=JSON.parse(read(base+'.json'))
    if(!p.title||!p.authors||!item.source.endsWith(p.version)||!p.rows.length)throw Error('Check paper metadata '+item.id)
    if(item.id==='dlite')item.translation=require('./content/dlite/render.cjs')
    else if(p.license)p.art=JSON.parse(read(base+'.figures.json'))
    if(p.license!==(item.id==='freelong'?'by-nc-sa':item.id==='dmtp'?null:'by'))throw Error('Check license '+item.id)
    if(p.math.some(m=>!m.startsWith('<math')||/<(?!\/?m[a-z]+\b|\/?semantics\b)|\son\w+=|href=/i.test(m)))throw Error('Check MathML '+item.id)
    for(const row of p.rows){
      if(row.i!=null&&(!row.en||(!item.translation&&!row.zh)))throw Error(item.id+' missing text '+row.i)
      if(row.type==='img'&&!item.translation&&!p.art[row.file])throw Error('Missing figure '+row.file)
    }
  }else keys.push('quote','question','body','idea','limit','tip')
  if(keys.some(key=>!item[key]?.trim()))throw Error('Incomplete entry '+item.id)
  if(!item.refs.length||item.refs.some(([label,url])=>!label||new URL(url).protocol!=='https:'))throw Error('Missing source '+item.id)
}
const destinations=new Set([...used,'frontier',...[...ids].map(id=>'frontier/'+id),'about/0','about/1','about/2','about/3'])
for(const column of navigation.footer){
  for(const [title,links] of column){
    if(!title||!links.length)throw Error('Missing footer group')
    for(const [url,label] of links){
      if(!label||!(destinations.has(url)||(/^https:\/\//.test(url)&&new URL(url).hostname)))throw Error('Invalid footer link '+url)
    }
  }
}
frontier.items.sort((a,b)=>b.date.localeCompare(a.date))
const gallery=JSON.parse(read('content/gallery.json'))
if(gallery.length<2)throw Error('Missing gallery entries')
for(const a of gallery){
  if(!ids.has(a.id)||!/^[a-z0-9_]+\.svg$/.test(a.file)||!['by','by-sa'].includes(a.license)||!/^S\d+\.F\d+$/.test(a.fig))throw Error('Check figure '+a.id)
  const svg=fs.readFileSync(path.join(__dirname,'assets/papers',a.file))
  if(!svg.includes('<svg ')||/<script|<foreignObject|onload=|href="(?!#)/i.test(svg.toString()))throw Error('Check SVG '+a.file)
  a.image='data:image/svg+xml;base64,'+svg.toString('base64')
}
const feedSnapshot=JSON.parse(read('content/feed.json'))
if(!validDate(feedSnapshot.checked)||!feedSnapshot.items.length)throw Error('Check feed snapshot')
// Build the three local lessons as scoped components. No frame or resize messages.
const lessons=['methods','flow','source'].map(name=>{
 const html=read('content/dlite/'+name+'.html')
 const markup=html.match(/<style>[\s\S]*?(?=<script>)/)?.[0]
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
 if(!markup||!script||/file:\/\/|\b[A-Z]:[\\/]|localhost|127\.0\.0\.1/i.test(html))throw Error('Invalid guide '+name)
 return `function(root){root.innerHTML=${json(markup)};\n${script}\n}`
})
const js='const dliteLessons=['+lessons.join(',')+'],briefNotes='+json(JSON.parse(read('content/industry.json')))+',gallery='+json(gallery)+',docs='+json(docs)+',icons='+json(icons)+',dataset='+json(trend)+',navigation='+json(navigation)+',frontier='+json(frontier)+',feedSnapshot='+json(feedSnapshot)+';\n'+read('src/catalog.js')+'\n'+read('src/feed.js')+'\n'+read('src/frontier.js')+'\n'+read('src/brief.js')+'\n'+read('src/gallery.js')+'\n'+read('src/footer.js')+'\n'+read('src/home.js')+'\n'+read('src/dlite.js')+'\n'+read('src/reader.js')+'\n'+read('src/app.js')
new Function(js)
const output=`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="description" content="DraftLab 投机解码中文技术指南。从逐步演示、DSpark 架构到训练部署与性能评测。">
<title>DraftLab · 投机解码中文技术指南</title>
<style>${read('src/ui.css')}\n${read('src/public.css')}\n${read('src/frontier.css')}\n${read('src/gallery.css')}\n${read('src/home.css')}\n${read('src/footer.css')}\n${read('src/header.css')}\n${read('src/translation.css')}\n${read('src/reader.css')}\n${read('src/dlite.css')}\n${read('src/turn.css')}\n${read('src/catalog.css')}\n${read('src/spotlight.css')+'\n'+read('src/brief.css')}</style>
</head>
<body>
<header id="header"></header>
<div id="railShade" aria-hidden="true"></div>
<nav id="rail" aria-label="知识栏目"></nav>
<main id="main"></main><footer id="siteFooter"></footer><dialog id="finder"></dialog><div id="toast" role="status"></div>
<noscript>请启用 JavaScript 或直接阅读仓库 content 目录中的 Markdown 文档。</noscript>
<template id="hero-art">${read('src/decoding.svg')}</template>
<script>${js}</script>
<!-- ${read('vendor/lucide-LICENSE').replaceAll('--','—')} -->
</body></html>`
if(process.argv.includes('--check')){
  if(read('docs/index.html')!==output) throw Error('Stale output. Run node build.cjs')
} else {
  fs.mkdirSync(path.join(__dirname,'docs'),{recursive:true})
  fs.writeFileSync(path.join(__dirname,'docs/index.html'),output)
  fs.writeFileSync(path.join(__dirname,'docs/.nojekyll'),'')
}
console.log('DraftLab · '+docs.length+' articles · '+trend.length+' data points')
