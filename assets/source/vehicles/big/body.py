"""Large vehicles. Authoring in Blender's Y-up game coordinates. The shared
coachbuilder supplies section curves, solid primitives and the studio."""
import os,sys
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../cars'))
from carlib import *
from coach import rect,BLACK,RUBBER
from math import sin,cos
B=0x16191b
SEAL=0x0c1013
GL=0x253840
SIL=0xbabdc0
W=0xffffff
RED=0xc41918
GOLD=0xffae28
BLUE=0x154b90
DARK=0x22323e
PASS=7
LINER=17
STRIP=18
def start(name,level,wheel,front,seat):
    global car,L,meta,pivot,paint
    L=level;car=Car(name);pivot=(0,0,0);paint=0
    meta=dict(name=name,door=[-front[0],wheel,front[1]],screen=[0,.09,.996],seat=seat)
def put(g,col,tag=0,uv=None,smooth=.65,pv=None):
    p,f=g
    if not len(f):return
    return car.add(p,f,tag+paint,col,uv=uv,smooth=smooth,pivot=pv if pv is not None else pivot)
def box(at,d,col=B,tag=0,r=0,**k):
    put(move(rbox(*d,r,1) if r and L==0 else cube(*d),at,**k),col,tag,smooth=.89 if r else .6)
def rod(a,b,r,col=B,tag=0,n=6):
    put(tube([a,b],r,n if L==0 else 4),col,tag,smooth=1.7)
def patch(p,col,tag=0,rev=False,uv=None):
    put((p,[list(range(len(p)))[::-1 if rev else 1]]),col,tag,uv)
def strip(a,b,col,tag=0,rev=False,uv=None):
    n=len(a)
    put((list(a)+list(b),[[i,i+1,n+i+1,n+i][::-1 if rev else 1] for i in range(n-1)]),col,tag,uv,smooth=1.29)
def panel(s,x,z0,z1,y0,y1,col,tag=0,**k):
    patch([(s*x,y0,z0),(s*x,y0,z1),(s*x,y1,z1),(s*x,y1,z0)],col,tag,s>0,**k)
def end(s,z,x0,x1,y0,y1,col,tag=0,**k):
    patch([(x0,y0,s*z),(x1,y0,s*z),(x1,y1,s*z),(x0,y1,s*z)],col,tag,s<0,**k)
def decal(at,w,h,row,face=1,side=0,lit=False):
    # 1024 by 128 pixel cells, left to right as viewed from outside.
    x,y,z=at
    right=np.array([face,0,0] if not side else [0,0,-side])
    patch([at+right*w*u+[0,h*v,0] for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],W,SIGN if lit else MARK,
          uv=[(.003,(row+.98)/16),(.997,(row+.98)/16),(.997,(row+.02)/16),(.003,(row+.02)/16)])
def roundface(at,w,h,r,col,tag=0,face=1,side=0,lens=False):
    x,y,z=at
    a=rect(-w/2,w/2,-h/2,h/2,r,4 if L==0 else 2)
    patch([(x+u*face,y+v,z) if not side else (x,y+v,z-u*side) for u,v in a],col,tag,uv=a/[w/2,h/2] if lens else None)
def lamp(x,y,z,s=1,size=.19,tag=HEAD,col=0xd7e2e5,ratio=1):
    w=size*ratio
    roundface((x,y,z),w+.036,size+.036,size*.55,SEAL,face=s)
    if L==0:roundface((x,y,z+.006*s),w+.019,size+.019,size*.55,SIL,METAL,s)
    roundface((x,y,z+.013*s),w,size,size*.5,col,tag,s,lens=True)
def plate(y,z,s=1,x=0,w=.45):
    h=w*.33
    box((x,y,z),[w+.02,h+.02,.028],SEAL)
    decal((x,y,z+.016*s),w,h,4,s)
def wheels(w,R,axles,three=False):
    global pivot
    for z in axles:
        front=z>0
        for s in ((1,) if three and front else (1,-1)):
            mid=three and front
            t=R*(.31 if three else .29)
            x=0 if mid else s*(w-t-.035)
            pivot=(x,R,z)
            # Rolled sidewalls, an inset steel disc with a deep rear dish.
            def rim(profile,n,col,tag=0):
                put(lathe([(r*R,u*t) for r,u in profile],n,pivot,s),col,tag,smooth=1.2)
            n=[36,18,10,7][L]
            if L==3:
                rim([(.01,-1),(.99,-1),(.99,1),(.01,1)],n,0x181818,TYRE);continue
            rim([(.01,-.85),(.87,-.85),(1,-.68),(1,.7),(.93,.96),(.72,1),(.56,.84)] if L else
                [(.01,-.9),(.8,-.9),(.94,-.8),(.997,-.61),(1,.6),(.974,.79),(.92,.95),(.79,1.02),(.65,.99),(.57,.89),(.55,.8)],n,0x252423,TYRE)
            green=car.name=='pipal'
            col=W if green else (0x606361 if three else 0x9b9991)
            if L==2:
                rim([(.56,.84),(.001,.85)],n,col,PAINT if green else METAL);continue
            rim([(.59,.82),(.59,.94),(.55,.98),(.515,.92),(.485,.35),(.26,.4 if not front else .85),(.23,.97),(.01,.97)] if not L else
                [(.58,.84),(.54,.91),(.27,.55),(.2,.88),(.001,.88)],n,col,PAINT if green else METAL)
            for j in range(8 if not three else 5):
                a=2*pi*j/(8 if not three else 5)
                u,v=sin(a)*R,cos(a)*R
                # Vent holes sunk into the steel and alternating wheel studs.
                pts=[(x+s*t*(.81 if front else .54),R+.397*u+.072*R*sin(b),z+.397*v+.072*R*cos(b)) for b in np.arange(8 if not L else 5)*2*pi/(8 if not L else 5)]
                patch(pts,SEAL,rev=s>0)
                if not L:rod((x+s*t*.95,R+.173*u,z+.173*v),(x+s*t*1.13,R+.173*u,z+.173*v),.037*R,SIL,METAL)
            if not L:rim([(.14,1),(.135,1.19),(.098,1.25),(.001,1.25)],16,0x717170,METAL)
            pivot=(0,0,0)
            if not front and not three and L<2:
                box((s*(w-.23),R*.6,z-R-.12),(.41,R*.85,.033),0x24211f)
                if not L:
                    put(lathe([(R*r,u*t) for r,u in [(.001,-1),(.9,-1),(1,-.7),(1,.7),(.86,.95),(.01,.95)]],20,(x-s*2.04*t,R,z),s),B,TYRE,pv=(x-s*2.04*t,R,z))
        if L<2 and not mid:rod((-w+.18,R,z),(w-.18,R,z),R*.18,0x272523)
    pivot=(0,0,0)
