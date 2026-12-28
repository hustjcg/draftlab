// Optional manual refresh. Building and reading the static site stay offline.
const fs=require('node:fs')
const path=require('node:path')
const feed=require('./src/feed.js')
const file=path.join(__dirname,'content/feed.json')
async function main(){
 const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')).items:[]
 const result=await feed.refresh(old)
 if(result.failed.length)throw Error('Snapshot unchanged. Unavailable: '+result.failed.join(', '))
 fs.writeFileSync(file,JSON.stringify(result,null,2)+'\n')
 console.log(result.checked,result.items.length,'source links')
}
main().catch(err=>{console.error(err.message);process.exitCode=1})
