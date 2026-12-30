// Rodadas por número de embarques. O sinal inverte a ordem para buscas por chegada.
const dist=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*104540)
const walk=m=>Math.ceil(m/1.2)
const load=async file=>{const r=await fetch(file+'.json');if(!r.ok)throw Error(file);return r.json()}
async function search({origin,target,day,time,radius,reverse,changes=2,exactFrom,exactTo}){
 const sign=reverse?-1:1,limit=sign*time+6*3600
 const [[days,patterns],pts]=await Promise.all([load('caminhos'),load('pontos')])
 const xy={},grid=new Map(),poles={},goal={}
 const cell=(x,y)=>x*100000+y
 for(const id in pts){
  const [,a,b]=pts[id],p=xy[id]=[a,b],k=cell(Math.floor(a*500),Math.floor(b*500))
  if(!grid.has(k))grid.set(k,[])
  grid.get(k).push(id)

  const u=dist(origin,p),v=dist(target,p)
  const from=exactFrom?id===exactFrom:u<=radius,to=exactTo?id===exactTo:v<=radius
  if(reverse?to:from){
   const m=reverse?v:u
   poles[id]=[{cost:sign*time+walk(m),meters:m,legs:[]}]
  }
  if(reverse?from:to)goal[id]=reverse?u:v
 }
 if(!Object.keys(poles).length||!Object.keys(goal).length)return []
 // Keep both faster and shorter approaches when neither dominates the other.
 function keep(table,id,cost,meters,legs){
  const list=table[id]??=[]
  for(const r of list)if(r.cost<=cost&&r.meters<=meters)return
  for(let i=list.length-1;i>=0;i--)if(cost<=list[i].cost&&meters<=list[i].meters)list.splice(i,1)
  list.push({cost,meters,legs})
 }
 function transfer(id,r){
  const [a,b]=xy[id],left=radius-r.meters
  const x0=Math.floor((a-left/111195)*500),x1=Math.floor((a+left/111195)*500)
  const y0=Math.floor((b-left/104540)*500),y1=Math.floor((b+left/104540)*500)
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
   const batch=grid.get(cell(x,y))
   if(!batch)continue
   for(const q of batch){
    const m=dist(xy[id],xy[q])
    if(m<=left)keep(ready,q,r.cost+300+walk(m),r.meters+m,r.legs)
   }
  }
 }
 const offsets=[0]
 if(time<=(reverse?12:6)*3600)offsets.push(-1)
 if(!reverse&&time>=18*3600)offsets.push(1)
 const tables=await Promise.all(offsets.flatMap(off=>days[day+off].map(async svc=>{
  const groups=await load('viagens'+svc)
  for(const [,,runs] of groups)for(const [start,clock] of runs){
   let t=start+off*86400
   for(let i=0;i<clock.length;i++)clock[i]=t+=clock[i]
  }
  return groups
 })))
 let ready=poles,answers=[]
 for(let round=1;round<=changes+1;round++){
  const reached={}
  for(const groups of tables)for(const [pi,head,runs] of groups){
   const [code,shape,ids,ix,noIn,noOut]=patterns[pi]
   if(!ids.some(id=>ready[id]))continue
   for(const [,clock] of runs){
    if(clock.at(-1)<clock[0]||sign*clock[reverse?0:clock.length-1]<sign*time||sign*clock[reverse?clock.length-1:0]>limit)continue
    let src=null,at
    for(let j=reverse?ids.length-1:0;j>=0&&j<ids.length;j+=sign){
     const id=ids[j],cost=sign*clock[j]
     if(cost>limit)break
     if(src&&cost>sign*clock[at]&&!(reverse?noIn:noOut).includes(j)&&!reached[id]?.some(r=>r.cost<=cost&&r.meters<=src.meters)){
      const a=reverse?j:at,b=reverse?at:j
      const leg={code,head,shape,lo:ix[a],hi:ix[b],from:ids[a],to:ids[b],start:clock[a],end:clock[b],count:b-a}
      keep(reached,id,cost,src.meters,reverse?[leg,...src.legs]:[...src.legs,leg])
     }
     if(ready[id])for(const r of ready[id])
     if(r&&r.cost<=cost&&(!src||r.meters<src.meters)&&!(reverse?noOut:noIn).includes(j)&&!r.legs.some(l=>l.code===code)){src=r;at=j}
    }
   }
  }
  const options=[]
  for(const id in reached){
   if(goal[id]==null)continue
   for(const r of reached[id]){
   if(r.meters+goal[id]>radius)continue
   const legs=r.legs
   const start=legs[0].start-walk(dist(origin,xy[legs[0].from])),end=legs.at(-1).end+walk(dist(target,xy[legs.at(-1).to]))
   if(end-start>21600||end<=start)continue
   options.push({start,end,legs,meters:Math.round(r.meters+goal[id])})
   }
  }
  options.sort((a,b)=>(reverse?b.start-a.start:a.end-b.end)||a.meters-b.meters)
  if(options.length)answers.push(options[0])
  if(round===changes+1)break
  ready={}
  for(const id in reached)for(const r of reached[id])transfer(id,r)
 }
 return answers
}
onmessage=async e=>{try{postMessage(await search(e.data))}catch(err){postMessage({error:err.message})}}
