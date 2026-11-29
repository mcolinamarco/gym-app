import json,numpy as np,sys
from scipy.optimize import least_squares
rows=json.load(open(sys.argv[1]))
# points with skin offsets (mm): MCP palmar skin ~14 mm from joint centre, finger joints ~8, tips ~7
P_IDX=[1,4,10,7, 2,5,11,8, 3,6,12,9, 17,18,19,20]
OFF=np.array([14]*4+[8.5]*4+[7.5]*4+[6.5]*4)/1000
res=[]
for r in rows:
    L=np.array(r['L']); P=L[P_IDX]
    def f(x):
        a=np.array([np.sin(x[0]),np.cos(x[0])*np.cos(x[1]),np.cos(x[0])*np.sin(x[1])]); c=np.array([x[2],0,x[3]])
        d=P-c; t=d@a; dist=np.linalg.norm(d-np.outer(t,a),axis=1); return dist-(x[4]+OFF)
    best=None
    for u0 in [0.07,0.09,0.11]:
        for v0 in [0.02,0.035,0.05]:
            s=least_squares(f,[0.,0.,u0,v0,0.012],bounds=([-0.8,-0.8,0,-0.03,0.002],[0.8,0.8,0.2,0.12,0.05]))
            if best is None or s.cost<best.cost: best=s
    rms=np.sqrt(np.mean(best.fun**2))*1000; worst=np.abs(best.fun).max()*1000
    res.append(dict(i=r['i'],obj=r['obj'],rad=best.x[4]*1000,rms=rms,worst=worst,x=best.x.tolist()))
json.dump(res,open(sys.argv[2],'w'))
good=[q for q in res if q['rms']<3.5 and q['worst']<8 and 6<q['rad']<22]
print(len(good))
import collections; print(collections.Counter(q['obj'] for q in good))
for q in sorted(good,key=lambda q:q['rad']): print(q['i'],q['obj'],'diam %.0f mm'%(2*q['rad']),'rms %.1f worst %.1f'%(q['rms'],q['worst']))
