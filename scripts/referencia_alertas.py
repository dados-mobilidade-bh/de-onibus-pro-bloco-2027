import csv,io,zipfile,json,sys
z=zipfile.ZipFile(sys.argv[1])
def read(n):return csv.DictReader(io.TextIOWrapper(z.open(n+'.txt'),encoding='utf-8-sig'))
routes={r['route_short_name'].strip():[r['route_id'],r['agency_id']] for r in read('routes') if r['route_type']=='3'}
direction={r['shape_id']:r['direction_id'] for r in read('trips')}
json.dump([routes,direction],open('public/referencia.json','w'),separators=(',',':'))
