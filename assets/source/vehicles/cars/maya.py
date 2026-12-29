# Maya 800, the white Kathmandu taxi. Proportions from side and front photographs
# (research/vehicles/maya-800) and the published 3335 x 1440 x 1405 mm, wheelbase 2175 mm.
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from carlib import *
args=sys.argv[sys.argv.index('--')+1:];OUT=args[0];PIC=args[1] if len(args)>1 else None
clear()
def S(*p):return [(((q[0]/1.6667+30)-567)/322.8,(465-q[1]/1.6667)/318,*[v/530 for v in q[2:]]) for q in p]
BLACK,RUBBER,TRIM,GREY=0x17191c,0x121315,0x26282b,0x55585b
WZ,WY,WR=1.0875,.256,.256
# ---------- the body as a formula
sil=sdf(rounded([(1.40,.24,.05),(1.56,.32,.05),(1.594,.56,.02),(1.592,.70,.04),(1.604,.772,.026),(1.30,.848,.25),(.86,.948,.05),
  (.345,1.338,.07),(-.02,1.388,.2),(-.42,1.405,.3),(-.84,1.388,.2),(-1.085,1.345,.05),(-1.49,.80,.07),(-1.548,.70,.09),(-1.545,.50,.05),(-1.42,.29,.06)]))
prof=spline([.18,.26,.36,.52,.66,.776,.89,1.02,1.16,1.30,1.42],[.640,.668,.687,.704,.713,.717,.699,.667,.629,.588,.548])
plan=spline([-1.62,-1.35,-.9,-.3,.4,.95,1.3,1.62],[.905,.945,.982,1,1,.988,.968,.935])
cab=spline([-1.55,-1.2,-.7,-.1,.4,.85],[.90,.94,.982,1,.995,.985])
def width(y,z):
    w=prof(y)*plan(z)*(1+(cab(z)-1)*step(.80,1.05,y))
    w=w-.0085*np.tanh((y-.776)/.012)*step(-.09,0,-(np.abs(y-.776)-.09))*step(1.5,1.2,z) # shoulder crease
    w=w-.007*step(.545,.465,y)                                       # tuck below the lower crease
    for s,r in ((1,.306),(-1,.290)):
        d=np.hypot(z-s*WZ,y-WY)-r
        w=w+.009*np.exp(-(d/.022)**2)*step(.24,.33,y)
    return w
def shift(x,z):return x*x*(.150*step(-.1,.45,z)-.13*step(.55,1.15,-z))
def F(x,y,z):
    side=(np.abs(x)-width(y,z))*.965
    k=.06+.06*step(1.1,1.35,y)+.02*step(1.2,1.5,z)
    return smax(side,sil(z+shift(x,z),y+x*x*(.10*step(.95,1.3,y)+.035*step(.7,.85,y))),k)
L=Frame(F,(0,0,0),(0,0,1),(0,1,0),(-1,0,0));Rt=Frame(F,(0,0,0),(0,0,1),(0,1,0),(1,0,0))
front=Frame(F,(0,0,0),(1,0,0),(0,1,0),(0,0,-1),2.2);rear=Frame(F,(0,0,0),(1,0,0),(0,1,0),(0,0,1),2.2);top=Frame(F,(0,0,0),(1,0,0),(0,0,1),(0,-1,0),1.8)
def slope(a,b):
    a,b=np.array([0,a[1],a[0]]),np.array([0,b[1],b[0]]);v=(b-a)/np.linalg.norm(b-a);n=np.cross((1,0,0),v);n*=np.sign(n[1]);return Frame(F,a,(1,0,0),v,-n,.5)
wind=slope((.86,.948),(.345,1.338));back=slope((-1.49,.80),(-1.085,1.345))
sides=((1,L),(-1,Rt))
car=Car('maya')
# ---------- outlines, traced
gfront=rounded(S((757,86,10),(968,84,50),(1020,112,60),(1163,272,20),(1158,302,8),(776,302,12)))
grear=rounded(S((413,90,10),(703,86,10),(716,302,10),(328,302,12)))
gquart=rounded(S((343,90,22),(400,83,8),(307,299,8),(222,299,22),(205,276,18)))
gwind=rounded([(-.592,.035,.05),(0,.018,.3),(.592,.035,.05),(.470,.607,.06),(0,.622,.3),(-.470,.607,.06)])
gback=rounded([(-.525,.065,.07),(0,.05,.3),(.525,.065,.07),(.440,.615,.06),(0,.632,.3),(-.440,.615,.06)])
door=rounded(S((737,64,9),(985,62,50),(1040,92,50),(1232,288,25),(1241,400,40),(1241,624,12),(764,624,12),(760,500,60),(741,303,20)))
rdoor=rounded(S((400,68,20),(735,64,9),(738,303,20),(757,500,60),(761,624,12),(484,624,14),(462,560,30),(400,488,60),(306,466,20),(296,430,30),(301,300,20)))
fuel=rounded([(-1.255,.60,.02),(-1.145,.60,.02),(-1.145,.71,.02),(-1.255,.71,.02)])
log('body');hull=solid(F,(-.8,.12,-1.72),(.8,1.5,1.74),.0125);thin(hull,9000);log(tris(hull),'hull')
hull0=copy(hull)
room=sdf(rounded([(-1.44,.30,.05),(.70,.30,.05),(.80,.80,.05),(.95,1.0,0),(.3,1.6,0),(-1.3,1.6,0),(-1.6,.86,0),(-1.44,.72,.05)]))
def inner(x,y,z):return np.maximum(F(x,y,z)+.030,room(z,y))
cav=solid(inner,(-.8,.2,-1.7),(.8,1.45,1.0),.022);thin(cav,1500)
shell=cut(hull,cav);log('shell')
for s in (1,-1):
    for z,r in ((WZ,.300),(-WZ,.283)):
        ring=[(s_*1.0*r*math.cos(a)+z,WY+r*math.sin(a)) for s_ in (1,) for a in np.arange(44)*2*pi/44]
        shell=cut(shell,prism([(p[0],p[1]) for p in ring],0,.40*s,.95*s))
