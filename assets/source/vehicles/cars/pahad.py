# Pahad 4x4, the long square hill jeep: flat panels, seven slots, side steps, rack, spare wheel behind. 4.2 x 1.75 x 1.88 m, wheelbase 2.68 m.
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from coach import *
args=sys.argv[sys.argv.index('--')+1:];clear()
AX=(1.375,-1.295);WY=R=.362
F=ground([(1.80,.45,.03),(1.90,.52,.03),(1.93,.74,.02),(1.925,1.00,.06),(1.45,1.105,.25),(.70,1.165,.035),(.375,1.745,.07),(.0,1.852,.25),(-1.0,1.868,.4),(-1.84,1.835,.10),(-1.965,1.18,.10),(-1.985,.62,.05),(-1.95,.45,.04)],
  ([.40,.55,.75,1.0,1.10,1.18,1.35,1.55,1.74,1.88],[.805,.820,.830,.830,.822,.812,.790,.758,.722,.675]),
  ([-2.0,-1.7,-1.0,0,.9,1.4,1.75,1.95],[.955,.985,1,1,.990,.965,.935,.905]),
  ([-1.95,-1.4,-.6,.1,.5,.9],[.955,.985,1,1,.99,.985]),1.10,
  lambda x,y,z:x*x*(.055*step(0,.6,z)+.05*step(1.2,1.8,z)-.035*step(.9,1.7,-z)),
  k=lambda y,z:.045+.05*step(1.65,1.8,y)+.02*step(.95,1.05,y)*step(.7,1.0,z),
  arches=((1.375,WY,.415,.040,.030),(-1.295,WY,.415,.036,.030)),crease=((1.085,1.085,1.70,-1.88,.007),),
  drop=lambda x,y,z:x*x*(.055*step(1.6,1.8,y)+.03*step(.95,1.05,y)),sill=(.56,.50,.012))
c=Coach('pahad',F,AX,WY,R,.735,(.92,1.92,-2.08,2.02));c.nose,c.stern,c.belt,c.floor,c.trim,c.accent=1.80,-1.80,1.16,.52,0x7d7768,0x6a655a
wind=c.slope((.70,1.165),(.375,1.745));back=c.slope((-1.965,1.18),(-1.84,1.835))
def win(z0,z1,y0,y1,rake=0):return rounded([(z0,y0,.035),(z0+.012,y1,.035),(z1-rake,y1,.045),(z1,y0,.035)])
W=dict(front=(win(-.205,.545,1.165,1.660,.255),True),rear=(win(-.930,-.310,1.165,1.665),False),quarter=(win(-1.775,-1.045,1.165,1.665),False))
gw=rounded([(-.715,.045,.05),(0,.020,.4),(.715,.045,.05),(.655,.620,.05),(0,.635,.3),(-.655,.620,.05)])
gb=rounded([(-.605,.075,.06),(.605,.075,.06),(.575,.545,.06),(-.575,.545,.06)])
door=rounded([(-.255,1.735,.02),(.325,1.725,.05),(.655,1.13,.05),(.690,.95,.10),(.690,.545,.05),(-.255,.545,.04)])
rdoor=rounded([(-.262,1.735,.02),(-.985,1.735,.05),(-.988,.93,.12),(-.870,.74,.10),(-.830,.545,.04),(-.262,.545,.04)])
grille=rounded([(-.365,.735,.03),(.365,.735,.03),(.365,.985,.03),(-.365,.985,.03)])
c.shell(W,[(wind,gw),(back,gb)],door,[(c.front,grille,-2.2,-1.80)],
  [(-1.80,.56,.03),(.64,.56,.03),(.66,.95,.03),(.80,1.165,0),(.38,2.0,0),(-1.95,2.0,0),(-1.89,.95,.03)],n=6900,floor=.485,wall=.034)
c.glazing(.022,.030)
c.division((-.62,1.170),(-.615,1.660),.020);c.division((-1.41,1.170),(-1.405,1.660),.020)
for sd,fr in c.sides:
    for z0,z1,t in ((-.232,.672,DOOR if sd<0 else 0),(-.965,-.285,0),(-1.93,-1.010,0),(.71,.955,0)):c.strip(fr,[(z0,.985),(z1,.985)],.075,.012,0x1f2124,PLAIN+t,.12)
    for z,y,t in ((.700,.86,DOOR if sd<0 else 0),(.700,1.10,DOOR if sd<0 else 0),(-.275,.70,0),(-.275,1.09,0)): # doors hang on outside hinges
        P=fr.lift([(z,y)],0)[0];c.car.add(*move(rbox(.022,.05,.075,.008,1),P+[sd*.008,0,0]),PAINT+t,0xffffff,lod=0)
    fuel=rect(-1.72,-1.56,.77,.90,.02);c.strip(fr,fuel,.006,.004,0x1a1b1d,PLAIN,.06,True,lod=0)
    c.lens(fr,rect(1.60,1.715,.945,.985,.012),AMBER,0xe8741c,.006)
