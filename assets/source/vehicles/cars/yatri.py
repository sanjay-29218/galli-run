# Yatri, the high-roofed microbus of the Ring Road. 5.2 x 1.88 x 2.24 m, wheelbase 3.11 m.
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from coach import *
args=sys.argv[sys.argv.index('--')+1:];clear()
AX=(1.600,-1.510);WY=R=.338
F=ground([(2.42,.28,.05),(2.535,.36,.05),(2.565,.58,.06),(2.555,.92,.10),(2.46,1.120,.10),(2.36,1.200,.05),(1.62,2.020,.14),(1.10,2.185,.35),(.2,2.235,.5),(-1.9,2.225,.4),(-2.40,2.150,.14),(-2.535,1.25,.3),(-2.565,.60,.06),(-2.545,.34,.05),(-2.45,.28,.04)],
  ([.25,.40,.70,1.0,1.18,1.35,1.60,1.85,2.02,2.16,2.25],[.860,.895,.915,.920,.916,.902,.870,.830,.790,.740,.68]),
  ([-2.56,-2.1,-1.2,0,1.2,1.8,2.2,2.56],[.955,.985,1,1,1,.985,.955,.895]),
  ([-2.5,-2.0,-1.0,.6,1.4,2.3],[.955,.985,1,1,.985,.94]),1.18,
  lambda x,y,z:x*x*(.13*step(.9,1.9,z)+.05*step(2.0,2.4,z)-.05*step(1.4,2.2,-z)),
  k=lambda y,z:.060+.07*step(1.9,2.12,y),
  arches=((1.600,WY,.375,.010,.05),(-1.510,WY,.375,.010,.05)),crease=((1.105,1.105,2.10,-2.40,.007),(.52,.52,1.0,-1.0,.006)),
  drop=lambda x,y,z:x*x*(.05*step(1.9,2.1,y)),sill=(.42,.34,.012))
c=Coach('yatri',F,AX,WY,R,.790,(1.0,2.32,-2.66,2.66));c.nose,c.stern,c.belt,c.floor,c.trim,c.accent=2.30,-2.60,1.18,.34,0x9a958a,0x7c6a55
wind=c.slope((2.36,1.200),(1.62,2.020));back=c.slope((-2.525,1.25),(-2.42,2.05))
W=dict(front=(rounded([(1.985,1.205,.03),(1.560,1.700,.07),(1.110,1.770,.03),(1.085,1.205,.03)]),True),
  slide=(rounded([(.905,1.205,.04),(.905,1.775,.04),(-.255,1.790,.04),(-.255,1.205,.04)]),False),
  middle=(rounded([(-.335,1.205,.04),(-.335,1.790,.04),(-1.345,1.785,.04),(-1.345,1.205,.04)]),False),
  last=(rounded([(-1.425,1.205,.04),(-1.425,1.785,.04),(-2.300,1.760,.06),(-2.345,1.205,.05)]),False))
gw=rounded([(-.790,.060,.07),(0,.020,.4),(.790,.060,.07),(.690,1.010,.08),(0,1.035,.3),(-.690,1.010,.08)])
gb=rounded([(-.700,.050,.07),(.700,.050,.07),(.665,.565,.08),(-.665,.565,.08)])
door=rounded([(1.035,1.835,.02),(1.545,1.765,.09),(2.045,1.180,.06),(2.120,.98,.10),(2.090,.86,.10),(1.915,.700,.12),(1.560,.755,.12),(1.250,.640,.12),(1.170,.400,.05),(1.035,.400,.04)])
slide=rounded([(1.000,1.850,.03),(-.295,1.862,.03),(-.295,.400,.04),(1.000,.400,.04)])
grille=rounded([(-.50,.840,.02),(.50,.840,.02),(.54,.955,.03),(-.54,.955,.03)])
mouth=rounded([(-.46,.375,.03),(.46,.375,.03),(.50,.500,.03),(-.50,.500,.03)])
c.shell(W,[(wind,gw),(back,gb)],door,[(c.front,grille,-2.8,-2.43),(c.front,mouth,-2.8,-2.40)],
  [(-2.40,.42,.03),(2.05,.42,.03),(2.20,.90,.03),(2.45,1.20,0),(1.62,2.5,0),(-2.5,2.5,0),(-2.47,1.0,.03)],n=9700,cell=.0140,floor=.315,wall=.034)