for s,fr in sides:
    for g in (gfront,grear,gquart):shell=cut(shell,fprism(fr,g,-1.0,-.45))
for fr,g in ((wind,gwind),(back,gback)):shell=cut(shell,fprism(fr,g,-.25,.16))
grille=rounded([(-.62,.588,.02),(.62,.588,.02),(.62,.730,.03),(.42,.733,.012),(.405,.722,.01),(-.405,.722,.01),(-.42,.733,.012),(-.62,.730,.03)])
shell=cut(shell,fprism(front,grille,-1.75,-1.36))
dcut=copy(shell);leaf=cut(dcut,fprism(Rt,grow(door,-.0024),-1.0,-.50),'INTERSECT');shell=cut(shell,fprism(Rt,grow(door,.0024),-1.0,-.50))
log('cut',tris(shell),tris(leaf))
def split(o,extra=0):
    """Outer skin is paint, the cavity is trim, wheel houses and the floor are black."""
    P=np.array([v.co[:] for v in o.data.vertices]);f=np.array([list(p.vertices[:3]) for p in o.data.polygons if 1 and len(p.vertices)==3]+
        [t for p in o.data.polygons if len(p.vertices)>3 for t in [[p.vertices[0],p.vertices[i],p.vertices[i+1]] for i in range(1,len(p.vertices)-1)]])
    d=F(*P.T);dc=np.abs(inner(*P.T));c=P[f].mean(1);skin=(np.abs(d[f])<.004).all(1);lin=(dc[f]<.006).all(1)&~skin
    n=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    under=(c[:,1]<.215)|(n[:,1]<-.45)&(c[:,1]<.36)
    well=~skin&~lin&(c[:,1]<.58)&(np.abs(np.abs(c[:,2])-WZ)<.32);nose=~skin&~lin&(c[:,2]>1.3)
    def give(m,tag,color,**k):
        if not m.any():return
        u,inv=np.unique(f[m],return_inverse=True);q=car.add(P[u],inv.reshape(-1,3),tag+extra,color,lod=1,**k);return q
    a=give(skin&~under,PAINT,0xffffff);a['body']=True;a['ratio']={0:.775,1:.32}
    q=give((skin&under)|well|nose|(~skin&~lin&(c[:,1]<.3)),PLAIN,0x101113);q and q.update(ratio={0:.5,1:.25})
    jamb=~skin&~lin&~well&~nose&~under&(c[:,1]>=.3);q=give(jamb,PAINT,0x6a6a6a);q and q.update(ratio={0:1,1:.5})
    roof=lin&(c[:,1]>1.02);low=lin&(c[:,1]<.36)
    for m,col in ((roof,0xb9b4a8),(low,0x2a2a2d),(lin&~roof&~low,0x6f6c68)):
        q=give(m,CLOTH,col);q and q.update(ratio={0:.6,1:.3})
split(shell);split(leaf,DOOR);log('split')
for s in (1,-1):
    for z,r in ((WZ,.300),(-WZ,.283)):car.liner(s,width,z,WY,r+.018,.403,.20)
# ---------- glass, seals and chrome-black trim
def seal(fr,g,w,t,tag=0,gap=.075,off=-.001,color=RUBBER,lod=1,inset=.35):
    if w<.02:gap*=1.35
    p,n=fr.path(grow(g,-w*inset),off,gap);sec=[(-w/2,-.008),(w/2,-.008),(w/2,t*.6),(0,t*1.1),(-w/2,t*.6)]
    return car.add(*tube(p,0,closed=True,flat=sec,up=n),PLAIN+tag,color,lod=lod)
def glaze(fr,g,tag=0,off=-.010,grid=.09,color=0x10181a,**k):
    P,f,v=fr.patch(grow(g,.004),off,grid);return car.add(P,f,GLASS+tag,color,ao=False,**k)
