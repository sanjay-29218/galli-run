import {limewash,rich,visitor} from './civic.js'
import {statue as carve,withStatues} from '../statues.js'
// The two centres are distinct. See research/landmarks/dharahara.
const X=312.53,Z=604.30, tau=Math.PI*2
const point=(x,z,r,a)=>[x+r*Math.cos(a),z+r*Math.sin(a)]
const circle=(x,z,r,n=24)=>Array.from({length:n},(_,i)=>point(x,z,r,i*tau/n))
const rect=(x,z,w,d,a=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
  [x+u*w/2*Math.cos(a)-v*d/2*Math.sin(a),z+u*w/2*Math.sin(a)+v*d/2*Math.cos(a)])
const white=0xeeeae0,cream=0xdad5c9,iron=0x52616a,steel=0xd8dce0,bronze=0xc08a50,gold=0xe8b040,glass=0xb4c5cc
const material=c=>c===glass?64:[iron,steel,bronze,gold].includes(c)?56:50
const metres=id=>id===56?1:id===59?1.6:id===64?1.25:id>=48&&id<=51?3:2
const park=[[273,536],[324,538],[393,547],[424,553],[405,643],[305,620],[281,619],[263,610],[265,587],[272,558]]
const gates=[0,3,5,8]
const fences=park.flatMap(([x,z],i)=>{
  const [u,v]=park[(i+1)%park.length],a=Math.atan2(v-z,u-x),l=Math.hypot(v-z,u-x)
  return (gates.includes(i)?[[0,l/2-4],[l/2+4,l]]:[[0,l]]).map(([s,t])=>[...point(x,z,(s+t)/2,a),t-s,.28,a])
})
const halls=[[278,561,8.3,22,.24],[379.6,567,15,8,.21],[395.7,556.6,6.4,7,.17],[323.8,543.5,4.9,10,.05]]
const arcs=[]
for(let i=0;i<16;i++){
  const a=.17+Math.floor(i/8)*Math.PI+(i%8+.5)*.342
  arcs.push([...point(389.6,619.4,12,a),4.3,6.4,a+Math.PI/2])
}
const pools=[[307,560,6],[389.6,619.4,6.5]]
const trees=[[270,582],[271,576],[279,542],[292,542],[309,544],[289,569],[292,579],[302,581],
  [324,582],[352,550],[367,554],[365,575],[367,594],[356,602],[349,616],[360,619],[370,622],
  [409,562],[407,572],[405,583],[402,594],[392,593],[269,606],[279,613],[293,614]]
