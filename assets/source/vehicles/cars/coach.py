# What every pro car shares after the taxi: shell with a cabin, glazing, wheels,
# lamps, plates, interior, far levels. A car file gives the shapes, all in metres.
from carlib import *
BLACK,RUBBER=0x17191c,0x121315
PAINTED=0xffffff
def turn(pts,z=0,y=0):return [(p[0]+z,p[1]+y,*p[2:]) for p in pts]
def rect(x0,x1,y0,y1,r=.01,n=4):return rounded([(x0,y0,r),(x1,y0,r),(x1,y1,r),(x0,y1,r)],n)
def flipx(poly):return np.asarray(poly)[::-1]*[-1,1]
def ground(sil,prof,plan,cab,belt,shift,k=.07,arches=(),crease=(),drop=lambda x,y,z:0,sill=(.545,.465,.007)):
    """The usual body: side silhouette, half width over height, plan curves of body and cabin."""
    si=sdf(rounded(sil));pr=spline(*prof);pl=spline(*plan);cb=spline(*cab)
    def width(y,z):
        w=pr(y)*pl(z)*(1+(cb(z)/pl(z)-1)*step(belt-.02,belt+.22,y))
        w=w-sill[2]*step(sill[0],sill[1],y)
        for c0,c1,z0,z1,a in crease: # a fold running from (z0,c0) to (z1,c1)
            c=c0+(c1-c0)*np.clip((z-z0)/(z1-z0),0,1)
            w=w-a*np.tanh((y-c)/.012)*step(-.10,0,-(np.abs(y-c)-.10))*step(z0-.12,z0+.12,z)*step(z1+.12,z1-.12,z)
        for az,ay,r,a,s in arches:
            d=np.hypot(z-az,y-ay)-r;w=w+a*np.exp(-(np.maximum(d,0)/s)**2)*step(ay-.05,ay+.06,y)
        return w
    def F(x,y,z):
        kk=k(y,z) if callable(k) else k
        return smax((np.abs(x)-width(y,z))*.965,si(z+shift(x,y,z),y+drop(np.abs(x),y,z)),kk)
    F.width=width
    return F
