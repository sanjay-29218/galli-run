# Shared coachbuilder for the pro cars. Runs inside Blender:
#   Blender -b --python assets/source/vehicles/cars/maya.py -- out_dir [picture]
# A body is one smooth implicit surface: a traced side silhouette, a width
# profile over height and a plan curve. x = driver's left, y up, z forward, metres.
import bpy,bmesh,math,json,sys,os,time
import numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
try:import openvdb as vdb
except ImportError:import pyopenvdb as vdb # Blender 4.3 on the server
SOLVER='MANIFOLD' if bpy.app.version>=(4,5,0) else 'EXACT'
pi=math.pi
PAINT,PLAIN,METAL,HEAD,TAIL,MARK,GLASS,CLOTH,AMBER,WHITE,SIGN,TYRE,WIPER=1,0,2,3,4,5,6,7,8,9,10,11,12
DOOR=32 # added to the tag of whatever swings with the driver's door
T0=time.time()
def log(*a):print('[%5.1f]'%(time.time()-T0),*a,flush=True)
def rgb(h):
    c=np.array([h>>16,h>>8&255,h&255])/255
    return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)

# ---------- curves
def rounded(pts,n=7):
    """Closed polygon of (a,b,r): every corner becomes a quadratic arc with tangent length r."""
    out=[];m=len(pts)
    for i in range(m):
        p=np.array(pts[i][:2],float);r=pts[i][2] if len(pts[i])>2 else 0
        if r<=0:out.append(p);continue
        a=np.array(pts[i-1][:2],float)-p;b=np.array(pts[(i+1)%m][:2],float)-p
        la,lb=np.linalg.norm(a),np.linalg.norm(b)
        s=p+a/la*min(r,la*.499);e=p+b/lb*min(r,lb*.499)
        for t in np.linspace(0,1,n):out.append((1-t)**2*s+2*t*(1-t)*p+t*t*e)
    return np.array(out)
def spline(xs,ys):
    """Natural cubic through the points, held flat in slope beyond them."""
    xs=np.array(xs,float);ys=np.array(ys,float);n=len(xs);h=np.diff(xs)
    A=np.eye(n);b=np.zeros(n)
    for i in range(1,n-1):
        A[i,i-1:i+2]=h[i-1],2*(h[i-1]+h[i]),h[i];b[i]=6*((ys[i+1]-ys[i])/h[i]-(ys[i]-ys[i-1])/h[i-1])
    m=np.linalg.solve(A,b)
    def f(x):
        x=np.clip(x,xs[0],xs[-1]);i=np.clip(np.searchsorted(xs,x)-1,0,n-2)
        d=h[i];a=(xs[i+1]-x)/d;c=(x-xs[i])/d
        return a*ys[i]+c*ys[i+1]+((a**3-a)*m[i]+(c**3-c)*m[i+1])*d*d/6
    return f
def sdf(poly):
    poly=np.asarray(poly);nxt=np.roll(poly,-1,0)
    keep=np.linalg.norm(nxt-poly,axis=1)>1e-7;P,Q=poly[keep],nxt[keep]
    def f(a,b):
        best=np.full(a.shape,1e9);odd=np.zeros(a.shape,bool)
        for (px,py),(qx,qy) in zip(P,Q):
            ex,ey=qx-px,qy-py;wx,wy=a-px,b-py
            t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1)
            best=np.minimum(best,(wx-t*ex)**2+(wy-t*ey)**2)
            if ey:odd^=((py>b)!=(qy>b))&(a<px+(b-py)*ex/ey)
        return np.where(odd,-1,1)*np.sqrt(best)
    return f
def smax(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k
    return np.maximum(a,b)+h*h*h*k/6
def step(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)

# ---------- implicit solids
def grad(F,P,e=5e-4):
    g=np.stack([F(*(P+e*d).T)-F(*(P-e*d).T) for d in np.eye(3)],1)
    return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9),np.linalg.norm(g,axis=1)/(2*e)
