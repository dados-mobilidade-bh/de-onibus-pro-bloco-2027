import csv,zipfile,glob,io,json,collections,sys,os
z=zipfile.ZipFile(glob.glob(sys.argv[1]+'/*.zip')[0])
def read(n):return csv.DictReader(io.TextIOWrapper(z.open(n+'.txt'),encoding='utf-8-sig'))
routes={r['route_id']:r['route_short_name'].strip() for r in read('routes') if r['route_type']=='3'}
trips={r['trip_id']:[routes[r['route_id']],r['service_id'],r['trip_headsign'],[]] for r in read('trips') if r['route_id'] in routes}
stops={r['stop_id']:[r['stop_name'],float(r['stop_lat']),float(r['stop_lon']),set(),r['stop_code']] for r in read('stops')}
peds={r['stop_id'] for r in read('stops') if r['location_type'] in ('','0')}
def secs(t):
 h,m,s=map(int,t.split(':'));return h*3600+m*60+s
for r in csv.reader(io.TextIOWrapper(z.open('stop_times.txt'))):
 if r[0] in trips:
  t=trips[r[0]]
  if r[4]=='1' and r[5]:t[2]=r[5]
  t[3].append((int(r[4]),r[3],secs(r[1]),secs(r[2])))
  stops[r[3]][3].add(t[0])
for v in stops.values():v[3]=sorted(v[3])
def save(n,x):json.dump(x,open('public/'+n+'.json','w'),ensure_ascii=False,separators=(',',':'))
save('pontos',{k:v for k,v in stops.items() if k in peds})
buckets=collections.defaultdict(dict)
patterns={}
for key,(line,sv,dest,rows) in trips.items():
 rows.sort();start=rows[0][3]
 path=tuple((q,id,a-start,b-start) for q,id,a,b in rows)
 p=patterns.setdefault(path,len(patterns))
 buckets[line][key]=[sv,dest,start,p]
print(len(stops),len(patterns))
json.dump([buckets,list(patterns),list(read('calendar')),list(read('calendar_dates'))],open('trips.json','w'))