c.glazing(.022,.030);c.division((.32,1.21),(.32,1.785),.020);c.division((-.85,1.21),(-.85,1.785),.020);c.division((-1.88,1.21),(-1.88,1.770),.020);c.division((1.700,1.21),(1.700,1.560),.024)
for sd,fr in c.sides:
    for a,b in (((.905,1.21),(1.0,1.775)),((-.335,1.21),(-.255,1.79)),((-1.425,1.21),(-1.345,1.785))):c.lay(fr,rect(a[0],b[0],a[1],b[1],.01),0x141518,PLAIN,.004,.12)
    # the painted belt every microbus carries, a double wave to the tail
    c.wear('m');c.strip(fr,[(2.02,1.040),(1.2,.985),(.2,1.000),(-.9,1.040),(-2.38,1.060)],.085,.0025,0x1f5fa8,PLAIN,.12);c.strip(fr,[(1.98,.955),(1.2,.905),(.2,.920),(-.9,.955),(-2.38,.975)],.030,.0025,0xc92a2a,PLAIN,.12);c.wear('')
P=c.L.lift([(z,1.120) for z in np.linspace(-.35,-2.25,7)],.002);c.car.add(*tube(P,.014,5),PLAIN,0x1a1b1d) # rail of the sliding door
c.mirror(1.360,1.93,1.080,(.17,.25,.09),BLACK,(-.10,.02));c.handles([((1.19,1.075),True)],0x17191c)
P=c.L.lift([(.86,1.075)],0)[0];c.car.add(*move(rbox(.03,.030,.20,.010,1),P+[.012,0,0]),PLAIN,0x17191c)
c.back_of(c.front,grille,-.05);c.back_of(c.front,mouth,-.06);c.slats(c.front,(-.50,.50,.85,.945),2,-.008,0xced2d5,.014,.03,METAL);c.slats(c.front,(-.46,.46,.385,.49),3,-.02);c.emblem(c.front,.898,.046)
for sd in (1,-1):
    k=c.corner(sd,1);c.headlamp(k,rounded([(-1.095,.770,.03),(-.86,.745,.05),(-.700,.800,.05),(-.660,1.040,.05),(-.82,1.030,.08),(-1.06,.965,.04)],5),(-.950,.860),.095,.008,second=((-.790,.900),.070));c.lens(k,rect(-.735,-.685,.94,1.01,.012),AMBER,0xe8741c,.011,edge=0)
    c.lay(k,rect(-1.10,-.93,.400,.495,.03),0x111214,PLAIN,.004,.06);c.lens(k,rect(-1.050,-.975,.410,.485,.036),WHITE,0xdfe0dc,.011)
    a,b=sorted((sd*.765,sd*.880));c.lens(c.rear,rect(a,b,.800,1.030,.02),TAIL,0xb3121a,.010);c.lens(c.rear,rect(a,b,1.040,1.130,.02),AMBER,0xe5701a,.010);c.lens(c.rear,rect(a,b,.700,.790,.02),WHITE,0xc9c8c2,.010)
