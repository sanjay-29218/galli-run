// Never pass the whole Three.js namespace to a late-loaded vehicle module.
import * as T from 'three'

export const three={
  AdditiveBlending:T.AdditiveBlending,BackSide:T.BackSide,Box3:T.Box3,
  BoxGeometry:T.BoxGeometry,BufferAttribute:T.BufferAttribute,BufferGeometry:T.BufferGeometry,
  CanvasTexture:T.CanvasTexture,Color:T.Color,CylinderGeometry:T.CylinderGeometry,
  DoubleSide:T.DoubleSide,Euler:T.Euler,Float32BufferAttribute:T.Float32BufferAttribute,
  FrontSide:T.FrontSide,Frustum:T.Frustum,Group:T.Group,
  InstancedBufferAttribute:T.InstancedBufferAttribute,InstancedMesh:T.InstancedMesh,LinearFilter:T.LinearFilter,
  Matrix4:T.Matrix4,Mesh:T.Mesh,MeshBasicMaterial:T.MeshBasicMaterial,
  MeshLambertMaterial:T.MeshLambertMaterial,MeshStandardMaterial:T.MeshStandardMaterial,PlaneGeometry:T.PlaneGeometry,
  Quaternion:T.Quaternion,SRGBColorSpace:T.SRGBColorSpace,ShaderMaterial:T.ShaderMaterial,
  Sphere:T.Sphere,SphereGeometry:T.SphereGeometry,Sprite:T.Sprite,
  SpriteMaterial:T.SpriteMaterial,Vector3:T.Vector3
}