def arch(s,w,z,R,y0,y1,col=W,tag=PAINT):
    # A real opening: the skirt wraps the lip and returns into a dark well.
    r=R*1.17;n=[19,11,6][L]
    path=[(-r,y0)]+[(-r*cos(a),R+r*sin(a)) for a in np.linspace(0,pi,n)]+[(r,y0)]
    lip=[(s*w,y,z+u) for u,y in path]
    strip(lip[1:-1],[(x,y1,v) for x,y,v in lip[1:-1]],col,tag,s>0)
    strip(lip,[(s*(w-R*.83),y,v) for x,y,v in lip],SEAL,0,s<0)
    if L<2:
        put(tube(lip,R*.039,6 if not L else 4),0x343331,smooth=1.7)
        patch([(s*(w-R*.83),y,v) for x,y,v in lip],SEAL,rev=s<0)
def visitor(x,y,z,number=0,turn=0,stand=False,driver=False,extra=False):
    # A seated hip joint, or the same pelvis standing above the footboard.
    if L>1:return
    if L==0:meta.setdefault('people',[]).append([x,y,z,number,turn,stand,driver,extra])
    # The posed skin is baked into the same mesh by occupants.mjs.
    if not stand:return
    # The fare bag hangs off the leaning chest.
    put(tube([(x+.23,y+.48,z+.157),(x+.262,y+.336,z+.048),(x+.185,y+.039,z-.13)],.015,6),0x331f12,PASS)
    box((x+.167,y+.046,z-.09),(.092,.182,.228),0x543425,PASS,.015)
    box((x+.219,y+.087,z-.09),(.018,.092,.215),0x795736,PASS,.009)
    if not L:box((x+.231,y+.05,z-.09),(.012,.03,.042),0xc9a65a,PASS)
def cab():
    x,y,z=meta['seat']
    box((x,y-.1,z),(.47,.14,.45),DARK,r=.05)
    box((x,y+.217,z-.197),(.48,.69,.105),DARK,r=.05,rx=-.12)
    visitor(x,y,z,0,driver=True)
    if L==0:
        c=(x,y+.495,z+.36)
        rod((x,y+.18,z+.56),c,.041,B)
        put(tube([(x+.213*cos(a),c[1]+.145*sin(a),c[2]+.14*sin(a)) for a in np.arange(22)*pi/11],.018,6,True),SEAL)
        for s in (-1,1):rod(c,(x+s*.21,c[1],c[2]),.017)
        box(c,(.15,.073,.087),B,r=.027)
def mirror(s,w,z,y,k=1,tag=0):
    a=(s*(w-.05),y+.23*k,z-.12*k);b=(s*(w+.22*k),y+.22*k,z+.11*k)
    rod(a,b,.023*k,B,tag);rod(b,(b[0],y,b[2]),.019*k,B,tag)
    box((b[0],y,b[2]),(.188*k,.395*k,.104*k),B,tag,.05,ry=-s*.25)
    if not L:box((b[0]+s*.015*k,y,b[2]-.051*k),(.161*k,.36*k,.013*k),0xb2c6d0,tag+METAL,ry=-s*.25)
def blades(y,z,w):
    for s in (-1,1):
        p=(w*(.05 if s>0 else -.8),y,z)
        def pt(dx,h):return (p[0]+w*dx,y+h,z-.09*h)
        put(tube([p,pt(.36,.16),pt(.51,.156)],.014,5),B,WIPER,pv=p)
        put(tube([pt(.17,.176),pt(.83,.136)],.017,5),SEAL,WIPER,pv=p)
