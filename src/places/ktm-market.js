import {craft,pi,signs,wood,iron,brass,copper,red} from './ktm-craft.js'

const cloth=[0x9f2635,0xe7a334,0x28616c,0x3e5581,0xeee0c5,0xbd4c2c,0x71546a]
export function* vendor(b,f,statue,kind,tint){
  const {box,panel,ball,pot,line,swag}=craft(b,f)
  // The pole goes through the table. Triangular gores drape between ribs.
  const shade=cloth[tint],pole=-.26
  box(0,pole,.38,.38,0,.19,iron,53,.76)
  box(0,pole,.052,.052,0,2.63,iron,56)
  const edge=(i,h=0)=>{
    const r=1.28-(i%2)*.042,t=i*pi/12
    return [f(r*Math.cos(t),pole+r*Math.sin(t)),2.12-(i%2)*.064-h]
  }
  for(let i=0;i<24;i++){
    const colour=(i>>1)%3?shade:cloth[(tint+4)%7]
    b.vert(...edge(i),colour,50,0,1)
    b.vert(...edge(i+1),colour,50,1,1)
    b.vert(f(0,pole),2.596,colour,50,.5,0)
    b.quad([edge(i,.115),edge(i+1,.115),edge(i+1),edge(i)],colour,50)
    b.quad([edge(i,.132),edge(i+1,.132),edge(i+1,.115),edge(i,.115)],0xf2dfc1,50)
    if(!(i%2))b.beam(f(0,pole),edge(i)[0],2.591,2.119,.023,iron,56)
  }
  pot(0,pole,2.58,.065,.074,iron)
  const tray=kind==='fruit'||kind==='corn',y=tray?.34:.74
  for(const s of signs){
    for(const t of signs)box(s*.83,t*.31,.072,.072,0,y,wood)
    box(s*.83,0,.067,.79,.125,.074,wood)
  }
  box(0,0,1.98,.9,y-.089,.089,0xb88b5a)
  panel(0,.459,1.94,y*.24,y*.76,shade)
  panel(0,.463,1.93,y*.28,.049,0xf4bf83,28,6)
  yield
  if(tray){
    for(let i=0;i<6;i++){
      const x=(i%3-1)*.61,z=i<3?.19:-.215,r=i<3?.227:.197,t=y+.177+.03*(i%3)
      const c=kind==='corn'?[0xd8a64a,0xedc675,0xe6d9b6][i%3]:[0x67872b,0xbf4829,0xd7992e,0x3e7133,0x98434d,0xcacc62][i]
      b.lathe(...f(x,z),[[r*.68,y],[r,t-.03],[r+.015,t],[r,t+.014],[r*.83,t-.02],[0,t-.015]],0xbe935d,28,12,.32)
      ball(x,z,t-.004,r*.94,.129,r*.93,c)
      const count=i<3?8:6
      for(let j=0;j<count;j++){
        const u=j*2.4,d=Math.sqrt(j/count)*r*.86
        ball(x+d*Math.sin(u),z+d*Math.cos(u),t+.13-.006*j,.059,.062,.058,c,50,5)
      }
      yield
    }
    if(kind==='corn')for(let i=0;i<76;i++){
      const r=.83+.058*(i%17)
      const x=Math.sin(i*4)*r,z=Math.cos(i*4)*r
      b.quad([[f(x,z),.013],[f(x+.017,z),.013],[f(x+.018,z+.019),.013],[f(x,z+.017),.013]],brass,28)
    }
  }else{
    for(const s of signs)box(s*.88,-.301,.048,.05,y,1.27,wood)
    box(0,-.302,1.85,.065,1.951,.06,wood)
    if(kind==='flower'){
      for(let k=-3;k<=3;k++){
        const x=k*.252
        swag(x,-.215,.19,1.99,.59+.37*Math.cos(k*1.7),17)
        line(x,-.33,2,x,-.19,2,.027,iron)
        if(k%2)yield
      }
      for(let j=0;j<7;j++){
        const x=.26*(j-3)
        pot(x,.177,y,.106,.112,copper)
        if(j%2)yield
        for(let i=0;i<5;i++)ball(x+.074*Math.sin(i*2),.177+.071*Math.cos(i*2),y+.133+i*.009,.059,.06,.063,i%2?0xf28816:0xffba26)
      }
    }else if(kind==='brass'){
      for(let i=-1;i<=1;i++){
        const x=.533*i
        box(x,-.29,.019,.021,1.529,.46,iron)
        statue(b,'mask',f(x,-.256),1.31,f.a,.247,[red,0x366677,brass][i+1],56,2)
        yield
      }
      for(let j=0;j<14;j++){
        if(j%5===0)yield
        const x=(j%7-3)*.27,z=j<7?.289:.006,h=j<7?.151:.341+.065*Math.sin(j)
        b.lathe(...f(x,z),[[.071,y],[.114,y+h*.38],[.113,y+h*.6],[.065,y+h*.83],[.082,y+h],[.063,y+h],[.045,y+h*.8],[0,y+h*.68]],j%4?brass:copper,56,9)
      }
    }else for(let i=-3;i<=3;i++){
      const x=i*.238
      box(x,-.263,.215,.115,1.23,.77,cloth[i+3],50)
      panel(x,-.2,.22,1.29,.088,brass,28)
      for(let j=0;j<5;j++)box(x,.12,.232,.51+.021*Math.sin(i+j),y+.068*j,.064,cloth[(i+3+j*3)%7],50)
    }
  }
}

export function furniture(b,f){
  const {box,pot,panel,line}=craft(b,f)
  function bench(x,z){
    for(const s of signs){
      for(const t of signs)box(x+s*.8,z+t*.16,.075,.081,0,.449,iron,56)
      box(x+s*.8,z-.17,.071,.081,.38,.55,iron,56)
      box(x+s*.8,z,.072,.48,.339,.062,iron,56)
    }
    for(let i=-1;i<=1;i++){
      box(x,z+i*.155,2.14,.146,.398,.081,wood)
      box(x,z-.105,2.14,.063,.713+.128*i,.101,wood)
    }
  }
  function bin(x,z){
    pot(x,z,0,.227,.72,0x346264,50,16)
    pot(x,z,.709,.256,.059,iron,56,16)
    pot(x,z,.768,.213,.009,0x28272a,50,16)
    panel(x,z+.271,.162,.36,.176,0xe4dac7)
  }
  function chain(x,z,n){
    for(let i=0;i<n;i++){
      const u=x+i*1.73
      box(u,z,.297,.311,0,.121,iron,53)
      box(u,z,.109,.109,.121,.734,iron,56)
      box(u,z,.115,.115,.648,.084,brass,56)
      pot(u,z,.846,.076,.093,brass,56,7)
      if(i)for(let j=0;j<6;j++){
        const h=k=>.765-.27*(1-(k/3-1)**2)
        line(u-j*1.73/6,z,h(j),u-(j+1)*1.73/6,z,h(j+1),.032,iron)
      }
    }
  }
  function drain(x,z,n){
    for(let i=0;i<n;i++){
      const t=x+i*.77
      box(t,z,.754,.366,.002,.055,0xaea092,54)
      box(t,z,.68,.29,.058,.008,0x3f3734,53)
      for(let j=-5;j<=5;j++){
        const u=t+j*.059
        b.quad([[f(u-.016,z-.16),.071],[f(u+.016,z-.16),.071],[f(u+.016,z+.16),.071],[f(u-.016,z+.16),.071]],iron,56)
      }
    }
  }
  return {bench,bin,chain,drain}
}
