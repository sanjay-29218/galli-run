import sys,os,json,gzip,base64
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# Blender 4.3 may lack the optional volume module. These models only use
# the polygon primitives of carlib, never its volume conversion functions.
import importlib.util
if importlib.util.find_spec('openvdb') is None:
    import types
    sys.modules['openvdb']=types.ModuleType('openvdb')
import body as b
from carlib import studio,np,rgb,clear,log
args=sys.argv[sys.argv.index('--')+1:]
out=args.pop(0)
for name in args:
    clear()
    src=[]
    for lv in range(4):
        if name in ('pipal','neel'):b.bus(lv,name=='neel')
        elif name=='bijuli':b.tempo(lv)
        else:b.truck(lv,name=='sindhu')
        p=b.car.parts
        log(name,lv,sum(len(a['t']) for a in p))
        src.append([[q['tag'],q['pivot'],q['smooth'],q['p'].round(6).tolist(),q['t'].tolist(),q['c'][0].round(6).tolist(),q['uv'].round(6).tolist()] for q in p])
        if lv==0:
            metadata=b.meta
            pos=[];col=[];tri=[];rig=[];count=0
            for q in p:
                pos.append(q['p']);col.append(np.c_[q['c'],np.ones(len(q['p']))])
                tri.append(q['t']+count);count+=len(q['p']);rig.append(np.full((len(q['p']),1),q['tag']))
    with open(out+'/'+name+'.json','w') as f:
        json.dump([metadata,base64.b64encode(gzip.compress(json.dumps(src,separators=(',',':')).encode(),compresslevel=3)).decode()],f)
    if os.environ.get("MESH_ONLY"):continue
    P=np.concatenate(pos);t=np.concatenate(tri)
    fn=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]])
    N=np.zeros_like(P)
    for i in range(3):np.add.at(N,t[:,i],fn)
    N/=np.maximum(1e-9,np.linalg.norm(N,axis=1,keepdims=True))
    model=dict(p=P,n=N,r=np.concatenate(rig),c=np.concatenate(col),i=t)
    k={'pipal':1,'neel':.88,'bijuli':.43,'sindhu':.78,'makar':.78}[name]
    at=(0,1.5 if name!='bijuli' else .95,0)
    views=[((-18*k,2.15,.4),at,53),((9*k,2.04,12*k),at,48),((7*k,2.31,-12*k),at,47)]
    if os.environ.get('PAIR'):
        views=[views[0] if name=='sindhu' else ((-9*k,2,12*k),at,46) if name=='neel' else views[1]]
    studio(model,views,out+'/'+name,rgb({'pipal':0x09833f,'neel':0x155aa8,'bijuli':0x067446}.get(name,0x18688c)),(820,518))
