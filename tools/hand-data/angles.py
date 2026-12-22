import json,numpy as np,sys
from scipy.optimize import least_squares
D=json.load(open(sys.argv[1]))
F=[[1,2,3,17],[4,5,6,18],[10,11,12,19],[7,8,9,20]]
def frame(J):
    w=J[0]; u=J[4]-w; u/=np.linalg.norm(u); a=J[7]-J[1]; a-=u*(a@u); a/=np.linalg.norm(a)
    v=np.cross(a,u)
    # palmar: fingertips curl toward palm side
    if (J[18]-J[4])@v<0: v=-v
    return w,np.stack([u,a,v])
def ang(x,y): x=x/np.linalg.norm(x); y=y/np.linalg.norm(y); return np.degrees(np.arccos(np.clip(x@y,-1,1)))
def cyl(P,a0):
    def res(x):
        a=x[:3]/np.linalg.norm(x[:3]); c=x[3:6]; v=P-c; return np.linalg.norm(v-np.outer(v@a,a),axis=1)-x[6]
    c0=P.mean(0); s=least_squares(res,np.r_[a0,c0,0.025]); a=s.x[:3]/np.linalg.norm(s.x[:3]); return a,s.x[3:6],abs(s.x[6]),np.sqrt(np.mean(s.fun**2))
rows=[]
for i,d in enumerate(D):
    J=np.array(d['J']); w,R=frame(J); L=(J-w)@R.T  # local u,a,v
    fl=[]
    for f in F:
        b=[L[f[0]]-L[0]]+[L[f[k+1]]-L[f[k]] for k in range(3)]; fl.append([ang(b[k],b[k+1]) for k in range(3)])
    pts=L[[2,3,17,5,6,18,11,12,19,8,9,20]]
    a,c,r,rms=cyl(pts,np.array([0,1,0.]))
    axdev=ang(a,np.array([0,1,0])); axdev=min(axdev,180-axdev)
    t=[L[13],L[14],L[15],L[16]]
    tmcp=ang(t[1]-t[0],t[2]-t[1]); tip=ang(t[2]-t[1],t[3]-t[2])
    # thumb tip: distance from tip to index middle phalanx segment & middle finger middle phalanx
    def segd(p,a_,b_):
        ab=b_-a_; s=np.clip((p-a_)@ab/(ab@ab),0,1); return np.linalg.norm(p-(a_+s*ab))
    dI=segd(L[16],L[2],L[3]); dM=segd(L[16],L[5],L[6])
    rows.append(dict(i=i,obj=d['obj'],r=r*1000,rms=rms*1000,axdev=axdev,fl=fl,tmcp=tmcp,tip=tip,dI=dI*1000,dM=dM*1000,L=L.tolist(),c=c.tolist(),a=a.tolist()))
json.dump(rows,open(sys.argv[2],'w'))
sel=[r for r in rows if r['rms']<3.5 and 15<r['r']<32 and r['axdev']<35 and min(f[1] for f in r['fl'])>55]
print('selected',len(sel))
for r in sorted(sel,key=lambda r:r['r']):
    print('%3d %-22s R%4.1f rms%3.1f ax%3.0f | %s | thumb mcp%3.0f ip%3.0f | tip->idx %4.1f mid %4.1f'%(r['i'],r['obj'],r['r'],r['rms'],r['axdev'],' '.join('%3.0f/%3.0f/%3.0f'%tuple(f) for f in r['fl']),r['tmcp'],r['tip'],r['dI'],r['dM']))