c.plate(c.front,.635,.008,'public');c.plate(c.rear,.880,.012,'public');c.lay(c.rear,rounded([(-.80,.330,.04),(.80,.330,.04),(.80,.540,.04),(-.80,.540,.04)]),0x202225,PLAIN,.012,.12);c.lay(c.front,rounded([(-.60,.310,.02),(.60,.310,.02),(.66,.360,.02),(-.66,.360,.02)]),0x202225,PLAIN,.006,.10)
c.car.add(*move(rbox(.40,.03,.035,.01,1),(0,1.000,-2.55)),PLAIN,BLACK);c.car.add(*move(rbox(1.0,.045,.20,.015,1),(0,.350,-2.60)),METAL,0xb4b8ba)
c.wipers(wind,((-.14,-.10,.62,.11),(-.68,-.62,-.08,.095)));c.strip(back,[(-.02,.09),(.42,.115)],.012,.012,0x0b0b0c,off=.004,lod=0)
c.wheels('cap',.195,.200,0xc3c6c9,6);c.flaps(.21,.20);c.exhaust(.52,-2.44,.40)
c.interior((-.42,.800,1.360),(2.30,1.185),[(z,.72,1.30,(-.42,0,.42)) for z in (.45,-.35,-1.15,-1.95)],.80,0x6d3a35,0x2a2b2e,False);c.wear('m');c.mala(-.02)
c.mark(back,0,.485,.78,.105,(8,0,8,1),off=-.004,flipu=True);c.mark(back,.52,.17,.17,.17,(8,1,2,2),off=-.004,flipu=True);c.mark(back,-.52,.17,.17,.17,(10,1,2,2),off=-.004,flipu=True);c.mark(wind,.62,.13,.080,.080,(12,1,2,2),off=-.004)
c.rack(.62,-2.05,.35,.12,0x4a4d50,5,-.015)
belt=rect(-2.35,2.0,.955,1.075)
for sd,fr in c.sides:c.laid(fr,belt,PLAIN,0x1f5fa8)
c.car.add(*move(cube(1.24,.03,2.4),(0,2.30,-.85)),PLAIN,0x4a4d50,keep=2)['only']=(2,)
# ---------- c: the closed delivery van. a: the ambulance. Seats and side windows stay, hidden by a wall behind the driver.
BEACON=15;ys=np.array([.36,.9,1.3,1.7,2.0,2.12]);xs=F.width(ys,np.full(6,.80))-.055
wall=[(x,y,.80) for x,y in zip(xs,ys)]+[(-x,y,.80) for x,y in zip(xs[::-1],ys[::-1])]
panel=rounded([(-2.375,1.175,.05),(.935,1.175,.05),(.935,1.812,.05),(-2.330,1.795,.07)]);rear=grow(gb,.030)
frost=lambda n,top:np.minimum(grow(np.asarray(W[n][0]),-.006),[9,top])
for k in 'ca':
    c.wear(k);c.car.add(wall,[list(range(len(wall)))],PLAIN,0x8a8c8d,ao=False,keep=2)
c.wear('c')
for sd,fr in c.sides:
    q=c.lay(fr,panel,PAINTED,PAINT,.0085,.11);c.strip(fr,panel,.014,.0105,0x1b1c1e,PLAIN,.12,True,lod=0)
    for z in np.linspace(.70,-2.10,9):c.strip(fr,[(z,1.215),(z,1.775)],.058,.027,PAINTED,PAINT,.09,off=.006)
    # White on white the pressed ribs are lost: a grey line in the fold on both sides.
    for z in np.linspace(.70,-2.10,9):
        for e in (-.035,.035):c.strip(fr,[(z+e,1.215),(z+e,1.775)],.011,.003,0x85888b,PLAIN,.09,off=.006)
    c.strip(fr,[(.90,.560),(-1.05,.560)],.050,.010,PAINTED,PAINT,.12,off=.001)
    c.mark(fr,.35,.780,.98,.28,(0,14,7,2),off=.0050,flipu=sd>0)
    c.laid(fr,panel,PAINT,PAINTED);c.laid(fr,rect(-.14,.84,.64,.92),PLAIN,0xfceacd,levels=(2,))