const lawns=[[298,543,18,6],[291,575,9,16],[364,575,8,48],[354,617,20,6],[406,579,6,41],[391,592,14,6]]
const steps=10,outer=13.7,tread=.49
export const dharahara={
  name:'Dharahara',ne:'धरहरा',at:[X,Z],radius:125,far:2000,
  trees:[
    ...trees.map(([x,z],i)=>[x,z,['ashoka','bottlebrush','camphor','jacaranda','ashoka'][i%5],
      .97+.14*Math.sin(i*4),lawns.some(([u,v,w,d])=>Math.abs(x-u)<=w/2&&Math.abs(z-v)<=d/2)?.23:.063]),
    ...lawns.flatMap(([x,z,w,d],i)=>Array.from({length:Math.floor(Math.max(w,d)/1.15)},(_,j)=>{
      const t=j*1.15-Math.max(w,d)/2+.65
      return [x+(w>d?t:w/2-.65),z+(w>d?d/2-.65:t),i%2?'rose':'marigold',.98+.15*Math.sin(j),.23]
    }))
  ],
  ids:[1413193271,1414854505,257438046,1413193275,1152574524,1413407940,1414638161,650558339,1408802021,1408802022],
  solids:[circle(X,Z,7.7),circle(282.93,597.38,10.6),circle(334.82,609.34,8.3),
    rect(340.22,572.97,27,22),...pools.map(p=>circle(...p)),...trees.map(([x,z])=>circle(x,z,.27,6)),
    ...[...halls,...arcs,...fences].map(p=>rect(...p))],
  floor(x,z){
    const d=Math.hypot(x-X,z-Z)
    if(d<=outer)return .08+.23*Math.min(steps,1+Math.floor((outer-d)/tread))
    if(x>=285&&x<=410&&z>=540&&z<=621){
      for(const [u,v,w,l] of lawns)if(Math.abs(x-u)<=w/2&&Math.abs(z-v)<=l/2)return .23
    }
    return null
  },
  visitors:[visitor([304,590],1.8,'photo'),visitor([323,584],-.4,'phone')],
  stops:[[309,586,'Tower steps'],[341,589,'Sundhara'],[289,582,'Old Dharahara']],
  draw:withStatues(function*(b,detail){
    limewash(b,white,cream)
    // Size repeats by the real length of each wall, including the curved profiles.
    function box(x,z,w,d,y,h,c,a=0,id=material(c),roof=id){
      const corners=rect(x,z,w,d,a),m=metres(id)
      for(let i=0;i<4;i++){
        const length=i%2?d:w
        const repeat=v=>id<40?1:id===64?Math.max(1,Math.round(v/m)):v/m
        b.wall(corners[i],corners[(i+1)%4],y,y+h,c,id,repeat(length),repeat(h))
      }
      b.flat(corners,y+h,c,roof,undefined,metres(roof))
    }
    function turn(x,z,profile,n=detail?48:20){
      for(let i=1;i<profile.length;){
        const [,,c=white,id=material(c)]=profile[i],path=[[profile[i-1][1],profile[i-1][0]]]
        do{
          const [h,r]=profile[i++]
          path.push([r,h])
        }while(i<profile.length&&(profile[i][2]??white)===c&&(profile[i][3]??material(c))===id)
        b.lathe(x,z,path,c,id,n,metres(id))
      }
    }
    const drum=(x,z,y,r,h,c,id,rt=r,n=12)=>b.lathe(x,z,[[r,y],[rt,y+h],[rt,y+h],[0,y+h]],c,id,n,metres(id))
    const tower=profile=>turn(X,Z,profile)
    const radius=y=>7.56-.041*y
    const radial=(a,r,w,d,y,h,c,id=material(c))=>box(...point(X,Z,r,a),w,d,y,h,c,a-Math.PI/2,id)
    if(detail){
      for(let i=0;i<steps;i++){
        const r=outer-i*tread,y=.08+i*.23
        turn(X,Z,[[y,r],[y+.23,r,0xdad5cf,48],[y+.23,i===9?7.35:r-tread,0xd4dbe0,54]],72)
        // Stagger the narrow joints between the curved facing stones.
        for(let j=0;j<36;j++){
          const a=(j+.5*(i%2))*tau/36
          const joint=offset=>point(X,Z,r+.021,a+offset/r)
          b.wall(joint(-.009),joint(.009),y+.012,y+.22,0x837d73,49,.01,.07)
        }
      }
    }else drum(X,Z,.05,outer,2.33,cream,54,8.8,24)
    yield
    b.lathe(X,Z,[[7.7,2.36],[7.7,2.91],[7.7,2.91],[radius(3.14),3.14],
      [radius(3.14),3.14],[radius(61),61]],white,50,detail?80:48,3)
    yield
    for(let i=1;i<=7;i++){
      const y=3+i*7.2,r=radius(y)
      if(detail)turn(X,Z,[[y-.46,r+.005],[y-.21,r+.073,0xcac6bb,51]],80)
      tower(detail?[[y-.26,r-.05],[y-.16,r+.23,cream],[y+.02,r+.23],[y+.08,r+.1,cream],[y+.16,r+.22],[y+.28,r+.22],[y+.32,r-.04]]:
        [[y-.2,r-.04],[y,r+.23,cream],[y+.22,r-.05]])
    }
    // Circular lights spiral with the stairs. The glass is inset in a plaster reveal.
    for(let i=0;i<27;i++){
      if(i%9===0)yield
      const a=.36+i*.84,level=5.7+i*2.04,band=3+7.2*Math.round((level-3)/7.2)
      const y=Math.abs(level-band)<.99?band+(level<band?-.99:.99):level,r=radius(y)
      if(!detail){
        radial(a,r,.72,.17,y-.36,.72,iron)
        continue
      }
      const rim=(k,j,d)=>[point(...point(X,Z,r+d,a),k*Math.cos(j*tau/16),a+Math.PI/2),y+k*Math.sin(j*tau/16)]
      for(let j=0;j<16;j++){
        for(const [k,m,f,g,c] of [[.56,.48,-.045,.14,cream],[.48,.36,.14,.14,white],[.36,.32,.14,.06,0x756e64],[.32,0,.06,.06,0x182226]])
          b.quad([rim(k,j,f),rim(k,j+1,f),rim(m,j+1,g),rim(m,j,g)],c,c===0x182226?56:50,.08,.06)
      }
    }
    tower([[60.65,4.99],[60.9,5.51,cream],[61.1,5.51],[61.22,6.04,cream],[61.47,6.04],
      [61.8,7.86,cream],[62.36,7.86],[62.36,4.82,cream],[65.86,4.72],[66.13,5.16,cream],
      [66.45,5.16],[66.62,4.68],[67.94,4.65],[68.1,4.86,cream],[68.35,4.86],
      [68.46,4.58],[69.43,4.34],[70.48,3.74],[71.28,2.88],[72,1.36],[72.3,.94]])
    for(let i=0;i<12;i++){
      const a=i*tau/12
      radial(a,4.8,1.2,.26,62.36,2.05,iron,31)
      if(detail)for(let j=0;j<8;j++){
        const cap=k=>[point(...point(X,Z,4.88,a),.6*Math.cos(k*Math.PI/8),a+Math.PI/2),64.41+.66*Math.sin(k*Math.PI/8)]
        b.quad([cap(j),cap(j+1),[point(X,Z,4.88,a),64.41],[point(X,Z,4.88,a),64.41]],iron,56)
      }
    }
    for(const y of detail?[62.57,63.01,63.63]:[63.6])
      turn(X,Z,[[y,7.74],[y+.09,7.74,iron]],detail?64:24)
    for(let i=0,n=detail?64:24;i<n;i++)radial(i*tau/n,7.73,.095,.1,62.36,1.32,iron)
    tower([[72.27,.98],[72.63,.98,bronze],[72.81,.72,gold],[73.52,.64,bronze],[73.88,.31,gold],
      [74.23,.45,bronze],[74.56,.2,gold],[79.6,.096,bronze],[80,0,gold]])
    if(detail)for(let i=0;i<11;i++)drum(X,Z,74.64+i*.43,.32-i*.014,.19,gold,56,.2-i*.009)
    yield
    // Arched north entrance with stepped stone architrave.
    for(const a of [-1.38,1.76]){
      radial(a,7.43,3.25,.52,2.38,3.55,cream)
      radial(a,7.72,2.53,.12,2.38,3.41,0x70513b,30)
      for(const s of [-1,1]){
        const off=u=>point(...point(X,Z,7.81,a),s*u,a+Math.PI/2)
        box(...off(.59),1.09,.07,2.55,2.97,0x5c3625,a-Math.PI/2,27)
        box(...off(.17),.065,.15,3.72,.53,gold,a-Math.PI/2)
      }
      radial(a,7.85,2.59,.13,5.6,.18,gold,28)
      if(detail){
        for(const s of [-1,1])box(...point(...point(X,Z,7.8,a),s*1.42,a+Math.PI/2),.34,.35,2.38,3.6,white,a-Math.PI/2,50)
        const arch=(j,k)=>[point(...point(X,Z,7.82,a),k*Math.cos(j*Math.PI/16),a+Math.PI/2),5.78+k*Math.sin(j*Math.PI/16)]
        for(let j=0;j<16;j++){
          b.quad([arch(j,1.62),arch(j+1,1.62),arch(j+1,1.26),arch(j,1.26)],cream,51,.14,.12)
          for(const k of [j,j+1,null]){
            const [p,y]=arch(k,k===null?0:1.26)
            b.vert(p,y,0xb0a28e,29,k===null?.5:.5+.5*Math.cos(k*Math.PI/16),1-(y-5.78)/1.26)
          }
        }
        radial(a,7.865,2.56,.1,5.76,.095,bronze)
      }
    }
    yield
    // Rubble cylinder and protective pavilion, open panes between steel uprights.
    const ox=282.93,oz=597.38
    drum(ox,oz,.05,10.65,1,0xb9c3ca,48,9.8,32)
    drum(ox,oz,1,6,5.9,0xc6a895,37,5.6,36)
    if(detail){
      turn(ox,oz,[[1,6.22],[1.65,6.22,cream,53],[1.89,6,cream],[4.5,5.85,0xd7c7af,51]],36)
      for(let j=0;j<36;j++){
        const a=j*tau/36,k=(j+1)*tau/36
        const patch=t=>4.68+.58*Math.sin(t*4)+.49*Math.cos(t*9)
        b.quad([[point(ox,oz,5.85,a),4.5],[point(ox,oz,5.85,k),4.5],
          [point(ox,oz,5.76,k),patch(k)+1.1],[point(ox,oz,5.76,a),patch(a)+1.1]],0xd7c7af,51)
      }
      box(ox,oz-5.92,2.26,.58,1.06,2.96,0x57463c,0,31)
    }
    if(detail)for(let i=0;i<36;i++){
      const a=i*tau/36
      box(...point(ox,oz,4.53,a),.87,2,6.85,.51+1.84*Math.sin(a*3)**2+.83*Math.cos(i*7)**2,0xa48c7a,a-Math.PI/2,37,33)
    }
    if(detail)for(let i=0;i<58;i++){
      const a=tau*i/58
      box(...point(ox,oz,5.25+.14*Math.sin(i*13),a),.54,.57,6.76,.3+.75*Math.cos(i*9)**2,
        i%3?0xc7aa95:0xb7a097,a-Math.PI/2,37,55)
    }
    for(let i=0;i<16;i++){
      const a=i*tau/16,p=point(ox,oz,9.38,a),q=point(ox,oz,9.38,a+tau/16)
      box(...p,.19,.19,1,9.55,steel,a)
      if(detail){
        for(const y of [1.15,2.18,5.3,8.85,10.2])b.beam(p,q,y,y,.12,steel,56)
        b.beam(p,q,i%2?1.2:5.3,i%2?5.3:1.2,.1,steel,56)
        b.wall(p,q,1.05,2.13,glass,64,3,1)
        b.wall(p,q,8.8,10.2,glass,64,3,1)
        if(i%4===0||i%4===3)b.wall(p,q,2.13,8.8,glass,64,3,5)
        b.beam(p,[ox,oz],10.62,13.94,.19,steel,56)
      }
    }
    turn(ox,oz,[[10.18,9.75],[10.56,9.75,steel],[13.88,0,glass]],16)
    turn(334.82,609.34,[[.06,8.3],[.8,8.3,cream],[9.7,.43,glass],[10,0,iron]],detail?24:12)
    if(detail)for(let i=0;i<24;i++)b.beam(point(334.82,609.34,8.33,i*tau/24),[334.82,609.34],.84,10.25,.12,steel,56)
    function hall([x,z,w,d,a],arc=false){
      const h=arc?3.35:4.4
      box(x,z,w,d,.05,h,arc?0xead2c4:0xe6ddd6,a,59,48)
      box(x,z,w+.43,d+.5,h,.33,cream,a)
      box(x,z,w+.58,d+.72,h+.33,.34,arc?0xd3b8a5:0x899298,a,arc?58:57,arc?58:57)
      if(detail)for(const s of [-1,1]){
        const at=(u,v)=>point(...point(x,z,u,a),s*v,a+Math.PI/2)
        box(...at(0,d/2),w-.5,.16,.32,h-.8,glass,a)
        const n=Math.ceil(w/1.55)
        for(let j=0;j<=n;j++)box(...at((w-.5)*(j/n-.5),d/2+.13),.12,.18,.21,h-.4,iron,a)
        box(...at(0,d/2+.13),w,.16,h-.92,.11,iron,a)
      }
    }
    yield
    halls.forEach(p=>hall(p))
    arcs.forEach(p=>hall(p,true))
    if(!detail)return
    yield
    // Paving and landscaped courts.
    park.forEach((p,i)=>b.flat([[341,583],p,park[(i+1)%park.length]],.063,0xc7cbd0,60,[0,1,2],2))
    // Darker stone bands lay the open plaza out in bays around the tower.
    const covered=(x,z)=>Math.hypot(x-X,z-Z)<17||Math.hypot(x-282.93,z-597.38)<11||Math.hypot(x-334.82,z-609.34)<9||
      Math.abs(x-340)<14.5&&Math.abs(z-573)<12||lawns.some(([u,v,w,d])=>Math.abs(x-u)<w/2+1&&Math.abs(z-v)<d/2+1)||x<276||z<546||z>616||x>403||(x>374&&z>600)
    for(let i=0;i<27;i++)for(let j=0;j<15;j++){
      const x=275+i*5,z=545+j*5
      if(!covered(x+2.5,z))b.flat(rect(x+2.5,z,5,.42),.078,0x8d8a88,54,undefined,2)
      if(!covered(x,z+2.5))b.flat(rect(x,z+2.5,.42,5),.086,0xb09a8c,54,undefined,2)
      if(!covered(x+2.5,z+2.5)&&(i+j)%2)b.flat(rect(x+2.5,z+2.5,2.1,2.1,Math.PI/4),.08,0xb7a596,60,undefined,2)
    }
    for(const [x,z,w,d] of lawns){
      box(x,z,w,d,.06,.14,cream,0,49,54)
      b.flat(rect(x,z,w-.55,d-.55),.23,0xbfe3a8,45,undefined,2.5)
    }
    for(const [x,z] of [[298,586],[321,587],[321,564],[353,591],[375,581],[355,564],[298,550],[370,606]]){
      drum(x,z,.06,.29,.56,iron,56,.21,8)
      drum(x,z,.62,.11,3.41,iron,56,.07,8)
      drum(x,z,4,.16,.13,bronze,56,.36,8)
      drum(x,z,4.13,.26,.56,0xf4e6ad,52,.36,8)
      drum(x,z,4.69,.47,.34,iron,56,0,8)
    }
    for(const r of [14.3,15.1,16.6])turn(X,Z,[[.108,r],[.108,r+.27,0xb8aba0,54]],72)
    yield
    for(const [x,z,w,d,a] of fences){
      box(x,z,w,d,.07,.39,cream,a,53,54)
      box(x,z,w,.1,1.37,.1,iron,a)
      const n=Math.ceil(w/.78)
      for(let i=0;i<n;i++){
        const t=i%6===0?.25:.065
        const u=w*((i+.5)/n-.5)
        if(t>.1)box(...point(x,z,u,a),t,t,.46,1.12,cream,a)
        else b.wall(point(x,z,u-t/2,a),point(x,z,u+t/2,a),.46,1.58,iron,56)
      }
    }
    yield
    if(rich){
      // Stone seats at the perimeter of the raised beds and recessed step lights.
      for(const [x,z,w,d] of lawns){
        for(const t of [-1,1]){
          const u=x+t*w*.24,v=z+d*.5-.26
          for(const k of [-1,1])box(u+k*.75,v,.32,.4,.21,.32,cream)
          for(let j=0;j<4;j++)box(u,v-.18+j*.12,2,.105,.53,.08,0x926349,0,30)
        }
      }
      for(let j=0;j<36;j++){
        const a=j*tau/36
        for(let i=0;i<9;i+=4)radial(a,outer-i*tread+.018,.32,.046,.15+i*.23,.08,0xffdfaa,89)
      }
      for(const t of [-1.38,1.76])for(const k of [-1,1]){
        const a=t+k*.29
        radial(a,7.49,.43,.44,2.4,2.82,iron)
        radial(a,7.55,.36,.46,5.22,.72,0xfed49b,89)
        radial(a,7.55,.61,.68,5.94,.14,bronze)
        for(const y of [2.46,3.18,5.02])radial(a,7.49,.54,.59,y,.13,bronze)
      }
    }
    yield
    for(const [x,z,r] of pools){
      turn(x,z,[[.06,r],[.61,r,cream,53],[.61,r-.52,white],[.42,r-.52,cream],[.42,0,white,44]],36)
      drum(x,z,.4,.86,1.4,cream,53,.4)
      drum(x,z,1.78,.48,.35,cream,52,1.55,24)
      b.lathe(x,z,[[.18,2.125],[.13,2.26],[.08,2.39],[.05,2.55],[.09,2.68],[0,2.72]],0xd4e4ea,52,16,2)
      for(let j=0;j<10;j++){
        const a=j*tau/10
        b.blob(...point(x,z,.15,a),2.58+.14*Math.sin(j*7),.025,.057,.025,0xd3e5ec,52,6)
      }
      yield
      for(let i=0;i<12;i++){
        const at=t=>point(x,z,(r-.94)*(1-t)+1.32*t,i*tau/12),height=t=>.41+t*1.75+3.15*t*(1-t)
        for(let j=0;j<8;j++)b.beam(at(j/8),at((j+1)/8),height(j/8),height((j+1)/8),.023,0xc7d6df,52)
        b.blob(...at(.01),.434,.095,.029,.093,0xc6d7dd,52,8)
      }
    }
    yield
    // Sundhara. Recess the five gilt makara mouths between tiers of masonry.
    const sx=340.22,sz=572.97
    b.flat(rect(sx,sz,27,22),.096,0xaba69a,54,undefined,2)
    for(let j=0;j<3;j++){
      const w=27-2*j,d=22-2*j,h=1.58-j*.46
      for(const s of [-1,1]){
        box(sx+s*(w-1)/2,sz,1,d,.09,h,0xb7a693,0,53,54)
        box(sx,sz+s*(d-1)/2,w-2,1,.09,h-.025,0xc9b8a2,0,53,54)
      }
    }
    yield
    for(let i=-2;i<=2;i++){
      if(i%2)yield
      const x=sx+i*4,z=sz-7.8+Math.abs(i)*.74
      box(x,z-1,2.15,3,.1,1.44,0x998579,0,53,54)
      box(x,z+.54,1.47,.16,.19,1.24,iron,0,31)
      for(let k=0;k<4;k++)drum(x,z,1.54+k*.22,1-.19*k,.22,0xa3988b,53,.78-.19*k,8)
      drum(x,z,2.42,.21,.52,bronze,56,0,8)
      carve(b,'makara',[x,z+.55],.51,0,1.11,gold,56,1)
      b.drum(x,z+1.72,.3,.019,.49,0xaccac5,50,.034,6)
      drum(x,z+2.11,.1,.86,.17,0xbab6aa,54,.78,16)
      drum(x,z+2.11,.27,.66,.03,white,44,.66,16)
    }
  })
}