for s,fr in sides:
    d=DOOR if s<0 else 0
    for g,t in ((gfront,d),(grear,0),(gquart,0)):
        glaze(fr,g,t);q=seal(fr,g,.017,.003,t);q['ratio']={0:1,1:.2}
    # division bar in the rear door, belt weather strip
    a=S((446,86),(456,302));p,n=fr.path(a,-.004,.06,False);car.add(*tube(p,0,flat=[(-.011,-.01),(.011,-.01),(.011,.004),(-.011,.004)],up=n),PLAIN,RUBBER)
    # mirror triangle and mirror
    tri=rounded(S((1150,262,8),(1218,296,6),(1152,305,4)));P,f,_=fr.patch(tri,.003,.1);car.add(P,f,PLAIN+d,BLACK)
    x=s*.795;y,z=S((1122,254))[0][1],S((1122,254))[0][0]
    g=rbox(.172,.108,.066,.026,2);g[0][:,0]*=1-.10*(g[0][:,1]>0);car.add(*move(g,(x,y,z),ry=s*.12),PLAIN+d,BLACK)
    car.add(*move(rbox(.148,.086,.006,.003,1),(x-s*.004,y,z-.0335),ry=s*.12),METAL+d,0x9fb0bb,keep=2)
    car.add(*tube([(s*.675,y-.035,z+.035),(s*.72,y-.03,z+.02),(s*.75,y-.01,z+.005)],.016,8),PLAIN+d,BLACK)
    # flush door pulls with a finger recess, key lock
    for X,t in ((835,d),(378,0)):
        zc,yc=S((X,360))[0];box=lambda w,h,r:rounded([(zc-w,yc-h,r),(zc+w,yc-h,r),(zc+w,yc+h,r),(zc-w,yc+h,r)],5)
        P,f,_=fr.patch(box(.064,.032,.012),.0022,.1);car.add(P,f,PLAIN+t,0x0b0c0d);p,n=fr.path(box(.064,.032,.012),.001,.07);car.add(*tube(p,0,closed=True,flat=[(-.004,0),(.004,0),(.002,.005),(-.002,.005)],up=n),PLAIN+t,BLACK,lod=0)
        P=fr.lift([(zc,yc+.008)],.0)[0];car.add(*move(rbox(.018,.034,.108,.008,1),P+[s*.004,0,0]),PLAIN+t,0x1d1f22)
        if X==835:
            P=fr.lift([S((806,395))[0]],0)[0];car.add(*lathe([(.011,-.002),(.011,.003),(.007,.004),(0,.0035)],12,P,s),METAL+t,0xb5b8ba,lod=0)
    # repeater on the wing
    zc,yc=S((1360,399))[0];P=fr.lift([(zc,yc)],0)[0];car.add(*move(rbox(.018,.034,.056,.008,2),P),AMBER,0xf07818)
    # gutter above the doors
    g=S((262,72),(330,60),(520,52),(720,50),(980,53),(1032,74),(1110,146),(1236,276));p,n=fr.path(rounded([*[(a,b,.05) for a,b in g[1:-1]]])[:0] if 0 else g,.002,.05,False)
    q=car.add(*tube(p,0,flat=[(-.004,-.004),(.004,-.004),(.004,.005),(-.004,.005)],up=n),PLAIN,0x202225);q['ratio']={0:1,1:.5}
    # sill flange, mud flaps
    car.add(*move(rbox(.02,.03,1.52,.006,1),(s*.640,.232,0)),PLAIN,0x202123)
    car.add(*move(rbox(.17,.20,.007,.003,1),(s*.62,.205,WZ-.325),rx=-.10),PLAIN,0x141516);car.add(*move(rbox(.17,.22,.007,.003,1),(s*.62,.20,-WZ-.300),rx=.16),PLAIN,0x141516)
glaze(wind,gwind);glaze(back,gback)
for fr,g in ((wind,gwind),(back,gback)):q=seal(fr,g,.030,.006,inset=.1);q['ratio']={0:1,1:.2}
# ---------- nose
P,f,v=front.patch(grow(grille,-.002),-.050,.05);car.add(P,f,PLAIN,0x0d0e0f)
face=rounded([(-.417,.590,.008),(.417,.590,.008),(.417,.720,.012),(-.417,.720,.012)])
slots=[rounded([(s*.075,.618,.008),(s*.365,.618,.008),(s*.365,.694,.02),(s*.075,.694,.02)][::s]) for s in (1,-1)]
def bars(fr,rect,off,n,color,t=.006,depth=.018,tag=PLAIN,lod=1):
    x0,x1,y0,y1=rect
    for i in range(n):
        y=y0+(y1-y0)*(i+.5)/n;p,m=fr.path([(x0,y),(x1,y)],off,.09,False);car.add(*tube(p,0,flat=[(-t/2,-depth),(t/2,-depth),(t/2,0),(-t/2,0)],up=m),tag,color,lod=lod)
def panel(fr,poly,holes,off,depth,color,tag=PLAIN,gap=.05):
    """A plate with holes and visible thickness, following the body."""
    pts=[];edges=[]
    for ring in [poly]+holes:
        n=len(pts);pts+=[Vector(p) for p in ring];edges+=[(n+i,n+(i+1)%len(ring)) for i in range(len(ring))]
    v,_,fs,*_=delaunay_2d_cdt(pts,edges,[],0,1e-6);v=np.array([q[:] for q in v]);c=np.array([v[list(x)].mean(0) for x in fs])
    ok=sdf(poly)(*c.T)<0
    for h in holes:ok&=sdf(h)(*c.T)>0
    P=fr.lift(v,off);fs=[list(x) for x,o in zip(fs,ok) if o]
    q=P[fs[0]];
    if np.cross(q[1]-q[0],q[2]-q[0])@fr.d>0:fs=[x[::-1] for x in fs]
    car.add(P,fs,tag,color)
    for ring in [poly]+holes:
        r=fr.lift(ring,off);n=len(ring);car.add(np.r_[r,r+fr.d*depth],[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)],tag,color,smooth=.8)
