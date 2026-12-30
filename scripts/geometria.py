from bisect import bisect_left
from math import hypot

def indexes(shape, coords, distances):
    km = [p[0] for p in shape]
    assert all(x<=y for x,y in zip(km,km[1:]))
    def locate(d):
        j = max(1,min(len(km)-1,bisect_left(km,d)))
        return j-1+max(0,min(1,(d-km[j-1])/(km[j]-km[j-1] or 1)))
    # Use the feed's linear reference, including stops between vertices.
    if all(x is not None for x in distances) and all(a<b for a,b in zip(distances,distances[1:])) and distances[-1]<=km[-1]+0.01:
        return [round(locate(d),7) for d in distances]
    # For gaps, find the minimum-cost ordered chain of projections.
    prev=[(-1,0,None)]
    for (a,b),ref in zip(coords,distances):
        row=[];k=0;best=None
        for j,((d,x,y),(e,u,v)) in enumerate(zip(shape,shape[1:])):
            dx,dy=(u-x)*111195,(v-y)*104540
            ax,ay=(a-x)*111195,(b-y)*104540
            t=max(0,min(1,(ax*dx+ay*dy)/(dx*dx+dy*dy or 1)))
            pos=j+t
            while k<len(prev) and prev[k][0]<=pos:
                if best is None or prev[k][1]<best[1]:best=prev[k]
                k+=1
            if best is None:continue
            err=hypot(ax-t*dx,ay-t*dy)
            penalty=0 if ref is None else min(500,abs(d+t*(e-d)-ref)*500)
            row.append((pos,best[1]+err+penalty,best))
        prev=row
    item=min(prev,key=lambda x:x[1]);out=[]
    while item[2] is not None:
        out.append(round(item[0],7));item=item[2]
    return out[::-1]
