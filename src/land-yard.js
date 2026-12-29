// land-layout leaves 2.55 m in front of the house and 1.43 m on
// each side. Furnish the corners only, clear of the full 3.42 m gate.
export function yard(b,at,w,d,a,s){
  if(w<3.82)return
  const end=w-.86,z=d-.93
  const corner=(x,y)=>at(end+x,z+y)
  // Washing water and silt along the wall.
  const spread=Array.from({length:10},(_,i)=>{
    const t=i*.6283,r=.79+.08*Math.sin(s+i*19)
    return [...corner(Math.cos(t)*r-.21,Math.sin(t)*r*.73),.018,i*.18,Math.sin(t)]
  })
  b.cut(spread,0x9f9379,46)
  if(s%3===0){
    // Ribbed poly water tank, screw cap and brass tap.
    const p=corner(.09,.09)
    b.lathe(...p,[[.49,.01],[.54,.09],[.54,1.03],[.45,1.14],[.21,1.19],[.21,1.26],[0,1.26]],0x353f42,42,13)
    for(const h of [.18,.32,.79,.92])b.lathe(...p,[[.53,h],[.564,h+.02],[.53,h+.056]],0x465052,42,13)
    b.beam(corner(-.42,.09),corner(-.68,.09),.27,.27,.052,0xcd9854)
    b.box(...corner(-.67,.09),.054,.054,.18,.09,0xb7844e,a)
  }else if(s%3===1){
    b.lathe(...corner(0,0),[[.73,.014],[.53,.22],[.21,.39],[0,.41]],0xf1dabb,46,9)
  }else for(let j=0;j<5;j++)for(let i=0;i<5-j%2;i++){
    if(j===4&&i>1)continue
    b.box(...corner((i-2+.5*(j%2))*.244,-.2),.234,.122,.022+.084*j,.08,
      (i+j)%3?0xb36c51:0xca8669,a,42,42)
  }
  // Narrow kitchen garden tucked against the opposite wall.
  const p=(x,y)=>at(-end+x,z+y)
  b.box(...p(0,0),1.3,.97,.012,.072,0xb7997c,a,46,46)
  for(let i=-1;i<=1;i++)for(const j of [-1,1]){
    const q=p(i*.395,j*.22)
    for(let k=0;k<5;k++){
      const t=k*2.51+i+j+s
      const x=Math.cos(t)*.15,y=Math.sin(t)*.15
      const leaf=(r,u)=>[q[0]+x*r+y*u,q[1]+y*r-x*u]
      b.quad([[q,.073],[leaf(.69,.46),.18],[leaf(1.26,0),.215+.052*Math.sin(t)],[leaf(.69,-.46),.18]],k%2?0x708a51:0x92a968)
    }
    if(s%2)b.blob(...q,.166,.075,.065,.075,0xe3dfb5,40,6)
  }
}
