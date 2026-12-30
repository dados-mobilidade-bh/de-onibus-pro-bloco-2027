let map,group,mode=false,colors={},times={}
function view(on){selectTab(0);exitPlan();leaveLive();
 mode=on
 document.body.classList.toggle('compact',on)
 document.querySelectorAll('#views button').forEach((b,i)=>{b.classList.toggle('on',i===Number(on));b.setAttribute('aria-pressed',i===Number(on))})
 window.scrollTo(0,0);render()
}
function draw(ids){
 if(!map){
  map=L.map('map',{maxZoom:19,minZoom:10,preferCanvas:true}).setView([-19.92,-43.94],12)
  tiles(map)
  group=L.markerClusterGroup({maxClusterRadius:42,showCoverageOnHover:false,iconCreateFunction:c=>L.divIcon({className:'cluster',html:String(c.getChildCount()),iconSize:[38,38]})}).addTo(map)
 }
 map.invalidateSize();map.closePopup();group.clearLayers()
 let coords=ids.map(i=>data[i][4].slice(0,2))
 group.addLayers(ids.map((i,x)=>{
  let [n,d,h,k]=data[i]
  return L.marker(coords[x],{title:n,alt:n,icon:L.divIcon({className:'',html:'<div class="pin" style="height:26px;width:26px"></div>',iconSize:[26,26],iconAnchor:[13,30]})}).bindPopup('<strong>'+esc(n)+'</strong><br>'+date(d)+'<br>Concentração '+h+' • Desfile '+k+'<button class="primary" onclick="show('+i+')">Ver linhas próximas</button>',{minWidth:205,offset:[0,-24]})
 }))
 if(ids.length)map.fitBounds(coords,{padding:[35,42],maxZoom:16,animate:false})
}
function badge(c){
 let [bg,fg]=colors[c]
 return '<b style="background:#'+bg+';color:#'+fg+'">'+esc(c)+'</b>'
}
function lineRow(i,j,x,stop){
 let [c,n,m]=data[i][j][2][x]
 return '<li>'+badge(c)+'<span>'+esc(n)+'<small style="display:block;margin-top:5px">'+fare(c)+'</small>'+(stop?'<small class="fromHere">'+Math.round(stop.distance)+' m de você · <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+stop.lat+','+stop.lon+'">'+esc(stop.name)+'</a></small>':'')+'</span><strong>'+m+' m<small>do bloco</small></strong><button hidden class="noticeA" data-line="'+c+'" data-point="'+(stop?.id||'')+'"></button>'+(times[c]?.[data[i][1]]?'<button onclick="schedule('+i+','+j+','+x+')">'+icon('clock')+' Partidas na origem</button>':'<small>Sem partidas programadas neste dia</small>')+(stop?'<button class="pedAction" onclick="nearPanel('+i+','+j+','+x+')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="3"/></svg>Próximos ônibus</button>':'')+'</li>'
}
function schedule(i,j,x){
 let [c,n]=data[i][j][2][x],d=data[i][1],pos=modal.scrollTop
 const hm=t=>String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+(t>=1440?' +1':'')
 openPanel('<aside><div class="row"><button class="back" onclick="show('+i+','+j+',true);modal.scrollTop='+pos+'">← Linhas próximas</button>'+closeBtn+'</div><h2 style="margin-top:12px">'+esc(c)+' · '+esc(n)+'</h2><p>'+date(d)+' · Partidas programadas no ponto inicial da linha. A passagem perto do bloco ocorre em outro horário. +1 indica o dia seguinte.</p></aside>'+Object.entries(times[c][d]).map(([key,list],idx)=>{
  let [to,from]=key.split('|')
  return '<details '+(idx?'':'open')+'><summary>Sentido '+esc(to)+'<small>Saída de '+esc(from)+'</small></summary><div class="grid">'+list.map(t=>'<span>'+hm(t)+'</span>').join('')+'</div></details>'
 }).join(''))
}
