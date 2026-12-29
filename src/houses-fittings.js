// These details share the tile batch, including its depth-only sun pass.
// The cable follows the face, not the pavement or a neighbouring footprint.
export function services(b,at,box,wall,L,h,g,cap,r,shop,old){
  const right=r&1,x=right?L-.17:.17
  if(r%3!==0){
    const grey=old?0x66605a:0x828787,side=right?-1:1
    b.drum(...at(x,.19),0,.056,h+cap,grey,40,.056,5)
    for(let y=1;y<h;y+=3.12)wall(x-.082,x+.082,y,y+.044,.249,0x4b4844)
    if(!shop&&L>3.6&&r%5<3){
      const u=x+side*.31
      box(u,.073,.33,.186,1.39,.45,0x989994,49)
      wall(u-.135,u+.135,1.43,1.804,.177,0xbebeb0,88)
      wall(u-.018,u+.018,1.84,g-.16,.094,0x43403b)
    }
  }
  if(L>3.3&&r%4!==0){
    const d=shop?.17:.211,y=shop?g+.10:g-.1
    const mid=L*(.26+(r%7)*.065)
    for(let i=0;i<(r%3===2?2:1);i++){
      const low=y-.12-.043*(r%5)-i*.097
      let a=at(.12,d),top=y
      for(let j=1;j<=6;j++){
        const t=j/6,u=t<.5?.12+2*t*(mid-.12):mid+(L-.12-mid)*(2*t-1)
        const p=at(u,d+.025*Math.sin(t*6.28)),z=low+(y-low)*(2*t-1)**2
        b.quad([[a,top-.017],[p,z-.017],[p,z],[a,top]],0x302e2b)
        a=p;top=z
      }
    }
  }
}

// Shallow offset dish aimed up over the parapet. A rolled rim is
// represented by the change of normal from the centre out to the lip.
export function dish(b,at,x,y){
  const pole=at(x,-.19),centre=at(x,-.14)
  b.drum(...pole,y-.3,.032,.91,0x6a6b65,40,.032,4)
  const v=(i,r)=>{
    const a=i*Math.PI*.25,u=Math.cos(a)*r,t=Math.sin(a)*r
    b.vert(r?at(x+u,-.063-.55*t):centre,y+.57+.835*t,0xd8d6c8,49,.5+u,.5+t)
  }
  for(let i=0;i<8;i++){v(0,0);v(i,.385);v(i+1,.385)}
  b.beam(at(x,.11),at(x,.24),y+.26,y+.62,.024,0x555954)
  b.drum(...at(x,.24),y+.6,.052,.1,0x767878,40,.052,4)
}

export function planter(b,at,x,d,y,r){
  const p=at(x,d)
  b.drum(...p,y,.126,.254,0xa97055,49,.184,6)
  for(let j=0;j<9;j++){
    const angle=j*2.4+r%7,u=Math.cos(angle),v=Math.sin(angle)
    const c=[0x647345,0x475c37,0x86915b][j%3],z=y+.47+(j*7%5)*.07
    b.vert(at(x-v*.085,d+u*.085),y+.23,c,61,0,1)
    b.vert(at(x+u*.27,d+v*.27),z,c,61,.5,0)
    b.vert(at(x+v*.085,d-u*.085),y+.23,c,61,1,1)
  }
}

// RGB stays with the road signs. Store hand-painted civic lettering as
// partial transparency so unpremultiplication preserves the board colours.
export function lettering(atlas){
  document.fonts.load('64px Yatra','कलंकी').then(()=>{
    const g=atlas.image.getContext('2d')
    g.save()
    g.globalCompositeOperation='destination-out'
    g.globalAlpha=.75
    g.font='98px Yatra';g.textAlign='center'
    ;['भ्रष्टाचार बन्द गरौँ','शिक्षा सबैको अधिकार','हाम्रो सम्पदा जोगाऔँ','समान काम समान ज्याला',
      'घामछाया रङ्ग','धुनढुकी चिया','टिलिक साबुन','झमझम सिमेन्ट'].forEach((s,i)=>g.fillText(s,512,121+160*i,970))
    // Tea garden mark and lettering in the final strip of the same mask.
    g.font='120px Yatra';g.fillText('जूनघाम चिया',603,1405,725)
    g.lineWidth=5
    g.strokeRect(16,1287,992,145)
    g.beginPath();g.arc(150,1365,54,0,Math.PI*2);g.stroke()
    g.beginPath();g.moveTo(150,1403);g.quadraticCurveTo(138,1352,181,1337)
    g.quadraticCurveTo(180,1379,150,1387);g.quadraticCurveTo(112,1377,119,1347)
    g.quadraticCurveTo(147,1350,150,1403);g.fill()
    g.restore()
    atlas.needsUpdate=true
  })
}

export function flank(batch,p,q,L,info,r){
  const {s,h,ground,cap,old}=info,dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L
  const at=(u,d)=>[p[0]+dx*u+s*dz*d,p[1]+dz*u-s*dx*d]
  const box=(u,d,w,l,a,b,c,id)=>batch.box(...at(u,d),w,l,a,b,c,Math.atan2(dz,dx),id)
  const wall=(u,v,a,b,d,c,id)=>batch.wall(at(u,d),at(v,d),a,b,c,id)
  services(batch,at,box,wall,L,h,ground,cap,r,false,old)
  if(!old&&h>6){
    const x=r&4?1.18:L-1.18
    if(r%5===1){
      box(x,.19,.89,.38,4.08,.62,0xd4cfc1,49)
      wall(x-.41,x+.41,4.11,4.68,.39,0xcccac2,117)
      for(const u of [x-.31,x+.31])box(u,.22,.052,.45,4,.08,0x554e44)
    }
    if(r%7===3)planter(batch,at,x,0,h+cap+.022,r)
  }
}
