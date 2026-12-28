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
if(!navigation.latest.length||navigation.latest.some(s=>!pages.has(s.page)||!['chip','tokens','trend'].includes(s.art))) throw Error('Check featured items')
const js='const docs='+json(docs)+',icons='+json(icons)+',dataset='+json(trend)+',navigation='+json(navigation)+';\n'+read('src/app.js')
new Function(js)
const output=`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="description" content="DraftLab 投机解码中文技术指南。从逐步演示、DSpark 架构到训练部署与性能评测。">
<title>DraftLab · 投机解码中文技术指南</title>
<style>${read('src/ui.css')}\n${read('src/public.css')}</style>
</head>
<body>
<header id="header"></header><aside id="side"></aside><div id="veil"></div>
<main id="main"></main><dialog id="finder"></dialog><div id="toast" role="status"></div>
<noscript>请启用 JavaScript 或直接阅读仓库 content 目录中的 Markdown 文档。</noscript>
<template id="hero-art">${read('src/chip.svg')}</template>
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

