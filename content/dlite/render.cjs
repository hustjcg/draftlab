// Build the Chinese edition from the licensed v1 figures, MathML and tabular data.
const fs=require('node:fs')
const path=require('node:path')
const {marked}=require('../../vendor/marked.cjs')
const {images,eqs,tables,bib}=require('./paper.json')
const text=fs.readFileSync(path.join(__dirname,'zh.md'),'utf8').trim().replace(/\r\n/g,'\n')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function figure(n,caption,description){
 const file=images[n-1]
 if(!/^[a-z0-9]+\.(png|svg)$/.test(file))throw Error('Invalid DLite image')
 const bytes=fs.readFileSync(path.join(__dirname,'../../assets/papers/dlite',file))
 const svg=file.endsWith('svg')
 if(svg&&/<script|<foreignObject|onload=|href="(?!#)/i.test(bytes.toString()))throw Error('Unsafe DLite SVG')
 const src='data:image/'+(svg?'svg+xml':'png')+';base64,'+bytes.toString('base64')
 const label='图 '+n+'　'+escape(caption)
 return '<figure class="dlFig"><button class="dlZoom" type="button" aria-label="放大'+label+'"><img src="'+src+'" alt="'+label+'"><span>放大原图</span></button><figcaption><strong>'+label+'</strong>'+escape(description)+'</figcaption></figure>'
}
function table(n,caption){
 const rows=tables[n-1],head=[2,3,2,2,1][n-1]
 if(rows.length!==[13,11,10,22,13][n-1])throw Error('Incomplete DLite table '+n)
 const parts=rows.map((row,i)=>{
   const bold=n===5&&[3,7,9].includes(i)
   const header=i<head||row.length===1
   const tag=header?'th':'td'
   return '<tr'+(bold?' class="dlChosen"':row.some(c=>c[0]==='DLite')?' class="dlRow"':'')+'>'+row.map(([s,cols,span])=>{
     if(!Number.isInteger(cols)||!Number.isInteger(span))throw Error('Invalid cell')
     return '<'+tag+' colspan="'+cols+'" rowspan="'+span+'">'+escape(s)+'</'+tag+'>'
   }).join('')+'</tr>'
 })
 const label='表 '+n+'　'+escape(caption)
 return '<figure class="dlTable"><figcaption>'+label+'</figcaption><div class="tablebox" tabindex="0" role="region" aria-label="'+label+'"><table><thead>'+parts.slice(0,head).join('')+'</thead><tbody>'+parts.slice(head).join('')+'</tbody></table></div></figure>'
}
function equation(n){
 const math=eqs[n-1]
 if(!math.startsWith('<math ')||/<(?!\/?(?:math|semantics|m[a-z]+)\b)|\bon[a-z]+=|href=/i.test(math))throw Error('Invalid MathML '+n)
 return '<div class="dlEq"><div tabindex="0">'+math+'</div>'+(n<8?'<span>('+n+')</span>':'')+'</div>'
}
function references(){
 if(bib.length!==31)throw Error('Incomplete DLite references')
 return '<ol class="dlBib">'+bib.map(({title,href,original})=>{
   if(new URL(href).protocol!=='https:')throw Error('Invalid reference')
   return '<li><a href="'+escape(href)+'">'+escape(title)+'</a><div lang="en">'+escape(original)+'</div></li>'
 }).join('')+'</ol>'
}
const seen=[]
let html=text.split(/\n\n+/).map(block=>{
 if(!block.startsWith('@@')){
  if(/<(?!\/?su[bp]>)|!\[|\]\((?!https:\/\/)/i.test(block))throw Error('Unexpected markup in DLite translation')
  return marked.parse(block,{gfm:true})
 }
 const [line,description]=block.split('\n')
 const [,kind,index,caption]=line.match(/^@@(fig|tab|eq|bib)(\d*)\s*(.*)$/)
 seen.push(kind+index)
 if(kind==='fig')return figure(+index,caption,description)
 if(kind==='tab')return table(+index,caption)
 if(kind==='eq')return equation(+index)
 return references()
}).join('\n').replaceAll('<a href="https:', '<a target="_blank" rel="noopener noreferrer" href="https:')
if(new Set(seen).size!==19||seen.length!==19||html.includes('@@'))throw Error('Check DLite inserts')
module.exports={html,search:text.replace(/<[^>]+>|@@\w+/g,' ')}
