'use strict'
// Each skin is bound once. Island motion works in the original metre space.
const IslandWomen=(()=>{
 const T=HH,cache=new Map(),pending=new Map()
 window.FifthArtModel=(id,encoded)=>{
  const pair=pending.get(id)
  if(!pair)return
  try{
   const buf=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
   pair.resolve(buf.buffer)
  }catch(e){pair.reject(e)}
 }
 async function file(id){
  const url=Tide.paths[id]
  if(!url)throw Error('角色没有绑定 '+id)
  if(!url.endsWith('.js')){const r=await fetch(url);if(!r.ok)throw Error('载入失败 '+id);return r.arrayBuffer()}
  return new Promise((resolve,reject)=>{
   const el=document.createElement('script')
   pending.set(id,{resolve,reject})
   const end=()=>{pending.delete(id);el.remove()}
   el.src=url;el.onload=()=>{end();reject(Error('角色数据缺失 '+id))}
   el.onerror=()=>{end();reject(Error('角色文件未载入 '+id))}
   document.head.append(el)
  })
 }
 const names=['Hips','Spine','MidBack','Chest','Neck','Head',...['L','R'].flatMap(k=>['Shoulder','UpperArm','LowerArm','Hand','UpperLeg','LowerLeg','Foot','Toe'].map(n=>n+k))]
 async function decode(id){
  const glb=await file(id)
  const m=await new Promise((ok,no)=>new T.GLTFLoader().parse(glb,'',ok,no))
  const src=m.scene
  const bones={};src.traverse(n=>{if(n.isBone)bones[n.name.replaceAll('.','')]=n})
  const chest=bones.Chest,mid=new T.Group()
  mid.name='MidBack';bones.Spine.add(mid);mid.position.copy(chest.position).multiplyScalar(.5);mid.add(chest);chest.position.copy(mid.position);bones.MidBack=mid
  names.forEach((n,i)=>{if(!bones[n])throw Error('缺失骨骼 '+n);bones[n].name=LinStride.names[i]})
  src.traverse(n=>{
   if(!n.isMesh)return
   n.frustumCulled=false
   n.material=n.material.clone()
   n.material.roughness=Math.max(.42,n.material.roughness||.62)
   n.material.envMapIntensity=.56
   n.material.emissive.set(0x000000)
   n.castShadow=true;n.receiveShadow=true
  })
  return src
 }
 function template(id){
   if(!cache.has(id))cache.set(id,decode(id))
   return cache.get(id)
 }
 function bind(root,id,role,extra=false){
   let mesh,face
   const all=[]
   root.traverse(m=>{
    if(!m.isMesh)return
    all.push(m);m.material=m.material.clone()
    const fill=/(face|ears|eyes|skin|neck)/.test(m.name)?.37:.21
    m.material.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight += diffuseColor.rgb * ('+fill+'+.18*max(0., dot(normal, normalize(vec3(.43,.71,.54)))));\n#include <opaque_fragment>')
    }
    m.material.customProgramCacheKey=()=>'tide-fill-'+fill
    if(m.name.endsWith('_coat'))mesh=m
    if(m.name.endsWith('_face'))face=m
   })
   if(!face||!mesh)throw Error('人物缺少面部或外套 '+id)
   mesh.userData.code=role
   mesh.baseProgram=mesh.material.onBeforeCompile;face.baseProgram=face.material.onBeforeCompile
   root.name='tidal-'+id
   const actor={id,root,mesh,face,all,height:1.74,walk:true,idle:true,
    update(dt,weight=0,shadows,speed=1){actor.driver.update(dt,weight,speed,actor.travel)}
   }
   mesh.dye={band:{value:new T.Color()},mix:{value:0},ink:{value:0},curl:{value:.19}}
   const original=mesh.material.color.clone()
   mesh.tint=(color)=>{mesh.material.color.copy(original);if(color)mesh.material.color.lerp(new T.Color(color),.62)}
   // Reuse the original textile maps and seams. Change only the panel
   // colours of this instance, never the GLB shared by another performer.
   if(Tide.byRole[role]||role==='047'){
    const geo=mesh.geometry=mesh.geometry.clone(),pos=geo.attributes.position,v=geo.attributes.color,src=v.clone()
    let prev=''
    const t=new T.Color(),white=new T.Color(0xf6f2f0)
    mesh.fabric=(look,variant=0)=>{
     if(prev===look+':'+variant)return
     prev=look+':'+variant
     const group=look==='chorus',stripe=look==='shirt',orange=look==='flare',dark=look==='leather'
     const color=group?[0xd9a5bd,0xc1c8d8,0xe8b9cd][variant]:stripe?0x9db2d2:orange?0xf98244:dark?0x292432:0xce91ae
     const main=new T.Color(color)
     for(let i=0;i<v.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),b=src.getZ(i),r=src.getX(i),g=src.getY(i)
      if(y<.78)continue
      const edge=b>r*1.36||g>r*1.33||Math.max(r,g,b)<.44
      t.copy(edge||orange||dark?main:white)
      if(group&&!edge)t.lerp(main,.11)
      if(stripe){
        const f=Math.sin((x+.34*z)*308)
        t.lerp(white,.19+.19*f).multiplyScalar(.86+.14*f)
      }
      if(orange&&((Math.abs(x)>.175&&Math.abs(y-1.159)<.011)||Math.abs(1.28+Math.abs(x)*.83-y)<.009))t.copy(white)
      if(!dark&&Math.abs(y-(1.193-.19*Math.abs(x)))<.004)t.setHex(0xbfc6d0)
      const light=Math.min(1.04,.6+.47*Math.sqrt(Math.max(r,g,b)))
      t.multiplyScalar(light)
      v.setXYZ(i,Math.min(1,t.r),Math.min(1,t.g),Math.min(1,t.b))
     }
     v.needsUpdate=true
     mesh.material.color.setHex(0xffffff);mesh.material.roughness=dark?.39:group?.53:.73
    }
    mesh.fabric('camp')
   }
   if(extra){
    let hash=2166136261;for(const ch of role)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0
    const a=(hash%101)/100,b=((hash>>>7)%85)/84,c=((hash>>>13)%65)/64
    const skin=new T.Color().setHSL(.059+.014*c,.42+.17*b,.61+.18*a)
    for(const m of all){
     if(/_(face|mouth|eyes|lash|ears|neck|skin|hair|threads)$/.test(m.name)){
      const g=m.geometry=m.geometry.clone(),v=g.attributes.position
      for(let i=0;i<v.count;i++){
       const x=v.getX(i),y=v.getY(i),z=v.getZ(i),f=Math.min(1,Math.max(0,(y-1.39)/.13))
       const chin=Math.max(0,1-Math.abs(y-1.48)/.066)
       v.setXYZ(i,x*(1+f*((a-.5)*.19+chin*(b-.5)*.20)),y+f*(y-1.54)*(c-.5)*.15,z+f*.012*(b-.5))
      }
      v.needsUpdate=true
      if(/_(neck|skin|face|ears)$/.test(m.name))m.material.color.lerp(skin,.24)
      if(/_(hair|threads)$/.test(m.name))m.material.color.setHSL(.02+.08*a,.14+.22*b,.05+.12*c)
     }
     if(/_(pearl|ribbon|hardware)$/.test(m.name))m.visible=false
     if(/_(coat|cloth)$/.test(m.name))m.material.color.setHSL((a+b*.43)%1,.19,.48+.29*b)
    }
   }
   return actor
 }
 async function load(progress){
   const id=Tide.who;progress(.08)
   const t=await template(id)
   const a=bind(T.cloneSkinned(t),id,'047')
   a.master=t;progress(1);return a
 }
 function guest(W,id,code){
   const key=Tide.byRole[id]?.id
   const own=!!Tide.paths[key]
   const stock={'greeter':'g003','leader':'g007','coach':'g009','cook':'g005','vendor':'g012'}
   const n=Array.from(id).reduce((v,c)=>((v*31+c.charCodeAt(0))>>>0),0)%10+3
   const source=own?Tide.ready.get(key):Tide.ready.get(stock[id]||'g'+String(n).padStart(3,'0'))||W.actor.master
   const actor=bind(T.cloneSkinned(source||W.actor.master),key||id,id,!own)
   actor.templateId=own?key:stock[id]||'g'+String(n).padStart(3,'0')
   actor.root.userData.memberId=key||id
   return actor
 }
 async function prepare(keys){
  const ids=Array.from(new Set(keys.filter(k=>Tide.paths[k])))
  while(ids.length)await Promise.all(ids.splice(0,2).map(async id=>Tide.ready.set(id,await template(id))))
 }
 return {load,guest,prepare}
})()