// The garden at the foot of the pilgrims' stair: the mapped round basin, flower beds,
// benches and lamps.
import {site,frame,ring,edges,length} from './site.js'
import {rings} from './rings.js'
import {leveled,over} from './level.js'
const tau=Math.PI*2,at=[1574.2,-3083.5],H=137.1,FLAT=136.9,white=0xf4efe2,stone=0xcac6bb
// Beds between three openings.
const beds=[[.42,1.22],[2.02,2.9],[3.7,4.45],[4.85,5.75]]
function arc(b,r,R,t,T,y,h,c,id,top,n){
  const P=(q,k)=>[at[0]+q*Math.cos(t+(T-t)*k/n),at[1]+q*Math.sin(t+(T-t)*k/n)]
  for(let k=0;k<n;k++){b.wall(P(R,k),P(R,k+1),y,y+h,c,id,1,h/2);b.wall(P(r,k),P(r,k+1),y,y+h,c,id,1,h/2);b.flat([P(r,k),P(R,k),P(R,k+1),P(r,k+1)],y+h,c,top,[0,1,2,0,2,3],2)}
  for(const k of [0,n])b.wall(P(r,k),P(R,k),y,y+h,c,id,1,h/2)
}
export const fountain=site('Bindhyabasini Fountain','विन्ध्यवासिनी फोहरा',at,14,[1585.4,-3075.6,'Garden'],(b0,near)=>{
  const b=leveled(b0,H,FLAT),n=near?40:14
  b.drum(...at,-1.9,12.9,1.92,stone,53,12.9,n);b.drum(...at,.02,12.86,.02,0xd3cfc4,54,12.86,n)
  // Two steps up from the forecourt, a seat wall round the rest.
  arc(b,12.8,13.35,-.42,.46,-1.2,1,stone,53,54,near?8:4);arc(b,13.3,13.95,-.42,.46,-1.3,.86,stone,53,54,near?8:4);arc(b,12.55,12.92,.55,5.8,.02,.46,stone,53,54,near?30:10)
  // Basin: tiled blue inside, marble rim to sit on.
  b.lathe(...at,[[7.75,0],[7.75,.5],[7.9,.52],[7.9,.62],[7.25,.62],[7.25,.12]],white,52,n,2);b.drum(...at,.04,7.25,.06,0x4f93a8,60,7.25,n);b.drum(...at,.34,7.24,.05,white,44,7.24,n)
  b.lathe(...at,[[1.5,.1],[1.45,.5],[.62,.75],[.5,1.35],[2.3,1.75],[2.42,1.95],[2.2,1.93],[.36,1.8],[.3,2.5],[1.25,2.78],[1.32,2.92],[1.15,2.9],[.2,2.82],[.16,3.3],[.34,3.42],[.12,3.7],[0,3.95]],white,52,near?28:10,1.6)
  for(const [t,T] of beds){arc(b,9.7,12.3,t,T,0,.3,stone,53,45,near?9:3);if(near)arc(b,10.05,11.95,t+.035,T-.035,.28,.05,0x8b7458,46,46,9)}
  if(!near)return
  for(const [r,y] of [[2.34,1.92],[1.25,2.88]])b.drum(...at,y-.02,r-.1,.02,white,44,r-.1,20)
  // Jets lean inwards from the rim; thin sheets fall from the bowls.
  for(const p of ring(at,6.5,16)){
    const f=t=>[[p[0]+(at[0]-p[0])*.62*t,p[1]+(at[1]-p[1])*.62*t],.4+6.4*t*(1-t)]
    for(let i=0;i<8;i++){const [q,h]=f(i/8),[r,k]=f((i+1)/8);b.beam(q,r,h,k,.035+.02*i/8,0xd5e9ee,50)}
  }
  for(const [r,y,l] of [[2.42,1.93,1.52],[1.32,2.9,.95]])for(let i=0;i<20;i++){const A=i*tau/20,c=Math.cos(A),s=Math.sin(A),k=.09;b.quad([[[at[0]+(r+.2)*c-s*k,at[1]+(r+.2)*s+c*k],y-l],[[at[0]+(r+.2)*c+s*k,at[1]+(r+.2)*s-c*k],y-l],[[at[0]+r*c+s*k*.6,at[1]+r*s-c*k*.6],y],[[at[0]+r*c-s*k*.6,at[1]+r*s+c*k*.6],y]],0xd5e9ee,50)}
  for(const A of [.2,1.42,2.95,4.65,6.0]){
    const F=frame([at[0]+9.15*Math.cos(A),at[1]+9.15*Math.sin(A)],A+Math.PI/2)
    for(const s of [-1,1])b.box(...F(s*.62,0),.12,.4,.02,.42,0xb9b5aa,A+Math.PI/2,53);b.box(...F(0,0),1.7,.46,.44,.07,0xa67a58,A+Math.PI/2,30);b.box(...F(0,-.22),1.7,.06,.62,.32,0xa67a58,A+Math.PI/2,30)
  }
  for(const A of [.52,1.62,3.3,4.65]){const p=[at[0]+12.35*Math.cos(A),at[1]+12.35*Math.sin(A)];b.lathe(...p,[[.14,0],[.11,.3],[.05,.4],[.045,2.7],[.09,2.76]],0x2f3a38,56,7,.6);b.blob(...p,2.95,.17,.19,.17,0xfff0d0,89,9)}
},{
  solids:[rings[426743797],...Array.from({length:8},(_,k)=>{const t=.55+k*5.25/8,T=t+5.25/8;return [[12.55,t],[12.95,t],[12.95,T],[12.55,T]].map(([r,A])=>[at[0]+r*Math.cos(A),at[1]+r*Math.sin(A)])}),...beds.map(([t,T])=>[...Array.from({length:6},(_,i)=>[9.7,t+(T-t)*i/5]),...Array.from({length:6},(_,i)=>[12.3,T-(T-t)*i/5])].map(([r,A])=>[at[0]+r*Math.cos(A),at[1]+r*Math.sin(A)]))],
  floor:(x,z)=>{const r=Math.hypot(x-at[0],z-at[1]),A=Math.atan2(z-at[1],x-at[0]);return r<12.86?Math.max(0,over(x,z,H+.04,FLAT)):r<13.95&&A>-.42&&A<.46?Math.max(0,over(x,z,H-(r<13.35?.2:.44),FLAT)):null},
  noStreetProps:(x,z,r)=>Math.hypot(x-at[0],z-at[1])<13+r,
  trees:beds.flatMap(([t,T],k)=>Array.from({length:7},(_,i)=>{const A=t+(T-t)*(i+.5)/7,r=i%2?10.5:11.4,x=at[0]+r*Math.cos(A),z=at[1]+r*Math.sin(A);return [x,z,i===3?['bottlebrush','jacaranda','bottlebrush','ashoka'][k]:['marigold','rose','shrub','marigold'][(i+k)%4],i===3?.8:1,over(x,z,H+.33,FLAT)]})),
  visitors:[[1583.1,-3081.4,-1.9,'photo'],[1584.5,-3086.7,2.4,'talk'],[1585.2,-3087.6,-.9,'talk'],[1568.4,-3076.2,.6,'phone']].map(([x,z,yaw,type])=>({x,z,yaw,type}))
})
