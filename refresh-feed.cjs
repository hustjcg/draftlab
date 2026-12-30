// Refresh during the daily build or by hand. Building and reading the static site stay offline.
const fs=require('node:fs')
const path=require('node:path')
const feed=require('./src/feed.js')
const file=path.join(__dirname,'content/feed.json')
async function main(){
 const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')).items:[]
 const cache=path.join(__dirname,'.feed-cache/feed.json')
 const recent=process.argv.includes('--cached')&&fs.existsSync(cache)?JSON.parse(fs.readFileSync(cache,'utf8')).items:[]
 const result=await feed.refresh([...recent,...old])
 if(!result.items.length||result.failed.length===feed.total)throw Error('Snapshot unchanged. Unavailable: '+result.failed.join(', '))
 if(result.failed.length)console.warn("Unavailable sources:",result.failed.join(", "))
 fs.writeFileSync(file,JSON.stringify(result,null,2)+'\n')
 console.log(result.checked,result.items.length,'source links')
}
main().catch(err=>{console.error(err.message);process.exitCode=1})
