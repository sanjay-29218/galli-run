# Lali Gurans LX, the double-cab pick-up of offices and trekking firms: snorkel, roll bar, flag holder. 5.04 x 1.83 x 1.80 m, wheelbase 3.03 m.
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from coach import *
args=sys.argv[sys.argv.index('--')+1:];clear()
AX=(1.600,-1.430);WY=R=.372
F=ground([(2.30,.46,.05),(2.41,.54,.05),(2.455,.74,.05),(2.43,.985,.09),(1.95,1.090,.25),(1.24,1.150,.05),(.55,1.665,.12),(.10,1.782,.35),(-.40,1.765,.25),(-.690,1.690,.05),(-.835,1.135,.02),(-1.6,1.130,0),(-2.475,1.130,.04),(-2.500,.72,.05),(-2.47,.50,.04)],
  ([.40,.56,.75,.95,1.08,1.16,1.30,1.50,1.68,1.80],[.845,.872,.885,.888,.882,.858,.818,.752,.690,.63]),
  ([-2.5,-1.9,-1.0,0,1.0,1.7,2.1,2.45],[.985,.99,1,1,1,.985,.95,.89]),
  ([-1.0,-.6,-.1,.4,.8,1.3],[.965,.975,1,1,.985,.955]),1.09,
  lambda x,y,z:x*x*(.15*step(.1,.9,z)+.09*step(1.6,2.2,z)-.05*step(.2,.6,-z)*step(1.14,1.3,y)),
  k=lambda y,z:np.where(z<-.85,.030,.06+.04*step(1.45,1.7,y)),
  arches=((1.600,WY,.425,.030,.045),(-1.430,WY,.425,.030,.045)),crease=((.965,.995,2.15,-2.45,.010),(.60,.62,1.10,-.92,.006)),
  drop=lambda x,y,z:x*x*(.075*step(1.45,1.7,y)+.04*step(1.0,1.1,y)*step(.9,1.2,z)),sill=(.58,.50,.012))
c=Coach('gurans',F,AX,WY,R,.790,(.97,1.86,-2.60,2.56));c.nose,c.stern,c.belt,c.floor,c.trim,c.accent=2.10,-2.60,1.12,.46,0x6f6b64,0x5a5d62
wind=c.slope((1.24,1.150),(.55,1.665));back=c.slope((-.835,1.135),(-.690,1.690))
W=dict(front=(rounded([(.935,1.105,.03),(.455,1.555,.06),(.075,1.632,.03),(.045,1.125,.03)]),True),
  rear=(rounded([(-.045,1.127,.03),(-.020,1.636,.03),(-.455,1.605,.07),(-.660,1.180,.05),(-.640,1.138,.03)]),False))
gw=rounded([(-.720,.060,.06),(0,.025,.4),(.720,.060,.06),(.600,.780,.07),(0,.805,.3),(-.600,.780,.07)])
gb=rounded([(-.600,.090,.05),(.600,.090,.05),(.520,.500,.06),(-.520,.500,.06)])
door=rounded([(.010,1.682,.02),(.445,1.612,.08),(1.010,1.110,.06),(1.075,.92,.12),(1.060,.520,.06),(.010,.520,.04)])
rdoor=rounded([(.004,1.682,.02),(-.480,1.655,.08),(-.725,1.150,.06),(-.742,.90,.10),(-.720,.520,.05),(.004,.520,.04)])
grille=rounded([(-.40,.735,.04),(.40,.735,.04),(.470,.985,.04),(-.470,.985,.04)])
mouth=rounded([(-.40,.535,.03),(.40,.535,.03),(.46,.655,.03),(-.46,.655,.03)])
bed=rect(-.735,.735,-2.440,-.900,.02) # x by z, cut from above
c.shell(W,[(wind,gw),(back,gb)],door,[(c.front,grille,-2.6,-2.29),(c.front,mouth,-2.6,-2.30),(c.top,bed,-1.30,-.66)],
  [(-.72,.50,.04),(1.16,.50,.04),(1.20,.95,.04),(1.36,1.150,0),(.52,1.95,0),(-.66,1.95,0),(-.80,1.13,0)],n=10400,floor=.47,wall=.032)