def solid(F,lo,hi,h,mirror=True):
    lo=np.array(lo,float);hi=np.array(hi,float)
    if mirror:lo[0]=0
    n=np.ceil((hi-lo)/h).astype(int)+1
    ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]
    G=np.meshgrid(*ax,indexing='ij');V=F(*G)
    if mirror:V=np.concatenate([V[:0:-1],V],0);lo[0]=-ax[0][-1]
    g=vdb.FloatGrid(3*h);g.copyFromArray(np.clip(V,-3*h,3*h).astype(np.float32))
    p,t3,q=g.convertToPolygons(0,0)
    p=np.array(p)*h+lo
    for _ in range(3):
        n_,s=grad(F,p);p-=n_*np.clip(F(*p.T)/np.maximum(s,.3),-h/2,h/2)[:,None]
    q=np.array(q)
    a=p[q];nn=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);gn,_=grad(F,a.mean(1))
    if (nn*gn).sum()<0:q=q[:,::-1]
    F.bvh=BVHTree.FromPolygons([Vector(v) for v in p],q.tolist())
    return mesh(p,q.tolist())
def mesh(p,faces,name='m'):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(map(float,v)) for v in p],[],faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    return o
def copy(o):
    c=o.copy();c.data=o.data.copy();bpy.context.scene.collection.objects.link(c);return c
def apply(o,kind,**k):
    m=o.modifiers.new('x',kind)
    for a,b in k.items():setattr(m,a,b)
    with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o]):bpy.ops.object.modifier_apply(modifier='x')
    return o
def cut(o,c,how='DIFFERENCE'):return apply(o,'BOOLEAN',object=c,operation=how,solver=SOLVER)
def tris(o):return sum(len(p.vertices)-2 for p in o.data.polygons)
def thin(o,n):
    t=tris(o)
    return apply(o,'DECIMATE',ratio=n/t) if t>n else o
def prism(poly,axis,a,b):
    """Extrude a 2D outline. axis 0: (z,y) along x, 1: (x,z) along y, 2: (x,y) along z."""
    n=len(poly);v=[]
    for t in (a,b):
        for u,w in poly:v.append([(t,w,u),(u,t,w),(u,w,t)][axis])
    f=[list(range(n)),list(range(2*n-1,n-1,-1))]+[[i,i+n,(i+1)%n+n,(i+1)%n] for i in range(n)]
    o=mesh(v,f);bm=bmesh.new();bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm,faces=[x for x in bm.faces if len(x.verts)>4]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(o.data);bm.free();return o
def grow(poly,d):
    """Offset a closed outline outwards by d."""
    p=np.asarray(poly);area=np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1))
    e=np.roll(p,-1,0)-p;e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9)
    n=np.stack([e[:,1],-e[:,0]],1)*(1 if area>0 else -1)
    m=n+np.roll(n,1,0);m/=np.maximum((m*n).sum(1,keepdims=True),.35)
    return p+m*d

# ---------- parts list
def stack():
    f=sys._getframe(2);o=[]
    while f:o.append(f);f=f.f_back
    return o