c.lay(back,rear,PAINTED,PAINT,.0125,.12)
for x in (-.36,0,.36):c.strip(back,[(x,.08),(x,.55)],.058,.024,PAINTED,PAINT,.10,off=.0115)
c.laid(back,rear,PAINT,PAINTED,(.020,.036))
c.wear('a')
RED=0xb8141c
for sd,fr in c.sides:
    for n,top in (('slide',1.640),('middle',1.640),('last',1.625)):
        c.lay(fr,frost(n,top),0xc6d0d2,PLAIN,-.0045,.12);c.laid(fr,frost(n,1.66),PLAIN,0xbcc7ca)
    c.strip(fr,[(2.06,1.030),(1.2,1.010),(-1.0,1.010),(-2.42,1.030)],.130,.0025,RED,PLAIN,.11)
    c.strip(fr,[(2.04,.925),(1.2,.905),(-1.0,.905),(-2.42,.925)],.022,.0025,RED,PLAIN,.11)
    c.mark(fr,.40,.690,1.00,.25,(7,14,8,2),off=.0045,flipu=sd>0);c.mark(fr,-.62,.690,.66,.165*1.0,(8,5,8,2),off=.0045,flipu=sd>0);c.mark(fr,-2.14,.690,.42,.14,(8,7,3,1),off=.0045,flipu=sd>0)
    c.laid(fr,rect(-2.36,2.02,.945,1.075),PLAIN,RED)
c.mark(c.front,0,1.065,.62,.155,(8,5,8,2),off=.005,flipu=True) # reads right in the mirror of the car ahead
c.lay(back,grow(gb,-.006),0xc6d0d2,PLAIN,-.0045,.12);c.mark(back,0,.30,.96,.24,(7,14,8,2),off=.002,flipu=True)
c.lay(c.rear,rect(-.70,.70,.600,.680,.01),RED,PLAIN,.004,.12);c.laid(back,gb,PLAIN,0xbcc7ca,(.020,.036))
# light bar: blue to the left, red to the right, a loudspeaker between
P=c.top.lift([(0,1.02)],0)[0];y=P[1]+.030
c.car.add(*move(rbox(1.22,.035,.20,.012,1),(0,y,1.02)),PLAIN,0x17181a)
for x in (-.46,.46):c.car.add(*move(rbox(.03,.10,.12,.008,1),(x,y-.045,1.02)),PLAIN,0x17181a,lod=0)
c.car.add(*move(rbox(.22,.085,.17,.02,2),(0,y+.055,1.02)),PLAIN,0xd8dadb)
for i in range(4):c.car.add(*move(rbox(.18,.006,.004,.001,1),(0,y+.030+i*.016,1.107)),PLAIN,0x17181a,lod=0)
for sd,col in ((1,0x1c49d8),(-1,0xc8141c)):
    c.car.add(*move(rbox(.47,.095,.185,.034,3),(sd*.355,y+.062,1.02)),BEACON,col,ao=False,smooth=1,keep=2)
    for lv in (2,3):c.car.add(*move(cube(.52,.13,.20),(sd*.31,y+.055,1.02)),BEACON,col,ao=False,keep=2)['only']=(lv,)
c.wear('')
side=[(fr,W[n][0],GLASS,0x10181a) for _,fr in c.sides for n in W]
c.distant(side+[(wind,gw,GLASS,0x10181a),(back,gb,GLASS,0x10181a),(c.front,grille,PLAIN,0x55585b),(c.front,mouth,PLAIN,0x101113,False)]+
  [q for sd in (1,-1) for q in ((c.corner(sd,1),[(-1.08,.78),(-.86,.76),(-.71,.81),(-.67,1.03),(-1.05,.96)],HEAD,0xdfe5e8),(c.rear,[(sd*.765,.71),(sd*.880,.71),(sd*.880,1.12),(sd*.765,1.12)][::-sd],TAIL,0xb3121a))])
at=c.atlas();at.line(1,door,True,.007,1);at.line(1,slide,True,.007,1);at.line(1,rect(-2.34,-2.20,.86,1.0,.02),True,.004,.8);at.line(4,rounded([(0,.58),(.74,.58,.05),(.70,1.20,.1),(.70,2.02,.08),(0,2.05)]),False,.007)
at.line(3,[(0,1.075),(.60,1.085),(.80,1.12)],False,.006);at.line(1,[(2.36,.56),(2.02,.60)],False,.005);at.line(1,[(-2.20,.58),(-2.54,.60)],False,.005)
c.done(args,at)
