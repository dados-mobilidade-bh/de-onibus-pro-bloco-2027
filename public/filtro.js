let originStops=null,originRadius=500,locationRequest=0
function filterBlock(i,j,mode){
 const request=++locationRequest
 const rows=data[i][j][2]
 const near=mode==='near'
 const list=$('blockRows')
 const note=$('originNote')
 const current=()=>modal.open&&request===locationRequest&&list.isConnected
 $('everyLine').classList.toggle('on',!near)
 $('localLines').classList.toggle('on',near)
 $('everyLine').setAttribute('aria-pressed',!near)
 $('localLines').setAttribute('aria-pressed',near)
 $('radiusBox').hidden=!near
 $('radius').value=originRadius
 function draw(){
  const matches=rows.map(([code],index)=>({index,stop:originStops?.get(code)}))
   .filter(r=>!near||r.stop?.distance<=originRadius)
  if(near)matches.sort((a,b)=>a.stop.distance-b.stop.distance)
  $('lineCount').textContent=matches.length+(matches.length===1?' linha':' linhas')+(near?' de '+rows.length:' próximas')
  note.textContent=near?'Distâncias em linha reta. Confira o sentido antes de embarcar.':''
  list.innerHTML=matches.map(({index,stop})=>lineRow(i,j,index,near?stop:null)).join('')||'<li class="noLines">'+(near?'Nenhuma linha deste bloco tem ponto nesse raio. Amplie a distância ou veja todas as linhas.':'Nenhuma linha próxima.')+'</li>'
 }
 if(!near){originStops=null;draw();return}
 if(originStops){draw();return}
 list.replaceChildren()
 $('lineCount').textContent='Buscando linhas…'
 note.textContent='Obtendo sua localização…'
 function fail(message){
  if(!current())return
  filterBlock(i,j,'all')
  note.textContent=message+' Exibindo todas as linhas.'
 }
 if(!navigator.geolocation)return fail('Localização indisponível.')
 navigator.geolocation.getCurrentPosition(async ({coords:c})=>{
  if(!current())return
  try{
   const stops=points||await getData('pontos')
   if(!current())return
   const closest=new Map()
   for(const [id,[name,lat,lon,codes]] of Object.entries(stops)){
    const distance=Math.hypot((lat-c.latitude)*111195,(lon-c.longitude)*111195*Math.cos(c.latitude*Math.PI/180))
    if(distance>1000)continue
    for(const code of codes)if(!closest.has(code)||closest.get(code).distance>distance)closest.set(code,{id,name,distance,lat,lon})
   }
   originStops=closest
   draw()
  }catch{fail('Não foi possível consultar os pontos.')}
 },e=>fail(e.code===1?'Permita o acesso à localização no navegador para usar o filtro.':'Não foi possível localizar você. Tente novamente.'),{enableHighAccuracy:true,timeout:12000,maximumAge:30000})
}
modal.addEventListener('close',()=>{originStops=null;locationRequest++})

function nearPanel(i,j,x){
 const code=data[i][j][2][x][0]
 const stop=originStops?.get(code)
 if(!stop||!/^\d+$/.test(stop.id))return
 const url='https://bus2.info/proximas-partidas/4ch6j/'+Number(stop.id).toString(32)
 const pos=modal.scrollTop
 openPanel(`<aside><div class="row"><button class="back" id="returnLines">← Voltar às linhas</button>${closeBtn}</div>
 <h2>${esc(stop.name)}</h2><p>PED ${esc(stop.id)} · ${Math.round(stop.distance)} m de você</p></aside>
 <button hidden class="noticeA" data-point="${stop.id}"></button><div class="nearBoard">${busFrame(url)}</div>`)
 $('returnLines').onclick=()=>{
  show(i,j,true)
  modal.scrollTop=pos
 }
}