panel(front,face,slots,-.004,.03,0x1b1c1f)
for s in (1,-1):
    x0,x1=sorted((s*.075,s*.365));bars(front,(x0,x1,.618,.694),-.014,5,0x26282b,.005)
    for i in range(12):
        x=x0+(x1-x0)*(i+.5)/12
        for j in range(5):
            y=.618+.076*(j+.5)/5;p=front.lift([(x+(.012 if j%2 else 0),y)],-.016)[0];car.add(*move(cube(.004,.0155,.012),p),PLAIN,0x26282b,lod=0)
    # square glass headlamp: bezel, bowl, bulb shield, fluted lens
    lamp=rounded([(s*.428,.588,.022),(s*.612,.588,.022),(s*.608,.728,.034),(s*.428,.732,.026)][::s],6)
    p,n=front.path(lamp,-.002,.03);car.add(*tube(p,0,closed=True,flat=[(-.007,-.045),(.006,-.045),(.006,.003),(-.004,.003)],up=n),PLAIN,0x111214)
    P,f,v=front.patch(grow(lamp,-.006),.0,.03);car.add(P,f,HEAD,0xe9eef0,uv=(v-[s*.52,.66])/.1,ao=False,keep=1)
    c=front.lift([(s*.52,.66)],-.03)[0]
    # leading edge under the grille, bright strip
    # ---------- tail
    corner=Frame(F,(0,0,0),(s*.8,0,.6),(0,1,0),(-s*.6,0,.8),2.2)
    u=lambda p:p[0]*.8*1+p[1]*.6  # (|x|, z) to the frame's across axis
    a0,a1=u((.512,-1.525)),u((.668,-1.462))
    for y0,y1,t,c in ((.679,.745,AMBER,0xe5701a),(.615,.6785,WHITE,0xb9b3ad),(.553,.6145,TAIL,0xb3121a)):
        o=rounded([(a0,y0,.006),(a1,y0,.006),(a1,y1,.006),(a0,y1,.006)],4);P,f,v=corner.patch(o,.006,.022);car.add(P,f,t,c,uv=v*20,ao=False)
        p,n=corner.path(o,.002,.06);q=car.add(*tube(p,0,closed=True,flat=[(-.003,-.012),(.005,-.012),(.004,.0095),(-.002,.0095)],up=n),PLAIN,0x141416);q['ratio']={0:1,1:.35}
# ---------- bumpers: their own smooth bodies
def bumper(poly,sgn,arch):
    g=sdf(rounded(poly))
    def B(x,y,z):
        a=smax(np.abs(x)-.698-.004*np.cos(y*9),g(z+sgn*(.15*x*x+.10*np.abs(x)**5),y),.075);return np.maximum(a,arch-np.hypot(z-sgn*WZ,y-WY))
    zs=sorted((sgn*1.2,sgn*1.78));o=solid(B,(-.76,.2,zs[0]),(.76,.6,zs[1]),.0125);thin(o,1100)
    q=car.obj(o,PLAIN,0x232528,smooth=.75);q['ratio']={0:1,1:.4};q['skin']=B;return B
fb=bumper([(1.22,.540),(1.645,.544,.015),(1.690,.524,.02),(1.697,.47,.02),(1.695,.425,.010),(1.672,.408,.010),(1.665,.31,.04),(1.60,.262,.04),(1.22,.262)],1,.306)
rb=bumper([(-1.22,.262),(-1.50,.262,.05),(-1.572,.315,.04),(-1.584,.41,.01),(-1.603,.425,.010),(-1.606,.49,.02),(-1.575,.540,.02),(-1.22,.540)],-1,.290)
fbf=Frame(fb,(0,0,0),(1,0,0),(0,1,0),(0,0,-1),2.2);rbf=Frame(rb,(0,0,0),(1,0,0),(0,1,0),(0,0,1),2.2)
for y in (.315,.345,.375):
    P,f,_=fbf.patch(rounded([(-.42,y-.009,.004),(.42,y-.009,.004),(.42,y+.009,.004),(-.42,y+.009,.004)],3),.0015,.15);car.add(P,f,PLAIN,0x050506)
for s in (1,-1):
    for x0,x1,t,c in ((.445,.555,AMBER,0xe8741c),(.558,.605,WHITE,0xc9c8c2)):
        a,b=sorted((s*x0,s*x1));o=rounded([(a,.440,.006),(b,.440,.006),(b,.492,.006),(a,.492,.006)],3);P,f,v=fbf.patch(o,.004,.04);car.add(P,f,t,c,uv=v*20,ao=False)
    a,b=sorted((s*.44,s*.61));p,n=fbf.path(rounded([(a,.435,.008),(b,.435,.008),(b,.497,.008),(a,.497,.008)],3),.001,.05);car.add(*tube(p,0,closed=True,flat=[(-.003,-.004),(.003,-.004),(.002,.006),(-.002,.006)],up=n),PLAIN,0x0c0d0e,lod=0)
