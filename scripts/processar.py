import glob,openpyxl,zipfile,io,csv,json,collections,shapely as s,pyproj,sys
folder=sys.argv[1]
z=zipfile.ZipFile(glob.glob(folder+'/*.zip')[0])
def table(n):return csv.DictReader(io.TextIOWrapper(z.open(n+'.txt'),encoding='utf-8-sig'))
xy=pyproj.Transformer.from_crs(4326,31983,always_xy=True).transform
routes={r['route_id']:[r['route_short_name'].strip(),r['route_long_name']] for r in table('routes') if r['route_type']=='3'}
trips=collections.defaultdict(set)
for t in table('trips'):
 if t['route_id'] in routes:trips[t['shape_id']].add(t['route_id'])
sh=collections.defaultdict(list)
for r in table('shapes'):sh[r['shape_id']].append((int(r['shape_pt_sequence']),float(r['shape_pt_lon']),float(r['shape_pt_lat'])))
ids=list(sh)
lines=[s.LineString([xy(x,y) for _,x,y in sorted(sh[i])]) for i in ids]
tree=s.STRtree(lines)
def near(lat,lon):
 p=s.Point(xy(lon,lat)); d={}
 for j in tree.query(p,predicate='dwithin',distance=500):
  dist=p.distance(lines[j])
  for r in trips[ids[j]]:
   code,name=routes[r]
   if code not in d or dist<d[code][0]:d[code]=(dist,name)
 return [ [c,n,round(v)] for c,(v,n) in sorted(d.items(),key=lambda x:x[1][0])]
a=[]
for name,date,x,y,u,v,h,k,w in list(openpyxl.load_workbook(glob.glob(folder+'/*.xlsx')[0]).active.values)[1:]:
 if not name:continue
 a.append([name.strip(),date.day,str(h)[:5],str(k)[:5],[x,y,near(x,y)],[u,v,near(u,v)]])
json.dump(a,open('dist/blocos.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(a),len(routes),len(ids),len(trips.keys()-sh.keys()),sum(not b[4][2] for b in a),a[0][:4],a[0][4][2][:2])
