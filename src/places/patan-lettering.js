// A single-line cast inscription follows the camber of the gateway.
const letters={D:'06003041453606',F:'400006 0333',G:'41301001051636454323',H:'0006 4046 0343',J:'404536160504',P:'06003041423303',U:'000516364540',V:'002640',W:'0016233640',Y:'002340 2326',B:'06003041423303 3344453606',M:'0600234046',A:'0602204246 0343',C:'4130100105163645',E:'40000646 0333',I:'0040 2026 0646',K:'0006 400346',L:'000646',N:'06004640',O:'103041453616050110',R:'06003041423303 2346',S:'413010010213334445361605',T:'0040 2026',Z:'00400646'}
export function inscription(b,f,str,x,z,y,k,col,arch=false){
  for(let i=0;i<str.length;i++)for(const path of (letters[str[i]]??'').split(' ')){
    const pt=j=>{
      const X=x+k*(i*6-str.length*3+1+Number(path[j]))
      return [X,y-k*Number(path[j+1])-(arch?.106*X*X:0)]
    }
    for(let j=2;j<path.length;j+=2){
      const [u,h]=pt(j-2),[v,H]=pt(j),t=.54*k/Math.hypot(v-u,H-h),a=t*(H-h),c=t*(u-v)
      b.quad([[f(u+a,z),h+c],[f(v+a,z),H+c],[f(v-a,z),H-c],[f(u-a,z),h-c]],col,50)
    }
  }
}
