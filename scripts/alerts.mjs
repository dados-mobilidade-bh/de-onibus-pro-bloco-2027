// Decode just the GTFS-RT FeedMessage, Alert and EntitySelector fields used here.
function fields(bytes){
 if(!(bytes instanceof Uint8Array))throw Error('wire')
 let i=0;const data={}
 function num(){
  let n=0
  for(let m=0;m<10&&i<bytes.length;m++){
   const x=bytes[i++];n+=(x&127)*2**(7*m)
   if(x<128)return n
  }
  throw Error('varint')
 }
 while(i<bytes.length){
  const tag=num(),id=tag>>>3,type=tag&7
  if(!id)throw Error('tag')
  let v
  if(type===0)v=num()
  else if(type===2){const length=num();v=bytes.subarray(i,i+length);i+=length}
  else if(type===1||type===5){i+=type===1?8:4}
  else throw Error('type')
  if(i>bytes.length)throw Error('length')
  ;(data[id]??=[]).push(v)
 }
 return data
}
const first=(m,k)=>m[k]?.[0],str=(m,k)=>new TextDecoder().decode(first(m,k)).trim()
function translated(m,k){
 const all=(m[k]||[]).flatMap(b=>(fields(b)[1]||[]).map(fields))
 return str(all.find(x=>/^pt/i.test(str(x,2)))||all[0]||{},1).slice(0,4000)
}
function decodeAlerts(bytes){
 const msg=fields(bytes),head=fields(first(msg,1)),stamp=first(head,3)
 if(!str(head,1)||first(head,2)===1||!stamp||stamp>Date.now()/1000+120)throw Error('header')
 const items=[]
 for(const raw of msg[2]||[]){
  const ent=fields(raw)
  if(!ent[5]||first(ent,2))continue
  const a=fields(first(ent,5))
  const targets=(a[5]||[]).map(fields).map(e=>{
   const trip=e[4]?fields(first(e,4)):{}
   return {agency:str(e,1),route:str(e,2)||str(trip,5),type:first(e,3),stop:str(e,5),direction:first(e,6)??first(trip,6),trip:str(trip,1),date:str(trip,3),start:str(trip,2)}
  })
  const periods=(a[1]||[]).map(fields).map(x=>[first(x,1)||0,first(x,2)||null])
  const title=translated(a,10),body=translated(a,11)
  if(title||body)items.push({id:str(ent,1),title,body,url:translated(a,8),causeDetail:translated(a,17),effectDetail:translated(a,18),periods,targets,effect:first(a,7),severity:first(a,14),cause:first(a,6)})
 }
 return {stamp,items}
}
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
export {decodeAlerts}

class Failure extends Error {}
function check(url){
 if(url.protocol!=='https:'||url.username||url.password)throw new Failure('Endereço HTTPS inválido')
 return url
}
async function download(input){
 let url=new URL(input)
 const mobilibus=url.origin==='http://realtime4.mobilibus.com' &&
  url.pathname==='/web/4ch6j/alerts' && !url.username && !url.password && !url.hash &&
  [...url.searchParams].length===1 && !!url.searchParams.get('accesskey')?.trim()
 if(mobilibus) console.log('Mobilibus: consulta HTTP sem criptografia, redirecionamentos bloqueados')
 else check(url)
 const signal=AbortSignal.timeout(22000)
 for(let i=0;i<=3;i++){
  const res=await fetch(url,{signal,redirect:'manual'})
  console.log('HTTP',res.status)
  if([301,302,303,307,308].includes(res.status)&&res.headers.has('location')){
   if(mobilibus)throw new Failure('Redirecionamento HTTP bloqueado')
   const next=check(new URL(res.headers.get('location'),url))
   if(next.origin!==url.origin)throw new Failure('Redirecionamento externo bloqueado. Verifique o endereço final em ALERTS_URL')
   url=next
   continue
  }
  if(!res.ok)throw new Failure('HTTP '+res.status)
  return res
 }
 throw new Failure('Excesso de redirecionamentos')
}
let stage='Configuração'
async function update(){
 let url=process.env.ALERTS_URL?.trim()
 if(!url)throw new Failure('Defina ALERTS_URL nos secrets do repositório')
 stage='Download GTFS-RT'
 const response=await download(url)
 const bytes=new Uint8Array(await response.arrayBuffer())
 console.log(bytes.length,'bytes')
 if(!bytes.length||bytes.length>2000000)throw new Failure('Tamanho de resposta inválido')
 stage='Leitura do protobuf'
 if(new TextDecoder().decode(bytes.slice(0,80)).trimStart().startsWith('<'))throw new Failure('Resposta HTML/XML em vez do protobuf')
 const data=decodeAlerts(bytes)
 stage='Validade'
 const age=Math.floor(Date.now()/1000)-data.stamp
 console.log('Gerado em',new Date(data.stamp*1000).toISOString(),'idade em segundos',age)
 if(age>600)throw new Failure('Feed com mais de 10 minutos')
 stage='Gravação'
 await writeFile('public/alertas.json',JSON.stringify(data))
 console.log(data.items.length,'alertas')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 update().catch(e=>{
  const code=e.cause?.code||e.code
  const msg=e instanceof Failure?e.message:e.name==='TimeoutError'?'Tempo limite excedido':/^[A-Z_0-9]{2,60}$/.test(code)?code:stage==='Leitura do protobuf'?'Protobuf inválido ou cabeçalho incompatível':'Confira a configuração e a conexão'
  console.error('::warning::'+stage+' — '+msg)
  process.exitCode=1
 })