c.glazing(.020,.028)
for sd,fr in c.sides:
    c.strip(fr,[(-.785,1.115),(-.785,.52)],.018,.002,0x0c0d0e,PLAIN,.10) # the gap between cab and tray
    P=np.array([[sd*.80,1.145,z] for z in np.linspace(-.90,-2.44,5)]);c.car.add(*tube(P,.020,8),PLAIN,0x1b1c1e)
c.cladding(.400,.480,.47,0x202225,.018,18);c.steps(-.68,1.02,.42,.955);c.pillar(.046,-.045,1.12,1.632,.026);c.mirror(1.205,.86,1.045,(.20,.17,.10))
c.handles([((.14,.985),True),((-.61,.990),False)],chrome=True)
c.back_of(c.front,grille,-.07);c.back_of(c.front,mouth,-.07);c.slats(c.front,(-.43,.43,.750,.975),3,-.006,0xced2d5,.020,.04,METAL);c.slats(c.front,(-.42,.42,.55,.645),3,-.02)
c.strip(c.front,grille,.020,.012,0xd8dbdd,METAL,.06,True);c.emblem(c.front,.862,.052);c.lay(c.front,rounded([(-.52,.475,.02),(.52,.475,.02),(.58,.525,.02),(-.58,.525,.02)]),0xaeb2b5,METAL,.010,.10)
for sd in (1,-1):
    k=c.corner(sd,1);c.headlamp(k,rounded([(-1.075,.775,.03),(-.86,.755,.05),(-.660,.835,.05),(-.640,.985,.04),(-.86,.995,.06),(-1.060,.975,.03)],5),(-.930,.872),.095,.008,second=((-.755,.905),.065))
    c.lay(k,rect(-1.02,-.83,.560,.665,.03),0x111214,PLAIN,.004,.06);c.lens(k,rect(-.965,-.885,.572,.652,.038),WHITE,0xdfe0dc,.011);c.lens(k,rect(-.700,-.655,.86,.955,.012),AMBER,0xe8741c,.011,edge=0)
    a,b=sorted((sd*.705,sd*.845));c.lens(c.rear,rect(a,b,.875,1.065,.02),TAIL,0xb3121a,.010);c.lens(c.rear,rect(a,b,.805,.865,.02),AMBER,0xe5701a,.010);c.lens(c.rear,rect(a,b,.735,.795,.02),WHITE,0xc9c8c2,.010)
rb=c.bumper([(-2.36,.47,.03),(-2.53,.47,.03),(-2.545,.60,.03),(-2.53,.655,.02),(-2.36,.655)],-1,.83,(.02,.03),.05,0xb4b8ba,METAL)
c.car.add(*move(rbox(.62,.006,.10,.002,1),(0,.660,-2.49)),PLAIN,0x17181a);c.plate(c.front,.595,.018);c.plate(c.rear,.770,.012);c.car.add(*move(rbox(.16,.05,.03,.01,1),(0,1.01,-2.505)),PLAIN,BLACK);c.emblem(c.rear,.93,.040)
# roll bar behind the cab, two jerry cans and a tarpaulin roll in the tray
for z in (-1.02,-1.30):
    q=1.62 if z>-1.1 else 1.40;c.car.add(*tube(np.array([(-.69,1.10,z-.05),(-.67,q-.10,z),(-.58,q,z+.01),(.58,q,z+.01),(.67,q-.10,z),(.69,1.10,z-.05)]),.032,8),METAL,0xc9cdd0) if z>-1.1 else None
