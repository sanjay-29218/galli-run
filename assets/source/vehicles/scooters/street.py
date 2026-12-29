# Compact naked bikes, in metres. Only the mechanical running gear is shared.
from chari import glass,mould
from parts import *

def chassis(k,F,B,RF,RB,sport):
    rim='panel' if sport else 'enamel'
    for front,z,r,w,h in [(True,F,RF,.055 if sport else .05,.077 if sport else .08),(False,B,RB,.075 if sport else .07,.09 if sport else .084)]:
        cast_wheel(k,z,r,(w,h),(w*.73,.018),'wheel_F' if front else 'wheel_R',10 if sport else 5,rim,(.032,.052),.026 if sport else .156,None if sport else 'steel')
        brake(k,1 if front else -1,z,r,(.15 if sport else .141) if front else .115,.084 if front else .071,.059 if front else .078)
    k.part='fork'
    line=axis(F,RF,.029,25)
    forks(k,line,RF,F,.102,(.021,'chrome') if sport else (.026,'cast'),(.027,'enamel') if sport else (.019,'chrome'),.548 if sport else .535,.964,yokes=(.675,.941))
    k.fender((0,RF,F),RF+.027,.071,.058,38,150 if sport else 163,'paint',n=27,m=10,p=3.25,tip=(.56,.7))
    k.box((.078,.367,F-.092),(.048,.086,.064),'enamel',.012,rx=-.42)
    def fins(s):
        k.plate(rounded([(.602,.638),(.571,.518),(.388,.569),(.366,.613),(.462,.615)],.018,2),.067,.084,'paint',.006)
        if k.Q<2:
            k.box((.126,.599,.49),(.01,.068,.025),'amber',.004,rx=-.424)
            k.tube([(.048,.916,.369),(.055,.882,.53),(.095,.55,.466),(.08,.36,.577)],.0045,'rubber',m=6)
            k.plug((.102,.963,.33),(0,.92,-.42),.022,'steel',.018)
    k.both(fins)
    k.tube([(0,.703,.397),(0,.931,.325)],.049,'enamel')
    # Raised, swept, one-piece handlebar with its two risers.
    k.both(lambda s:k.box((.061,.969,.308),(.026,.078,.042),'cast',.007,rx=-.46))
    handles(k,[(.03,.993,.285),(.099,.994,.287),(.182,1.034,.252),(.261,1.039,.224)],(.257,1.039,.226),(.377,1.023,.168),mirror='oval',stalk=.163,bar='enamel' if sport else 'steel',lever='enamel')
    k.box((0,1.006,.392),(.183,.102,.057),'plastic',.015,rx=.87)
    if k.Q<2:
        k.quad((.079,1.003,.34),(-.079,1.003,.34),(-.079,1.052,.398),(.079,1.052,.398),'dial-plain')
        k.both(lambda s:blinker(k,(.185,.9,.532),(.099,.882,.483)))
        k.both(lambda s:k.tube([(.202,1.024,.239),(.13,.975,.354),(.046,.92,.436),(.04,.799,.282)],.006,'rubber',m=6))
    k.part='body'
    def link(s):
        k.plate(rounded([(.284,B-.02),(.293,B+.12),(.336,-.18),(.439,-.127),(.468,-.207),(.422,-.37),(.333,B-.025)],.018,3),.085,.126,'enamel',.005)
        k.plug((.122,RB,B),(1,0,0),.016,'steel')
        k.plate(rounded([(.445,-.126),(.33,-.19),(.292,-.09),(.297,-.031)],.01,2),.103,.149,'enamel' if sport else 'cast',.004)
        peg(k,.298,-.082,.19,.134)
        if k.Q<2:
            for y,z in [(.655,-.32),(.764,-.568)]:
                k.tube([(.111,y,z),(.164,.379,-.469)],.012,'enamel',m=7)
            peg(k,.379,-.469,.214,.15,True)
            k.bolt((.15,.36,-.131))
            k.tube([(.138,.302,-.093),(.161,.265,.008),(.193,.267,.014)],.009,'cast',m=6)
            k.tube([(.121,.423,-.216),(.135,.38,-.32),(.125,.333,B+.023)],.008,'plastic',m=5)
    k.both(link)
    # Intake boot, throttle body and the airbox close the space ahead of the monoshock.
    k.loft([(-.37,.72,.647,.081,.51),(-.313,.732,.553,.102,.55),(-.213,.72,.478,.103,.44),(-.119,.721,.492,.106,.41),(-.067,.68,.507,.079,.54)],'plastic',n=16,m=17,p=(3,3))
    k.tube([(0,.472,-.12),(0,.556,-.074),(0,.583,.042)],.049,'finned',m=12)
    if k.Q<2:
        k.tube([(.106,.51,-.193),(.117,.501,-.072),(.11,.498,.009),(.106,.513,.102)],.008,'rubber',m=6)
        k.tube([(-.093,.403,-.036),(-.118,.462,-.066),(-.104,.624,-.031),(-.062,.666,.122)],.007,'rubber',m=6)
        k.both(lambda s:k.tube([(.047,.937,.425),(.041,.983,.507)],.012,'plastic',m=8))
    k.shock((0,.356,-.435),(0,.704,-.225),.035,.0055,7,'piping' if sport else 'paint')
    k.box((-.077,.381,B+.088),(.045,.069,.095),'plastic',.015)
    k.fender((0,RB,B),RB+.032,.085,.049,61,125,'plastic',n=16,m=8)
    if k.Q<2:
        k.spin([(.051,0),(.109,0),(.109,.008),(.051,.008)],(.079,RB,B),'cast',n=25)
        for v in [-1,1]:
            k.tube([(.093,RB+.108*v,B),(.093,.322+.061*v,-.12)],.008,'steel',m=5)
        k.box((.094,.431,-.44),(.036,.024,.49),'plastic',.005,rx=.062)
    # Deep aluminium side cases. A dark cover over the clutch, with ribs and a
    # ring of fasteners left exposed between the crank and the frame.
    case(k,[(.222,-.109),(.203,.084),(.259,.16),(.402,.16),(.457,.074),(.449,-.065),(.38,-.147)],.083,'finned',
         covers=[(s,(.332,.018,.105),.077,.113,'plastic',.009) for s in (1,-1)],r=.033)
    if k.Q<2:
        def lid(s):
            for y,z,r in [(.332,.018,.07),(.358,.133,.042),(.263,-.068,.03)]:
                k.plug((.11,y,z),(1,0,0),r,'enamel' if sport else 'finned',.023)
            if not k.Q:
                for i in range(8):
                    a=i*pi/4
                    k.bolt((.114,.332+.093*sin(a),.018+.093*cos(a)),r=.0046)
                    k.tube([(.124,.332+.091*sin(a),.018+.091*cos(a)),(.132,.332+.073*sin(a),.018+.073*cos(a))],.003,'cast',m=4)
                k.tube([(.102,.487,-.04),(.124,.53,-.055),(.092,.632,.036)],.008,'plastic',m=6)
        k.both(lid)
    k.tube([(-.035,.596,.165),(-.052,.57,.242),(-.076,.411,.264),(-.091,.242,.168),(-.092,.189,.073),(-.08,.191,-.149),(-.109,.2,-.188)],.021,'steel',m=13)
    stands(k,.105,.247,-.106,.247)

