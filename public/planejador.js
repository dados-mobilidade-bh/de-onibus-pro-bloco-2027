let router,origin,searchToken=0,geoToken=0,tripMap,networkShapes,routeData
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
function fare(c){return fares[c]==null?'Tarifa não informada':money(fares[c])}
function clearRoutes(){
 searchToken++;router?.terminate();router=null
 tripMap?.remove();tripMap=null
 $('planMsg').textContent='';$('options').replaceChildren();$('goPlan').disabled=false
}
function exitPlan(){
 clearRoutes();geoToken++;$('planner').hidden=true;document.body.classList.remove('planning')
}
let ends=[null,null],homeId=String(saved('casa')||''),querySeq=0
const inputs=['pickStart','blockName']
function plan(i=null,j=4){
 if(i===null&&tab===1){window.scrollTo(0,0);return}
 if(!data.length){$('cards').scrollIntoView();return}
 if(modal.open)modal.close()
 selectTab(1);leaveLive();clearRoutes()
 document.body.classList.add('compact','planning')
 $('planner').hidden=false
 if(i!=null)chooseEnd(1,blockEnd(i,j))
 else drawEnds()
 window.scrollTo(0,0)
}
async function getStops(){return points??=await getData('pontos')}
const blockEnd=(i,j)=>({kind:'Bloco',name:data[i][0],i,j,day:data[i][1],xy:data[i][j].slice(0,2)})
const pointEnd=id=>({kind:'Ponto',name:points[id][0],id,xy:xyStop(id)})
function warning(){
 if(ends.some(x=>x?.day&&x.day!==+$('tripDay').value))return 'A data escolhida não coincide com a de todos os blocos. Confira a programação.'
 if(ends.every(Boolean)&&straight(ends[0].xy,ends[1].xy)<1)return 'Origem e destino coincidem. Escolha locais diferentes.'
 return ''
}
function suggestTime(){
 const dest=ends[1]
 if(dest?.day&&dest.j===4){
  $('when').value='arrival';$('travelTime').value=data[dest.i][2].slice(0,5)
 }else{
  $('when').value='departure'
  const bh=new Date(Date.now()-10800000).toISOString()
  if(bh.slice(0,10)==='2026-02-'+$('tripDay').value)$('travelTime').value=bh.slice(11,16)
  else if(ends[0]?.day)$('travelTime').value=data[ends[0].i][3].slice(0,5)
 }
}
function chooseEnd(k,x){
 clearRoutes();geoToken++;ends[k]=x
 if(x.day&&!ends[1-k]?.day)$('tripDay').value=x.day
 if(k===1||x.day)suggestTime()
 drawEnds()
}
function drawEnds(){
 querySeq++
 for(let k=0;k<2;k++){
  const x=ends[k],input=$(inputs[k]),card=$('selected'+k)
  input.hidden=!!x
  if(x)input.value=''
  card.replaceChildren()
  $('matches'+k).replaceChildren()
  if(!x)continue
  const b=document.createElement('button');b.className='editEnd'
  const text=document.createElement('span'),title=document.createElement('b'),hint=document.createElement('small')
  title.textContent=x.name
  hint.textContent=x.day?'Bloco · '+date(x.day)+' · Concentração às '+data[x.i][2]:x.id?(homeId===x.id?'Casa · ':'')+'Ponto '+x.id:'Localização do dispositivo'
  text.append(title,hint);b.append(text,'×')
  b.setAttribute('aria-label','Alterar '+(k?'destino':'origem')+' · '+x.name)
  b.onclick=()=>{ends[k]=null;clearRoutes();drawEnds();input.focus()}
  card.append(b)
  if(x.day){
   const s=document.createElement('select')
   s.add(new Option('Concentração',4));s.add(new Option('Dispersão',5));s.value=x.j
   s.setAttribute('aria-label',k?'Local de chegada':'Local de saída')
   s.onchange=()=>chooseEnd(k,blockEnd(x.i,+s.value));card.append(s)
  }else if(x.id){
   const saveHome=document.createElement('button')
   saveHome.textContent=x.id===homeId?'Remover de Casa':homeId?'Substituir ponto de Casa':'Salvar como Casa'
   saveHome.onclick=()=>{homeId=homeId===x.id?'':x.id;save('casa',homeId);drawEnds()}
   card.append(saveHome)
  }
 }
 $('useGps').hidden=!!ends[0]
 $('exactRow').hidden=!ends.some(x=>x?.id)
 $('starting').textContent=warning()
}
async function lookupEnd(k){
 const token=++querySeq,input=$(inputs[k]),box=$('matches'+k)
 $('matches'+(1-k)).replaceChildren()
 box.textContent='Buscando…'
 const term=input.value.trim(),words=term.split(/\s+/).map(norm)
 try{
  const db=await getStops()
  if(token!==querySeq||ends[k])return
  box.replaceChildren()
  function item(x,label){
   const b=document.createElement('button'),sm=document.createElement('small')
   sm.textContent=label;b.append(x.name,sm);b.onclick=()=>chooseEnd(k,x);box.append(b)
  }
  if(homeId&&db[homeId]&&(!term||norm('minha casa').includes(norm(term))))item(pointEnd(homeId),'Casa · Ponto '+homeId)
  const fav=saved('blocos'),stops=saved('pontos')
  const groups=data.map((b,i)=>i).filter(i=>term?words.every(w=>norm(data[i][0]).includes(w)):fav.includes(i))
  const ids=term?Object.keys(db).filter(id=>words.every(w=>id.includes(w)||norm(db[id][0]).includes(w))).sort((a,b)=>Number(b===term)-Number(a===term)):Array.from(new Set([...stops,...saved('recentes')])).filter(id=>db[id]&&id!==homeId)
  const rows=[]
  for(let i=0;i<Math.max(groups.length,ids.length);i++){
   if(i<groups.length)rows.push(blockEnd(groups[i],k?4:5))
   if(i<ids.length)rows.push(pointEnd(ids[i]))
  }
  let start=0
  function batch(){
   for(const x of rows.slice(start,start+30))item(x,x.day?'Bloco · '+date(x.day)+' · '+data[x.i][2]:'Ponto · '+x.id)
   start+=30
   if(rows.length>start){const b=document.createElement('button');b.textContent='Mais resultados';b.onclick=()=>{b.remove();batch()};box.append(b)}
  }
  batch()
  if(term&&!box.childElementCount)box.textContent='Nenhum bloco ou ponto encontrado.'
 }catch{box.textContent='Não foi possível carregar os pontos. Tente novamente.'}
}
inputs.forEach((id,k)=>{
 $(id).onfocus=()=>lookupEnd(k)
 $(id).oninput=()=>{geoToken++;clearRoutes();$('starting').textContent='';lookupEnd(k)}
})
$('invert').onclick=()=>{
 geoToken++;clearRoutes();ends.reverse()
 ends=ends.map((x,k)=>x?.day?blockEnd(x.i,k?4:5):x)
 inputs.forEach(id=>$(id).value='')
 suggestTime();drawEnds()
}
$('useGps').onclick=()=>{
 const token=++geoToken
 $('starting').textContent='Obtendo localização…'
 const fail=()=>{if(token===geoToken)$('starting').textContent='Localização indisponível. Permita o acesso ou escolha um ponto.'}
 if(!navigator.geolocation)return fail()
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
  if(token===geoToken)chooseEnd(0,{kind:'GPS',name:'Minha localização',xy:[c.latitude,c.longitude]})
 },fail,{timeout:12000,enableHighAccuracy:true,maximumAge:30000})
}
for(const id of ['tripDay','reach','when','travelTime','changes','sortBy','exact'])$(id).oninput=()=>{clearRoutes();$('starting').textContent=warning()}
document.addEventListener('click',e=>{
 if(!e.target.closest('.endBox')){querySeq++;$('matches0').replaceChildren();$('matches1').replaceChildren()}
})
const clock=t=>{
 const m=Math.floor(t/60),h=Math.floor(m/60),d=Math.floor(h/24)
 return String((h%24+24)%24).padStart(2,'0')+':'+String((m%60+60)%60).padStart(2,'0')+(d?' ('+(d>0?'+1':'−1')+' dia)':'')
}
const xyStop=id=>points[id].slice(1,3)
const straight=(a,b)=>Math.round(Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*104540))
const types=['Direto','1 troca','2 trocas']
$('goPlan').onclick=async()=>{
 clearRoutes()
 const token=searchToken,msg=$('planMsg')
 if(!ends[0]||!ends[1]){msg.textContent='Selecione a origem e o destino nos resultados da busca.';return}
 if(warning()){msg.textContent=warning();return}
 origin=ends[0].xy
 const target=ends[1].xy
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test($('travelTime').value)){msg.textContent='Informe a hora entre 00:00 e 23:59.';return}
 const [h,m]=$('travelTime').value.split(':').map(Number)
 const params={day:+$('tripDay').value,target,origin,fromName:ends[0].name,toName:ends[1].name,changes:+$('changes').value,exactFrom:$('exact').checked&&ends[0].id,exactTo:$('exact').checked&&ends[1].id,radius:+$('reach').value,time:h*3600+m*60,reverse:$('when').value==='arrival'}
 msg.textContent='Consultando linhas e conexões…';$('goPlan').disabled=true
 const distance=Math.hypot((origin[0]-target[0])*111195,(origin[1]-target[1])*104540)
 const seconds=Math.ceil(distance/1.2)
 const start=params.time-(params.reverse?seconds:0)
 const walking={legs:[],start,end:start+seconds,meters:Math.round(distance)}
 const canWalk=distance<=params.radius
 if(canWalk){routeData={params,r:[walking]};$('options').innerHTML=optionCard(walking,0)}
 const fail=()=>{if(token===searchToken){
  router?.terminate();router=null;$('goPlan').disabled=false
  msg.textContent='Não foi possível consultar os ônibus. Confira a conexão e tente de novo.'
 }}
 try{
 await getStops()
 if(token!==searchToken)return
 router=new Worker('motor.js?v=16')
 router.onerror=fail
 router.onmessage=({data:r})=>{
  if(token!==searchToken)return
  if(r.error)return fail()
  router.terminate();router=null;$('goPlan').disabled=false
  r=r.filter(o=>o.legs.length<=1+Number($('changes').value))
  if(!r.length&&!canWalk){msg.textContent='Nenhum trajeto encontrado nesse horário. Experimente aumentar o limite de caminhada ou mudar a hora.';return}
  r.sort((a,b)=>params.reverse?b.start-a.start:a.end-b.end)
  if($('sortBy').value==='walk')r.sort((a,b)=>a.meters-b.meters)
  if($('sortBy').value==='few')r.sort((a,b)=>a.legs.length-b.legs.length)
  if(canWalk)r.unshift(walking)
  routeData={r,params}
  msg.textContent='Viagens programadas · '+params.day+'/02/2026. Valores integrais, sem descontos de integração. O painel Bus2 mostra as partidas de hoje.'
  if(canWalk){
   $('options').insertAdjacentHTML('beforeend',r.slice(1).map((o,i)=>optionCard(o,i+1)).join(''))
   if(r.length===1)msg.textContent='Nenhum ônibus encontrado dentro dos limites escolhidos.'
  }else $('options').innerHTML=r.map(optionCard).join('')
  if(!modal.open&&!document.querySelector('#options details')?.open)msg.scrollIntoView({block:'start'})
 }
 router.postMessage(params)
 }catch{fail()}
}
function optionCard({legs,start,end,meters},idx){
 if(!legs.length)return `<details class="journey walking"><summary>A pé · ${Math.ceil((end-start)/60)} min <span class="tag">Gratuito</span><small>${clock(start)} → ${clock(Math.ceil(end/60)*60)} · ${meters} m em linha reta</small></summary><p>Estimativa sem roteamento de pedestres. O percurso real pode ser maior. Verifique os acessos e as travessias.</p><button class="primary" onclick="showRoute(0)">Ver no mapa</button></details>`
 const total=legs.every(l=>fares[l.code]!=null)?money(legs.reduce((s,l)=>s+fares[l.code],0)):'Total indisponível'
 const routes=routeData.r.filter(o=>o.legs.length)
 const labels=[]
 const amount=o=>o.legs.reduce((acc,l)=>acc+(fares[l.code]??NaN),0)
 if(routes.length>1&&routes.every(o=>o.legs===legs||amount(o)>amount({legs})))labels.push('Menor tarifa de ônibus')
 if(routes.length>1){
  if(routes.every(o=>o.legs===legs||o.end-o.start>end-start))labels.push('Mais rápida')
  if(routes.every(o=>o.legs===legs||o.meters>meters))labels.push('Menos caminhada')
 }
 return `<details class="journey" ><summary>${types[legs.length-1]} · ${Math.ceil((end-start)/60)} min ${labels.map(t=>'<span class="tag">'+t+'</span>').join('')}
 <div class="routeBadges">${legs.map(l=>badge(l.code)).join(' → ')}</div>
 <small>${clock(start)} → ${clock(Math.ceil(end/60)*60)} · ${meters} m a pé · ${total}</small></summary>
 <div class="stages"><p>Saída às ${clock(start)} · ${straight(origin,xyStop(legs[0].from))} m até o embarque</p>
 ${legs.map((l,k)=>{
 const prev=legs[k-1]
 return (prev?`<p class="change">Troca · ${prev.to===l.from?'Mesmo PED':straight(xyStop(prev.to),xyStop(l.from))+' m entre pontos'} · ${Math.floor((l.start-prev.end)/60)} min disponíveis</p>`:'')+`
 <div class="ride" style="--route:#${colors[l.code][0]}"><div class="routeBadges">${badge(l.code)} ${esc(l.head)} · ${fare(l.code)}</div>
 <button hidden class="noticeA" data-line="${l.code}" data-index="${idx}" data-leg="${k}"></button><p><b>${clock(l.start)}</b> Embarque · ${esc(points[l.from][0])}</p>
 <button class="back" onclick="todayPanel('${l.from}')">Próximos ônibus hoje</button>
 <small>${l.count} parada(s) · ${Math.ceil((l.end-l.start)/60)} min a bordo</small>
 <p><b>${clock(l.end)}</b> Desembarque · ${esc(points[l.to][0])}</p></div>`
 }).join('')}
 <p>${straight(xyStop(legs.at(-1).to),routeData.params.target)} m até o destino · Chegada às ${clock(Math.ceil(end/60)*60)}</p>
 <button class="primary" onclick="showRoute(${idx})">Ver trajeto no mapa</button></div></details>`
}
function todayPanel(id){
 openPanel(`<aside><div class="row"><h2>${esc(points[id][0])}</h2>${closeBtn}</div><p>Ponto ${id} · Partidas de hoje</p></aside><button hidden class="noticeA" data-point="${id}"></button><div class="nearBoard">${busFrame('https://bus2.info/proximas-partidas/4ch6j/'+Number(id).toString(32))}</div>`)
}
modal.addEventListener('close',()=>{tripMap?.remove();tripMap=null;modal.classList.remove('expanded');modal.querySelector('iframe')?.remove()})
// Fractional positions refer to the original ordered GTFS shape.
function shapeSegment(shape,lo,hi){
 if(!shape||!(lo>=0&&lo<hi&&hi<=shape.length-1))return []
 const at=k=>{
  const i=Math.floor(k),a=shape[i],b=shape[i+1]||a
  return a.map((v,j)=>v+(k-i)*(b[j]-v))
 }
 return [at(lo),...shape.slice(Math.floor(lo)+1,Math.ceil(hi)),at(hi)]
}
async function showRoute(idx){
 const {r,params}=routeData,legs=r[idx].legs
 openPanel(`<aside><div class="row"><h2>Trajeto · ${types[legs.length-1]||'A pé'}</h2>${closeBtn}</div><div class="routeBadges">${legs.map(l=>badge(l.code)).join(' → ')}</div><p>A linha tracejada indica distância em linha reta. Confira o caminho pelas ruas.</p></aside><div id="journeyMap">Carregando mapa…</div>`)
 const el=$('journeyMap')
 try{
 if(legs.length)networkShapes??=await getData('tracados')
 if(!el.isConnected||!modal.open)return
 el.textContent=''
 const map=tripMap=L.map(el,{preferCanvas:true,attributionControl:true,maxZoom:19,minZoom:10})
 tiles(map)
 const all=[]
 const line=(coords,style)=>{all.push(...coords);L.polyline(coords,style).addTo(map)}
 const markers=new Map()
 const mark=(p,label)=>{
  const key=p.join(',')
  if(!markers.has(key))markers.set(key,{pin:L.circleMarker(p,{radius:7,color:'#45127d',fillColor:'white',fillOpacity:1}).addTo(map),labels:[]})
  const entry=markers.get(key)
  entry.labels.push(esc(label));entry.pin.bindPopup(entry.labels.join('<br>'))
 }
 const foot={color:'#6423ba',weight:4,dashArray:'5 8'}
 let last=params.origin
 mark(last,'Origem · '+params.fromName)
 for(const l of legs){
  const a=xyStop(l.from),b=xyStop(l.to)
  line([last,a],foot)
  const path=shapeSegment(networkShapes[l.shape],l.lo,l.hi)
  if(path.length){
   line(path,{color:'#'+colors[l.code][0],weight:6,smoothFactor:0})
   if(straight(a,path[0])>100||straight(b,path.at(-1))>100)modal.querySelector('aside p').textContent+=' Linha '+l.code+': há divergência entre a posição do ponto e o traçado cadastrado.'
  }
  else modal.querySelector('aside p').textContent+=' Traçado indisponível para a linha '+l.code+'.'
  mark(a,l.code+' · Embarque · '+points[l.from][0]);mark(b,l.code+' · Desembarque · '+points[l.to][0])
  last=b
 }
 line([last,params.target],foot);mark(params.target,'Destino · '+params.toName)
 map.fitBounds(all,{padding:[25,25],maxZoom:16})
 const fit=L.control({position:'topright'})
 fit.onAdd=()=>{const el=L.DomUtil.create('button','fit');el.textContent='Enquadrar';el.onclick=()=>map.fitBounds(all,{padding:[25,25],maxZoom:16});return el}
 fit.addTo(map)
 const bigger=L.control({position:'topright'})
 bigger.onAdd=()=>{const el=L.DomUtil.create('button','fit');el.textContent='Ampliar';el.onclick=()=>{const big=modal.classList.toggle('expanded');el.textContent=big?'Reduzir':'Ampliar';map.invalidateSize()};return el}
 bigger.addTo(map)
 }catch{el.textContent='Mapa indisponível. Consulte os pontos no roteiro.'}
}

$('travelTime').addEventListener('input',e=>{
 const v=e.target.value.replace(/\D/g,'').slice(0,4)
 e.target.value=v.length>2?v.slice(0,2)+':'+v.slice(2):v
})
$('travelTime').onfocus=e=>e.target.select()