for sd in (1,-1):c.car.add(*tube([(sd*.67,1.50,-1.02),(sd*.70,1.14,-1.62)],.028,8),METAL,0xc9cdd0)
for x,col in ((-.45,0x4a5a34),(-.24,0x9b2a22)):c.car.add(*move(rbox(.17,.46,.34,.035,1),(x,.94,-1.13)),PLAIN,col,lod=1)
g=np.linspace(-.62,.62,7);c.car.add(*tube(np.stack([g,np.full(7,.845),-2.22+.012*np.sin(g*9)],1),.125,10),CLOTH,0x2f5f8c)
for x in (-.35,.35):c.car.add(*tube([(x,.845+.130*math.cos(a),-2.22+.130*math.sin(a)) for a in np.arange(10)*2*pi/10],.008,5,True),CLOTH,0xc8b27a,lod=0)
# snorkel up the driver's pillar, flag holder on the left wing
S=c.Rt.lift([(1.42,1.02),(1.12,1.10),(.98,1.20),(.62,1.56)],.035);S=np.r_[S,[S[-1]+[0,.10,-.02]]];c.car.add(*tube(S,.034,8),PLAIN,0x17181a);c.car.add(*move(rbox(.085,.13,.11,.02,1),S[-1]+[0,.05,.02]),PLAIN,0x17181a)
P=c.top.lift([(.74,2.18)],0)[0];c.car.add(*tube([P,P+[0,.30,0]],.006,6),METAL,0xd2d5d8);c.car.add(*move(ball(.012,8),P+[0,.31,0]),METAL,0xd2d5d8,lod=0)
c.wipers(wind,((-.12,-.08,.56,.10),(-.60,-.55,-.06,.085)))
c.wheels('spoke',.225,.212,0xc9cdd0,6);c.flaps(.24,.24);c.exhaust(.50,-2.30,.45)
c.interior((-.40,.660,.28),(1.24,1.150),[(-.36,.66,1.34,(-.42,.42))],.80,0x4c4f54,0x26272a)
c.mark(wind,.55,.14,.080,.080,(12,1,2,2),off=-.004)
for sd,fr in c.sides:c.mark(fr,-1.95,.86,.30,.30,(10,1,2,2),off=.0045,flipu=sd>0)
side=[(fr,W[n][0],GLASS,0x10181a) for _,fr in c.sides for n in W]
def extra(add,lv):
    add([(-.72,1.137,-.90),(.72,1.137,-.90),(.72,1.137,-2.43),(-.72,1.137,-2.43)],[[0,1,2,3]],PLAIN,0x2c2d2f);add(*move(cube(1.6,.17,.10),(0,.56,-2.50)),METAL,0xb4b8ba)
    if lv==2:add(*move(cube(1.30,.06,.06),(0,1.60,-1.02)),METAL,0xc9cdd0)
c.distant(side+[(wind,gw,GLASS,0x10181a),(back,gb,GLASS,0x10181a),(c.front,grille,PLAIN,0x55585b),(c.front,mouth,PLAIN,0x101113,False)]+
  [q for sd in (1,-1) for q in ((c.corner(sd,1),[(-1.06,.78),(-.86,.76),(-.66,.85),(-.65,.98),(-1.05,.97)],HEAD,0xdfe5e8),(c.rear,[(sd*.705,.74),(sd*.845,.74),(sd*.845,1.06),(sd*.705,1.06)][::-sd],TAIL,0xb3121a))],extra=extra)
at=c.atlas();at.line(1,door,True,.007,1);at.line(1,rdoor,True,.007,1);at.line(2,[(2.36,0),(2.35,.42),(2.10,.70),(1.70,.80),(1.18,.80)],False,.007);at.line(4,rect(-.68,.68,.70,1.10,.02),False,.007)
at.line(1,[(-1.06,.90),(-1.06,1.04),(-1.20,1.04),(-1.20,.90)],True,.004,.8);at.line(2,[(1.62,.20),(1.62,.34),(1.92,.32),(1.92,.18)],True,.006,.7)
c.done(args,at)