def fuelcap(k,y,z):
    k.spin([(0,-.014),(.052,-.014),(.054,0),(.047,.006),(.038,.006),(.036,.003),(0,.003)],(0,y,z),'steel',axis=(0,1,0),n=22)
    if not k.Q:k.box((0,y+.006,z),(.026,.005,.043),'enamel',.002)

def rear(k,y,z):
    k.lens((0,y,z),.088,.034,'red',.019,-.013,.31)
    k.plate([(.55,z-.132),(.556,z-.107),(y-.086,z+.123),(y-.013,z+.048),(y-.026,z-.012)],-.04,.04,'plastic',.006)
    if k.Q<2:
        k.both(lambda s:blinker(k,(.135,y-.128,z-.024),(.028,y-.135,z-.016),-1))
        k.box((0,.666,z-.066),(.076,.046,.072),'plastic',.006,rx=.45)
        number_plate(k,.665,z-.096,.177,.097,.45)
        k.box((0,.584,z-.118),(.078,.017,.016),'red',.004)

def optic(k,sport):
    # A single crowned lens. Keep normals continuous all the way across the
    # front, and break them at the turned lip of the separate reflector.
    if sport:
        outline=[(-.102,-.031),(-.102,.031),(.04,.118),(.094,.042),(.094,-.042),(.04,-.118)]
        cy,z,rake=.811,.628,.62
    else:
        outline=[(-.081,-.059),(-.081,.059),(.052,.111),(.082,.078),(.082,-.078),(.052,-.111)]
        cy,z,rake=.796,.663,.242
    outline=rounded(outline,.02 if sport else .028,5 if not k.Q else 2)
    def front(x,y,d=0):
        return (x,cy+y,z-rake*y-1.07*x*x-.68*y*y+d)
    def surface(prof,mat):
        rows=[[front(x*t,y*t,d) for y,x in outline] for t,d in prof]
        uv=[(i/len(row),1-t) for row,(t,d) in zip(rows,prof) for i,_ in enumerate(row)]
        k.grid(rows,mat,close=True,uv=uv if mat=='headlamp' else None,turn=False,sharp=65)
    surface([(1.11,-.078),(1.11,-.012),(1.092,-.003),(.98,-.004)],'enamel')
    surface([(1.064,-.004),(1.048,.001),(.991,.001),(.98,-.01),(.025,-.021)],'polished')
    surface([(t,0.) for t in np.linspace(1,.001,(9,5,3)[k.Q])],'headlamp')
    if k.Q<2:
        if sport:
            k.both(lambda s:k.tube([front(x,y,.004) for x,y in [(.026,-.087),(.057,-.036),(.098,.039),(.073,.058)]],.0045,'drl',m=7))
        else:
            for dy in [-.027,.032]:
                k.tube([front(x,dy-.15*abs(x),.004) for x in np.linspace(-.069,.069,9)],.004,'drl',m=7,bend=False)
        # Front registration tucked under the bottom return of the cowl.
        k.box((0,.694,.624),(.127,.05,.092),'plastic',.006,rx=-.31)
        number_plate(k,.66,.674,.184,.062,-.26,True)
