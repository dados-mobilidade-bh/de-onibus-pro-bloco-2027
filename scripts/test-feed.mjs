import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const dir=mkdtempSync(join(tmpdir(),'gtfs-'))
const source=fileURLToPath(new URL('./alerts.mjs',import.meta.url))
const url='http://realtime4.mobilibus.com/web/4ch6j/alerts?accesskey=SIMULADO'
const mock=`
const num=n=>n<128?[n]:[(n%128)|128,...num(Math.floor(n/128))]
global.fetch=async(u,opt)=>{
 console.log('chamada',u.protocol)
 if(opt.redirect!=='manual') throw Error()
 const a=[10,3,50,46,48,24,...num(Math.floor(Date.now()/1000)-(process.env.CASE==='old'?900:0))]
 return process.env.CASE==='redir'?new Response(null,{status:302,headers:{location:'http://example.org'}}):new Response(Uint8Array.from([10,a.length,...a]))
}`
try{
 mkdirSync(join(dir,'public'))
 for(const [input,mode,ok,calls] of [[url,'ok',true,1],[url,'old',false,1],[url,'redir',false,1],[url.replace('http:','https:'),'ok',true,1],[url.replace('4ch6j','other'),'ok',false,0],[url.replace('.com/','.com.invalid/'),'ok',false,0],[url.replace('.com/','.com:8080/'),'ok',false,0],[url.replace('accesskey','other'),'ok',false,0]]){
 const p=spawnSync(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(mock),source],{cwd:dir,encoding:'utf8',env:{...process.env,CASE:mode,ALERTS_URL:input}})
 assert.equal(p.status,ok?0:1)
 assert.equal((p.stdout.match(/chamada/g)||[]).length,calls)
 assert(!(p.stdout+p.stderr).includes('SIMULADO'))
 if(ok){
 assert(p.stdout.includes('chamada '+new URL(input).protocol))
 assert.deepEqual(JSON.parse(readFileSync(join(dir,'public/alertas.json'))).items,[])
 }
 }
 console.log('8 testes simulados do coletor concluídos')
}finally{rmSync(dir,{recursive:true,force:true})}
