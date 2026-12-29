// Everyday things in the smaller temple courts: who sells, who sits, what is
// washed, dried, lit and offered there. One section per place, near only.
// item: [kind, u, v, turn, ...options] in the frame of the place. turn 0 looks
// towards +v, −π/2 towards +u, π towards −v, π/2 towards −u.
import {withStatues} from '../statues.js'
import {signs,iron,brass} from './ktm-craft.js'
import {bell} from './pashupatinath-craft.js'
import {wisps} from './smoke.js'
import {chaitya,cloths,lampRows,limb,looseShoes,sadhu,shoeRack,stall,woodpile} from './devotion.js'
import {banner,bench,litter} from './pashupatinath-ghats.js'
import {lampTable,mast,plant,sellCorn} from './boudhanath-ring.js'

const pi=Math.PI,hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}
const size={stall:[2.2,.95],shoes:[2.5,.42],bench:[1.7,.55],chaitya:[1.1,1.1],corn:[1.9,1.1],mast:[.62,.62],lamps:[2.6,.72],sadhu:[1.6,1.4],line:null,plant:null,litter:null,rope:null,wash:null,grain:null,row:null,banner:[.3,.3],pots:[1.2,.8],wood:[2.4,1.1],bowl:null,frame:[2.1,.5],votive:[2.5,2.5]}
const draw={
  stall(b,f,y,k,fires,kind='flower',tint=0,roof='sheet'){stall(b,f,0,0,y,kind,tint,roof);if(kind==='puja'||kind==='flower')fires.push([...f(.85,.3),y+.72,2,.7])},
  shoes(b,f,y,k){shoeRack(b,f,0,0,y,2.4,3);looseShoes(b,f,.2,.7,y,5,2)},
  bench(b,f,y){bench(b,f,0,0,y)},
  chaitya(b,f,y,k,fires,s=.8,n=k){chaitya(b,f(0,0),f.a,y,s,n)},
  corn(b,f,y,k){const [x,z]=f(0,0);sellCorn(b,x,z,f.a,k,y+.004)},
  mast(b,f,y,k){mast(b,...f(0,0),k)},
  banner(b,f,y,k,fires,h=6,c=0xe9ac2c){banner(b,f,0,0,y,h,c)},
  lamps(b,f,y,k,fires,w=2.4){lampTable(b,f,w,fires,k,y)},
  row(b,f,y,k,fires,n=9,m=2){lampRows(b,f,0,0,y,n,m,.17,fires)},
  sadhu(b,f,y,k,fires){b.box(...f(0,0),1.5,1.3,y,.26,0x9c9488,f.a,53,54);sadhu(b,f,0,-.05,y+.26,0,k);fires.push([...f(.55,.45),y+.3,2,.9]);b.drum(...f(.55,.45),y+.26,.05,.05,brass,56,.07,7)},
  plant(b,f,y,k,fires,n=3,s=1.1){for(let i=0;i<n;i++)plant(b,f((i-(n-1)/2)*.72,.05*(i%2)),y,i+k,s*(i%2?.85:1))},
  litter(b,f,y,k,fires,w=4,d=3,n=24){litter(b,f,w,d,y,n,k)},
  wood(b,f,y){woodpile(b,f,0,0,y,2.2,1.1)},
  rope(b,f,y,k,fires,n=5,c=0xd9a23a){ // brass posts and a slack chain
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*1.55;b.drum(...f(u,0),y,.15,.05,0x6d6a62,56,.13,8);b.drum(...f(u,0),y+.05,.025,.85,c,56,.025,6);b.blob(...f(u,0),y+.93,.05,.055,.05,c,56,6,0,1)
      if(i<n-1)for(let j=0;j<5;j++){const h=t=>y+.84-.62*t*(1-t);b.beam(f(u+1.55*j/5,0),f(u+1.55*(j+1)/5,0),h(j/5),h((j+1)/5),.018,c,56)}
    }
  },
  line(b,f,y,k,fires,w=5){ // washing between two bamboo posts
    for(const s of signs)limb(b,f(s*w/2,0),y,f(s*(w/2+.08),0),y+2.15,.035,.026,0xb59a62,30,5)
    b.beam(f(-w/2-.05,0),f(w/2+.05,0),y+2.03,y+2.03,.012,0xe2dccb,50)
    let u=-w/2+.25,i=0
    while(u<w/2-.5){const l=.45+.6*hash(i+k),h=.6+.75*hash(i*3+k),c=[...cloths,0xe8e2d4,0x7f9fb0][(i*3+k)%10]
      for(let j=0;j<2;j++)b.quad([[f(u+l*j/2,.05*j),y+2.02-h+.05*j],[f(u+l*(j+1)/2,.05*(1-j)),y+2.02-h+.05*(1-j)],[f(u+l*(j+1)/2,0),y+2.03],[f(u+l*j/2,0),y+2.03]],c,50);u+=l+.12;i++}
  },
  wash(b,f,y,k){ // buckets, brass water pots, soap and a heap of wet cloth
    for(const [i,[u,v]] of [[-.5,0],[.1,.18]].entries()){b.drum(...f(u,v),y,.13,.27,[0x2f7fb8,0xc6433b,0x3d9166][(i+k)%3],50,.165,10);b.drum(...f(u,v),y+.24,.15,.005,0x9fc0c8,44,.15,8)}
    for(const [u,v,s] of [[.55,-.05,1],[.82,.16,.8]])b.lathe(...f(u,v),[[.08,0],[.17,.1],[.16,.2],[.07,.27],[.1,.33]].map(([r,h])=>[r*s,y+h*s]),brass,56,11,.4)
    b.blob(...f(-.95,.12),y+.08,.24,.1,.17,cloths[k%8],50,7,f.a,1);b.blob(...f(-.85,.2),y+.13,.15,.08,.13,cloths[(k+3)%8],50,6,f.a,1);b.box(...f(-.12,.42),.09,.05,y,.03,0x6fb0c9,f.a,50,50)
  },
  grain(b,f,y,k,fires,n=2){ // rice, maize and red chilli drying on straw mats
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*2.05,g=(x,z)=>f(u+x,z),c=[0xe0b552,0xb8261c,0xd9c790][(i+k)%3]
      b.flat([g(-.95,-.7),g(.95,-.72),g(.93,.7),g(-.96,.68)],y+.02,0xc9ab6b,28,undefined,.6)
      b.blob(...g(0,0),y+.02,.78,.045,.54,c,54,14,f.a,1);for(let j=0;j<5;j++)b.quad([[g(-.6+.02*j,-.3+.15*j),y+.066],[g(.6,-.28+.15*j),y+.066],[g(.6,-.255+.15*j),y+.074],[g(-.6,-.275+.15*j),y+.074]],0x9b7a3c,50)
    }
    // A round winnowing tray and a wooden rake.
    const p=f(n*1.02+.4,.2);b.drum(...p,y+.02,.27,.05,0xc59a58,28,.32,12);b.drum(...p,y+.045,.25,.012,0xe3cf98,54,.24,10);b.beam(f(n*1.02-.1,-.6),f(n*1.02+.9,-.45),y+.03,y+.03,.03,0x8b6a43,30)
  },
  frame(b,f,y){ // bell between two carved stone pillars
    for(const s of signs){b.box(...f(s*.8,0),.5,.5,y,.35,0x958c7e,f.a,53,54);b.box(...f(s*.8,0),.32,.32,y+.35,1.95,0xa59b8b,f.a,53,53,.86);b.box(...f(s*.8,0),.44,.44,y+2.3,.16,0x958c7e,f.a,53,54)}
    b.box(...f(0,0),2.3,.26,y+2.46,.24,0x8d8474,f.a,53,54);b.drum(...f(0,0),y+2.2,.03,.3,iron,56,.03,6);bell(b,f(0,0),y+1.42,.44)
  },
  votive(b,f,y){ // white dome and gilt rings on a stepped brick base
    for(const [i,w] of [2.4,2,1.66].entries())b.box(...f(0,0),w,w,y+.22*i,.22,i===1?0xb0644c:0xa9988a,f.a,i===1?37:53,54)
    b.box(...f(0,0),1.36,1.36,y+.66,1,0xa85a44,f.a,37,54,.84);b.box(...f(0,0),1.4,1.4,y+1.66,.12,0xa59b8b,f.a,53,54)
    b.lathe(...f(0,0),[[.5,1.78],[.6,1.9],[.58,2.2],[.42,2.44],[.2,2.52]].map(([r,h])=>[r,y+h]),0xf1ede2,51,18,1);b.box(...f(0,0),.36,.36,y+2.5,.24,0xe0ab48,f.a,56,56)
    for(let i=0;i<8;i++)b.drum(...f(0,0),y+2.74+i*.09,.23-.012*i,.07,0xe0ab48,56,.21-.013*i,10);b.lathe(...f(0,0),[[.1,3.46],[.17,3.52],[.05,3.62],[0,3.85]].map(([r,h])=>[r,y+h]),0xe0ab48,56,8,.5)
  },
  pots(b,f,y,k){for(let i=0;i<8;i++){const s=.8+.5*hash(i+k);b.lathe(...f(-.42+.28*(i%4),-.18+.34*(i>3)),[[.07,0],[.14,.1],[.13,.19],[.07,.24],[.1,.28]].map(([r,h])=>[r*s,y+h*s]),[0xa9573a,0x8d4530,0xb86a48][i%3],49,9,.5)}},
  bowl(b,f,y,k){b.lathe(...f(0,0),[[.2,y],[.34,y+.2],[.37,y+.24],[.31,y+.22]],brass,56,14,.6);b.drum(...f(0,0),y+.17,.3,.005,0x86aab0,44,.3,12);for(let i=0;i<9;i++)b.drum(f(0,0)[0]+.2*Math.cos(i*2.4)*(i%3+1)/3,f(0,0)[1]+.2*Math.sin(i*2.4)*(i%3+1)/3,y+.18,.04,.012,[0xf08a1c,0xf4c22e,0xc3341f][i%3],50,.02,5)}
}
export function courtLife(place,[x,z,a],items,people=[],{near=30,capacity=12000,y=0}={}){
  const frame=(u,v,r)=>{const t=a+r,C=Math.cos(t),S=Math.sin(t),X=x+Math.cos(a)*u-Math.sin(a)*v,Z=z+Math.sin(a)*u+Math.cos(a)*v
    return Object.assign((i,j)=>[X+C*i-S*j,Z+S*i+C*j],{a:t})}
  const solids=place.solids??(place.solids=[])
  place.court=[] // for the placement check
  for(const [kind,u,v,r=0,w] of items){
    const s=size[kind];if(!s)continue
    const f=frame(u,v,r),W=kind==='lamps'?(w??2.4)+.1:s[0],D=s[1],ring=[f(-W/2,-D/2),f(W/2,-D/2),f(W/2,D/2),f(-W/2,D/2)]
    solids.push(ring);place.court.push([kind,u,v,ring])
  }
  const level=(X,Z)=>place.floor?.(X,Z)??y
  place.visitors=[...place.visitors??[],...people.map(([u,v,turn,type,extra])=>{const [X,Z]=frame(u,v,0)(0,0);return {x:X,z:Z,yaw:a+turn+pi,type,...extra}})]
  // Middle and reach of the things themselves, so that the section loads on time.
  let cx=0,cz=0;for(const i of items){const p=frame(i[1],i[2],0)(0,0);cx+=p[0]/items.length;cz+=p[1]/items.length}
  const reach=Math.max(...items.map(i=>{const p=frame(i[1],i[2],0)(0,0);return Math.hypot(p[0]-cx,p[1]-cz)}))+2
  const main={...place,name:place.name,draw:place.draw};delete main.visitors;delete main.sections;delete main.trees;delete main.solids
  place.sections=[main,{name:place.name,part:'court',at:[cx,cz],radius:reach,near,far:0,decor:true,draw:withStatues(function*(b,detail){
    if(!detail)return
    const fires=[]
    for(const [k,[kind,u,v,r=0,...rest]] of items.entries()){
      const f=frame(u,v,r);draw[kind](b,f,level(...f(0,0)),k,fires,...rest);if(k%2)yield
    }
    wisps(b,'court-'+place.name,fires)
  },capacity)}]
  return place
}