def mark(fr,cx,cy,w,h,cell,tag=MARK,off=.006,color=0xffffff,flipu=False,lod=1,grid=.1):
    """A quad of the shared marks sheet: cell = (x,y,w,h) in 1/16ths, y down."""
    P,f,v=fr.patch([(cx-w/2,cy-h/2),(cx+w/2,cy-h/2),(cx+w/2,cy+h/2),(cx-w/2,cy+h/2)],off,grid)
    a=(v[:,0]-cx)/w+.5;b=.5-(v[:,1]-cy)/h
    if flipu:a=1-a
    return car.add(P,f,tag,color,uv=np.stack([(cell[0]+a*cell[2])/16,(cell[1]+b*cell[3])/16],1),lod=lod,ao=False,keep=2)
def plate(fr,cy,off,mirror):
    """Black taxi plate, white characters; the four digits are changed per car in the shader."""
    w,h=.31,.10;c=fr.lift([(0,cy)],0)[0];z=c[2]-fr.d[2]*off
    car.add(*move(rbox(w+.012,h+.012,.005,.002,1),(0,cy,z)),METAL,0x8d9092)
    zz=z-fr.d[2]*.0032
    def quad(a,b,cell,pivot=(0,0,0)):
        x0,x1=(-w/2+w*a,-w/2+w*b);x0,x1=(x0,x1) if mirror else (-x0,-x1)
        car.add([(x0,cy-h/2,zz),(x1,cy-h/2,zz),(x1,cy+h/2,zz),(x0,cy+h/2,zz)],[[0,1,2,3]] ,MARK,0xffffff,ao=False,keep=2,pivot=pivot,
            uv=[(cell[0]/16,(cell[1]+cell[3])/16),((cell[0]+cell[2])/16,(cell[1]+cell[3])/16),((cell[0]+cell[2])/16,cell[1]/16),(cell[0]/16,cell[1]/16)])
    quad(0,.5,(0,0,4,2))
    for i in range(4):quad(.515+i*.118,.633+i*.118,(0,8,1,2),(-1-i,0,0))
plate(fbf,.372,.012,True);plate(rear,.625,.022,False)
car.add(*move(rbox(.40,.030,.03,.008,2),(0,.697,rear.lift([(0,.697)],0)[0][2]-.012)),PLAIN,BLACK)
for s in (1,-1):car.add(*move(rbox(.045,.05,.035,.01,2),(s*.205,.625,rear.lift([(s*.2,.625)],0)[0][2]-.012)),PLAIN,BLACK)
# hatch handle and lock
car.add(*move(rbox(.05,.022,.02,.008,2),(0,.755,rear.lift([(0,.755)],0)[0][2]-.006)),METAL,0x777b7d)
# ---------- wipers, aerial
wp=lambda a,o=.012:wind.lift([a],o)[0]
for x,l in ((-.03,.47),(-.45,.43)) if 1 else ():
    piv=wp((x,-.01),.004);q=dict(pivot=tuple(piv),lod=1)
    car.add(*tube([piv,wp((x+.05,.05),.026),wp((x+l*.5,.085),.022)],.006,6),WIPER,0x0f1011,**q)
    p,n=wind.path([(x+.02,.072),(x+l,.098)],.009,.08,False);car.add(*tube(p,0,flat=[(-.004,-.008),(.004,-.008),(.006,.008),(-.006,.008)],up=n),WIPER,0x0b0b0c,**q)
    car.add(*move(ball(.015,8),piv),WIPER,0x111213,**q)
p,n=back.path([(-.02,.09),(.30,.16)],.008,.1,False);car.add(*tube(p,0,flat=[(-.004,-.008),(.004,-.008),(.006,.008),(-.006,.008)],up=n),PLAIN,0x0b0b0c);car.add(*tube([back.lift([(.02,.02)],.004)[0],back.lift([(.15,.12)],.022)[0]],.006,6),PLAIN,0x0f1011)
a=np.array([.50,1.29,.36]);car.add(*tube([a,a+[.02,.35,-.16],a+[.02,.72,-.42]],.0022,5),PLAIN,0x111111,lod=0)
# ---------- wheels
def wheel(s,z):
    c=(s*.622,WY,z);pv=dict(pivot=(0,WY,z)) if 0 else dict(pivot=c)
    tyre=[(.148,-.056),(.158,-.066),(.190,-.073),(.222,-.071),(.243,-.062),(.2545,-.046)]
    tyre=tyre+[(r,-u) for r,u in tyre[::-1]]
    rim=[(.146,-.05),(.151,.058),(.159,.066),(.156,.071),(.148,.067),(.144,.042),(.134,.028),(.112,.031),(.094,.046),(.078,.050),(.058,.040),(.036,.037),(.031,.053),(.025,.058),(0,.058)]
    low=[(.146,-.05),(.19,-.073),(.243,-.062),(.256,-.03),(.256,.03),(.243,.062),(.19,.073),(.15,.06)]
    car.add(*lathe(tyre,32,c,s),TYRE,0x1a1a1b,smooth=.5,**pv)['only']=(0,);car.add(*lathe(low,22,c,s),TYRE,0x1a1a1b,smooth=.7,keep=2,**pv)['only']=(1,)
    car.add(*lathe(rim,28,c,s),METAL,0xe2e4e6,smooth=.7,**pv)['only']=(0,);car.add(*lathe([rim[2],rim[3],rim[5],rim[6],rim[8],rim[9],rim[11],rim[12],rim[14]],14,c,s),METAL,0xe2e4e6,smooth=.7,keep=2,**pv)['only']=(1,)
    car.add(*lathe([(0,-.045),(.15,-.05)],16,c,s),PLAIN,0x0b0b0c,keep=2,**pv)
    n=8
    for i in range(n):
        a=2*pi*i/n;cs,sn=math.cos(a),math.sin(a);ring=[]
        for b in np.arange(8)*pi/4:
            r=.1165+.0085*math.cos(b);t=.0175*math.sin(b);u=np.interp(r,[.094,.112,.134],[.046,.031,.028])+.0022;ring.append((c[0]+s*u,c[1]+r*sn+t*cs,c[2]+r*cs-t*sn))
        car.add(ring,[list(range(8))[::-s]],PLAIN,0x060607,keep=2,ao=False,**pv)
    for i in range(4):
        a=pi/4+pi*i/2;car.add(*lathe([(.010,.036),(.010,.050),(.006,.053),(0,.053)],6,(c[0],c[1]+.056*math.sin(a),c[2]+.056*math.cos(a)),s),METAL,0x8a8d90,lod=0,**pv)
    car.add([(c[0]+s*(-.045),c[1]+r*math.sin(a),c[2]+r*math.cos(a)) for r in (.03,.115) for a in np.arange(16)*pi/8],[[i,(i+1)%16,16+(i+1)%16,16+i][::s] for i in range(16)],METAL,0x55524e,lod=0,keep=2,**pv)