class Car:
    def __init__(s,name):s.name=name;s.parts=[]
    def add(s,p,f,tag,color,normal=None,uv=None,pivot=(0,0,0),lod=1,far=False,smooth=.6,shade=1,keep=1.0,ao=True):
        """lod: the coarsest level that still shows it (0 own car, 1 traffic near, 2 middle, 3 far)."""
        p=np.asarray(p,float);col=rgb(color) if isinstance(color,int) else np.asarray(color,float)
        t=[]
        for q in f:
            for i in range(1,len(q)-1):t.append((q[0],q[i],q[i+1]))
        t=np.array(t,int)
        c=np.broadcast_to(col,(len(p),3)).copy() if col.ndim==1 else col
        s.parts.append(dict(set=getattr(s,'cur',''),p=p,t=t,tag=tag,c=c,n=normal,uv=np.zeros((len(p),2)) if uv is None else np.asarray(uv,float),
            pivot=pivot,lod=lod,smooth=smooth,keep=keep,ao=ao,line=max(f.f_lineno for f in stack() if f.f_code.co_filename.endswith(s.name+'.py') and f.f_code.co_name!='<module>') if any(f.f_code.co_filename.endswith(s.name+'.py') and f.f_code.co_name!='<module>' for f in stack()) else [f.f_lineno for f in stack() if f.f_code.co_name=='<module>'][0]));return s.parts[-1]
    def obj(s,o,tag,color,**k):
        return s.add([v.co[:] for v in o.data.vertices],[list(p.vertices) for p in o.data.polygons],tag,color,**k)
    def liner(s,sd,width,z,wy,r,x0,low,n=13):
        """Closes one wheel house towards the cabin: a dark arch from x0 out to the skin, and its inner wall."""
        a0=math.asin(np.clip((low-wy)/r,-1,1));a=np.linspace(a0,pi-a0,n);y,l=wy+r*np.sin(a),z+r*np.cos(a)
        out=width(y,l)-.024;V=np.r_[np.c_[np.full(n,sd*x0),y,l],np.c_[sd*out,y,l]]
        for f in ([[i,i+1,n+i+1,n+i][::sd] for i in range(n-1)],[list(range(n))[::-sd]]):
            m=V[f[0]];k=np.cross(m[1]-m[0],m[2]-m[0]);want=np.array([sd,0,0]) if len(f)==1 else np.array([0,wy,z])-[0,m[0][1],m[0][2]]
            s.add(V,[q[::-1] for q in f] if k@want<0 else f,PLAIN,0x0c0d0e,keep=2,smooth=.8)
    def both(s,make):
        for side in (1,-1):make(side)

