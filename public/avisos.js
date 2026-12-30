const bell=$('bell'),dialogA=$('alertsDialog'),nowA=()=>Math.floor(Date.now()/1000)
let refs={},dirs={},snapshotA,loadingA=false,lastA=0,issueA=false,openedA=false,scopeA=null
const labelA={'37926':'Convencional','39102':'Suplementar'}
const causeA=['','Não informada','Outra causa','Problema técnico','Greve','Manifestação','Acidente','Feriado','Condições climáticas','Manutenção','Obras','Atividade policial','Emergência médica','Evento especial']
const effectA=['','Serviço suspenso','Operação reduzida','Atrasos significativos','Desvio de itinerário','Reforço de serviço','Serviço modificado','Outro efeito','Não informado','Ponto transferido','Sem impacto operacional','Problema de acessibilidade']
function generalTarget(t){
 return (!t.agency||labelA[t.agency])&&!t.stop&&!t.route&&!t.trip&&t.direction==null&&(t.type==null||t.type===3)&&!t.date&&!t.start
}
function generalA(a){return !a.targets.length||a.targets.some(generalTarget)}
function validA(a,start,end=start){
 return !a.periods.length||a.periods.some(([lo,hi])=>lo<=end&&(!hi||hi>start))
}
function matchesA(a,{code,stop,leg}){
 const route=refs[code],ids=leg?[leg.from,leg.to]:[stop]
 const when=leg?Date.UTC(2026,1,routeData.params.day,3)/1000:null
 if(!validA(a,nowA())||!validA(a,leg?when+leg.start:nowA(),leg?when+leg.end:nowA()))return false
 return a.targets.some(t=>{
  if(t.type!=null&&t.type!==3||t.trip||t.start)return false
  if(t.stop&&!ids.includes(t.stop))return false
  if(!t.stop&&!code)return false
  const codes=code?[code]:points?.[stop]?.[3]||[]
  if((t.route||t.agency)&&!codes.some(c=>(!t.route||refs[c]?.[0]===t.route)&&(!t.agency||refs[c]?.[1]===t.agency)))return false
  if(t.direction!=null&&leg&&String(t.direction)!==dirs[leg.shape])return false
  if(t.date&&t.date!==new Date(((leg?when+leg.start:nowA())-10800)*1000).toISOString().slice(0,10).replaceAll('-',''))return false
  return !!(t.stop||t.route||t.agency||t.direction!=null)
 })
}
const fmtA=t=>new Date(t*1000).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
function ageA(){return nowA()-(snapshotA?.stamp||0)}
function statusA(){
 if(!snapshotA)return 'Alertas indisponíveis. Tente novamente em instantes.'
 const time=fmtA(snapshotA.stamp)+' · Horário de BH'
 return issueA||ageA()>600?'Última atualização em '+time+'. Pode haver alterações ainda não recebidas.':'Dados de '+time
}
function listA(){return snapshotA?.items||[]}
function showA(scope=null){
 scopeA=scope
 paintDialog()
 if(!dialogA.open)dialogA.showModal()
 dialogA.scrollTop=0;$('alertContent').scrollTop=0
}
let lastCards=''
function paintDialog(){
 const set=listA().filter(a=>scopeA==='geral'?generalA(a)&&validA(a,nowA()):scopeA?matchesA(a,scopeA):validA(a,nowA()))
 $('alertTitle').textContent=scopeA==='geral'?'Avisos gerais':scopeA?'Avisos da operação':'Alertas operacionais'
 $('alertStatus').textContent=statusA()
 const box=$('alertContent')
 const key=JSON.stringify([set,!!points,Object.keys(refs).length,!!snapshotA,issueA,ageA()>600])
 if(key===lastCards)return
 lastCards=key;box.replaceChildren()
 if(!points&&set.some(a=>a.targets.some(t=>t.stop)))getStops().then(()=>{if(dialogA.open)paintDialog()}).catch(()=>{})
 if(!set.length&&snapshotA)box.textContent=issueA||ageA()>600?'Nenhum alerta vigente na última atualização.':'Nenhum alerta para exibir.'
 for(const a of set){
  const card=document.createElement('div')
  const critical=a.severity===4||[1,6,9].includes(a.effect)
  const tone=critical?'red':a.effect===5?'green':[2,3,4,11].includes(a.effect)||a.severity===3?'amber':'blue'
  card.className='alertCard '+tone
  function add(parent,tag,cls,value){
   const el=document.createElement(tag);el.className=cls
   if(value)el.textContent=value
   parent.append(el);return el
  }
  const icons={
   red:'<circle cx="12" cy="12" r="9.5"/><path d="M12 7v6m0 3.5v.1"/>',
   amber:'<path d="M10.3 4a2 2 0 0 1 3.4 0l8.2 14a2 2 0 0 1-1.7 3H3.8a2 2 0 0 1-1.7-3zM12 9v5m0 3v.1"/>',
   green:'<circle cx="12" cy="12" r="9.5"/><path d="M7.5 12h9M12 7.5v9"/>',
   blue:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6m0-10v.1"/>',
   date:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h1m3 0h1m3 0h1"/>',
   link:'<path d="M14 4h6v6m0-6-10 10m0-9H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4"/>'
  }
  const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>'
  const heading=add(card,'h3','effect')
  heading.innerHTML=svg(tone)
  add(heading,'span','',effectA[a.effect]||'Aviso de serviço')
  if(a.effectDetail&&a.effectDetail!==effectA[a.effect])add(card,'div','subEffect',a.effectDetail)
  const fmt=t=>new Date(t*1000).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).replace(',',' às')
  for(const [lo,hi] of a.periods){
   if(!lo&&!hi)continue
   const date=add(card,'div','validity')
   date.innerHTML=svg('date')
   const span=add(date,'div','')
   if(lo)add(span,'div','', 'Início em '+fmt(lo))
   if(hi)add(span,'div','', 'Até '+fmt(hi))
  }
  if(a.title)add(card,'h4','',a.title)
  if(a.body)add(card,'p','',a.body)
  if(a.url){
   try{
    const url=new URL(a.url)
    if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password){
     const link=add(card,'a','')
     link.href=url.href;link.target='_blank';link.rel='noopener noreferrer'
     link.innerHTML=svg('link');add(link,'span','',a.url)
    }
   }catch{}
  }
  const meta=add(card,'div','alertMeta')
  const names=a.targets.map(t=>[
   t.agency?labelA[t.agency]||t.agency:'',
   t.route?'Linha '+(Object.keys(refs).find(c=>refs[c][0]===t.route)||t.route):'',
   t.stop?(points?.[t.stop]?.[0]||'Ponto '+t.stop):'',
   t.direction!=null?'Sentido '+t.direction:'',t.trip?'Viagem '+t.trip:''
  ].filter(Boolean).join(' · ')).filter(Boolean)
  add(meta,'strong','','Serviço afetado')
  for(const name of new Set(names.length?names:['Sistema de ônibus']))add(meta,'span','scopeTag',name)
  const cause=[a.cause!==1?causeA[a.cause]:'',a.causeDetail].filter(Boolean)
  if(cause.length)add(meta,'div','reason','Causa: '+Array.from(new Set(cause)).join(' · '))
  box.append(card)
 }
}
function contextA(el){
 const leg=el.dataset.leg?routeData?.r[+el.dataset.index]?.legs[+el.dataset.leg]:null
 return {code:el.dataset.line,stop:el.dataset.point,leg}
}
function refreshA(){
 const current=listA().filter(a=>validA(a,nowA())),general=current.filter(generalA)
 $('bellCount').textContent=current.length||(!loadingA&&(issueA||ageA()>600)?'!':'')
 bell.setAttribute('aria-label','Alertas operacionais. '+current.length+' ativos')
 if(dialogA.open)paintDialog()
 for(const el of document.querySelectorAll('.noticeA')){
  const scope=contextA(el),count=listA().filter(a=>matchesA(a,scope)).length
  el.hidden=!count
  if(count){el.textContent=count===1?'1 aviso operacional':count+' avisos operacionais';el.onclick=()=>showA(scope)}
 }
 if(!openedA&&general.length&&!document.hidden&&!modal.open&&!dialogA.open&&!loadingA){
  openedA=true;showA('geral')
 }
}
async function syncA(){
 if(document.hidden||loadingA)return
 loadingA=true
 try{
  if(!Object.keys(refs).length)getData('referencia').then(data=>{[refs,dirs]=data;refreshA()}).catch(()=>{})
  const r=await fetch('./alertas.json?t='+Math.floor(Date.now()/120000),{cache:'no-store',signal:AbortSignal.timeout(16000)})
  if(!r.ok)throw Error()
  const v=await r.json()
  if(v.pending){issueA=true;setTimeout(syncA,5000);return}
  if(!Array.isArray(v.items)||!v.stamp)throw Error()
  if(snapshotA&&snapshotA.stamp>v.stamp){issueA=true;return}
  snapshotA=v;issueA=!!v.failed;save('lastAlerts',v)
 }catch{issueA=true}
 finally{lastA=Date.now();loadingA=false;refreshA()}
}
const prior=saved('lastAlerts')
if(Array.isArray(prior?.items)&&prior.stamp){snapshotA=prior;issueA=true}
bell.onclick=()=>showA()
modal.addEventListener('close',refreshA)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshA();if(Date.now()-lastA>=120000)syncA()}})
setInterval(()=>{if(!document.hidden){refreshA();if(Date.now()-lastA>=120000)syncA()}},1000)
window.addEventListener('online',syncA)
syncA()
new MutationObserver(records=>{
 if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches('.noticeA')||n.querySelector('.noticeA')))))refreshA()
}).observe(document.body,{subtree:true,childList:true})