for s in (1,-1):
    for z in (WZ,-WZ):wheel(s,z)
car.add(*tube([(-.60,.245,-WZ),(.60,.245,-WZ)],.03,8),PLAIN,0x161616);car.add(*tube([(-.60,.245,WZ),(.60,.245,WZ)],.022,8),PLAIN,0x161616)
car.add(*tube([(.30,.20,-1.0),(.34,.20,-1.35),(.36,.215,-1.585)],.018,10),METAL,0x6f6a64);car.add(*move(rbox(.34,.12,.18,.05,2),(.18,.21,-1.38)),METAL,0x4c4844)
# ---------- cabin
C=lambda g,c,**k:car.add(*g,k.pop('tag',CLOTH),c,**k)
def seat(x,z,w):
    C(move(rbox(w,.15,.50,.055,1,1),(x,.415,z),rx=-.12),0x46536a);C(move(rbox(w*.98,.56,.12,.05,1,1),(x,.70,z-.27),rx=-.24),0x46536a)
    C(move(rbox(w*.56,.50,.02,.01,1),(x,.70,z-.205),rx=-.24),0x8a8f98,lod=0);C(move(rbox(w*.56,.02,.42,.01,1),(x,.489,z+.02),rx=-.12),0x8a8f98,lod=0)
    C(move(rbox(w*.56,.15,.085,.035,2,1),(x,1.055,z-.365),rx=-.2),0x46536a)
    for s in (1,-1):C(tube([(x+s*.05,.93,z-.33),(x+s*.05,1.0,z-.35)],.006,6),0x999999,tag=METAL,lod=0)
seat(-.315,-.02,.46);seat(.315,-.02,.46)
C(move(rbox(.78,.16,.44,.06,1,1),(0,.42,-.78),rx=-.10),0x46536a);C(move(rbox(.78,.50,.12,.05,1,1),(0,.69,-1.03),rx=-.25),0x46536a)
C(move(rbox(1.06,.02,.33,.008,1),(0,.86,-1.24)),0x2a2a2c)
# dashboard: a smooth moulding with a hooded cluster on the right
dp=sdf(rounded([(.40,.66,.03),(.44,.80,.05),(.50,.875,.04),(.78,.885,.03),(.80,.60,.02),(.62,.58,.05),(.50,.62,.04)]))
hood=sdf(rounded([(.385,.80,.02),(.42,.925,.04),(.52,.945,.05),(.66,.88,.03),(.60,.78,.02)]))
def D(x,y,z):return np.minimum(smax(np.abs(x)-.60,dp(z,y),.04),smax(np.abs(x+.335)-.175,hood(z,y),.05))
o=solid(D,(-.65,.5,.35),(.65,1.0,.85),.016,False);thin(o,900);q=car.obj(o,CLOTH,0x25262a,smooth=.8);q['ratio']={0:1,1:.3}
car.add([(-.335+s*.14,y,z) for y,z in ((.835,.392),(.915,.418)) for s in (1,-1)],[[0,1,3,2]],MARK,0xffffff,uv=[(0/16,7/16),(4/16,7/16),(0/16,5/16),(4/16,5/16)],keep=2,ao=False)
for x in (-.06,.06,.50,-.52):
    C(move(rbox(.095,.05,.012,.006,1),(x,.80,.432),rx=-.2),0x0c0c0d,lod=0)
    for i in range(3):C(move(rbox(.085,.004,.010,.001,1),(x,.786+i*.014,.424),rx=-.2),0x35363a,lod=0)
