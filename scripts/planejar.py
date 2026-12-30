import csv,zipfile,io,json,sys,collections,datetime,bisect
z=zipfile.ZipFile(sys.argv[1])
def read(n):return csv.DictReader(io.TextIOWrapper(z.open(n+'.txt'),encoding='utf-8-sig'))
def save(n,v):json.dump(v,open('public/'+n+'.json','w'),ensure_ascii=False,separators=(',',':'))
routes={r['route_id']:r['route_short_name'].strip() for r in read('routes') if r['route_type']=='3'}
fa={r['fare_id']:float(r['price']) for r in read('fare_attributes')}
prices={routes[r['route_id']]:fa[r['fare_id']] for r in read('fare_rules') if r['route_id'] in routes}
print(len(routes),len(prices),set(routes.values())-prices.keys())
save('tarifas',prices)
days={}
for d in range(13,20):
 date=datetime.date(2026,2,d);key=date.strftime('%Y%m%d')
 v={r['service_id'] for r in read('calendar') if r['start_date']<=key<=r['end_date'] and r[date.strftime('%A').lower()]=='1'}
 for r in read('calendar_dates'):
  if key==r['date']:(v.add if r['exception_type']=='1' else v.discard)(r['service_id'])
 days[d]=sorted(v)
trips={t['trip_id']:(routes[t['route_id']],t['service_id'],t['shape_id'],t['trip_headsign']) for t in read('trips') if t['route_id'] in routes}
stops={r['stop_id']:r['parent_station'] for r in read('stops')}
from geometria import indexes
sh=collections.defaultdict(list)
for r in read('shapes'):sh[r['shape_id']].append((int(r['shape_pt_sequence']),float(r['shape_dist_traveled']),float(r['shape_pt_lat']),float(r['shape_pt_lon'])))
for v in sh.values():v[:]=[row[1:] for row in sorted(v)]
save('tracados',{k:[p[1:] for p in v] for k,v in sh.items()})
coords={r['stop_id']:(float(r['stop_lat']),float(r['stop_lon'])) for r in read('stops')}
patterns={};schedules=collections.defaultdict(list);flags=collections.Counter()
def secs(x):return int(x[:-6])*3600+int(x[-5:-3])*60+int(x[-2:])
import itertools
for tid,rows in itertools.groupby(csv.reader(io.TextIOWrapper(z.open('stop_times.txt'))),lambda r:r[0]):
 if tid not in trips:continue
 c,sv,s,dest=trips[tid];rs=sorted(rows,key=lambda r:int(r[4]))
 start=secs(rs[0][2]);times=[];ids=[]
 for r in rs:
  flags[r[6],r[7]]+=1
  assert r[1]==r[2]
  times.append(secs(r[1])-start);ids.append(r[3])
 key=(c,s,tuple(ids),tuple(i for i,r in enumerate(rs) if r[6]=='1'),tuple(i for i,r in enumerate(rs) if r[7]=='1'))
 if key not in patterns:
  ix=indexes(sh[s],[coords[i] for i in ids],[float(r[8]) if r[8] else None for r in rs])
  patterns[key]=[len(patterns),ix]
 schedules[patterns[key][0],sv,rs[0][5] or dest].append([start,[t-times[i-1] if i else t for i,t in enumerate(times)]])
print(len(patterns),len(schedules),sum(map(len,schedules.values())),len(trips),flags)
assert sum(map(len,schedules.values()))==len(trips)
save('caminhos',[days,[[c,s,ids,x,noIn,noOut] for (c,s,ids,noIn,noOut),(i,x) in patterns.items()],{k:v for k,v in stops.items() if v}])
for sv in set.union(*map(set,days.values())):
 save('viagens'+sv,[[p,d,sorted(v)] for (p,k,d),v in schedules.items() if k==sv])