# ---------- primitives, all as (points, faces)
def move(g,at=(0,0,0),rx=0,ry=0,rz=0,scale=(1,1,1)):
    M=(Matrix.Translation(at)@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X'))
    M=np.array(M);return g[0]*np.array(scale)@M[:3,:3].T+M[:3,3],g[1]
def flip(g):return g[0]*[-1,1,1],[list(f)[::-1] for f in g[1]]
def rbox(w,h,d,r=.01,n=2,cut=1):
    """Box with truly round edges."""
    size=np.array([w,h,d])/2;r=min(r,*(size*.999));inner=size-r;P=[];F=[]
    def axis(i):
        a=[-1+j/n for j in range(n)]
        return [(-inner[i],t) for t in a]+[(-inner[i]+2*inner[i]*j/cut,0) for j in range(cut+1)]+[(inner[i],(j+1)/n) for j in range(n)]
    for k in range(3):
        i,j=(k+1)%3,(k+2)%3;A,B=axis(i),axis(j)
        for s in (-1,1):
            b=len(P)
            for ca,ta in A:
                for cb,tb in B:
                    d_=np.zeros(3);d_[k]=s;d_[i]=math.tan(ta*pi/4);d_[j]=math.tan(tb*pi/4);d_/=np.linalg.norm(d_)
                    c=np.zeros(3);c[k]=s*inner[k];c[i]=ca;c[j]=cb;P.append(c+d_*r)
            m=len(B)
            for x in range(len(A)-1):
                for y in range(m-1):
                    q=[b+x*m+y,b+(x+1)*m+y,b+(x+1)*m+y+1,b+x*m+y+1];F.append(q if s>0 else q[::-1])
    return weld(np.array(P),F)
def cube(w,h,d):
    v=np.array([(x,y,z) for x in (-w/2,w/2) for y in (-h/2,h/2) for z in (-d/2,d/2)])
    return v,[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]
def weld(P,F,e=1e-5):
    k=np.round(P/e).astype(np.int64);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    out=[]
    for f in F:
        q=[int(inv[v]) for v in f];q=[v for j,v in enumerate(q) if v!=q[j-1]]
        if len(set(q))>2:out.append(q)
    return P[i],out
def tube(path,r,n=6,closed=False,flat=None,up=None):
    """Sweep a circle, or a list of (across, out) section points, along a path."""
    P=np.asarray(path,float);m=len(P)
    sec=np.array([[math.cos(a)*r,math.sin(a)*r] for a in np.arange(n)*2*pi/n]) if flat is None else np.asarray(flat,float)
    n=len(sec);V=[];ref=None
    for i in range(m):
        t=(P[(i+1)%m]-P[i-1]) if closed else P[min(i+1,m-1)]-P[max(i-1,0)]
        t/=np.linalg.norm(t)+1e-12
        if up is not None:b=np.asarray(up[i] if np.ndim(up)>1 else up,float)
        else:b=ref if ref is not None else np.eye(3)[np.argmin(np.abs(t))]
        b=b-t*(b@t);b/=np.linalg.norm(b)+1e-12;ref=b;a=np.cross(b,t)
        for u,w in sec:V.append(P[i]+a*u+b*w)
    F=[[i*n+j,((i+1)%m)*n+j,((i+1)%m)*n+(j+1)%n,i*n+(j+1)%n][::-1] for i in range(m if closed else m-1) for j in range(n)]
    if not closed:F+=[list(range(n)),list(range((m-1)*n,m*n))[::-1]]
    return np.array(V),F
def lathe(prof,n,at=(0,0,0),side=1,phase=0):
    """Revolve (radius, out) round the x axis; out points away from the car."""
    V=[];m=len(prof)
    for i in range(n):
        a=phase+2*pi*i/n
        for r,u in prof:V.append((at[0]+side*u,at[1]+r*math.sin(a),at[2]+r*math.cos(a)))
    F=[[i*m+j,i*m+j+1,((i+1)%n)*m+j+1,((i+1)%n)*m+j][::side] for i in range(n) for j in range(m-1)]
    return np.array(V),F
def settle(o,F,inset):
    """Bring a coarse skin back to the true body, a little inside it, so that glass and lamps lie clear on top."""
    p=np.array([v.co[:] for v in o.data.vertices])
    for _ in range(8):n,s=grad(F,p,2e-3);p-=n*np.clip((F(*p.T)+inset)/np.maximum(s,.3),-.03,.03)[:,None]
    o.data.vertices.foreach_set('co',p.ravel().astype(np.float32));o.data.update();return o
def far_wheel(car,fr,sd,wy,z,k,lv):
    """The light levels have no wheel houses: the wheel stands just proud of the skin, before a dark arch."""
    n=12 if lv==2 else 6;x=abs(fr.lift([(z,wy+k*.7)],0)[0][0])-.045;c=(sd*x,wy,z);o=dict(keep=2,pivot=c)
    tread=[(0,-.10),(k,-.10),(k,.05),(k*.93,.07),(k*.66,.075)] if lv==2 else [(k,-.03),(k,.06),(k*.66,.075)]
    a=[car.add(*lathe(tread,n,c,sd),TYRE,0x1a1a1b,**o),car.add(*lathe([(k*.66,.072),(0,.060)],n,c,sd),METAL,0x7d8083,**o)]
    if lv==2:
        r=k*1.13;P,f,_=fr.patch([(z+r*math.cos(t),wy+r*math.sin(t)) for t in np.linspace(0,pi,11)],.010,.25);a.append(car.add(P,f,PLAIN,0x0c0d0e,ao=False,keep=2))
    for q in a:q['only']=(lv,)
def ball(r,n=12):
    prof=[(math.sin(t)*1,-math.cos(t)) for t in np.linspace(0,pi,n//2+1)]
    return move(lathe(prof,n),scale=(r,r,r) if np.isscalar(r) else r)

# ---------- patches lying on the body
def fprism(fr,poly,a,b):
    """Prism of an outline in a frame, from a to b along its view direction."""
    p=np.asarray(poly,float);n=len(p);B=fr.o+p[:,:1]*fr.u+p[:,1:]*fr.v
    o=mesh(np.r_[B+a*fr.d,B+b*fr.d],[list(range(n)),list(range(2*n-1,n-1,-1))]+[[i,i+n,(i+1)%n+n,(i+1)%n] for i in range(n)])
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=[x for x in bm.faces if len(x.verts)>4])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();return o
class Frame:
    """2D outline space looking along an axis. at(a,b) + t*dir hits the body from outside."""
    def __init__(s,F,origin,u,v,d,far=1.2):
        s.F,s.o,s.u,s.v,s.d,s.far=F,*[np.array(x,float) for x in (origin,u,v,d)],far
    def lift(s,q,offset=0):
        q=np.asarray(q,float);B=s.o+q[:,:1]*s.u+q[:,1:]*s.v;D=Vector(s.d);t=np.zeros(len(q));miss=[]
        for i,b in enumerate(B):
            h=s.F.bvh.ray_cast(Vector(b-s.far*s.d),D,2*s.far)
            if h[0] is None:
                n=s.F.bvh.find_nearest(Vector(b));miss.append(i);t[i]=(np.array(n[0])-b)@s.d
            else:t[i]=h[3]-s.far
        lo=t-.03;hi=t+max(.03,-offset*2.5+.03)
        for _ in range(13):
            m=(lo+hi)/2;f=s.F(*(B+m[:,None]*s.d).T)-offset;lo=np.where(f>0,m,lo);hi=np.where(f>0,hi,m)
        out=B+hi[:,None]*s.d
        if miss:log('missed the body',len(miss),np.round(B[miss[0]],2))
        return out
    def patch(s,poly,offset=0,grid=.05):
        poly=resample(poly,grid*1.2);g=sdf(poly);a=np.arange(poly[:,0].min(),poly[:,0].max(),grid)+grid/2;b=np.arange(poly[:,1].min(),poly[:,1].max(),grid)+grid/2
        A,B=[m.ravel() for m in np.meshgrid(a,b)];k=g(A,B)<-grid*.45;pts=[Vector(p) for p in poly]+[Vector(p) for p in zip(A[k],B[k])]
        n=len(poly);v,_,f,*_=delaunay_2d_cdt(pts,[(i,(i+1)%n) for i in range(n)],[],1,1e-6)
        v=np.array([p[:] for p in v]);P=s.lift(v,offset)
        f=[list(x) for x in f];q=P[f[0]];
        if np.cross(q[1]-q[0],q[2]-q[0])@s.d>0:f=[x[::-1] for x in f]
        return P,f,v
    def path(s,poly,offset=0,gap=.03,closed=True):
        q=resample(poly,gap,closed);P=s.lift(q,offset);return P,grad(s.F,P)[0]
def resample(poly,gap,closed=True):
    out=[];n=len(poly);poly=np.asarray(poly,float)
    for i in range(n if closed else n-1):
        a,b=poly[i],poly[(i+1)%n];k=max(1,int(round(np.linalg.norm(b-a)/gap)))
        out+=[a+(b-a)*j/k for j in range(k)]
    if not closed:out.append(poly[-1])
    q=np.array(out);keep=np.linalg.norm(q-np.roll(q,1,0),axis=1)>.002;return q[keep]

# ---------- finishing
def smooth_normals(p,t,angle):
    fn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);ar=np.linalg.norm(fn,axis=1,keepdims=True);un=fn/np.maximum(ar,1e-12)
    # weld by position, then split where the crease is sharper than the angle
    _,inv=np.unique(np.round(p*2e4).astype(np.int64),axis=0,return_inverse=True);inv=inv.ravel()
    at={}
    for i,tri in enumerate(t):
        for v in tri:at.setdefault(int(inv[v]),[]).append(i)
    c=math.cos(angle);out=np.zeros((len(t),3,3))
    for k,fs in at.items():at[k]=np.array(fs)
    for i,tri in enumerate(t):
        for j,v in enumerate(tri):
            fs=at[int(inv[v])];near=fs[un[fs]@un[i]>c];s=fn[near].sum(0);l=np.linalg.norm(s);out[i,j]=s/l if l>1e-12 else un[i]
    return out
# Detail atlas, 2048 square, metres to pixels. Side and top run along the car; ends are mirrored.
PX=2048/3.6
class Atlas:
    # chart: 1 side (z,y), 2 top (z,|x|), 3 front (|x|,y), 4 rear (|x|,y)
    at={1:(0,0,-1.8,.12),2:(0,762,-1.8,0),3:(0,1212,0,.12),4:(480,1212,0,.12)}
    def __init__(s,k=1):
        s.k=k;s.h=np.zeros((2048,2048),np.float32);s.dark=np.zeros((2048,2048),np.float32)
    def px(s,chart,p):
        x,y,a,b=s.at[chart];q=PX*s.k;return np.stack([x+(p[:,0]-a)*q,y+(p[:,1]-b)*q],1)
    def uv(s,chart,p):
        q={1:p[:,[2,1]],2:np.stack([p[:,2],np.abs(p[:,0])],1)}.get(chart,np.stack([np.abs(p[:,0]),p[:,1]],1))
        return s.px(chart,q)/2048
    def _dist(s,chart,poly,closed,pad):
        P=s.px(chart,np.asarray(poly,float));x0,y0=np.maximum(np.floor(P.min(0)-pad).astype(int),0);x1,y1=np.minimum(np.ceil(P.max(0)+pad).astype(int),2047)
        yy,xx=np.mgrid[y0:y1+1,x0:x1+1]+.5;best=np.full(xx.shape,1e9)
        for i in range(len(P) if closed else len(P)-1):
            a,b=P[i],P[(i+1)%len(P)];e=b-a;t=np.clip(((xx-a[0])*e[0]+(yy-a[1])*e[1])/max(e@e,1e-9),0,1)
            best=np.minimum(best,(xx-a[0]-t*e[0])**2+(yy-a[1]-t*e[1])**2)
        return (slice(y0,y1+1),slice(x0,x1+1)),np.sqrt(best),(xx,yy,P)
    def line(s,chart,poly,closed=False,width=.0045,dark=.9,depth=1.0):
        w=width*PX*s.k/2;at,d,_=s._dist(chart,poly,closed,6)
        s.h[at]=np.minimum(s.h[at],-depth*np.clip(1.6-d/max(w,.8),0,1.6)/1.6);s.dark[at]=np.maximum(s.dark[at],dark*np.clip(w+.75-d,0,1))
    def area(s,chart,poly,height=0,dark=0,edge=.004):
        at,d,(xx,yy,P)=s._dist(chart,poly,True,8);d=np.where(sdf(P)(xx,yy)<0,-d,d);e=edge*PX*s.k
        m=np.clip(.5-d/e,0,1);s.h[at]+=height*m;s.dark[at]=np.maximum(s.dark[at],dark*np.clip(.5-d,0,1))
    def save(s,path):
        g=lambda ax:np.roll(s.h,-1,ax)-np.roll(s.h,1,ax)
        im=np.stack([np.clip(.5-.5*g(1),0,1),np.clip(.5-.5*g(0),0,1),1-s.dark],-1);(np.round(im*255).astype(np.uint8)).tofile(path)
def finish(car,F,levels,ao_rays=28,atlas=None):
    """Decimate per level, set normals (exact on the body), bake occlusion, return arrays."""
    log('occluders');V=[];T=[]
    for q in car.parts:
        if q['tag']&31==GLASS or q['lod']<1 or not q['ao'] or q['set']:continue
        T+=(q['t']+sum(map(len,V))).tolist();V.append(q['p'])
    allv=np.concatenate(V);bvh=BVHTree.FromPolygons([Vector(v) for v in allv],T)
    rng=np.random.default_rng(3);out={}
    dirs=rng.normal(size=(ao_rays,3));dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
    cache={};bad=[0];blame=[]
    def occ(p,n,lift=.006):
        if not np.isfinite(n).all() or abs(n@n-1)>.1:bad[0]+=1;return .6
        k=(tuple(np.round(p,3)),tuple(np.round(n,1)),lift)
        if k in cache:return cache[k]
        o=Vector(p+n*lift);s=w=0
        for d in dirs:
            c=float(d@n)
            e=d if c>0 else -d;c=abs(c)
            w+=c;hit=bvh.ray_cast(o,Vector(e),.6)
            if hit[0] is None:
                # the road below also hides light, softly
                if e[1]<0:s+=c*.55
                else:s+=c
            else:s+=c*min(1,(hit[3]/.6))**1.2*.7
        cache[k]=s/w;return s/w
    for lv,ratio in levels:
        tally={}
        P=[];N=[];C=[];U=[];R=[];I=[];count=0
        for q in car.parts:
            if q['lod']<lv or q.get('only') is not None and lv not in q['only']:continue
            p,t,n,uv,c=q['p'],q['t'],q['n'],q['uv'],q['c'];want=len(t)*(q['ratio'][lv] if 'ratio' in q else ratio if q['keep']>=1 else 1)
            if want<len(t)-2 and len(t)>24:
                o=mesh(p,t.tolist());l=o.data.uv_layers.new(name='u');a=np.zeros(len(o.data.loops)*2)
                vi=np.zeros(len(o.data.loops),int);o.data.loops.foreach_get('vertex_index',vi);l.data.foreach_set('uv',uv[vi].ravel())
                ca=o.data.color_attributes.new('c','FLOAT_COLOR','POINT');ca.data.foreach_set('color',np.c_[c,np.ones(len(c))].ravel())
                thin(o,int(want));m=o.data
                m.calc_loop_triangles();t=np.array([x.vertices[:] for x in m.loop_triangles]);p=np.array([v.co[:] for v in m.vertices])
                a=np.zeros(len(m.loops)*2);m.uv_layers[0].data.foreach_get('uv',a);vi=np.zeros(len(m.loops),int);m.loops.foreach_get('vertex_index',vi)
                uv=np.zeros((len(p),2));uv[vi]=a.reshape(-1,2);c2=np.zeros(len(p)*4);m.color_attributes[0].data.foreach_get('color',c2);c=c2.reshape(-1,4)[:,:3];n=None
                bpy.data.objects.remove(o)
            if not len(t):continue
            fa=np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1);t=t[fa>1e-9]
            if not len(t):continue
            ln=smooth_normals(p,t,q['smooth'])
            own=F if q.get('body') else q.get('skin')
            if own:
                d=np.abs(own(*p.T));g,_=grad(own,p,2e-3);on=d<(.0025 if q.get('body') else .012)
                for i,tri in enumerate(t):
                    fn=np.cross(p[tri[1]]-p[tri[0]],p[tri[2]]-p[tri[0]]);fn/=np.linalg.norm(fn)+1e-12
                    for j,v in enumerate(tri):
                        if on[v] and g[v]@fn>.75:ln[i,j]=g[v]
            import inspect;tally[q['line']]=tally.get(q['line'],0)+len(t);was=bad[0]
            seen={};chart=np.zeros(len(t),int)
            if q.get('body') and atlas and lv<2:
                fn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
                chart=1+np.argmax(np.stack([np.abs(fn[:,0]),fn[:,1]*.93,fn[:,2],-fn[:,2]],1),1)
                uvs={c:atlas.uv(c,p) for c in (1,2,3,4)}
            for i,tri in enumerate(t):
                for j,v in enumerate(tri):
                    k=(int(v),int(chart[i]))+tuple(np.round(ln[i,j],2))
                    if k not in seen:
                        seen[k]=count;count+=1;P.append(p[v]);N.append(ln[i,j]);U.append(uvs[chart[i]][v] if chart[i] else uv[v])
                        a=occ(p[v],ln[i,j],.03 if own else .006) if q['ao'] else 1 # paint ignores the lamp or badge lying on it
                        if q.get('skin'):a=max(a,.84) # few large triangles: a dark corner would smear
                        if q.get('body') and p[v][1]>.3:a=max(a,.66)
                        C.append(np.r_[c[v],.18+.82*min(1,a*1.12)]);R.append((q['tag'],chart[i],0,0) if chart[i] else (q['tag'],*q['pivot']))
                    I.append(seen[k])
            if q['set']:R[len(R)-len(seen):]=[(r[0]+128*(1+'mca'.index(q['set'])),*r[1:]) for r in R[len(R)-len(seen):]] # parts only one variant wears
            if bad[0]>was:blame.append(q['line'])
        log('  most',sorted(tally.items(),key=lambda x:-x[1])[:14]);log('  bad',sorted(set(blame)));blame.clear()
        out[lv]=dict(p=np.array(P),n=np.array(N),c=np.array(C),uv=np.array(U),r=np.array(R),i=np.array(I))
        log('level',lv,len(I)//3,'triangles',count,'vertices',bad[0],'bad normals')
    return out
def export(out,levels,path,meta):
    os.makedirs(path,exist_ok=True);head=dict(meta,levels=[]);blob=b''
    for lv,m in levels.items():
        e=dict(level=lv,vertices=len(m['p']),indices=len(m['i']))
        for k,t in (('p',np.float32),('n',np.float32),('c',np.float32),('uv',np.float32),('r',np.float32),('i',np.uint32)):
            e[k]=len(blob);blob+=m[k].astype(t).tobytes()
        head['levels'].append(e)
    open(os.path.join(path,out+'.json'),'w').write(json.dumps(head));open(os.path.join(path,out+'.bin'),'wb').write(blob)

# ---------- a quick studio, only to judge shape
def studio(m,views,path,paint=(.8,.8,.8),size=(960,640)):
    if os.environ.get('NO_STUDIO'):return
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
    sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE' if bpy.app.version[0]>4 else 'CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=True;sc.render.resolution_x,sc.render.resolution_y=size;sc.eevee.taa_render_samples=16
    sc.view_settings.view_transform='AgX'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background']
    # a sky band and a dark horizon make highlights that show every dent
    tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');cr=nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs[1],cr.inputs[0]);nt.links.new(cr.outputs[0],bg.inputs[0])
    e=cr.color_ramp.elements;e[0].position=0;e[0].color=(.05,.045,.04,1);e[1].position=1;e[1].color=(.55,.7,1,1)
    for x,c in ((.02,(.12,.11,.1,1)),(.09,(.9,.9,.88,1))):
        q=e.new(x);q.color=c
    P=m['p'];tag=m['r'][:,0].astype(int)&31;tri=m['i'].reshape(-1,3);kinds={}
    for i,t in enumerate(tri):kinds.setdefault(tag[t[0]],[]).append(t)
    for k,ts in kinds.items():
        me=bpy.data.meshes.new('v');me.from_pydata([tuple(map(float,v)) for v in P],[],[tuple(map(int,t)) for t in ts]);me.update()
        me.normals_split_custom_set_from_vertices([tuple(map(float,v)) for v in m['n']])
        ca=me.color_attributes.new('c','FLOAT_COLOR','POINT');c=m['c'].copy();c[:,:3]*=c[:,3:]
        if k==PAINT:c[:,:3]*=paint
        c[:,3]=1;ca.data.foreach_set('color',c.ravel())
        o=bpy.data.objects.new('v',me);sc.collection.objects.link(o);mat=bpy.data.materials.new('x');mat.use_nodes=True;b=mat.node_tree.nodes['Principled BSDF']
        at=mat.node_tree.nodes.new('ShaderNodeVertexColor');at.layer_name='c';mat.node_tree.links.new(at.outputs[0],b.inputs['Base Color'])
        b.inputs['Roughness'].default_value={PAINT:.22,METAL:.3,GLASS:.03,HEAD:.08,TAIL:.1,AMBER:.1,WHITE:.1}.get(k,.65)
        if k==METAL:b.inputs['Metallic'].default_value=.9
        if k==PAINT:b.inputs['Coat Weight'].default_value=1
        if k==GLASS:b.inputs['Alpha'].default_value=.38;mat.surface_render_method='BLENDED'
        me.materials.append(mat)
    fl=bpy.data.meshes.new('f');fl.from_pydata([(-9,0,-9),(9,0,-9),(9,0,9),(-9,0,9)],[],[(0,3,2,1)]);fo=bpy.data.objects.new('f',fl);sc.collection.objects.link(fo)
    fm=bpy.data.materials.new('f');fm.use_nodes=True;fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.16,.155,.15,1);fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9;fl.materials.append(fm)
    sun=bpy.data.lights.new('s','SUN');sun.energy=3.2;sun.angle=.03;so=bpy.data.objects.new('s',sun);sc.collection.objects.link(so)
    so.rotation_mode='QUATERNION';so.rotation_quaternion=Vector((-.5,-1,-.55)).to_track_quat('-Z','Y')
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
    for i,(eye,at,lens) in enumerate(views):
        f=(Vector(at)-Vector(eye)).normalized();r=f.cross(Vector((0,1,0))).normalized();u=r.cross(f)
        co.matrix_world=Matrix.Translation(eye)@Matrix((r,u,-f)).transposed().to_4x4();cam.lens=lens
        sc.render.filepath='%s-%d.png'%(path,i);bpy.ops.render.render(write_still=True)
    log('pictures')
def clear():
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
