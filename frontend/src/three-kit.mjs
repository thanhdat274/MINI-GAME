// Đồ dùng chung cho các cảnh 3D: chỉnh độ nét theo máy, gộp khối, đổ khối hàng loạt.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {pixelRatio} from './pixels.mjs'
import {lightMode} from './quality'

// Gọi đầu mỗi khung hình. Trả về false khi khung vẽ chưa có kích thước.
// Hạ từng bước khi máy chậm, ưu tiên phục hồi độ nét sau vài giây chạy ổn định.
export function sizer(renderer,canvas,max){
 const light=lightMode()
 const ceiling=Math.min(devicePixelRatio||1,max,light?1:2)
 let top=ceiling,fast=0,cooldown=0,w=0,h=0,last=0,slow=0,seen=0,stale=true
 // Đọc kích thước mỗi khung hình bắt trình duyệt tính lại bố cục, nên chỉ đọc khi khung vẽ đổi cỡ.
 const observer=new ResizeObserver(()=>{stale=true})
 observer.observe(canvas)
 function resize(now){
  const gap=now-last;last=now
  if(gap>0&&gap<200){
   slow+=gap
   if(++seen===60){
    const ms=slow/seen
    fast=ms<20?fast+1:0
    const previous=top
    if(ms>34&&top>1){
     top=Math.max(1,top-.25)
     cooldown=5
    }else if(!cooldown&&fast>=4&&top<ceiling){
     top=Math.min(ceiling,top+.25)
     fast=0
    }
    if(cooldown)cooldown--
    if(previous!==top){w=0;stale=true}
    slow=seen=0
   }
  }
  if(!stale)return true
  const cw=canvas.clientWidth,ch=canvas.clientHeight
  if(!cw||!ch)return false
  stale=false
  if(cw!==w||ch!==h){
   w=cw;h=ch
   resize.width=w;resize.height=h
   const ratio=pixelRatio(w,h,top,light)
   if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
   renderer.setSize(w,h,false)
  }
  return true
 }
 resize.dispose=()=>observer.disconnect()
 resize.dirty=()=>stale
 return resize
}

// Gộp mọi khối trong nhóm thành một lần vẽ cho mỗi loại chất liệu, màu nằm ở từng đỉnh.
// Chỉ dùng cho nhóm có các khối đứng yên so với nhau.
export function baker(){
 const materials=new Map(),shapes=[]
 function bake(root){
  const sets=new Map(),old=[]
  root.updateWorldMatrix(true,true)
  const back=root.matrixWorld.clone().invert(),at=new T.Matrix4()
  root.traverse(m=>{
   if(!m.isMesh)return
   const {flatShading,roughness,metalness,emissive,emissiveIntensity,color}=m.material
   const key=[flatShading,roughness,metalness,emissive.getHex(),emissiveIntensity].join()
   if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({vertexColors:true,flatShading,roughness,metalness,emissive,emissiveIntensity}))
   const shape=m.geometry.clone().applyMatrix4(at.multiplyMatrices(back,m.matrixWorld)),n=shape.attributes.position.count
   shape.deleteAttribute('uv')
   if(!shape.index)shape.setIndex(Array.from({length:n},(_,i)=>i))
   const rgb=new Float32Array(n*3)
   for(let i=0;i<n;i++)color.toArray(rgb,i*3)
   shape.setAttribute('color',new T.BufferAttribute(rgb,3))
   if(!sets.has(key))sets.set(key,[])
   sets.get(key).push(shape);old.push(m)
  })
  for(const m of old)m.removeFromParent()
  for(const [key,parts] of sets){
   const shape=mergeGeometries(parts)
   for(const part of parts)part.dispose()
   shapes.push(shape);root.add(new T.Mesh(shape,materials.get(key)))
  }
  return root
 }
 return {bake,dispose(){for(const x of [...materials.values(),...shapes])x.dispose()}}
}

// Khối dựng lại mỗi khung hình: ghi thẳng vào mảng, chỉ gửi phần đang dùng lên card màn hình.
export function stamper(geometry,material,size){
 const mesh=new T.InstancedMesh(geometry,material,size)
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(size*3),3)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.count=0
 return mesh
}
export function stamps(order='XYZ'){
 const obj=new T.Object3D(),tones=new Map()
 obj.rotation.order=order
 function put(mesh,c,x,y,z,w,h,d,ax=0,ay=0,az=0){
  const n=mesh.count,m=mesh.instanceMatrix.array,k=n*16
  if(k>=m.length)return
  mesh.count++
  if(ax||ay||az){
   obj.position.set(x,y,z);obj.rotation.set(ax,ay,az);obj.scale.set(w,h,d)
   obj.updateMatrix();obj.matrix.toArray(m,k)
  }else{
   m.fill(0,k,k+16)
   m[k]=w;m[k+5]=h;m[k+10]=d;m[k+12]=x;m[k+13]=y;m[k+14]=z;m[k+15]=1
  }
  let tone=tones.get(c)
  if(!tone)tones.set(c,tone=new T.Color(c))
  tone.toArray(mesh.instanceColor.array,n*3)
 }
 function send(mesh){
  for(const [a,size] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){
   a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*size);a.needsUpdate=true
  }
 }
 return {put,send}
}
