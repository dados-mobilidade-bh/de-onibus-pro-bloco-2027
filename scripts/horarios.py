import csv,zipfile,glob,io,json,collections,sys
z=zipfile.ZipFile(glob.glob(sys.argv[1]+'/*.zip')[0])
def read(n):return csv.DictReader(io.TextIOWrapper(z.open(n+'.txt'),encoding='utf-8-sig'))
days=collections.defaultdict(list)
for r in read('calendar_dates'):
 if '20260214'<=r['date']<='20260218' and r['exception_type']=='1':days[r['service_id']].append(r['date'][-2:])
routes={r['route_id']:r for r in read('routes') if r['route_type']=='3'}
colors={r['route_short_name'].strip():[r['route_color'],r['route_text_color']] for r in routes.values()}
trips={t['trip_id']:t for t in read('trips') if t['service_id'] in days and t['route_id'] in routes}
stops={r['stop_id']:r['stop_name'] for r in read('stops')}
a=collections.defaultdict(lambda:collections.defaultdict(lambda:collections.defaultdict(list)))
seen=set()
for row in csv.reader(io.TextIOWrapper(z.open('stop_times.txt'))):
 if row[4]!='1' or row[0] not in trips:continue
 t=trips[row[0]];seen.add(row[0])
 c=routes[t['route_id']]['route_short_name'].strip()
 dest=row[5].strip() or t['trip_headsign'].strip() or t['trip_direction_name']
 key=dest+'|'+stops[row[3]]
 h,m,s=map(int,row[2].split(':'))
 for d in days[t['service_id']]:a[c][d][key].append(h*60+m)
print(len(trips),len(seen),len(a),list(a['4111']['14'])[:5],sum(len(x) for x in a['4111']['14'].values()))
assert len(trips)==len(seen)
for line in a.values():
 for day in line.values():
  for times in day.values():times.sort()
json.dump([colors,a],open('dist/horarios.json','w'),ensure_ascii=False,separators=(',',':'))
segments=set();roads=[]
for r in read('shapes'):
 pt=(round(float(r['shape_pt_lat']),5),round(float(r['shape_pt_lon']),5))
 if r['shape_pt_sequence']=='1':prev=pt;continue
 edge=tuple(sorted([prev,pt]))
 if edge not in segments:
  if roads and roads[-1][-1]==prev:roads[-1].append(pt)
  else:roads.append([prev,pt])
  segments.add(edge)
 prev=pt
json.dump(roads,open('dist/rede.json','w'),separators=(',',':'))