c.cladding(.395,.475,.46,0x1d1f22,.022,18);c.steps(-.80,.82,.415,.905)
c.handles([((-.13,1.075),True),((-.88,1.075),False)],0x17191c);c.mirror(1.235,.44,.965,(.13,.20,.07),BLACK,(-.10,.05))
# nose: seven upright slots between square lamps
c.back_of(c.front,grille,-.05)
for x in np.linspace(-.305,.305,8):
    P=c.front.lift([(x,.86)],-.004)[0];c.car.add(*move(rbox(.036,.245,.040,.012,1),P-[0,0,.018]),PAINT,PAINTED)
c.emblem(c.front,.900,.040)
for sd in (1,-1):
    x0,x1=sorted((sd*.405,sd*.655));lamp=rect(x0,x1,.745,.965,.03,5);c.headlamp(c.front,lamp,(sd*.525,.855),.105,.010)
    a,b=sorted((sd*.670,sd*.735));c.lens(c.front,rect(a,b,.75,.96,.015),AMBER,0xe8741c,.005)
    a,b=sorted((sd*.630,sd*.765));c.lens(c.rear,rect(a,b,.745,.865,.012),TAIL,0xb3121a,.008);c.lens(c.rear,rect(a,b,.875,.925,.012),AMBER,0xe5701a,.008);c.lens(c.rear,rect(a,b,.690,.735,.012),WHITE,0xc9c8c2,.008)
fb=c.bumper([(1.72,.44,.03),(1.95,.42,.05),(2.03,.50,.04),(2.045,.64,.04),(2.00,.705,.03),(1.72,.705)],1,.80,(.10,.10),.06,PAINTED,PAINT,n=1500)
rb=c.bumper([(-1.75,.47,.03),(-2.03,.47,.04),(-2.045,.60,.03),(-2.03,.640,.02),(-1.75,.640)],-1,.79,(.03,.05),.05,PAINTED,PAINT)
c.lay(fb,rounded([(-.36,.455,.02),(.36,.455,.02),(.40,.520,.02),(-.40,.520,.02)]),0x0e0f10,PLAIN,.003,.1)
for sd in (1,-1):a,b=sorted((sd*.50,sd*.63));c.lens(fb,rect(a,b,.545,.605,.02),AMBER,0xe8741c,.004)
c.plate(fb,.600,.010);c.plate(c.rear,.795,.010,cx=.36,w=.32)
c.spare(-2.085,1.02,-.25);c.car.add(*move(rbox(.05,.06,.03,.01,1),(.60,1.02,-1.985)),PLAIN,BLACK)
c.wipers(wind,((-.12,-.08,.46,.085),(-.55,-.52,-.08,.075)))
c.wheels('steel',.215,.205,0xc3c6c8);c.flaps(.24,.24);c.exhaust(.45,-1.92,.36)
c.interior((-.37,.700,-.14),(.70,1.165),[(-.80,.70,1.30,(-.40,.40)),(-1.50,.70,1.20,())],.75,0x5d584c,0x26272a,False);c.mala()
c.rack(.62,-1.70,.10,.10,bars=4,lift=-.025);c.mark(wind,.55,.13,.080,.080,(12,1,2,2),off=-.004);c.mark(back,0,.47,.62,.085,(8,0,8,1),off=-.004,flipu=True)
side=[(fr,W[n][0],GLASS,0x10181a) for _,fr in c.sides for n in W]
def extra(add,lv):
    add(*move(cube(1.50,.24,.22),(0,.56,1.90)),PAINT,PAINTED);add(*move(cube(.62,.62,.18),(-.25,1.02,-2.09)),PLAIN,0x18181a)
    if lv==2:add(*move(cube(1.24,.03,1.8),(0,1.93,-.80)),PLAIN,0x1b1c1e)
c.distant(side+[(wind,gw,GLASS,0x10181a),(back,gb,GLASS,0x10181a),(c.front,grille,PLAIN,0x2a2c2e)]+
  [q for sd in (1,-1) for q in ((c.front,[(sd*.41,.75),(sd*.65,.75),(sd*.65,.96),(sd*.41,.96)][::sd],HEAD,0xdfe5e8),(c.rear,[(sd*.63,.70),(sd*.765,.70),(sd*.765,.92),(sd*.63,.92)][::-sd],TAIL,0xb3121a))],extra=extra)
at=c.atlas();at.line(1,door,True,.007,1);at.line(1,rdoor,True,.007,1);at.line(2,[(1.90,.0),(1.90,.60),(1.72,.695),(.72,.735)],False,.007);at.line(1,[(1.90,.725),(1.66,.725)],False,.005)
at.line(4,rect(-.70,.70,.66,1.80,.05),False,.007);at.line(2,[(1.85,.22),(.74,.30)],False,.010,.15,.8);at.line(1,[(-1.94,1.775),(.32,1.775)],False,.008)
c.done(args,at)
