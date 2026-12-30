// Cast figures of standing people: smooth tubes for limbs and cloth, one frame, one scale.
const {PI,cos,sin,hypot,max,min}=Math
// `path` is a list of [x,y,z,rx,rz?]: a tube with round section, closed and rounded at both ends.
export function tube(b,put,path,c,n=10,id=56){
  const N=path.length,rings=[]
  const dir=i=>{const p=path[max(0,i-1)],q=path[min(N-1,i+1)],d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=hypot(...d)||1;return d.map(k=>k/l)}
  for(let i=0;i<N;i++){
    const d=dir(i),ref=Math.abs(d[1])>.8?[1,0,0]:[0,1,0]
    const s=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]],l=hypot(...s);for(let k=0;k<3;k++)s[k]/=l
    const t=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]],[x,y,z,r,q=r]=path[i]
    // s runs along z for upright tubes and t along x, so `r` is the width and `q` the depth.
    rings.push(Array.from({length:n+1},(_,j)=>{const e=j*2*PI/n,m=[0,1,2].map(k=>t[k]*cos(e)*r+s[k]*sin(e)*q),o=[0,1,2].map(k=>t[k]*cos(e)/r+s[k]*sin(e)/q),h=hypot(...o);return [[x+m[0],y+m[1],z+m[2]],o.map(k=>k/h)]}))
  }
  const v=([p,m],i,j)=>put(p,m,c,id,j/n,i*.3)
  for(let i=1;i<N;i++)for(let j=0;j<n;j++){v(rings[i-1][j],i-1,j);v(rings[i-1][j+1],i-1,j+1);v(rings[i][j+1],i,j+1);v(rings[i][j+1],i,j+1);v(rings[i][j],i,j);v(rings[i-1][j],i-1,j)}
  for(const [i,s] of [[0,-1],[N-1,1]]){const d=dir(i).map(k=>k*s),[x,y,z,r]=path[i],tip=[[x+d[0]*r*.45,y+d[1]*r*.45,z+d[2]*r*.45],d];for(let j=0;j<n;j++){v(rings[i][j],i,j);v(rings[i][j+1],i,j+1);v(tip,i+1,j)}}
}
// Puts model space (x right of the figure's left hand, y up, z ahead) at `p`, height `y`, looking along `yaw` (0 = +z).
export const cast=(b,p,y,yaw,s)=>([x,h,z],m,c,id,u,v)=>{
  const C=cos(yaw),S=sin(yaw)
  b.vert([p[0]+s*(x*C+z*S),p[1]+s*(z*C-x*S)],y+s*h,c,id,u,v,m&&[m[0]*C+m[2]*S,m[1],m[2]*C-m[0]*S])
}
// A soldier of the 1870s: flat cap, belted tunic, puttees, a khukuri held up in the right hand.
export function soldier(b,p,y,yaw,s,near,c=0x7a6238){
  const put=cast(b,p,y,yaw,s),n=near?12:6,T=(path,k=c)=>tube(b,put,path,k,n),dark=0x5f4c2c,light=0x8d7344
  for(const [x,z] of [[-.13,-.06],[.14,.1]]){
    T([[x*.7,.92,0,.115],[x*.9,.7,z*.4+.02,.105],[x,.5,z*.8+.02,.078],[x,.4,z,.082],[x,.22,z-.02,.072],[x,.1,z-.01,.056],[x,.04,z,.06]])
    T([[x,.05,z-.07,.05],[x,.055,z+.04,.055],[x*1.1,.035,z+.17,.035]],dark)
    if(near)for(let i=0;i<4;i++)T([[x,.15+i*.06,z-.015,.076],[x,.165+i*.06,z-.015,.077]],light)
  }
  // Tunic with its skirt, belt, collar, shoulder strap and buttons.
  T([[0,.68,.01,.215,.155],[0,.8,.01,.2,.15],[0,.95,0,.165,.125],[0,1.02,0,.158,.118],[0,1.16,.01,.185,.132],[0,1.3,.005,.205,.128],[0,1.4,0,.17,.1],[0,1.46,0,.075,.07]])
  T([[0,.965,0,.176,.136],[0,1.015,0,.174,.133]],dark);T([[0,1.43,.005,.072,.07],[0,1.49,.008,.066,.066]],dark)
  if(near){T([[-.17,1.38,.06,.022],[-.05,1.2,.142,.022],[.1,1.02,.13,.022]],dark);for(let i=0;i<5;i++)T([[0,1.08+i*.07,.128,.012],[0,1.08+i*.07,.146,.01]],0xb08d48)}
  // Head: jaw, brow, nose, moustache, ears and cap.
  T([[0,1.5,.02,.055,.06],[0,1.535,.03,.07,.082],[0,1.6,.022,.084,.1],[0,1.66,.012,.086,.102],[0,1.71,0,.07,.085]])
  if(near){T([[0,1.645,.115,.012],[0,1.6,.136,.018],[0,1.592,.12,.014]]);T([[-.05,1.562,.098,.009],[0,1.575,.125,.014],[.05,1.562,.098,.009]],dark);for(const s of [-1,1]){T([[s*.088,1.585,.005,.014],[s*.09,1.63,0,.016]]);T([[s*.034,1.632,.1,.013,.006],[s*.034,1.64,.108,.012,.006]],dark)}}
  T([[0,1.665,.005,.094,.108],[0,1.7,.003,.096,.11],[0,1.755,-.005,.09,.1]],dark);if(near)T([[-.05,1.672,.11,.012],[0,1.668,.145,.014],[.05,1.672,.11,.012]],dark)
  // Left hand on the sheath at the hip, right arm raised with the blade.
  T([[.19,1.36,0,.062],[.27,1.2,-.03,.055],[.31,1.09,-.03,.046],[.265,1,.06,.04],[.22,.95,.12,.034],[.2,.93,.15,.036]])
  T([[-.19,1.36,0,.062],[-.31,1.29,.05,.056],[-.4,1.24,.11,.047],[-.42,1.36,.19,.04],[-.43,1.47,.24,.033],[-.432,1.53,.26,.038]])
  T([[-.432,1.49,.225,.018],[-.434,1.6,.29,.018]],dark)
  const blade=[[.0,0],[.13,.05],[.28,.035],[.46,-.05]],w=[.02,.026,.04,.006]
  for(const s of [-1,1])for(let i=1;i<4;i++){const q=(k,e)=>[-.434+s*.006,1.6+blade[k][0]*.93,.29+blade[k][0]*.38+blade[k][1]+e*w[k]],a=q(i-1,-1),d=q(i-1,1),e=q(i,1),f=q(i,-1);for(const g of [a,d,e,e,f,a])put(g,[s,0,0],0xb7b9b4,56,g[2],g[1])}
  T([[.22,.96,-.05,.022],[.25,.86,-.02,.03],[.265,.72,.05,.024],[.262,.62,.12,.01]],dark)
}
