import * as T from 'three'
import {hero,face} from '../../src/people.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {strokes} from '../../src/swim-view.js'
import {limbs} from '../../src/life-pose.js'
import {sunlight} from '../../src/sunlight.js'
import {encodeStyle,defaults} from '../../src/characters/profile.js'
import {choose} from '../../src/quality.js'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  models = {}
const r = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true})
const v = (...a) => new T.Vector3(...a),
  sun = v(-0.5, 0.62, 0.8).normalize(),
  u = (value) => ({value})
const maps = sunlight(r, true)
maps.refresh(new T.Scene(), new T.Scene(), [0, 0], true, true)
const lit = {
  ...maps.uniforms,
  lightField: u(null),
  vapour: u(null),
  sunDir: u(sun),
  solarDir: u(sun),
  sight: u(1000),
  sunPower: u(1),
  direct: u(new T.Color(1.04, 0.94, 0.81)),
  bounce: u(new T.Color(0.56, 0.56, 0.58)),
  night: u(0),
  skyTop: u(new T.Color(0.68, 0.8, 0.97))
}
for (const k of ['shadowMatrix', 'wideMatrix']) lit[k].value.makeTranslation(20, 20, 20)
window.load = async (name, b) => {
  models[name] = await loader.parseAsync(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer, '')
}
{
  window.photo = async (args) => {
    const {name, what, h} = args
    choose(args.level)
    const detail=models[name+'Detail']={}
    models[name+'HD'].scene.traverse(o=>{if(o.isSkinnedMesh)detail[o.material.name]=o})
    const woman = name === 'heroHood',
      scene = new T.Scene()
    scene.background = new T.Color(0xc7b598)
    scene.add(new T.HemisphereLight(0xfff7ed, 0x879aae, 0.76))
    const pose = hero(scene, models, lit, woman ? 'female' : 'male', name)
    const cut=what.match(/^cut(\d)/)
    const features=what==='kit'?{bag:1,cap:1,glasses:2,tika:1,top:1}:{}
    pose.kit.customise(encodeStyle({...defaults(name),...features,hair:cut?+cut[1]:0,tint:0}))
    pose.kit.wear(what.startsWith('wear')?+what.slice(4):0,true)
    pose.show(true,null,what==='far'?25:1)
    const m = pose.kit.rack.children[0],
      bone = (n) => m.getObjectByName('Bip01_' + n)
    const orig = []
    m.traverse((o) => {
      if (o.isMesh) orig.push(o)
    })
    const meshes = orig.filter(o=>o.isSkinnedMesh)
    const swim = strokes(T, limbs, m, bone, meshes, 1.4)
    for (let i = 0; i < 6; i++) pose([0, 0], 0, Math.PI, 0, 0.08, null, Math.PI)
    if(['blink','smile','anger','talk'].includes(what)){
      face(pose,what)
      for(let i=0;i<5;i++)pose([0,0],0,Math.PI,0,.04,null,Math.PI)
    }
    const test = ['walk', 'ride', 'swim', 'fight', 'hand', 'palm', 'wave'].includes(what)
    if (test)
      for (let i = 1; i <= 10; i++) {
        const ride =
          what === 'ride' ? {kind: 'scooter', heading: Math.PI, lift: 0, lean: 0, steer: 0, roll: 1, v: 5} : null
        const fight =
          what === 'fight'||what==='hand'||what==='palm'
            ? {
                action: 'left',
                t: i * 0.016,
                contact: 0.16,
                side: 1,
                step: 0,
                phase: 0,
                clock: 0.016 * i,
                weight: 1,
                end: 0.43
              }
            : null
        const wave = what === 'wave' ? {name: 'wave', weight: 1, t: 0.048 * i} : null
        pose([0, 0], 0, Math.PI, what === 'walk' ? 1.42 : 0, 0.048, ride, Math.PI, null, false, fight, null, wave,what==='swim'?{water:{swimming:true}}:null)
        if (what === 'swim') swim({wet: 1, water: {swimming: true, action: 'crawl'}}, 0.048)
      }

    scene.updateMatrixWorld(true)
    const head = pose.kit.head.getWorldPosition(v()).add(v(0, 0.088, 0))
    const center = v(0, woman ? 0.86 : 0.91, 0)
    const base=[head.clone().add(v(0,-.054,0)),0,.97,.04],end=what.replace(/^cut\d/,'')
    const [at, angle, dist, up] = cut&&end?[base[0],{side:Math.PI/2,back:2.8,turn:.75}[end],.97,.09]:{
      card:[head.clone().add(v(0,-.04,0)),woman?.24:-.28,.98,.038],
      face: [head, 0, 0.735, 0.013],
      turn: [head, 0.73, 0.79, 0.019],
      back: [head, 2.73, 0.93, 0.097],
      walk: [center, 0.79, 4.05, 0.16],
      ride: [v(0, 0.86, 0), 1.13, 4.8, 0.49],
      swim: [v(0, 1.09, -0.23), 0.93, 5.98, 1.58],
      fight: [center.clone().add(v(0, 0, 0.22)), 0.8, 4.45, 0.18],
      wave: [center, 0.15, 4.2, 0.18],
      chest:[head.clone().add(v(0,-.27,0)),.25,1.05,.05],
      waist:[center.clone().add(v(0,.06,0)),.35,1.7,.05],
      side:[center,Math.PI/2,4,.1],
      rear:[center,Math.PI,4,.1],
      palm:[bone('L_Finger2').getWorldPosition(v()),-1.4,.56,-.22],
      hand:[bone('L_Finger2').getWorldPosition(v()),1.42,.59,-.19],
      body: [center, 0, woman ? 3.84 : 4, 0.15]
    }[what] ?? (what.startsWith('wear')||what==='kit'||what==='far'?[center,.31,4,.15]:base)
    const camera = new T.PerspectiveCamera(28, 0.8, 0.025, 12)
    camera.position.copy(at).add(v(Math.sin(angle) * dist, up, Math.cos(angle) * dist))
    camera.lookAt(at)
    r.setSize(Math.round(h * 0.8), h)
    r.render(scene, camera)
    const tris=r.info.render.triangles
    for (const o of meshes) {

      if (o.isSkinnedMesh && !o.skeleton.boneMatrices.every(Number.isFinite)) throw Error('bad pose ' + what)
    }
    const jpeg = r.domElement.toDataURL('image/jpeg', 0.97).split(',')[1]
    return {jpeg, tris}
  }
}