C(move(rbox(.19,.055,.02,.006,1),(0,.73,.425),rx=-.15),0x0e0e10);C(move(rbox(.26,.09,.012,.006,1),(.33,.70,.425),rx=-.15),0x1b1c1f,lod=0)
# fare meter with red digits, prayer flags of the dashboard, a small brass bell
C(move(rbox(.155,.062,.075,.008,2),(.02,.918,.56)),0x15161a);car.add([(.02+s*.068,y,.5215) for y in (.898,.938) for s in (1,-1)],[[0,1,3,2]],SIGN,0xffffff,uv=[(4/16,7/16),(8/16,7/16),(4/16,5/16),(8/16,5/16)],keep=2,ao=False)
C(move(lathe([(.022,-.02),(.018,-.005),(.012,.01),(.004,.016),(0,.016)],10),(.20,.905,.56),rz=pi/2),0xc79a3a,tag=METAL,lod=0)
# steering wheel
def ringpath(c,r,tilt,n=28):return [np.array(c)+[r*math.cos(a),r*math.sin(a)*math.cos(tilt),r*math.sin(a)*math.sin(tilt)] for a in np.arange(n)*2*pi/n]
sw=(-.345,.865,.255);C(tube(ringpath(sw,.200,.52),.0125,8,True),0x101113);C(move(rbox(.13,.075,.03,.014,2),sw,rx=-.52+0),0x15161a)
for a in (0.15,pi-.15,-pi/2):C(tube([sw,np.array(sw)+[.197*math.cos(a),.197*math.sin(a)*math.cos(.52),.197*math.sin(a)*math.sin(.52)]],.011,6),0x15161a)
C(tube([sw,(-.335,.72,.50)],.028,8),0x18191c);C(tube([(-.335,.83,.33),(-.50,.86,.33)],.006,6),0x0d0d0e,lod=0)
C(tube([(0,.33,.22),(0,.50,.17)],.007,6),0x888888,tag=METAL);C(move(ball(.022,10),(0,.515,.165)),0x111113);C(move(rbox(.10,.05,.18,.02,1),(0,.335,.2)),0x1b1b1d)
# mirror with a mala of beads and a marigold tuft
mz=wind.lift([(0,.50)],-.035)[0];C(move(rbox(.20,.055,.022,.01,1),mz+[0,-.01,-.03]),0x121315);car.add(*move(rbox(.185,.042,.003,.001,1),mz+[0,-.01,-.042]),METAL,0xa8b6bf,lod=0,keep=2)
for i in range(22):
    a=2*pi*i/22;C(move(ball(.0062,4),mz+[.030*math.sin(a),-.115+.075*math.cos(a),-.025]),(0x7b2a1d,0x8d3a22,0xc98a2b)[i%13==0 and 2 or i%2],lod=0,keep=2)
C(move(ball((.014,.022,.014),8),mz+[0,-.21,-.025]),0xf39a14)
for s in (1,-1):P=wind.lift([(s*.27,.55)],-.03)[0];C(move(rbox(.34,.10,.012,.005,1),P+[0,.0,-.05],rx=1.25),0xb9b4a8)
C(tube([(s_,.99-.0,-.0) for s_ in ()] or [(-.60,.985,-.24),(-.585,.62,-.28)],.012,4),0x1c1c1e,lod=0)
# ---------- roof: luggage carrier and the lit sign
ry=lambda x,z:top.lift([(x,z)],0)[0][1]
for x in (-.46,-.23,0,.23,.46):car.add(*tube([(x,ry(x,z)+.075,z) for z in np.linspace(-.86,.04,4)],.0085,6),METAL,0x4a4d50)
for z in (-.86,-.41,.04):car.add(*tube([(x,ry(x,z)+.075,z) for x in np.linspace(-.50,.50,5)],.011,6),METAL,0x4a4d50)
rail=[(-.50,-.86),(.50,-.86),(.50,.04),(-.50,.04)];car.add(*tube([(x,ry(.5,z)+.135,z) for x,z in resample(rounded([(*q,.08) for q in rail],5),.2)],.011,6,True),METAL,0x4a4d50)
for x,z in ((-.50,-.75),(.50,-.75),(-.50,-.07),(.50,-.07)):
    f_=1.08;car.add(*tube([(x*f_,1.292,z),(x*1.02,ry(x,z)+.06,z),(x,ry(.5,z)+.135,z)],.011,6),METAL,0x4a4d50);car.add(*move(rbox(.02,.05,.06,.006,1),(x*1.095,1.288,z)),PLAIN,BLACK)
sy=ry(0,.17);car.add(*move(rbox(.44,.022,.13,.008,1),(0,sy+.012,.17)),PLAIN,BLACK)
g=rbox(.42,.125,.105,.022,3,1);g[0][:,2]*=1-.35*(g[0][:,1]>0);car.add(*move(g,(0,sy+.083,.17)),SIGN,0xf4c21a,uv=np.full((len(g[0]),2),[15.5/16,15.5/16]))
for d in (1,-1):
    z=lambda y:.17+d*(.0535-.0185*(.5+(y-sy-.083)/.09));ys=(sy+.045,sy+.121)
    car.add([(d*-s*.185*-1*1,y,z(y)) for y in ys for s in (-1,1)],[[0,1,3,2]],SIGN,0xffffff,keep=2,ao=False,uv=[(4/16,2/16),(8/16,2/16),(4/16,0),(8/16,0)])
