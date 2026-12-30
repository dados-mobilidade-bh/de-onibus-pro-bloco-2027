let points,nearby,active=false,loading
const getData=async name=>{let r=await fetch(name+'.json');if(!r.ok)throw Error();return r.json()}
let gpsRequest=0
function cancelGPS(){
 gpsRequest++;$('locate').disabled=false;$('geoStatus').textContent=''
}
function locatePED(){
 cancelGPS()
 const token=gpsRequest
 const fail=e=>{
  if(token!==gpsRequest)return
  $('locate').disabled=false
  $('geoStatus').textContent=e?.code===1?'Localização bloqueada. Permita o acesso no navegador ou busque pelo endereço.':'Não foi possível obter sua localização. Tente novamente ou digite um endereço.'
 }
 if(!navigator.geolocation)return fail()
 $('locate').disabled=true;$('geoStatus').textContent='Obtendo localização…'
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
  if(token!==gpsRequest||!active)return
  nearby=[c.latitude,c.longitude];$('lookup').value=''
  $('scope').textContent='Pontos próximos a mim'
  $('allStops').hidden=false;$('locate').disabled=false
  $('geoStatus').textContent='Distâncias em linha reta · Precisão do GPS de cerca de '+Math.round(c.accuracy)+' m'
  findStop()
 },fail,{enableHighAccuracy:true,timeout:12000,maximumAge:30000})
}
function stopMenu(i,j){
 cancelGPS();$('allStops').hidden=i==null;$('geo').hidden=false
 if(modal.open)modal.close()
 active=true;nearby=i==null?null:data[i][j];
 document.body.classList.add('realtime','compact')
 $('live').hidden=false;$('lookup').value='';$('departures').innerHTML=''
 $('scope').textContent=nearby?data[i][0]+' · '+(j===4?'Concentração':'Dispersão'):'Próxima Parada'
 $('stopList').innerHTML='Carregando pontos…'
 window.scrollTo(0,0)
 loading??=getData('pontos')
 loading.then(p=>{points=p;findStop()}).catch(()=>{loading=null;$('stopList').innerHTML='<button onclick="stopMenu()">Recarregar pontos</button>'})
}
function leaveLive(){clearPedMap();cancelGPS();active=false;$('departures').replaceChildren();$('live').hidden=true;document.body.classList.remove('realtime')}
function findStop(){
 if(!points||!active)return
 clearPedMap()
 $('geo').hidden=false
 $('live').classList.remove('inPanel')
 $('departures').innerHTML=''
 let query=$('lookup').value.trim().toLowerCase().split(/\s+/).map(norm)
 let results=[]
 if(nearby||$('lookup').value.trim())for(const [id,[name,x,y,lines,code]] of Object.entries(points)){
  const dist=nearby?Math.hypot((x-nearby[0])*110700,(y-nearby[1])*104700):0
  if(!query.every(w=>norm(name).includes(w)||id.includes(w)||norm(code).includes(w)||Number(id).toString(32)===w||lines.some(l=>norm(l)===w)))continue
  results.push([id,name,dist,lines,code])
 }
 results.sort((a,b)=>Number(b[0]===$('lookup').value.trim())-Number(a[0]===$('lookup').value.trim())||a[2]-b[2]||a[1].localeCompare(b[1],'pt-BR'))
 if(!nearby&&!$('lookup').value.trim()){
  const group=k=>saved(k).filter(id=>points[id]).map(id=>[id,points[id][0],0,points[id][3],points[id][4]])
  const fav=group('pontos'),recent=group('recentes').filter(r=>!saved('pontos').includes(r[0]))
  $('stopList').innerHTML=(fav.length?'<h3>Favoritos</h3>'+stopCards(fav):'')+(recent.length?'<h3>Consultados recentemente</h3>'+stopCards(recent):'')||'<div class="hint">Busque um ponto ou use sua localização. Toque no coração para salvar seus pontos favoritos neste dispositivo.</div>'
  return
 }
 chosenStops=results.slice(0,30)
 $('stopList').innerHTML=results.length?'<div class="row"><p>'+Math.min(30,results.length)+' ponto(s) exibido(s)</p><button class="back" onclick="togglePedMap(this)">Ver no mapa</button></div>'+stopCards(chosenStops):'Nenhum ponto encontrado. Confira o endereço ou o código.'
}

function openBusPanel(id){
 if(!active||!points[id]||!/^\d+$/.test(id))return
 cancelGPS()
 stopPosition=scrollY;clearPedMap();window.scrollTo(0,0)
 save('recentes',[id,...saved('recentes').filter(v=>v!==id)].slice(0,5))
 const [name,x,y,,code]=points[id]
 const url='https://bus2.info/proximas-partidas/4ch6j/'+Number(id).toString(32)
 $('stopList').replaceChildren()
 $('live').classList.add('inPanel')
 $('departures').innerHTML=`
 <button class="back" onclick="findStop();window.scrollTo(0,stopPosition)">← Voltar aos pontos</button>
 <h2>${esc(name)}</h2>
 <p>PED ${esc(code||id)} · <a href="https://www.google.com/maps/search/?api=1&query=${x},${y}" target="_blank" rel="noopener">Ver no mapa ↗</a></p>
 <button hidden class="noticeA" data-point="${id}"></button> ${busFrame(url)}`
 window.scrollTo(0,0)
}

function busFrame(url){return ` <iframe title="Próximas partidas do Bus2" src="${url}" referrerpolicy="no-referrer" allow="fullscreen"></iframe>
 <p>Se o painel não carregar, <a href="${url}" target="_blank" rel="noopener noreferrer">abra o Bus2 em outra aba ↗</a>.</p>`
}
