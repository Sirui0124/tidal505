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
  const packed=Tide.travel?.[id]
  const url=packed||Tide.paths[id]
  if(!url)throw Error('角色没有绑定 '+id)
  if(!url.endsWith('.js')){
   const ctrl=new AbortController()
   const timer=setTimeout(()=>ctrl.abort(),30000)
   try{
    const r=await fetch(url,{signal:ctrl.signal})
    if(!r.ok)throw Error('角色载入失败 '+id)
    const body=await r.arrayBuffer()
    return packed?await LocalIsland.inflate(body):body
   }catch(e){
    if(ctrl.signal.aborted)throw Error('角色载入超时，请检查网络后重试。')
    throw e
   }finally{clearTimeout(timer)}
  }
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
   if(!cache.has(id))cache.set(id,decode(id).then(model=>{
     Tide.ready.set(id,model)
     return model
   }).catch(e=>{cache.delete(id);throw e}))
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
    const dress=role==='047'?SaltWardrobe(root,all):null
    const geo=dress?mesh.geometry:(mesh.geometry=mesh.geometry.clone()),pos=geo.attributes.position,v=geo.attributes.color,src=v.clone()
    let prev=''
    const t=new T.Color(),white=new T.Color(0xf6f2f0)
    mesh.fabric=(look,variant=0)=>{
     if(prev===look+':'+variant)return
     prev=look+':'+variant
     const group=look==='chorus'
     if(dress){
       dress(look)
       if(CampProfiles.hasLook(look)){mesh.material.roughness=look==='leather'?.39:.72;return}
     }
     const main=new T.Color(group?[0x91cfc1,0xffbec0,0x89accb][variant]:0x50b2aa)
     for(let i=0;i<v.count;i++){
      const y=pos.getY(i),b=src.getZ(i),r=src.getX(i),g=src.getY(i)
      if(y<.78)continue
      const edge=b>r*1.36||g>r*1.33||Math.max(r,g,b)<.44
      t.copy(edge?main:white)
      if(group&&!edge)t.lerp(main,.11)
      const light=Math.min(1.04,.6+.47*Math.sqrt(Math.max(r,g,b)))
      t.multiplyScalar(light)
      v.setXYZ(i,Math.min(1,t.r),Math.min(1,t.g),Math.min(1,t.b))
     }
     v.needsUpdate=true
     mesh.material.color.setHex(0xffffff);mesh.material.roughness=group?.53:.73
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
   const requested=own?key:stock[id]||'g'+String(n).padStart(3,'0')
   const loaded=Tide.ready.get(requested)
   const others=Array.from(Tide.ready.keys()).filter(k=>k!==Tide.who).sort()
   const standIn=others[n%others.length]||Tide.who
   const actor=bind(T.cloneSkinned(loaded||Tide.ready.get(standIn)||W.actor.master),key||id,id,!own||!loaded)
   actor.templateId=loaded?requested:standIn
   if(!loaded)actor.waitingFor=requested
   actor.root.userData.memberId=key||id
   return actor
 }
 async function prepare(keys){
  const ids=Array.from(new Set(keys.filter(k=>Tide.paths[k])))
  async function lane(){
   while(ids.length){
    const id=ids.shift()
    try{await template(id)}
    catch(e){console.warn('暂用替补造型',id,e.message)}
   }
  }
  await Promise.all([lane(),lane()])
 }
 return {load,guest,prepare}
})()