class Coach:
    def __init__(s,name,F,axles,wy,R,track,box,cut=2.2):
        s.name,s.F,s.axles,s.wy,s.R,s.track,s.box=name,F,axles,wy,R,track,box
        s.car=Car(name);s.car.name=name
        s.L=Frame(F,(0,0,0),(0,0,1),(0,1,0),(-1,0,0),1.6);s.Rt=Frame(F,(0,0,0),(0,0,1),(0,1,0),(1,0,0),1.6);s.sides=((1,s.L),(-1,s.Rt))
        s.front=Frame(F,(0,0,0),(1,0,0),(0,1,0),(0,0,-1),3.2);s.rear=Frame(F,(0,0,0),(1,0,0),(0,1,0),(0,0,1),3.2);s.top=Frame(F,(0,0,0),(1,0,0),(0,0,1),(0,-1,0),2.8)
    def wear(s,k):
        """Parts added from here on belong to one variant only (m, c, a); '' is for all of them."""
        s.car.cur=k
    def laid(s,fr,g,tag,col,lifts=(.020,.036),levels=(2,3)):
        for lv,lift,grid in ((2,lifts[0],.25),(3,lifts[1],.9)):
            if lv in levels:P,f,_=fr.patch(np.asarray(g),lift,grid);s.car.add(P,f,tag,col,ao=False,keep=2)['only']=(lv,)
    def slope(s,a,b):
        a,b=np.array([0,a[1],a[0]]),np.array([0,b[1],b[0]]);v=(b-a)/np.linalg.norm(b-a);n=np.cross((1,0,0),v)
        if abs(n[1])>.2:n*=np.sign(n[1])
        else:n*=np.sign(n[2])*np.sign(a[2])
        f=Frame(s.F,a,(1,0,0),v,-n,.5);f.h=np.linalg.norm(b-a);return f
    def corner(s,side,end,turn_=.8):
        """Looks at a corner of the car; the across axis is |x|*c - end*z*q, growing outwards."""
        c,q=turn_,math.sqrt(1-turn_**2)
        f=Frame(s.F,(0,0,0),(side*c,0,-end*q),(0,1,0),(-side*q,0,-end*c),3.2);f.a=lambda x,z:x*c-end*z*q;return f
    def shell(s,windows,screens,door,holes=(),room=None,wall=.030,cell=.0125,n=9400,wells=(.05,.035),front_wall=None,ratio1=.30,floor=.215):
        """windows: {name:(outline, in the driver's door?)}, screens: [(frame, outline)], holes: [(frame, outline, a, b)]."""
        F=s.F;w,h,zr,zf=s.box;lo,hi=(-w,.10,zr),(w,h,zf)
        hull=solid(F,lo,hi,cell);thin(hull,n);log(tris(hull),'hull')
        rm=sdf(rounded(room));s.inner=inner=lambda x,y,z:np.maximum(F(x,y,z)+wall,rm(z,y))
        cav=solid(inner,(-w,.15,zr),(w,h,zf),.024);thin(cav,1500);sh=cut(hull,cav)
        for sd in (1,-1):
            for z,m in zip(s.axles,wells):
                r=s.R+m;ring=[(r*math.cos(a)+z,s.wy+r*math.sin(a)) for a in np.arange(40)*2*pi/40]
                sh=cut(sh,prism(ring,0,(s.track-.24)*sd,(w+.2)*sd))
        for sd,fr in s.sides:
            for g,_ in windows.values():sh=cut(sh,fprism(fr,g,-1.4,-.42))
        for fr,g in screens:sh=cut(sh,fprism(fr,g,-.28,.17))
        for fr,g,a,b in holes:sh=cut(sh,fprism(fr,g,a,b))
        dc=copy(sh);leaf=cut(dc,fprism(s.Rt,grow(door,-.0024),-1.4,-.46),'INTERSECT');sh=cut(sh,fprism(s.Rt,grow(door,.0024),-1.4,-.46))
        for o in (sh,leaf): # a clean edge where the paint ends
            bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,floor,0),plane_no=(0,1,0));bm.to_mesh(o.data);bm.free()
        log('cut',tris(sh),tris(leaf));s.windows,s.screens,s.door=windows,screens,door
        s.split(sh,0,ratio1,floor);s.split(leaf,DOOR,ratio1,floor);log('split')
        s.houses=[(z,s.R+m+.018) for z,m in zip(s.axles,wells)]
        for sd in (1,-1):
            for z,m in zip(s.axles,wells):s.car.liner(sd,F.width,z,s.wy,s.R+m+.018,s.track-.237,max(floor-.02,.12))
    def split(s,o,extra,ratio1,floor):
        P=np.array([v.co[:] for v in o.data.vertices]);f=np.array([t for p in o.data.polygons for t in [[p.vertices[0],p.vertices[i],p.vertices[i+1]] for i in range(1,len(p.vertices)-1)]])
        d=s.F(*P.T);dc=np.abs(s.inner(*P.T));c=P[f].mean(1);skin=(np.abs(d[f])<.004).all(1);lin=(dc[f]<.006).all(1)&~skin
        n=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        under=(c[:,1]<floor)|(n[:,1]<-.9)&(c[:,1]<floor+.15)
        well=~skin&~lin&(np.min([np.hypot(c[:,2]-z,c[:,1]-s.wy) for z in s.axles],0)<s.R+.075);ends=~skin&~lin&((c[:,2]>s.nose)|(c[:,2]<s.stern))
        def give(m,tag,color,r0,r1,**k):
            if m.any():
                u,inv=np.unique(f[m],return_inverse=True);q=s.car.add(P[u],inv.reshape(-1,3),tag+extra,color,lod=1);q['ratio']={0:r0,1:r1};q.update(k)
        give(skin&~under,PAINT,PAINTED,1,ratio1,body=True)
        give((skin&under)|well|ends|(~skin&~lin&(c[:,1]<floor+.09)),PLAIN,0x101113,.5,.25)
        give(~skin&~lin&~well&~ends&~under&(c[:,1]>=floor+.09),PAINT,0x6a6a6a,1,.5)
        roof=lin&(c[:,1]>s.belt+.18);low=lin&(c[:,1]<s.floor+.07)
        for m,col in ((roof,0xb9b4a8),(low,0x232325),(lin&~roof&~low,s.trim)):give(m,CLOTH,col,.6,.3)
    # ---------- glass and trim
    def seal(s,fr,g,w,t,tag=0,gap=.075,off=-.001,color=RUBBER,inset=.35,ratio1=.2,kind=PLAIN):
        p,n=fr.path(grow(g,-w*inset),off,gap);sec=[(-w/2,-.008),(w/2,-.008),(w/2,t*.6),(0,t*1.1),(-w/2,t*.6)]
        q=s.car.add(*tube(p,0,closed=True,flat=sec,up=n),kind+tag,color);q['ratio']={0:1,1:ratio1};return q
    def glaze(s,fr,g,tag=0,off=-.010,grid=.10,color=0x10181a,**k):
        P,f,_=fr.patch(grow(g,.004),off,grid);return s.car.add(P,f,GLASS+tag,color,ao=False,**k)
    def glazing(s,seal=.017,screen_seal=.026,chrome=None):
        for sd,fr in s.sides:
            for g,d in s.windows.values():
                t=DOOR if d and sd<0 else 0;s.glaze(fr,g,t);s.seal(fr,g,seal,.003,t)
        for fr,g in s.screens:s.glaze(fr,g);s.seal(fr,g,screen_seal,.005,inset=.1)
    def lay(s,fr,poly,color,tag=PLAIN,off=.002,grid=.10,**k):
        """Something flat lying on the skin."""
        P,f,v=fr.patch(poly,off,grid);return s.car.add(P,f,tag,color,**k)
    def strip(s,fr,pts,w,t,color,tag=PLAIN,gap=.07,closed=False,off=0,**k):
        p,n=fr.path(pts,off,gap,closed);q=s.car.add(*tube(p,0,closed=closed,flat=[(-w/2,-.006),(w/2,-.006),(w/2*.8,t),(-w/2*.8,t)],up=n),tag,color,**k);return q
    def division(s,a,b,w=.024,t=.004,tag=0):
        for sd,fr in s.sides:s.strip(fr,np.array([a,b]),w,t,RUBBER,PLAIN+tag,.08,off=-.004)
    def bumper(s,poly,end,half,sweep=(.14,.10),k=.06,color=0x232528,tag=PLAIN,gap=.045,n=1100,lo=None):
        """A bumper with a body of its own: side outline, half width, how far it sweeps back."""
        g=sdf(rounded(poly));P=np.array([p[:2] for p in poly]);w=half+.04
        az=s.axles[0] if end>0 else s.axles[1]
        def B(x,y,z):return np.maximum(smax(np.abs(x)-half,g(z+end*(sweep[0]*x*x+sweep[1]*np.abs(x)**5),y),k),s.R+gap-np.hypot(z-az,y-s.wy))
        r=sweep[0]*w*w+sweep[1]*w**5+.03;zs=(P[:,0].min()-(r if end>0 else .03),P[:,0].max()+(.03 if end>0 else r))
        o=solid(B,(-w,P[:,1].min()-.03,zs[0]),(w,P[:,1].max()+.03,zs[1]),.014);thin(o,n);q=s.car.obj(o,tag,color,smooth=.75);q['ratio']={0:1,1:.35};q['skin']=B
        return Frame(B,(0,0,0),(1,0,0),(0,1,0),(0,0,-end),3.2)
    def rails(s,x,z0,z1,h=.045,color=0xb9bdc0,feet=3):
        """Low roof rails that follow the roof."""
        for sd in (1,-1):
            pts=np.stack([np.full(9,sd*x),np.linspace(z0,z1,9)],1);P=s.top.lift(pts,0);P[:,1]+=h*np.sin(np.linspace(.18,pi-.18,9))**.35;s.car.add(*tube(P,.013,6),METAL,color)
            for i in np.linspace(0,8,feet).astype(int):s.car.add(*move(rbox(.03,h+.02,.09,.01,1),P[i]-[0,h*.4,0]),PLAIN,0x17181a,lod=0)
    def pillar(s,z0,z1,y0,y1,rake=.024):
        """Black film over the frames between two doors."""
        m=(z0+z1)/2;gap=.0025
        for sd,fr in s.sides:
            for a,b,t in ((z0,m+gap,DOOR if sd<0 else 0),(m-gap,z1,0)):s.lay(fr,np.array([(a,y0),(a+rake,y1),(b+rake,y1+.002),(b,y0+.003)]),0x141518,PLAIN+t,.0055,.045)
    def fin(s,z):P=s.top.lift([(0,z)],0)[0];s.car.add(*move(rbox(.036,.055,.14,.017,2),P+[0,.016,0],rx=.16),PAINT,PAINTED,smooth=1)
    def steps(s,z0,z1,y,out,color=0xb4b8ba):
        for sd in (1,-1):
            s.car.add(*move(rbox(.17,.035,z1-z0,.012,1),(sd*(out-.06),y,(z0+z1)/2)),METAL,color)
            for i in range(5):s.car.add(*move(rbox(.012,.008,z1-z0-.08,.002,1),(sd*(out-.12+i*.028),y+.019,(z0+z1)/2)),PLAIN,0x1c1d1f,lod=0)
            for z in np.linspace(z0+.15,z1-.15,3):s.car.add(*tube([(sd*(out-.06),y,z),(sd*(out-.24),y+.06,z)],.014,6),PLAIN,0x18191b)
    def rack(s,x,z0,z1,h=.10,color=0x1b1c1e,bars=5,lift=.0):
        top=lambda a,z:s.top.lift([(a,z)],0)[0][1]
        base=max(top(0,z0),top(0,z1),top(0,(z0+z1)/2))+.045+lift
        for z in np.linspace(z0,z1,bars):s.car.add(*tube([(a,base,z) for a in (-x,0,x)],.011,6),METAL,color)
        for a in np.linspace(-x,x,5):s.car.add(*tube([(a,base+.012,z0),(a,base+.012,z1)],.009,6),METAL,color)
        s.car.add(*tube([(a,base+h,z) for a,z in resample(rounded([(-x,z0,.10),(x,z0,.10),(x,z1,.10),(-x,z1,.10)],5),.22)],.012,6,True),METAL,color)
        for a in (-x,x):
            for z in np.linspace(z0+.12,z1-.12,3):s.car.add(*tube([(a*1.10,top(a*1.06,z)-.03,z),(a*1.03,base,z),(a,base+h,z)],.012,6),METAL,color)
    def spare(s,z,y,x=0,w=.21,r0=.19,color=0x9a9da0):
        R=s.R;h=w/2;turn=lambda g:(np.stack([g[0][:,2]+x,g[0][:,1]+y,z-g[0][:,0]],1),g[1])
        t=[(r0,-h*.78),((R+r0)/2,-h),(R*.955,-h*.9),(R,-h*.6),(R,h*.6),(R*.955,h*.9),((R+r0)/2,h),(r0,h*.78)]
        s.car.add(*turn(lathe(t,30)),PLAIN,0x18181a,smooth=.6);f=[(r0,h*.7),(r0-.012,h*.5),(r0*.8,h*.1),(r0*.62,h*.35),(r0*.45,h*.38),(r0*.3,h*.1),(0,h*.1)]
        s.car.add(*turn(lathe(f,22)),METAL,color,smooth=.7);s.car.add(*tube([(x,y,z+.02),(x,y,z+.22)],.05,8),PLAIN,0x161718)
    def cladding(s,r0,r1,low,color=0x202225,t=.010,n=20):
        """Black plastic round the arches and along the sill."""
        for sd,fr in s.sides:
            for z in s.axles:
                a0=math.asin(np.clip((low-s.wy)/r1,-1,1));a=np.linspace(a0,pi-a0,n)
                p=lambda r,o:fr.lift(np.stack([z+r*np.cos(a),np.maximum(s.wy+r*np.sin(a),low)],1),o)
                rows=[p(r0,-.02),p(r0,t),p((r0+r1)/2,t*1.15),p(r1,t*.7),p(r1,-.004)];V=np.concatenate(rows);f=[[i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j][::sd] for i in range(4) for j in range(n-1)]
                q=s.car.add(V,f,PLAIN,color);q['ratio']={0:1,1:.5}
    def mirror(s,y,z,out,size=(.20,.13,.10),color=PAINTED,foot=(-.05,.04)):
        for sd,_ in s.sides:
            d=DOOR if sd<0 else 0;x=sd*out;w,h,l=size
            g=rbox(w,h,l,min(h,l)*.42,3);k=np.clip(g[0][:,2]/l+.5,0,1)**1.5;g[0][:,1]*=1-.24*k;g[0][:,0]*=1-.12*k
            s.car.add(*move(g,(x,y,z),ry=sd*.14),(PAINT if color==PAINTED else PLAIN)+d,color,smooth=1)
            s.car.add(*move(rbox(w*.86,h*.76,.006,.003,1),(x-sd*.004,y,z-l/2-.001),ry=sd*.14),METAL+d,0x9fb0bb,keep=2)
            i=s.F.width(y+foot[0],z+foot[1]) if hasattr(s.F,'width') else out-.14
            s.car.add(*tube([(sd*(i-.02),y+foot[0]-.01,z+foot[1]),(sd*(i+.04),y+foot[0]*.7,z+foot[1]*.6),(sd*(out-w*.2),y-h*.3,z)],.017,8),PLAIN+d,BLACK)
    def handles(s,at,color=PAINTED,chrome=False):
        for sd,fr in s.sides:
            for (z,y),own in at:
                t=DOOR if own and sd<0 else 0;bowl=rounded([(z-.045,y-.030,.028),(z+.045,y-.030,.028),(z+.045,y+.030,.028),(z-.045,y+.030,.028)],3)
                s.lay(fr,bowl,0x1a1b1d,PLAIN+t,.0015,.2,lod=0)
                P=fr.lift([(z,y)],0)[0];s.car.add(*move(rbox(.022,.026,.19,.010,1,2),P+[sd*.018,.002,0]),(METAL if chrome else PAINT if color==PAINTED else PLAIN)+t,0xd5d8da if chrome else color,smooth=1.1)
                if own:P=fr.lift([(z-.125,y)],0)[0];s.car.add(*lathe([(.011,-.002),(.011,.003),(.007,.004),(0,.0035)],10,P,sd),METAL+t,0xb5b8ba,lod=0)
    # ---------- lamps and plates
    def headlamp(s,fr,poly,centre,size,bezel=.008,color=0xe9eef0,off=.0,second=None):
        off=off or .006;poly=np.asarray(poly);s.lamp_edge(fr,poly,bezel,.007)
        P,f,v=fr.patch(grow(poly,-bezel*.5),off,.03);c=np.array(centre)
        uv=(v-c)/size
        if second is not None: # twin bowls: every point belongs to the nearer one
            c2,z2=np.array(second[0]),second[1];u2=(v-c2)/z2;uv=np.where((np.hypot(*u2.T)<np.hypot(*uv.T))[:,None],u2,uv)
        s.car.add(P,f,HEAD,color,uv=np.clip(uv,-3,3),ao=False,keep=1)
    def lamp_edge(s,fr,poly,w=.008,t=.003,color=0x111214):
        p,n=fr.path(poly,-.002,.05);q=s.car.add(*tube(p,0,closed=True,flat=[(-w,-.035),(w,-.035),(w*.8,t),(-w*.4,t)],up=n),PLAIN,color);q['ratio']={0:1,1:.35}
    def lens(s,fr,poly,tag,color,off=.004,grid=.03,edge=.005):
        P,f,v=fr.patch(poly,off,grid);s.car.add(P,f,tag,color,uv=v*20,ao=False)
        if edge:s.lamp_edge(fr,poly,edge,off+.003)
    def glow(s,fr,poly,color=0xf2f5ff,off=.004,grid=.05):
        P,f,v=fr.patch(poly,off,grid);s.car.add(P,f,SIGN,color,uv=np.full((len(P),2),15.5/16),ao=False,keep=2)
    def plate(s,fr,cy,off,kind='private',w=.34,h=.11,cx=0):
        """Characters on the class colour; the shader changes the four digits per car."""
        pre,row={'public':((0,0,4,2),8),'private':((10,10,4,2),10),'electric':((10,12,4,2),12)}[kind];mirror=fr.d[2]<0
        c=fr.lift([(cx,cy)],0)[0];z=c[2]-fr.d[2]*off;s.car.add(*move(rbox(w+.012,h+.012,.005,.002,1),(cx,cy,z)),METAL,0x8d9092);zz=z-fr.d[2]*.0032
        def quad(a,b,cell,pivot=(0,0,0)):
            x0,x1=(-w/2+w*a,-w/2+w*b);x0,x1=(x0,x1) if mirror else (-x0,-x1);u0,u1,v0,v1=cell[0]/16,(cell[0]+cell[2])/16,cell[1]/16,(cell[1]+cell[3])/16
            s.car.add([(cx+x0,cy-h/2,zz),(cx+x1,cy-h/2,zz),(cx+x1,cy+h/2,zz),(cx+x0,cy+h/2,zz)],[[0,1,2,3]],MARK,0xffffff,ao=False,keep=2,pivot=pivot,uv=[(u0,v1),(u1,v1),(u1,v0),(u0,v0)])
        quad(0,.515,pre)
        for i in range(4):quad(.515+i*.12125,.63625+i*.12125,(0,row,1,2),(-1-i,0,0))
    def mark(s,fr,cx,cy,w,h,cell,off=.006,flipu=False,grid=.1,lod=1):
        P,f,v=fr.patch([(cx-w/2,cy-h/2),(cx+w/2,cy-h/2),(cx+w/2,cy+h/2),(cx-w/2,cy+h/2)],off,grid);a=(v[:,0]-cx)/w+.5;b=.5-(v[:,1]-cy)/h
        if flipu:a=1-a
        s.car.add(P,f,MARK,0xffffff,uv=np.stack([(cell[0]+a*cell[2])/16,(cell[1]+b*cell[3])/16],1),lod=lod,ao=False,keep=2)
    def emblem(s,fr,y,r=.045):
        """Our pagoda in a chrome ring, never a real maker's badge."""
        ring=np.array([(r*1.25*math.cos(a),y+r*math.sin(a)) for a in np.arange(18)*2*pi/18]);s.strip(fr,ring,.010,.010,0xd8dbdd,METAL,.02,True,lod=0)
        s.lay(fr,ring,0x1a1c20,PLAIN,.004,.05);q=r*1.35;s.mark(fr,0,y,q,q,(14,1,2,2),off=.007,flipu=fr.d[2]>0,lod=0)
    def slats(s,fr,rects,n,off=-.012,color=0x1c1d20,t=.007,depth=.02,tag=PLAIN,gap=.10):
        x0,x1,y0,y1=rects
        for i in range(n):
            y=y0+(y1-y0)*(i+.5)/n;p,m=fr.path([(x0,y),(x1,y)],off,gap,False);s.car.add(*tube(p,0,flat=[(-t/2,-depth),(t/2,-depth),(t/2,0),(-t/2,0)],up=m),tag,color)
    def mesh(s,fr,rects,nx,ny,off=-.014,color=0x26282b):
        x0,x1,y0,y1=rects;w,h=(x1-x0)/nx,(y1-y0)/ny
        for i in range(nx):
            for j in range(ny):
                x=x0+w*(i+.5+(.5 if j%2 else 0))
                if x>x1:continue
                p=fr.lift([(x,y0+h*(j+.5))],off)[0];s.car.add(*move(cube(w*.26,h,.010),p),PLAIN,color,lod=0)
    def back_of(s,fr,poly,off=-.06,color=0x0b0c0d):P,f,_=fr.patch(grow(poly,-.002),off,.08);s.car.add(P,f,PLAIN,color)
    # ---------- wheels
    def tyre(s,c,sd,w,r0,pv):
        R=s.R;h=w/2;t=[(r0,-h*.78),(r0+.010,-h*.92),((R+r0)/2,-h*1.03),(R*.955,-h*.9),(R-.002,-h*.66)];t=t+[(r,-u) for r,u in t[::-1]]
        s.car.add(*lathe(t,36,c,sd),TYRE,0x1a1a1b,smooth=.5,**pv)['only']=(0,)
        s.car.add(*lathe([t[1],t[2],t[3],(R,-h*.5),(R,h*.5),t[-4],t[-3],t[-2]],22,c,sd),TYRE,0x1a1a1b,smooth=.7,keep=2,**pv)['only']=(1,)
    def wheels(s,style,w=.17,r0=.19,color=0xd9dcdf,spokes=10,dark=0x0c0c0d,twist=0.):
        for sd in (1,-1):
            for z in s.axles:
                c=(sd*s.track,s.wy,z);pv=dict(pivot=c);h=w/2;s.tyre(c,sd,w,r0,pv);add=s.car.add
                rim=[(r0-.004,-h*.7),(r0-.002,h*.72),(r0+.008,h*.86),(r0+.004,h*.92),(r0-.008,h*.86),(r0-.014,h*.5)]
                add(*lathe(rim,28,c,sd),METAL,color,smooth=.7,**pv)['only']=(0,);add(*lathe(rim[2:],18,c,sd),METAL,color,smooth=.7,keep=2,**pv)['only']=(1,)
                if style=='steel':
                    q=r0;face=[(q-.012,h*.5),(q*.86,h*.32),(q*.72,h*.36),(q*.60,h*.54),(q*.50,h*.58),(q*.37,h*.46),(q*.23,h*.44),(q*.20,h*.64),(q*.15,h*.69),(0,h*.69)]
                    add(*lathe(face,28,c,sd),METAL,color,smooth=.7,**pv)['only']=(0,);add(*lathe([face[i] for i in (0,2,4,6,7,9)],14,c,sd),METAL,color,smooth=.7,keep=2,**pv)['only']=(1,)
                    for i in range(8):
                        a=2*pi*i/8;cs,sn=math.cos(a),math.sin(a);ring=[]
                        for b in np.arange(8)*pi/4:
                            r=q*.75+q*.055*math.cos(b);t=q*.11*math.sin(b);u=np.interp(r,[q*.6,q*.72,q*.86],[h*.54,h*.36,h*.32])+.0025;ring.append((c[0]+sd*u,c[1]+r*sn+t*cs,c[2]+r*cs-t*sn))
                        add(ring,[list(range(8))[::-sd]],PLAIN,0x060607,keep=2,ao=False,**pv)
                    s.nuts(c,sd,q*.36,h*.47,5,pv)
                else:
                    add(*lathe([(r0-.006,h*.05),(0,h*.05)],18,c,sd),PLAIN,dark,keep=2,**pv)
                    add([(c[0]+sd*h*.09,c[1]+r*math.sin(a),c[2]+r*math.cos(a)) for r in (.05,r0*.74) for a in np.arange(16)*pi/8],[[i,(i+1)%16,16+(i+1)%16,16+i][::sd] for i in range(16)],METAL,0x6b6864,lod=0,keep=2,**pv)
                    V=[];f=[];q=r0-.010
                    for i in range(spokes):
                        a=2*pi*i/spokes
                        if style=='pair':a+=.11*(1 if i%2 else -1)*(10/spokes)
                        b=len(V);wide=q*(.40 if style=='cap' else .30)*(5/spokes) if style!='pair' else q*.075
                        for r,u,m,tw in ((q*.20,h*.62,.9 if style=='cap' else 1.,0),(q*.62,h*.70,1.0 if style!='cap' else 1.25,twist*.5),(q,h*.60,1.05 if style!='cap' else 1.5,twist)):
                            for k,e in ((-1,-.030),(-.62,0),(.62,0),(1,-.030)):
                                t=wide*k*m;aa=a+tw;cs,sn=math.cos(aa),math.sin(aa);V.append((c[0]+sd*(u+e),c[1]+r*sn+t*cs,c[2]+r*cs-t*sn))
                        f+=[[b+j*4+k,b+j*4+k+1,b+j*4+k+5,b+j*4+k+4][::-sd] for j in range(2) for k in range(3)]
                    add(V,f,METAL,color,keep=2,smooth=.7,**pv)
                    add(*lathe([(q*.30,h*.45),(q*.27,h*.70),(q*.17,h*.74),(q*.155,h*.70),(0,h*.71)],16,c,sd),METAL,color,smooth=.6,**pv);s.nuts(c,sd,q*.235,h*.70,5,pv)
                s.car.add(*lathe([(0,-h*.7),(r0,-h*.72)],16,c,sd),PLAIN,0x0b0b0c,keep=2,**pv)
        for z in s.axles:s.car.add(*tube([(-s.track+.03,s.wy-.01,z),(s.track-.03,s.wy-.01,z)],.030,8),PLAIN,0x161616)
    def nuts(s,c,sd,r,u,n,pv):
        for i in range(n):
            a=pi/n+2*pi*i/n;s.car.add(*lathe([(.010,u-.012),(.010,u+.004),(.006,u+.007),(0,u+.007)],6,(c[0],c[1]+r*math.sin(a),c[2]+r*math.cos(a)),sd),METAL,0x5a5d60,lod=0,**pv)
    def flaps(s,w=.19,h=.20,back=.05):
        for sd in (1,-1):
            for z in s.axles:s.car.add(*move(rbox(w,h,.007,.003,1),(sd*(s.track-.005),s.wy-.055,z-s.R-back),rx=.10),PLAIN,0x141516)
    def exhaust(s,x,z,y=.23,l=.5,r=.022):
        s.car.add(*tube([(x,y,z+l),(x,y,z)],r,10),METAL,0x6f6a64);s.car.add(*move(rbox(.40,.13,.22,.05,1),(x*.6,y+.02,z+l*.6)),METAL,0x4c4844,lod=0)
    def wipers(s,fr,arms,rear=None):
        """arms: (pivot x, blade from x, to x, blade height)."""
        up=lambda a,o:fr.lift([a],o)[0]
        for px,x0,x1,y in arms:
            piv=up((px,.0),.004);q=dict(pivot=tuple(piv));s.car.add(*tube([piv,up((px+(x1-x0)*.12,y*.6),.024),up(((x0+x1)/2,y+.004),.021)],.006,6),WIPER,0x0f1011,**q)
            p,n=fr.path([(x0,y),(x1,y+.028)],.009,.09,False);s.car.add(*tube(p,0,flat=[(-.004,-.008),(.004,-.008),(.006,.008),(-.006,.008)],up=n),WIPER,0x0b0b0c,**q);s.car.add(*move(ball(.015,8),piv),WIPER,0x111213,**q)
        s.wind=fr
    # ---------- cabin
    def interior(s,sit,cowl,rows,wide,cloth=0x35383f,dark=0x202226,screen=True,mirror=True,pan=.10,bench=True):
        """sit: across, hip, z of the driver. Everything in front is placed from the hands, which never move."""
        C=lambda g,c,tag=CLOTH,**k:s.car.add(*g,tag,c,**k);ax,hip,sz=sit;s.sit=sit;wy,wz=hip+.460,sz+.345
        def seat(x,z,y,w,b=.60,lean=-.24):
            C(move(rbox(w,.15,.50,.055,1,1),(x,y,z),rx=-.12),cloth);C(move(rbox(w*.98,b,.12,.05,1,1),(x,y+.29,z-.28),rx=lean),cloth)
            C(move(rbox(w*.54,b*.84,.02,.01,1),(x,y+.29,z-.212),rx=lean),s.accent,lod=0);C(move(rbox(w*.54,.02,.42,.01,1),(x,y+.074,z+.02),rx=-.12),s.accent,lod=0)
        for x in (ax,-ax):
            seat(x,sz+.07,hip+.01,.48);C(move(rbox(.27,.16,.09,.035,2,1),(x,hip+.66,sz-.285),rx=-.2),cloth)
            for d in (1,-1):C(tube([(x+d*.05,hip+.54,sz-.245),(x+d*.05,hip+.62,sz-.265)],.006,6),0x999999,METAL,lod=0)
        def fit(w,z,y,l,h): # a bench is no wider than the room between the wheel houses
            g=np.stack(np.meshgrid(np.linspace(z-l/2,z+l/2,9),np.linspace(y-h/2,y+h/2,9)),-1).reshape(-1,2)
            hit=any((np.hypot(g[:,0]-a,g[:,1]-s.wy)<r+.03).any() for a,r in s.houses);return min(w,2*(s.track-.237)-.03) if hit else w
        for z,y,w,heads in rows:
            C(move(rbox(fit(w,z,y,.50,.20),.16,.46,.06,1,1),(0,y,z),rx=-.10),cloth);C(move(rbox(fit(w*.98,z-.26,y+.28,.26,.54),.54,.12,.05,1,1),(0,y+.28,z-.26),rx=-.22),cloth)
            for x in heads:C(move(rbox(.25,.13,.08,.03,1,1),(x,y+.60,z-.34),rx=-.2),cloth)
        cz,cy=cowl;hw=wide-.06
        dp=sdf(rounded([(wz+.15,wy-.20,.03),(wz+.18,wy-.06,.05),(wz+.25,wy+.005,.04),(cz-.05,cy-.045,.03),(cz-.04,cy-.30,.02),(wz+.37,wy-.29,.05),(wz+.25,wy-.25,.04)]))
        hood=sdf(rounded([(wz+.13,wy-.06,.02),(wz+.165,wy+.055,.04),(wz+.27,wy+.070,.05),(wz+.42,wy,.03),(wz+.35,wy-.09,.02)]))
        def D(x,y,z):return np.minimum(smax(np.abs(x)-hw,dp(z,y),.04),smax(np.abs(x-ax)-.175,hood(z,y),.05))
        o=solid(D,(-hw-.05,wy-.35,wz+.05),(hw+.05,max(wy+.12,cy+.03),cz+.05),.018,False);thin(o,900);q=s.car.obj(o,CLOTH,dark,smooth=.8);q['ratio']={0:1,1:.3}
        s.car.add([(ax+d*.14,wy+y,wz+z) for y,z in ((-.032,.138),(.045,.163)) for d in (1,-1)],[[0,1,3,2]],MARK,0xffffff,uv=[(0,7/16),(4/16,7/16),(0,5/16),(4/16,5/16)],keep=2,ao=False)
        for x in (-.10,.10,hw-.12,-hw+.10):
            C(move(rbox(.095,.05,.012,.006,1),(x,wy-.075,wz+.168),rx=-.2),0x0c0c0d,lod=0)
            for i in range(3):C(move(rbox(.085,.004,.010,.001,1),(x,wy-.089+i*.014,wz+.160),rx=-.2),0x45464b,lod=0)
        if screen:C(move(rbox(.235,.135,.014,.006,1),(0,wy+.035,wz+.175),rx=-.12),0x08090b,GLASS*0+PLAIN);s.car.add([(d*.106,wy+.035+y,wz+.1655+z) for y,z in ((-.055,.0065),(.055,-.0065)) for d in (1,-1)],[[0,1,3,2]],SIGN,0x17324a,uv=np.full((4,2),15.5/16),keep=2,ao=False,lod=0)
        else:C(move(rbox(.19,.055,.02,.006,1),(0,wy-.14,wz+.165),rx=-.15),0x0e0e10)
        C(move(rbox(.26,.09,.012,.006,1),(-ax,wy-.17,wz+.165),rx=-.15),0x141518,lod=0)
        sw=np.array((ax,wy,wz));ring=[sw+[.192*math.cos(a),.192*math.sin(a)*math.cos(.52),.192*math.sin(a)*math.sin(.52)] for a in np.arange(28)*2*pi/28]
        C(tube(ring,.0125,8,True),0x101113);C(move(rbox(.15,.10,.035,.02,2),sw,rx=-.52),0x15161a)
        for a in (.12,pi-.12,-pi/2):C(tube([sw,sw+[.188*math.cos(a),.188*math.sin(a)*math.cos(.52),.188*math.sin(a)*math.sin(.52)]],.011,6),0x15161a)
        C(tube([sw,(ax,wy-.145,wz+.245)],.028,8),0x18191c);C(tube([(ax,wy-.035,wz+.075),(ax-.165,wy-.005,wz+.075)],.006,6),0x0d0d0e,lod=0)
        fl=s.floor;C(tube([(0,fl+.08,sz+.33),(0,fl+.25,sz+.28)],.007,6),0x888888,METAL,lod=0);C(move(ball(.022,10),(0,fl+.265,sz+.275)),0x111113,lod=0);C(move(rbox(.20,.18,.62,.03,1),(0,fl+.10,sz+.08)),dark)
        fr=s.wind
        if mirror:
            mz=fr.lift([(0,fr.h*.86)],-.035)[0];C(move(rbox(.22,.06,.022,.01,1),mz+[0,-.01,-.03]),0x121315);s.car.add(*move(rbox(.205,.047,.003,.001,1),mz+[0,-.01,-.042]),METAL,0xa8b6bf,lod=0,keep=2)
        C(tube([(-wide*.95,hip+.60,sz-.15),(-wide*.93,hip+.23,sz-.19)],.012,4),0x1c1c1e,lod=0)
        # the stand-in driver of the depth pass and of distance
        dx,dy,dz=ax+.335,hip-.405,sz+.09;shirt=0x5c7694
        for g,c in ((move(ball((.19,.27,.12),8),(ax,hip+.335,sz-.04),rx=-.15),shirt),(move(ball((.085,.12,.10),8),(ax,hip+.725,sz-.01)),0x9a6a4c),(move(ball((.092,.085,.105),8),(ax,hip+.785,sz-.025)),0x16130f),
          (tube([(ax+.155,hip+.495,sz-.01),(ax+.205,hip+.355,sz+.17),(ax+.145,hip+.495,sz+.36)],.045,6),shirt),(tube([(ax-.155,hip+.495,sz-.01),(ax-.195,hip+.355,sz+.17),(ax-.145,hip+.495,sz+.36)],.045,6),shirt)):s.car.add(*g,PLAIN+64,c,ao=False)
    def mala(s,x=0):
        fr=s.wind;mz=fr.lift([(x,fr.h*.80)],-.045)[0]
        for i in range(22):
            a=2*pi*i/22;s.car.add(*move(ball(.0062,4),mz+[.030*math.sin(a),-.115+.075*math.cos(a),-.025]),CLOTH,0xc98a2b if i%11==0 else (0x7b2a1d,0x8d3a22)[i%2],lod=0,keep=2)
        s.car.add(*move(ball((.014,.022,.014),8),mz+[0,-.21,-.025]),CLOTH,0xf39a14)
    # ---------- middle and far, atlas, export
    def distant(s,faces,cells=(.05,.11),counts=(1000,90),extra=None):
        """faces: (frame, outline, tag, colour) laid over the coarse skin."""
        w,h,zr,zf=s.box
        for lv,cell,n,wn,lift,grid in ((2,cells[0],counts[0],12,.014,.25),(3,cells[1],counts[1],6,.028,.9)):
            def add(*a,**k):s.car.add(*a,keep=2,**k)['only']=(lv,)
            o=solid(s.F,(-w,.10,zr),(w,h,zf),cell);thin(o,n);settle(o,s.F,.012 if lv==2 else .03);q=s.car.obj(o,PAINT,PAINTED);q.update(only=(lv,),body=True,keep=2)
            for fr,g,tag,col,*far in faces:
                if lv==3 and far and not far[0]:continue
                g=np.asarray(g);g=g[::max(1,len(g)//(7 if lv==3 else 14))];P,f,_=fr.patch(g,lift,.075 if lv==2 and tag in (HEAD,TAIL) else grid);add(P,f,tag,col,ao=False,uv=np.full((len(P),2),15.5/16 if tag==SIGN else 0))
            for sd,fr in s.sides:
                for z in s.axles:far_wheel(s.car,fr,sd,s.wy,z,s.R,lv)
            if extra:extra(add,lv)
        s.F.bvh=s.F.bvh
    def atlas(s):
        w,h,zr,zf=s.box;q=min(2048/(zf-zr),2040/(2*(h-.12)+w+.02));at=Atlas(q/PX);a=int((h-.12)*q)+1;b=a+int(w*q)+1;at.at={1:(0,0,zr,.12),2:(0,a,zr,0),3:(0,b,0,.12),4:(int((w+.02)*q),b,0,.12)};return at
    def done(s,args,at,views=None,paint=0xeeeeec,ratio=.24,size=(1100,740)):
        for q in s.car.parts:
            if 'only' in q:q['lod']=9
        for o in list(bpy.data.objects):bpy.data.objects.remove(o)
        lv=finish(s.car,s.F,[(0,1),(1,ratio),(2,1),(3,1)],atlas=at);hz=max(p[0] for p in s.door)-.03;hy=.7
        hx=s.F.width(hy,hz) if hasattr(s.F,'width') else s.box[0]-.12
        export(s.name,lv,args[0],dict(name=s.name,door=[-float(hx)+.015,s.R,float(hz)],screen=[float(-q) for q in s.wind.d],seat=list(s.sit)));at.save(args[0]+'/'+s.name+'-detail.raw')
        if len(args)>1:
            k=(s.box[3]-s.box[2])/3.46;v=[((-2.6*k,1.5,4.0*k),(0,.62*s.box[1]/1.5,.15),48),((-5.6*k,1.25,.1),(0,.66*s.box[1]/1.5,-.0),50),((-2.7*k,1.7,-3.6*k),(0,.62*s.box[1]/1.5,-.1),46),((.9*k,1.4,3.7*k),(0,.66*s.box[1]/1.5,.3),46)]
            studio(lv[0],v,args[1],rgb(paint),size)