# ---------- stickers: rear glass, door numbers, tax disc
mark(back,0,.52,.62,.085,(8,0,8,1),off=-.004,flipu=True);mark(back,.36,.17,.13,.13,(8,1,2,2),off=-.004,flipu=True);mark(back,-.36,.17,.13,.13,(10,1,2,2),off=-.004,flipu=True)
mark(wind,.44,.10,.075,.075,(12,1,2,2),off=-.004,flipu=False)
for s,fr in sides:mark(fr,-.60,.655,.33,.11,(8,3,3,1),off=.0025,flipu=s>0)
P=front.lift([(0,.656)],.002)[0];C(move(rbox(.052,.040,.010,.005,2),P),0xc9ccce,tag=METAL);mark(front,0,.656,.044,.034,(14,1,2,2),off=.0145)
# ---------- low driver for the depth pass and distance
DR=64;skin,shirt=0x9a6a4c,0x5c7694
for g,c in ((move(ball((.19,.27,.12),10),(-.335,.74,-.13),rx=-.15),shirt),(move(ball((.085,.12,.10),10),(-.335,1.13,-.10)),skin),(move(ball((.092,.085,.105),8),(-.335,1.19,-.115)),0x16130f),
  (tube([(-.18,.90,-.10),(-.13,.76,.08),(-.19,.90,.27)],.045,6),shirt),(tube([(-.49,.90,-.10),(-.53,.76,.08),(-.48,.90,.27)],.045,6),shirt)):car.add(*g,PLAIN+DR,c,ao=False)
# ---------- middle and far: whole skin with dark glass laid on
def far(only,n,grid,wn,lift):
    o=solid(F,(-.8,.12,-1.72),(.8,1.5,1.74),.045 if n>500 else .10);thin(o,n);settle(o,F,.012 if n>500 else .03);q=car.obj(o,PAINT,0xffffff);q['only']=only;q['body']=True;q['keep']=2
    for fr,gs in ((L,(gfront,grear,gquart)),(Rt,(gfront,grear,gquart)),(wind,(gwind,)),(back,(gback,))):
        for g in gs:
            P,f,_=fr.patch(g[::4] if only==(3,) else g[::2],lift,grid);car.add(P,f,GLASS,0x10181a,ao=False,keep=2)['only']=only
    for poly,s in ((1,1),(-1,-1)):
        P=[(1.735,.40),(1.60,.40)];car.add(*move(cube(1.38,.23,.26),(0,.40,s*(1.53 if s>0 else 1.46))),PLAIN,0x232528,keep=2)['only']=only
    for s in (1,-1):
        P,f,_=front.patch([(s*.43,.59),(s*.61,.59),(s*.61,.73),(s*.43,.73)][::s],lift,.3);car.add(P,f,HEAD,0xdfe5e8,ao=False,keep=2)['only']=only
        car.add(*move(cube(.03,.17,.05),(s*.60,.65,-1.50)),TAIL,0xb3121a,ao=False,keep=2)['only']=only
        for z in (WZ,-WZ):
            far_wheel(car,L if s>0 else Rt,s,WY,z,WR,only[0])
    P,f,_=front.patch([(-.41,.59),(.41,.59),(.41,.722),(-.41,.722)],lift,.3);car.add(P,f,PLAIN,0x121314,ao=False,keep=2)['only']=only
    car.add(*move(cube(.42,.12,.10),(0,sy+.083,.17)),SIGN,0xf4c21a,uv=np.full((len(cube(.42,.12,.10)[0]),2),[15.5/16,15.5/16]),keep=2)['only']=only
far((2,),1000,.2,12,.014);far((3,),84,3,6,.028)
for q in car.parts:
    if 'only' in q:q['lod']=9
# ---------- the detail atlas
at=Atlas()
for g in (grear,gfront,gquart):pass
at.line(1,door,True,.0065,1);at.line(1,rdoor,True,.0065,1);at.line(1,fuel,True,.003,.75);at.line(1,[(-.70,.505),(.72,.505)],False,.005,.35,1)
at.line(1,S((484,632),(1240,632)),False,.004,.6,.8)
at.line(1,S((100,365),(180,240),(275,95)),False,.004)
top_=[(.612,.70),(.628,1.05),(.622,1.30),(.612,1.52)];at.line(2,[(z,x) for x,z in top_],False,.0045)
for i in range(13):
    x=.10+i*.026;at.area(2,[(.765,x),(.80,x+.008),(.80,x+.020),(.765,x+.012)],-1,.95,.003)
at.line(2,[(-1.06,.0),(-1.06,.40),(-1.02,.50)],False,.004)
hatch=rounded([(0,.57),(.50,.57,.03),(.50,.75,.05),(.585,.86,.08),(.50,1.30,.06),(0,1.335)]);at.line(4,hatch,False,.0045)
at.line(3,[(0,.747),(.42,.745),(.62,.742)],False,.004,.6)
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
lv=finish(car,F,[(0,1),(1,.24),(2,1),(3,1)],atlas=at)
export('maya',lv,OUT,dict(name='maya',door=[-.66,.256,S((1236,300))[0][0]],screen=[float(-q) for q in wind.d],seat=[-.345,.405,-.09]))
at.save(OUT+'/maya-detail.raw')
if PIC:
    v={'a':((-2.6,1.45,4.0),(0,.62,.15),48),'b':((-5.6,1.25,.35),(0,.66,.05),50),'c':((-2.7,1.65,-3.5),(0,.62,-.1),46),'d':((.9,1.35,3.6),(0,.66,.3),46),'e':((-1.5,1.1,1.6),(-.1,.85,.1),30)}
    studio(lv[0],[v[k] for k in 'abcd'],PIC,rgb(0xeeeeec),(1100,740))