def bus(lv,local=False):
    global paint
    w,h,l,R,base=(1.175,3.03,4.32,.49,4.7) if local else (1.215,3.21,5.15,.53,5.65)
    f=l-1.86;rear=f-base;D=l-.265;a=D-.92;b=-D+1.02
    start('neel' if local else 'pipal',lv,R,(w,D),[-.61,1.27,l-.9])
    wheels(w,R,[f,rear])
    belt=1.90 if not local else 1.805
    top=h-.26
    if L==3:
        box((0,(belt+.36)/2,0),(2*w,belt-.36,2*l),W,PAINT)
        box((0,(belt+h)/2,0),(2*w-.06,h-belt,2*l-.14),DARK)
        box((0,h-.09,0),(2*w,.17,2*l-.16),W,PAINT)
        for s in [-1,1]:
            panel(s,w+.005,-D,D,.85,1.2,W)
            for i in range(5):panel(s,w-.025,-D+i*D*.4,-D+.11+i*D*.4,belt,top,SEAL)
            end(1,l+.003,.8*s-.17,.8*s+.17,.62,.82,W,HEAD)
            end(-1,l+.003,.99*s-.07,.99*s+.07,.63,.94,RED,TAIL)
        return
    box((0,.61,0),(2*w-.93,.44,2*D),0x2b2928)
    # Cut out the stairwell so the deck stops behind the folding leaves.
    box((-.295,.8,0),(2*w-.73,.11,2*D),0x393633)
    box((w-.365,.8,(a-D)/2),(.59,.11,D+a),0x393633)
    # Crown, rolled gutters, longitudinal ribs.
    roof=[(-w,h-.20),(-w+.025,h-.115),(-w+.115,h-.055),(0,h),(w-.115,h-.055),(w-.025,h-.115),(w,h-.20)]
    strip([(x,y,-D) for x,y in roof],[(x,y,D) for x,y in roof],W,PAINT,True)
    if L<2:
        box((0,h-.155,0),(2*w-.042,.055,2*D+.149),0x8d8675,LINER)
        for s in (-1,1):
            for z in (-.5*D,.5*D):
                box((s*.59,top-.048,z),(.103,.049,D-.23),0xffe9b9,STRIP)
        for side in (-1,1):
            box((side*(w-.062),h-.209,0),(.123,.139,2*D),0x1e2323)
        for z in (-D,D):
            box((0,h-.209,z),(2*w-.132,.136,.156),0x232522)
        for z in (-D*.52,D*.45):
            box((0,h-.005,z),(.88,.09,.72),0xb7bbae,r=.044)
            if not L:box((0,h+.032,z),(.73,.04,.58),0xc8c9bf,r=.02)
        if not L:
            for x in [-.87,-.51,.51,.87]:rod((x,h-.046*abs(x),-D),(x,h-.046*abs(x),D),.014,SIL,METAL)
    for s in [-1,1]:
        left=s>0
        z0=b if left else -D
        z1=a
        # Front driver's access leaf, rear skirt and two true wheel openings.
        r=1.17*R
        for p,q in [(z0,rear-r),(rear+r,f-r),(f+r,z1)]:
            panel(s,w,p,q,.36,1.28,W,PAINT)
            if L<2:
                panel(-s,-w+.036,p,q,.36,1.28,0x3c4141)
                for zz in np.linspace(p,q,max(2,int((q-p)/1.03)+1)):
                    panel(s,w+.002,zz-.005,zz+.005,.37,1.22,0x253228)
                    if not L:box((s*(w+.008),1.133,zz+.083),(.02,.026,.098),B)
        for z in (rear,f):arch(s,w,z,R,.36,1.28)
        panel(s,w,z0,z1,1.28,belt,W,PAINT)
        if L<2:
            panel(-s,-w+.035,z0,z1,1.28,belt,0x645e50)
            panel(s,w+.004,z0,z1,1.215,1.229,0x273234)
        # Long painted wave, cut to follow the wheel wells.
        zz=sorted(set(list(np.linspace(z0,z1,58 if L<2 else 14))+[rear-r,rear+r,f-r,f+r]))
        def wave(z):
            t=(z-z0)/(z1-z0)
            return (1.51 if local else .735+.73*max(0,sin((t-.093)*pi*1.98))**.72+.55*max(0,(t-.654)/.346))
        def bottom(z):
            return max(.795,*[R+math.sqrt(max(0,(r+.035)**2-(z-v)**2)) for v in (rear,f)])
        for off,dep,c in [(0,0,0xedeede),(.043,.063,0xffd875)]:
            strip([(s*(w+.006),max(bottom(z),wave(z))+off if dep else bottom(z),z) for z in zz],
                  [(s*(w+.006),max(wave(z),bottom(z))+dep,z) for z in zz],c,0,s>0)
        for p,q in [(z0,rear-r),(rear+r,f-r),(f+r,z1)]:
            for k in range(1 if L>=2 else 3):panel(s,w+.007,p,q,.64+k*.054,.669+k*.054,W)
        decal((s*(w+.012),1.568,1.08),2.23,.298,3 if local else 2,side=s)
        if local:
            panel(s,w+.004,z0,z1,1.718,belt,0xfaf9e8)
            panel(s,w+.005,z0,z1,h-.24,h-.188,W)
        if L<2:
            x=s*(w+.018)
            for t,c in [(.183,0xf4d473),(.154,0x104758)]:
                roundface((x,1.008,.267),t*2,t*2,t,c,side=s)
                x+=s*.004
            patch([(x,.95,.14),(x,1.117,.267),(x,.95,.39)],W,rev=s<0)
            for z in (z0+.18,-1,.83,a-.11):
                box((s*(w+.014),.907,z),(.028,.053,.13),GOLD,AMBER,.012)
        panel(s,w,z0,z1,top,h-.19,W,PAINT)
        count=5 if local else 6
        # Square sliding lights under a projecting black rain gutter.
        for i in range(count):
            u=z0+i*(z1-z0)/count;v=z0+(i+1)*(z1-z0)/count
            panel(s,w-.025,u,v,belt,top,GL,GLASS)
            if not L:
                for zp,sign in [(u+.07,1),(v,-1)]:
                    for y,d in [(belt+.045,1),(top-.12,-1)]:
                        patch([(s*w,y,zp),(s*w,y,zp+.093*sign),(s*w,y+.023*d,zp+.023*sign),(s*w,y+.093*d,zp)],B,rev=sign*d*s>0)
            for m,n in [(belt,belt+.047),(top-.123,top),(top-.293,top-.266)]:
                panel(s,w+.001,u,v,m,n,B)
            box((s*(w-.027),(top+belt)/2,u+.032),(.084,top-belt,.076),B)
            if L<2:
                box((s*(w-.011),top-.278,(u+v)/2),(.07,.028,v-u),0x3d4244,METAL)
                panel(s,w-.011,(u+v)/2,(u+v)/2+.024,belt+.047,top-.293,0x292825)
                # Pleated curtain drawn back against each pillar.
                for j in (range(5) if not L else range(2)):
                    x=s*(w-.092+j%2*.028);t=u+.046+j*.043
                    strip([(x,belt+.01,t),(x,belt+.44,t-j*.025),(x,top-.08,t+j*.013)],
                          [(x,belt+.01,t+.052),(x,belt+.44,t-j*.025+.047),(x,top-.08,t+.066)],
                          [0x934132,0x642922][j%2] if local else [0x405358,0x253740][j%2],0,s<0)
        if L<2:
            box((s*w,top-.059,(z0+z1)/2),(.069,.113,z1-z0),B,r=.023)
            if local:
                for i in range(count):
                    v=z0+(i+.5)*(z1-z0)/count
                    panel(s,w+.036,v-(z1-z0)/count*.467,v+(z1-z0)/count*.467,top-.238,top-.012,0xf0efe0)
                    decal((s*(w+.04),top-.131,v),(z1-z0)/count*.865,.162,1,side=s,lit=True)
            else:
                decal((s*(w+.038),top-.079,.32),3.217,.125,0,side=s,lit=True)
            box((s*w,belt,(z0+z1)/2),(.046,.049,z1-z0),B)
            if local:
                for y in (belt+.123,belt+.276):
                    rod((s*(w+.03),y,z0),(s*(w+.03),y,z1),.014,0x47433c,METAL)
            for j,z in enumerate(np.arange(z0+.29,z1-.25,.791)):
                box((s*.734,1.58,z-.177),(.83,.88,.11),0x223852,LINER,r=.042,rx=-.13)
                if not L:
                    box((s*.734,1.235,z),(.84,.14,.458),0x2b4666,r=.055)
                    for u in [.511,.945]:
                        box((s*u,1.95,z-.215),(.34,.188,.124),0x99a3a9,LINER,r=.03,rx=-.13)
                if (j+int(left))%3==1:
                    visitor(s*.874,1.397,z,j//3+int(left),-.14*s)
                    if j<2 or (j==3 and not local):visitor(s*.413,1.397,z,j+2,.09*s,extra=True)
            rod((s*.392,top-.09,z0),(s*.392,top-.09,a),.024,0xf0ad34)
            if not L:
                for z in np.arange(z0+.3,a,.742):
                    rod((s*.39,top-.08,z),(s*.39,top-.27,z),.012,0xd1ad66)
                    put(tube([(s*.39,top-.27,z),(s*.39,top-.398,z-.072),(s*.39,top-.398,z+.072)],.012,5,True),0xe0b349)
        if not left:
            paint=DOOR
            panel(s,w,a,D,.36,1.52,W,PAINT)
            panel(s,w-.016,a,D,1.52,top,GL,GLASS)
            panel(s,w,a,D,top,h-.19,W,PAINT)
            for z in [a+.02,D-.023,(a+D)*.5]:box((s*(w-.012),2.214,z),(.064,top-1.48,.048),B)
            for m in [1.52,top-.04]:box((s*(w-.012),m,(a+D)/2),(.069,.073,D-a),B)
            box((s*(w+.012),1.423,a+.22),(.045,.064,.152),B,r=.017)
            panel(s,w+.004,a,a+.012,.36,1.5,B)
            paint=0
        else:
            for back,u,v in [(True,-D,b),(False,a,D)]:
                panel(s,w,u,v,top,h-.19,W,PAINT)
                box((w-.039,top-.073,(u+v)/2),(.114,.156,v-u),B)
                if back:
                    for j in range(4):
                        m=u+(v-u)*(j+.5)/4
                        box((w-.04,(top+.36)/2,m),(.088,top-.36,.04),B)
                        panel(1,w-.047,m-.13,m+.13,.4,top,GL,GLASS)
                    for y in (.41,1.34,top-.04):box((w-.04,y,(u+v)/2),(.085,.087,v-u),SEAL)
                elif L<2:
                    for i in (0,1,2):
                        box((w-.12-.236*i,.385+i*.185,(u+v)/2),(.236,.11,v-u),0x46494b)
                        box((w-.012-.236*i,.436+i*.185,(u+v)/2),(.035,.026,v-u),0xebc044)
                    for t in (u+.062,v-.062):
                        box((w-.126,(top+.37)/2,t),(.28,top-.37,.076),B)
                        rod((w-.246,.659,t),(w-.246,top,t),.025,0xffb32d)
                        box((w-.42,1.62,t),(.295,2.1,.035),0x2b3639)
                        # Paired folding leaves resting against the stairwell.
                        for j in range(2):
                            zz=t+(.024+j*.04)*(1 if t<u+.3 else -1)
                            for yy in (.53,1.44,top-.23):
                                box((w-.308,yy,zz),(.433,.059,.042),B)
                            for xx in (w-.101,w-.511):
                                box((xx,(top+.33)/2,zz),(.029,top-.576,.039),SEAL)
                            end(1,zz,w-.51,w-.1,.57,top-.234,GL,GLASS)
                    # Handhold on the forward jamb, level with the wrist.
                    pole=v-.131
                    put(tube([(w-.072,.919,pole+.068),(w+.029,.953,pole),(w+.029,1.941,pole),(w-.072,1.988,pole+.068)],.021,7 if not L else 4),0xeaa82a,smooth=1.4)
                    visitor(w-.115,1.311,(u+v)*.5,3 if local else 1,pi*.5,True)
        if L<2:mirror(s,w,l-.33,2.316)
    # Rounded corners swept around the front and tail. The windscreen bows
    # across the whole width, then leans back into the route board.
    for s in [-1,1]:
        low=1.415 if s>0 else belt
        edge=w-.203
        def plane(x,y):
            return l-.049-.096*(x/edge)**4-(.087*max(0,y-low) if s>0 else .02*max(0,y-low))
        def row(y):
            return [(x,y,s*plane(x,y)) for x in np.linspace(-edge,edge,[19,9,5][L])]
        for side in [-1,1]:
            def corner(y):
                return [(side*(edge+.203*sin(t)),y,s*(D+(plane(edge,y)-D)*cos(t))) for t in np.linspace(0,pi/2,[7,4,3][L])]
            for y0,y1 in [(.36,low),(low,top),(top,h-.195)]:
                strip(corner(y0),corner(y1),B if y0==low else W,0 if y0==low else PAINT,s!=side)
        strip(row(.36),row(low),W,PAINT,s<0)
        lower,upper=row(low),row(top)
        if s>0 and L<2:
            # Quarter-circle windscreen corners cut into the bowed cowl.
            def seal(y,dy):
                radius=.231
                arc=[(edge-radius+radius*sin(a),y+dy*radius*(1-cos(a))) for a in np.linspace(0,pi/2,7 if not L else 4)]
                profile=[(-x,v) for x,v in reversed(arc)]+[(x,y) for x in np.linspace(-edge+radius,edge-radius,13 if not L else 5)[1:-1]]+arc
                line=[(x,v,plane(x,v)) for x,v in profile]
                strip([(x,y,plane(x,y)) for x,v in profile],line,W,PAINT,rev=dy<0)
                return line
            lower,upper=seal(low,1),seal(top,-1)
        strip(lower,upper,GL,GLASS,s<0)
        # Compound curve rolls from the windscreen to the crown. Keep the
        # edge profile identical at the front and rear of the long roof.
        prev=row(top)
        for t in np.linspace(.01,pi/2,6 if not L else 3):
            arc=[(x,top+(h-top-.055*abs(x)/(w-.115))*sin(t),s*(D+(abs(z)-D)*cos(t))) for x,y,z in row(top)]
            strip(prev,arc,W,PAINT,s<0)
            prev=arc
        for side in (-1,1):
            a=(side*w,h-.2,s*D)
            def crown_corner(t):
                q=(side*edge,top+(h-top-.055*edge/(w-.115))*sin(t),s*(D+(plane(edge,top)-D)*cos(t)))
                return [q,(side*(edge+.076),q[1]-.028*sin(t),s*(D+.66*abs(q[2]-s*D))),a]
            prev=crown_corner(0)
            for t in np.linspace(.01,pi/2,6 if not L else 3):
                arc=crown_corner(t)
                strip(prev,arc,W,PAINT,s!=side);prev=arc
        patch([(x,y,s*D) for x,y in roof]+[(w,h-.217,s*D),(-w,h-.217,s*D)],W,PAINT,s>0)
        if L<2:
            for lip in [lower,upper]:put(tube(lip,.032,6 if not L else 4),SEAL,smooth=1.5)
            for k in [0,-1]:rod(lower[k],upper[k],.036,B)
            if s>0:
                for y,width,height,depth,r,c,tag in [(.507,1.985*w,.324,.267,.127,W,PAINT),(.384,1.947*w,.076,.143,.037,0x212224,0)]:
                    pts,tris=rbox(width,height,depth,r,1,4 if not L else 2)
                    pts[:,2]-=.125*(pts[:,0]/w)**6
                    put(move((pts,tris),(0,y,l-depth/2)),c,tag,smooth=1.3)
            else:
                box((0,.507,-l+.102),(w*1.98,.32,.202),W,PAINT,.084)
                box((0,.383,-l+.056),(2.28,.074,.11),0x212224,r=.035)
            plate(.562,l+.005,s)
            for side in [-1,1]:
                x=side*(w-.19)
                if s>0:
                    if local:
                        roundface((x*.919,1.027,l-.019),.418,.66,.175,B)
                        lamp(side*.919,1.181,l-.009,size=.198)
                        lamp(side*.833,.924,l-.009,size=.131)
                        lamp(side*1.019,.924,l-.011,size=.112,tag=AMBER,col=GOLD)
                        end(1,l+.006,side*.864-.275,side*.864+.275,.663,.726,W)
                    else:
                        roundface((x*.88,.858,l-.018),.552,.195,.069,SEAL)
                        for j in range(3):lamp(side*(.736+.157*j),.867-.009*j,l-.009,size=.108,tag=AMBER if j==2 else HEAD,col=GOLD if j==2 else 0xdfe3dc)
                        for j in range(3):end(1,l-.016,side*.893-.24,side*.893+.24,1.013+.057*j,1.039+.057*j,0xf3f0dd)
                    lamp(side*.942,.514,l-.009,size=.096)
                else:
                    roundface((x,1.095,-l+.015),.261,.824,.113,SEAL,face=-1)
                    for j,(tag,col) in enumerate([(TAIL,RED),(WHITE,0xcacac2),(TAIL,RED),(AMBER,GOLD)]):
                        lamp(x,.82+j*.18,-l+.011,-1,.126,tag,col,1.23)
                box((side*.859,h-.137,s*(l-.187 if s>0 else l-.109)),(.21,.058,.06),GOLD if s>0 else RED,AMBER if s>0 else TAIL,.024)
        if s>0:
            box((0,top-.125,l-.199),(2.04,.334,.109),SEAL,r=.05)
            decal((0,top-.122,l-.136),1.883,.254,1 if local else 0,lit=True)
            box((0,.977,l-.08),(1.182,.503,.094),0x151a1b,r=.046)
            box((0,1.323,l-.09),(2.19,.179,.089),B,r=.044)
            if L<2:
                decal((.555,1.329,l-.04),.74,.114,1 if local else 0)
            if L<2:
                for d in (-1,1):
                    # The recessed central panel rolls away from the lamps.
                    put(tube([(d*.741,1.235,l-.024),(d*.628,.743,l-.024),(d*.543,.675,l-.016),(d*.015,.675,l-.016)],.009,5),SEAL)
                    box((d*.855,.512,l-.039),(.333,.137,.069),SEAL,r=.042,ry=d*.099)
                    box((d*.782,.511,l+.015),(.048,.052,.018),SIL,METAL,.019)
            if L<2:
                box((0,1.151,l-.053),(1.323,.256,.088),W,PAINT,.044)
                for j in range(24 if not L else 10):
                    x=(j/(23 if not L else 9)-.5)*1.027
                    end(1,l-.023,x,x+.008,.779,1.014,0x383836)
            for j in range(4):box((0,.791+j*.067,l-.021),(1.151,.026,.027),0x6a7177,METAL)
            if L<2:
                blades(1.451,l-.009,1)
                decal((0,1.151,l-.003),1.146,.191,3 if local else 2)
                box((0,1.417,l-.439),(2.12,.229,.471),0x303337,r=.076)
                cab()
        else:
            decal((0,1.498,-l+.029),1.65,.238,3 if local else 2,face=-1)
            decal((0,top-.174,-l+.049),1.66,.253,1 if local else 0,face=-1,lit=True)
            if L<2:
                for i in range(6):box((0,.814+i*.071,-l+.037),(1.23,.034,.041),B)

def tempo(lv):
    global paint
    w=.72;f=1.29;rear=f-2.21;R=.255
    start('bijuli',lv,R,(.636,1.294),[-.13,.731,.549])
    meta['screen']=[0,.442,.897]
    wheels(.68,R,[f,rear],True)
    cream=0xe2ddc8
    if L==3:
        box((0,.665,-.05),(1.36,.59,2.935),cream)
        box((0,1.369,-.187),(1.369,.83,2.639),DARK)
        box((0,1.821,-.209),(1.435,.156,2.7),cream)
        box((0,.85,0),(1.39,.133,3.11),W,PAINT)
        return
    box((0,.353,-.16),(1.14,.168,2.608),B)
    box((0,.477,-.43),(1.36,.088,2.261),0x575854,r=.02)
    box((0,.379,-1.523),(1.249,.091,.262),0x424441,METAL,.026)
    # Battery boxes under the two side benches, with an unobstructed rear aisle.
    for s in [-1,1]:
        box((s*.52,.688,-.672),(.359,.38,1.781),cream,r=.028)
        box((s*.493,.818,-.666),(.383,.121,1.76),0x423737,r=.047)
        box((s*.652,1.01,-.666),(.093,.365,1.78),0x513e31,r=.04)
        box((s*.7,.842,-.67),(.039,.639,1.83),cream,r=.019)
        box((s*.709,.81,-.67),(.028,.134,1.848),W,PAINT)
        for y in (.722,.901):panel(s,.724,-1.578,.249,y,y+.013,0x124332)
        for z in [-1.554,-.668,.202]:
            box((s*.679,1.49,z),(.083,.798,.084),cream,r=.024)
            if not L:
                panel(s,.723,z,z+.008,.533,1.07,B)
                box((s*.729,.97,z+.032),(.016,.025,.096),SIL,METAL)
        for z in [-1.108,-.234]:
            panel(s,.677,z-.396,z+.396,1.137,1.792,GL,GLASS)
            if L<2:
                path=[(s*.708,y,u) for u,y in rect(z-.394,z+.394,1.164,1.765,.062,4 if not L else 2)]
                put(tube(path,.018,6 if not L else 4,True),B,smooth=1.4)
                if not L:rod((s*.667,1.356,z-.396),(s*.667,1.356,z+.396),.011,SIL,METAL)
        box((s*.704,1.804,-.668),(.044,.095,1.837),cream)
        box((s*.703,1.099,-.668),(.05,.058,1.823),cream,r=.023)
        box((s*.705,1.18,.216),(.032,1.41,.129),cream,r=.014)
        if L<2:
            rod((s*.337,.491,-1.545),(s*.337,1.864,-1.545),.017,SIL,METAL)
            rod((s*.602,1.762,-1.52),(s*.602,1.762,.16),.016,SIL,METAL)
            for j,z in enumerate([-1.209,-.48] if s>0 else [-.868,-.255]):
                visitor(s*.461,.959,z,j+(3 if s<0 else 1),-s*1.57)
            if s<0:visitor(s*.461,.959,-1.334,2,1.57,extra=True)
            lamp(s*.56,.69,-1.588,-1,.094,TAIL,RED,1.28)
            lamp(s*.56,.566,-1.588,-1,.066,AMBER,GOLD,1.56)
            box((s*.523,.233,rear-.319),(.254,.253,.021),B)
        # Tapered cab, forward edge following the windscreen rake.
        paint=DOOR if s<0 else 0
        for y0,y1,x0,x1,z0,z1,col,tag in [(.397,.745,.61,.659,1.379,1.475,cream,0),(.745,.91,.659,.662,1.475,1.476,W,PAINT),(.91,1.095,.662,.643,1.476,1.4,cream,0)]:
            patch([(s*x0,y0,.253),(s*x0,y0,z0),(s*x1,y1,z1),(s*x1,y1,.253)],col,tag,s>0)
        side=[(.253,1.095),(1.4,1.095),(1.13,1.643),(.253,1.783)]
        q=[(s*(.643-(y-1.095)*.082),y,z) for z,y in side]
        patch(q,GL,GLASS,s>0)
        for u,v in zip(q,q[1:]+q[:1]):rod(u,v,.029,cream)
        rod((s*.642,1.095,.831),(s*.594,1.704,.777),.023,B)
        patch([(s*.59,1.783,.253),(s*.598,1.643,1.13),(s*.622,1.907,.253)],cream,rev=s>0)
        if L<2:
            box((s*.656,1.037,.402),(.043,.034,.148),B,r=.013)
            rod((s*.658,.921,.29),(s*.658,.921,1.464),.008,B)
            mirror(s,.619,1.043,1.403,.56)
        paint=0
    # Ribbed coach roof and the slanting forward cap.
    sec=[(-w,1.809),(-.69,1.887),(-.595,1.92),(0,1.94),(.595,1.92),(.69,1.887),(w,1.809)]
    for z0,z1 in [(-1.598,.258),(.258,1.139)]:
        def section(z):return [(x*(.84 if z>1 else 1),y-(.217 if z>1 else 0),z) for x,y in sec]
        strip(section(z0),section(z1),cream,0,True)
        if L<2:
            for x in [-.55,-.32,0,.32,.55]:
                rod((x,1.939-.05*abs(x),z0),(x*(.84 if z1>1 else 1),1.939-.05*abs(x)-(.217 if z1>1 else 0),z1),.011,cream)
    box((0,1.852,-.679),(1.356,.088,1.82),cream,LINER,r=.042)
    if L<2:box((0,1.788,-.653),(.104,.043,1.51),0xffe9b9,STRIP)
    end(-1,1.591,-.69,.69,1.789,1.895,cream)
    decal((0,1.84,-1.608),1.081,.104,8,-1,lit=True)
    plate(.918,-1.596,-1,-.515,.278)
    for y0,y1,x0,x1,z0,z1,col,tag in [(.39,.745,.61,.659,1.379,1.475,cream,0),(.745,.91,.659,.662,1.475,1.476,W,PAINT),(.91,1.095,.662,.643,1.476,1.4,cream,0),(1.095,1.643,.643,.596,1.4,1.13,GL,GLASS),(1.643,1.72,.596,.535,1.13,1.14,cream,0)]:
        patch([(-x0,y0,z0),(x0,y0,z0),(x1,y1,z1),(-x1,y1,z1)],col,tag)
    decal((.063,.996,1.482),.765,.163,8,lit=True)
    for s in [-1,1]:
        rod((s*.612,1.093,1.402),(s*.561,1.64,1.137),.021,B)
        box((s*.461,.627,1.45),(.256,.205,.116),B,r=.049)
        lamp(s*.461,.634,1.515,size=.148)
        lamp(s*.547,.82,1.479,size=.061,tag=AMBER,col=GOLD,ratio=1.79)
    for y,z,x in [(1.092,1.403,.627),(1.637,1.14,.569)]:rod((-x,y,z),(x,y,z),.021,B)
    if L<2:
        cab()
        for s in (-1,1):
            # Rub strip, riveted end cap and a proper jamb for the sliding light.
            box((s*.672,.417,.895),(.049,.049,1.07),B,r=.019)
            box((s*.71,.535,-.666),(.041,.041,1.81),0x333334)
            box((s*.69,.814,.25),(.025,.627,.045),0xb7ad94)
            rod((s*.553,1.643,1.144),(s*.616,1.804,.269),.016,cream)
            if not L:
                for z in [.306,1.334]:
                    for y in [.56,.976]:
                        rod((s*.645,y,z),(s*.674,y,z),.016,0xa99e85,METAL)
        for side in (-1,1):
            # Split hinged nose, scuffed rubber strip and lower side seams.
            rod((side*.599,.384,1.382),(side*.612,.736,1.474),.009,0x726d59)
            rod((side*.59,.394,1.388),(side*.59,.4,.308),.009,0x574f3f)
        box((0,1.025,1.155),(1.22,.126,.434),0x31363a,r=.041)
        put(tube([(-.36,1.112,1.417),(-.12,1.198,1.376),(.192,1.157,1.396)],.011,5),B,WIPER,pv=(-.36,1.112,1.417))
        roundface((0,.675,1.491),.12,.073,.04,B)
        for s in [-1,1]:
            rod((s*.1,.259,f),(s*.113,.582,f-.057),.022,SIL,METAL)
        decal((-.472,.977,1.487),.269,.119,13)
    # Pressed green mudguard and rolled skirt returning over the tyre.
    prev=None
    for x,y in [(-.178,.41),(-.169,.437),(-.132,.472),(0,.478),(.132,.472),(.169,.437),(.178,.41)]:
        row=[(x,y+.127*sin(a),f+.353*cos(a)) for a in np.linspace(.099,2.49,12 if not L else 6)]
        if prev:strip(prev,row,W,PAINT,True)
        prev=row
    if L<2:
        for x in (-.17,.17):
            put(tube([(x,.413+.127*sin(a),f+.353*cos(a)) for a in np.linspace(.099,2.49,10)],.011,5),B)
        for x in [-.42,.42]:
            rod((x,.395,1.394),(x,.341,1.391),.023,B)
        rod((-.496,.34,1.41),(.496,.34,1.41),.029,B)

def truck(lv,tank=False):
    global paint
    f=2.166;rear=f-3.96;R=.528;w=1.156
    start('sindhu' if tank else 'makar',lv,R,(w,3.052),[-.615,1.423,2.39])
    wheels(1.207,R,[f,rear])
    box((0,.751,-.039),(1.428,.421,6.435),0x312c29)
    cabin_start=len(car.parts)
    box((0,1.437,2.11),(2.282,.594,2.249),W,PAINT,.132)
    box((0,2.733,2.098),(2.347,.356,2.243),W,PAINT,.136)
    if L==3:
        box((0,2.111,2.112),(2.196,.819,2.131),GL)
        box((0,.704,3.23),(2.386,.381,.235),0x565457,METAL)
        box((0,1.793,-1.15),(2.308,1.526,4.265),0x449cbb if tank else W,0 if tank else PAINT)
        for s in [-1,1]:
            end(1,3.361,s*.84-.15,s*.84+.15,.66,.84,W,HEAD)
            end(-1,3.32,s*.94-.09,s*.94+.09,.7,.87,RED,TAIL)
        return
    box((0,1.095,-1.128),(2.297,.188,4.398),0x44382f,r=.065)
    box((0,2.132,1.065),(2.253,1.54,.151),0x2e373e)
    box((0,1.08,2.001),(1.417,.32,1.776),0x23272a)
    box((0,.638,3.24),(2.363,.338,.267),0x777777,METAL,.06)
    box((0,1.281,3.216),(1.968,.912,.119),0xe4ded2,r=.041)
    box((0,1.166,3.281),(1.46,.618,.056),SEAL,r=.027)
    for j in range(5 if L==2 else 8):
        box((0,.938+.069*j,3.313),(1.46,.022,.034),0x929997,METAL)
    decal((0,1.588,3.295),1.713,.191,11)
    decal((0,2.719,3.254),1.953,.231,7)
    box((0,2.579,3.251),(2.383,.084,.258),0x192731,r=.034)
    for s in [-1,1]:
        # Divided windscreen, rubber surround, crown rails and painted jamb.
        x=s*.533
        patch([(x-.493,1.766,3.239),(x+.493,1.766,3.239),(x+.493,2.572,3.138),(x-.493,2.572,3.138)],GL,GLASS)
        for u in [x-.493,x+.493]:rod((u,1.706,3.239),(u,2.621,3.136),.044,B)
        rod((x-.51,1.744,3.244),(x+.51,1.744,3.244),.049,B)
        box((s*1.063,2.137,3.11),(.151,.953,.191),W,PAINT,.061,rx=-.1)
        box((s*1.08,2.121,1.375),(.141,1.059,.732),W,PAINT,.055)
        box((s*1.099,2.124,1.667),(.137,.941,.103),0xcb3a27,r=.038)
        paint=DOOR if s<0 else 0
        panel(s,1.115,1.703,3.084,1.699,2.572,GL,GLASS)
        box((s*1.144,1.493,2.368),(.044,.504,1.355),W,PAINT,.021)
        for z in [1.732,2.749,3.027]:box((s*1.134,2.124,z),(.067,.854,.065),B,r=.032)
        for y in [1.745,2.55]:box((s*1.137,y,2.364),(.071,.08,1.39),B,r=.022)
        panel(s,1.169,1.723,3.036,1.331,1.441,0xf0c945)
        panel(s,1.169,1.723,3.036,1.448,1.506,0xb02c25)
        if L<2:
            box((s*1.177,1.604,1.904),(.043,.037,.169),SIL,METAL,.017)
            mirror(s,w,2.868,2.259)
        paint=0
        arch(s,1.187,f,R,.531,1.258,0x303337,0)
        for z in [1.344,2.945]:box((s*1.025,.938,z),(.312,.624,.348),W,PAINT,.038)
        box((s*.965,.54,1.276),(.419,.078,.489),0x827a6f,METAL,.035)
        box((s*.955,1.096,3.239),(.43,.516,.154),0x212733,r=.054)
        lamp(s*.954,1.047,3.334,size=.219)
        lamp(s*.955,1.256,3.335,size=.073,tag=AMBER,col=GOLD,ratio=3.1)
        box((s*.875,.754,-3.221),(.556,.229,.129),B,r=.023)
        if L<2:
            for u,tag,col in [(1.057,AMBER,GOLD),(.887,TAIL,RED),(.714,WHITE,0xe3e5db)]:
                lamp(s*u,.763,-3.296,-1,.112,tag,col)
            # Finished fenders, marker boards, step treads and diesel tanks.
            box((s*.981,.754,.046),(.365,.516,1.487),0x595754,METAL,.103)
            for z in [-.398,.486]:box((s*1.16,.749,z),(.036,.497,.074),0x2a2926)
            for y in (.54,.743):rod((s*1.177,y,.878),(s*1.177,y,-.991),.029,SIL,METAL)
            for y in (1.10,1.201):
                rod((s*1.144,y,-2.962),(s*1.144,y,.936),.025,0xebaf34)
            for y in (2.627,2.838):box((s*1.171,y,2.085),(.038,.035,2.026),SIL,METAL)
            # Marigold loops and yarn fringe.
            for j in range(8):
                put(move(ball(.044,7 if not L else 5),(s*(.116+j*.122),2.528-.082*sin(j*.45),3.205)),GOLD if j%2 else 0xe76b1f)
            if not L:
                put(tube([(s*(.104+j*.122),2.528-.082*sin(j*.45),3.201) for j in range(9)],.008,5),0xdcc19e)
            for j in range(3):
                y=.511-.045*j
                x=s*(.966+.065*j)
                rod((x,.69,3.366),(x,y,3.377),.009,0xf0c856)
                put(move(lathe([(.005,-.047),(.031,.045),(.025,.069),(.001,.069)],7),(x,y,3.377),rz=-pi/2),[RED,GOLD,0x16898a][j])
            if not L:
                for j in range(9):
                    x=s*(.174+j*.102)
                    box((x,2.885,3.029),(.064,.064,.14),GOLD,AMBER,.03)
                for y in [.517,.677,.79]:
                    rod((s*.287,y,3.409),(s*1.04,y,3.409),.017,0xa3aaaf,METAL)
                for z in [1.86,2.3,2.745]:rod((s*.97,2.856,z),(s*.97,3.001,z),.024,B)
                rod((s*.97,3.001,1.236),(s*.97,3.001,3.048),.021,SIL,METAL)
                for z in np.arange(1.211,3.05,.295):rod((-.97,2.943,z),(.97,2.943,z),.018,B)
    if L<2:
        if not tank:cab()
        blades(1.792,3.282,1.044)
        box((0,1.722,2.878),(2.106,.191,.425),B,r=.056)
        plate(.644,3.379)
        plate(.692,-3.299,-1)
        decal((0,.817,3.382),1.28,.107,10)
        rod((-1.168,.492,-3.275),(1.168,.492,-3.275),.048,B)
        for x in [-.468,.468]:rod((x,.46,-3.256),(x,1.056,-3.256),.037,B)
    if tank:
        # Set the glazed cab behind a short bonnet, as on smaller local
        # tankers. Door and wiper pivots travel with their panels.
        def setback(p):
            x,y,z=p
            return (x,y,z-max(0,z-1.56)*.274)
        for piece in car.parts[cabin_start:]:
            p=piece['p']
            if p[:,1].min()<1.647 or p[:,2].max()<1.56:continue
            p[:,2]-=np.maximum(0,p[:,2]-1.56)*.274
            piece['pivot']=setback(piece['pivot'])
        meta['door']=setback(meta['door'])
        meta['seat'][2]-=.194
        meta['screen']=[0,.065,.998]
        if L<2:cab()
        box((0,1.675,2.971),(2.171,.172,.591),W,PAINT,.062,rx=.077)
        for s in [-1,1]:
            rod((s*.847,1.749,3.233),(s*.847,1.786,2.818),.012,B)
            box((s*1.136,1.616,2.986),(.031,.17,.407),W,PAINT,.012,rx=.07)
        water()
    else:
        if L<2:
            # Painted double chevron on the grille. A pair of roof trumpets
            # flank a small arched plaque set above the sun visor.
            for s in (-1,1):
                for j,col in enumerate([0xac2823,0xf0c851,0x0a7982]):
                    path=[(s*x,y-j*.041,3.347) for x,y in [(1.08,1.518),(.789,1.518),(.63,1.388),(.044,1.388)]]
                    strip(path,[(x,y+.034,z) for x,y,z in path],col,0,s<0)
                for y,col in [(.945,0xbf2522),(.982,0xf6bf36),(1.021,0x2770a3)]:
                    end(1,3.349,min(s*.68,0),max(s*.68,0),y,y+.028,col)
                if not L:
                    put(move(lathe([(.022,-.13),(.029,.017),(.071,.107),(.086,.12),(.068,.124),(.021,.044)],14),(s*.718,2.992,3.125),ry=-pi/2),SIL,METAL)
                    roundface((s*.718,2.992,3.179),.086,.086,.043,B)
                    for j,col in enumerate([0x186dc7,RED,0xf7ae2e,0x127b62]):
                        x=s*(.395+j*.163)
                        roundface((x,.609,3.388),.136,.112,.027,col)
                        roundface((x,.609,3.396),.04,.044,.018,W)
            decal((0,2.919,3.123),1.121,.141,12)
            box((0,2.923,3.073),(1.143,.17,.082),0x123e78,r=.037)
        tipper()
def tipper():
    # Double skinned tipping box with individual ribs and a rolled top rail.
    for s in [-1,1]:
        box((s*1.119,1.868,-1.188),(.072,1.41,4.268),W,PAINT,.031)
        for y in (1.238,2.457):
            box((s*1.158,y,-1.188),(.088,.129,4.317),0x924327,r=.026)
            panel(s,1.206,-3.32,.956,y-.023,y+.023,0xe9b351)
        for j in range(8):
            z=.913-j*.592
            box((s*1.158,1.866,z),(.098,1.176,.104),W,PAINT,.023,rx=.069)
            if L<2:
                panel(s,1.209,z-.027,z+.027,1.382,2.312,0xb06639)
                if not L:
                    for y in [1.334,2.371]:
                        rod((s*1.19,y,z),(s*1.214,y,z),.024,0x986f52,METAL)
        if L<2:
            decal((s*1.208,2.483,-1.194),4.136,.149,10,side=s)
            for j in range(7):
                z=.61-j*.592
                roundface((s*1.161,1.887,z),.387,.572,.142,0x184c58,side=s)
                patch([(s*1.17,1.657,z),(s*1.17,1.887,z+s*.143),(s*1.17,2.115,z),(s*1.17,1.887,z-s*.143)],0xf9b52e,rev=True)
                box((s*1.164,1.341,z),(.03,.051,.138),GOLD,AMBER)
    box((0,1.934,.915),(2.315,1.576,.081),W,PAINT)
    box((0,1.864,-3.303),(2.329,1.413,.106),W,PAINT,.042)
    for y in [1.23,1.786,2.455]:
        box((0,y,-3.362),(2.361,.112,.082),0x964c32,r=.019)
    for x in [-1.09,-.007,1.09]:
        box((x,1.866,-3.374),(.087,1.35,.096),0x76452d,r=.015)
    decal((0,2.136,-3.427),1.987,.391,5,-1)
    decal((0,1.512,-3.427),1.979,.342,6,-1)
    if L<2:
        decal((0,2.475,-3.417),2.182,.123,10,-1)
        for x in [-1,1]:
            for y in [1.205,2.52]:rod((x-.115,y,-3.375),(x+.115,y,-3.375),.052,B)
    # A granular, asymmetrical mound of ochre sand.
    rng=np.random.default_rng(417);n=[23,13,6][L]
    prev=None
    for x in np.linspace(-1.094,1.094,n):
        line=[]
        for z in np.linspace(-3.264,.888,n*2):
            y=2.453+.456*max(0,1-(x+.074)**2-((z+1.002)*.468)**2)+rng.uniform(-.038,.038)
            line.append((x,y,z))
        if prev:strip(prev,line,[0xb48854,0xc19562,0xba8d5a][rng.integers(3)])
        prev=line
def water():
    def drum(profile,c,tag=METAL):
        put(move(lathe(profile,[48,32,16][L]),(0,1.908,-1.173),ry=-pi/2,scale=(1,.819,1)),c,tag,smooth=1.16)
    drum([(.001,-2.242),(.72,-2.194),(.95,-2.107),(1.05,-1.939),(1.05,1.886),(.96,2.018),(.74,2.077),(.001,2.077)],0x2186c4,0)
    if L<2:
        drum([(1.046,-1.896),(1.048,-1.84)],0x14453a,0)
        for s in [-1,1]:
            # Rear wheel brows, ladder safety rail and outlet line.
            rail=[(s*1.155,y,z) for z,y in [(-2.64,.749),(-2.314,1.128),(-1.28,1.128),(-.91,.749)]]
            put(tube(rail,.038,5),0x177447)
            strip(rail,[(s*.792,y,z) for x,y,z in rail],0x17403a,0,s<0)
            for y in [2.782,2.852,2.926]:
                rod((s*.492,y,-3.019),(s*.492,y,.593),.016,0x244666)
            rod((s*1.108,1.317,-3.007),(s*1.108,1.317,.677),.059,0x146849)
    for z in [-1.84,-.585,.585,1.817]:
        drum([(1.047,z-.062),(1.079,z-.045),(1.079,z+.045),(1.047,z+.062)],0x295792,0)
    for s in [-1,1]:
        box((s*1.062,1.94,-1.189),(.041,.532,3.653),0x184281,r=.02)
        for y,c in [(2.202,0xf8c239),(1.688,0xecb224),(1.593,0x058047)]:
            half=.061 if y<1.6 else .0235
            if L<2:box((s*1.06,y,-1.189),(.043,half*2,3.666),c)
            else:panel(s,1.084,-3.022,.644,y-half,y+half,c)
        decal((s*1.089,1.937,-1.189),3.429,.446,9,side=s)
        if L<2:
            rod((s*.447,2.694,-3.017),(s*.447,3.002,-3.017),.023,SIL,METAL)
            rod((s*.447,3.002,-3.017),(s*.447,3.002,.585),.023,SIL,METAL)
            for z in [-2.143,-1.031,.581]:rod((s*.447,2.678,z),(s*.447,3,z),.022,SIL,METAL)
    box((0,2.802,-.676),(.669,.13,.659),0x19416a,r=.064)
    if L<2:
        for x in [-.647,-.266]:rod((x,1.06,-3.412),(x,2.799,-3.412),.018,SIL,METAL)
        for y in np.arange(1.185,2.817,.247):rod((-.647,y,-3.411),(-.266,y,-3.411),.019,SIL,METAL)
        rod((.541,1.625,-3.333),(.541,.875,-3.333),.072,0x244457)
        rod((.41,1.306,-3.336),(.672,1.306,-3.336),.027,RED)
        put(tube([(1.147,1.575+(.285-.016*t)*sin(t),-1.29+(1.56-.016*t)*cos(t)) for t in np.linspace(0,4*pi,69)],.052,7),0x28302f,smooth=1.35)
    decal((.206,2.115,-3.423),1.302,.309,9,-1)
