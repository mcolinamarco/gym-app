import sys,glob,collections,json; sys.path.insert(0,sys.argv[2])
from safepkl import load
import numpy as np
c=collections.Counter(); out=[]
for p in sorted(glob.glob(sys.argv[1]+'/**/*.pkl',recursive=True)):
    d=load(p); c[d['objName']]+=1
    out.append(dict(path=p,obj=d['objName'],J=np.asarray(d['handJoints3D']).tolist(),pose=np.asarray(d['handPose']).tolist(),beta=np.asarray(d['handBeta']).tolist(),objRot=np.asarray(d['objRot']).tolist(),objTrans=np.asarray(d['objTrans']).tolist(),frame=d.get('frame')))
print(c); json.dump(out,open(sys.argv[3],'w'))
print({k:(np.asarray(v).shape) for k,v in d.items() if hasattr(v,'__len__')})
