// Register once when the optional cabin bundle opens. Each finish is
// a body colour, saddle and contrast colour for the bike shader.
import {FINISHES} from './bikes-pro.js'
FINISHES.chari=[
  [0xc21920,0x141315,0x27272c],[0xe3b208,0x141315,0x20232b],[0x263994,0x161517,0x17191e],
  [0xd6dbde,0x17191b,0x26252a],[0x25262a,0x141315,0xaa141c],[0x772138,0x181719,0x201e21]
]

FINISHES.maiti=[
  [0x81bdb4,0x42281d,0x71665a],[0xf2e9d4,0x542d1d,0x292721],[0x264166,0x37221c,0x1b1917],
  [0x872531,0x191615,0x211f1f],[0x302b30,0x2e221b,0x3b3938],[0xb2b4bb,0x2d1d18,0x2d2d2c]
]
FINISHES.naag=[
  [0xe8e6df,0x15151b,0xf44b10],[0xf05b18,0x17151b,0x221c18],[0x18191f,0x161518,0xe54a12],
  [0x323b4a,0x221e1f,0xf55513],[0xf47c07,0x181716,0xce3b08],[0x226784,0x161719,0xffb719]
]
FINISHES.yak=[
  [0x1654aa,0x17161a,0xadadb0],[0x981e18,0x211e21,0x9e9795],[0x212029,0x16171a,0x8b9197],
  [0x737571,0x131214,0x3f4142],[0xbbbbbb,0x1c1818,0x515256],[0x304538,0x181619,0x928d83]
]

// A shopping bag or a spare open-face helmet. Keep these out of the
// machine's collision envelope and out of the rider's leg space.
export function scooterLoads(T,scene,receive,lit){
  function batch(build){
    const pos=[],color=[],index=[]
    function rings(rows,hex,n=10,power=1,start=0,end=Math.PI*2){
      const c=new T.Color(hex),base=pos.length/3
      const curve=t=>Math.sign(t)*Math.abs(t)**power
      for(const [j,[y,z,w,d]] of rows.entries()){
        for(let i=0;i<=n;i++){
          const a=start+(end-start)*i/n
          pos.push(w*curve(Math.sin(a)),y,z+d*curve(Math.cos(a)))
          color.push(c.r,c.g,c.b)
          if(i&&j){
            const k=base+j*(n+1)+i
            index.push(k-n-2,k-n-1,k,k,k-1,k-n-2)
          }
        }
      }
    }
    build(rings)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setIndex(index);g.computeVertexNormals()
    const m=new T.InstancedMesh(g,receive(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),lit),12)
    m.count=0;m.visible=false;m.frustumCulled=false;scene.add(m)
    return m
  }
  const helmet=batch(r=>{
    r([[.447,.137,.093,.103],[.482,.135,.104,.123],[.55,.138,.102,.13],[.601,.14,.084,.099],[.628,.14,.05,.066],[.638,.14,0,0]],0x991b2c,12)
    r([[.471,.136,.107,.131],[.539,.137,.108,.135],[.563,.139,.104,.128]],0x19222b,8,1,1.45,4.83)
    r([[.438,.137,.09,.101],[.451,.137,.098,.112]],0x17171d)
    r([[.54,.214,.091,.008],[.716,.278,.006,.01]],0x1b1816,6)
  })
  const bag=batch(r=>{
    r([[.277,.072,.064,.103],[.31,.072,.078,.12],[.465,.068,.073,.11],[.494,.08,.061,.085],[.507,.08,0,0]],0xc28e55,12,.45)
    r([[.348,.071,.078,.119],[.387,.07,.078,.119]],0x0b5658,12,.45)
    for(const z of [.03,.132])r([[.492,z,.054,.006],[.559,z,.04,.007],[.581,z,.002,.008]],0x4f3925,6)
  })
  return {
    reset(){helmet.count=bag.count=0},
    put(c,matrix){
      if(c.distance>18**2||c.taking||(c.kind!=='chari'&&c.kind!=='maiti'))return
      const choice=c.id%7
      if(choice>1)return
      const load=choice?bag:helmet
      if(load.count<12)load.setMatrixAt(load.count++,matrix)
    },
    finish(){
      for(const m of [helmet,bag]){
        m.visible=m.count>0
        if(m.visible)m.instanceMatrix.needsUpdate=true
      }
    }
  }
}
