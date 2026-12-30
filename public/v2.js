var onlyStars=false,homeScroll=0,tab=0,pedMap,chosenStops=[],stopPosition=0
const heart='<svg viewBox="0 0 24 24"><path d="M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z"/></svg>'
function saved(k){try{return JSON.parse(localStorage.getItem('bh.'+k)||'[]')}catch{return []}}
function save(k,v){try{localStorage.setItem('bh.'+k,JSON.stringify(v))}catch{}}
function star(el,k,id){
 const list=saved(k),on=!list.includes(id)
 save(k,on?[id,...list]:list.filter(x=>x!==id))
 el.setAttribute('aria-pressed',String(on))
 if(k==='blocos'&&onlyStars)render(true)
 if(k==='pontos'&&!nearby&&!$('lookup').value)findStop()
}
function paintDates(){
 $('days').innerHTML=['Todos',...dates].map((n,i)=>`<button aria-pressed="${day.value===(i?String(13+i):'')}" onclick="day.value='${i?13+i:''}';render()">${n}${i?' <b>'+(13+i)+'</b>':''}</button>`).join('')+`<button aria-label="Só favoritos" aria-pressed="${onlyStars}" onclick="onlyStars=!onlyStars;render()">${heart}</button>`
}
function selectTab(t){
 if(!tab&&t)homeScroll=scrollY
 tab=t
 Array.from($('dock').children).forEach((el,i)=>el.setAttribute('aria-pressed',i===t))
}
function homeTab(){
 const n=limit,y=tab?homeScroll:0
 view(mode)
 if(n>12){limit=n-12;render(true)}
 window.scrollTo(0,y)
}
document.getElementById("modal").addEventListener('close',()=>{if(history.state?.dialog)history.back()})
addEventListener('popstate',()=>{if(modal.open)modal.close()})
function stopCards(rows){
 return rows.map(([id,n,m,lines,code])=>`<div class="stopCard"><button class="station" data-stop="${id}"><span>${esc(n)}<small>${nearby?(m<1000?Math.round(m)+' m':(m/1000).toFixed(1).replace('.',',')+' km')+' de distância · ':''}Ponto ${code||id}</small><span class="routeBadges">${lines.slice(0,4).map(c=>colors[c]?badge(c):esc(c)).join(' ')}${lines.length>4?' +'+(lines.length-4):''}</span></span></button><button class="star" aria-pressed="${saved('pontos').includes(id)}" aria-label="Favoritar ponto" onclick="star(this,'pontos','${id}')">${heart}</button></div>`).join('')
}
function clearPedMap(){
 pedMap?.remove();pedMap=null;$('pedMap').hidden=true
}
function togglePedMap(btn){
 if(pedMap){clearPedMap();btn.textContent='Ver no mapa';return}
 const el=$('pedMap');el.hidden=false
 btn.textContent='Ocultar mapa'
 pedMap=L.map(el)
 tiles(pedMap)
 const coords=chosenStops.map(([id,n])=>{
  const p=xyStop(id)
  L.circleMarker(p,{radius:8,color:'white',weight:2,fillColor:'#5016b5',fillOpacity:1}).bindPopup(esc(n)+'<button class="primary" onclick="openBusPanel(\''+id+'\')">Próximos ônibus</button>').addTo(pedMap)
  return p
 })
 if(nearby)L.circleMarker(nearby,{color:'#007a69',radius:9}).bindPopup('Referência da busca').addTo(pedMap)
 pedMap.fitBounds(coords,{padding:[20,20],maxZoom:17})
}
let localNetwork
function tiles(m){
 const source=L.tileLayer.wms('https://bhmap.pbh.gov.br/v2/api/idebhgeo/wms',{
  layers:'MAPA_BASE',version:'1.1.1',format:'image/png',transparent:false,
  uppercase:true,crs:L.CRS.EPSG3857,tileSize:512,maxZoom:19,
  updateWhenIdle:true,updateWhenZooming:false,noWrap:true,
  attribution:'© <a href="https://bhmap.pbh.gov.br/v2/home.html" target="_blank" rel="noopener">BHMap · PBH / Prodabel</a>'
 })
 let overlay,disposed=false,failed=false
 const warning='BHMap indisponível em parte da área'
 m.once('unload',()=>{disposed=true})
 source.on('loading',()=>{failed=false})
 source.on('tileerror',()=>{failed=true})
 source.on('load',async()=>{
  if(disposed)return
  if(!failed){
   if(overlay){overlay.remove();overlay=null}
   return
  }
  if(overlay)return
  try{
   localNetwork??=await getData('rede')
   if(disposed||!failed||overlay)return
   overlay=L.polyline(localNetwork,{weight:1,color:'#9c9aba',interactive:false,attribution:warning+' · Rede simplificada SUMOB'}).addTo(m).bringToBack()
  }catch{if(!disposed)m.attributionControl.addAttribution(warning)}
 })
 return source.addTo(m)
}
