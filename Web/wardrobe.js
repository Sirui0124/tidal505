'use strict'
// Patterns in the model's rest space. Build each garment once, relative to
// the corresponding joint, so the camera, turns and choreography all share it.
const SaltWardrobe = (root,parts)=>{
 const T=HH,sea=0x114f61,milk=0xfff8e6,mint=0x8ee0cc,berry=0xf45268,blue=0x192b57,silver=0xc6e8ff
 const garments=new Map()
 const fabrics=parts.filter(m=>/_(coat|cloth|trim|hardware)$/.test(m.name)).map(m=>{
   const g=m.geometry=m.geometry.clone()
   return {p:g.attributes.position,v:g.attributes.color,src:g.attributes.color.clone(),type:m.name.split('_').pop()}
 })
 function stitch(name,bone,pattern){
   const joint=root.getObjectByName(bone),pos=[],colors=[]
   function tri(a,b,c,tone,light=1){
     const color=new T.Color(tone).multiplyScalar(light)
     for(const point of [a,b,c]){pos.push(...point);colors.push(color.r,color.g,color.b)}
   }
   function quad(a,b,c,d,tone,light){tri(a,b,c,tone,light);tri(a,c,d,tone,light)}
   function disk(x,y,z,r,color,n=16){
     for(let i=0;i<n;i++){
       function point(j){const a=j*2*Math.PI/n,l=n===10&&j%2?r*.48:r;return [x+l*Math.sin(a),y+l*Math.cos(a),z]}
       tri([x,y,z+.004],point(i),point(i+1),color)
     }
   }
   pattern(quad,tri,disk)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   joint.updateWorldMatrix(true,false)
   g.applyMatrix4(joint.matrixWorld.clone().invert().multiply(root.matrixWorld))
   g.computeVertexNormals()
   const m=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:name==='leather'?.43:.73}))
   m.name='sea-salt-'+name;m.castShadow=true;m.receiveShadow=true
   joint.add(m);garments.get(name).push(m)
 }
 function tailor(name){
   const dark=name==='leather',sailor=name==='shirt',trim=dark?silver:sailor?sea:berry
   garments.set(name,[])
   stitch(name,'pelvis',quad=>{
     // Folded gores, two woven hem stripes, and a shorter second layer on the gown.
     function layer(top,hem,panels,rings){
       const count=panels*4
       function point(j,h){
         const a=j*2*Math.PI/count,f=[.2,1,1,0][j%4],fold=(f-.5)*h*.026
         const r=.153+(.082+(dark?.032:0))*h+fold
         return [r*Math.sin(a),top+(hem-top)*h+(dark?Math.sin(a)*h*.052:0),(.138+.068*h+fold)*Math.cos(a)-.007]
       }
       let last=0
       for(const [end,tone] of rings){
         for(let i=0;i<count;i++)quad(point(i,last),point(i+1,last),point(i+1,end),point(i,end),tone,[.84,1,.69,.9][i%4])
         last=end
       }
     }
     const main=sailor?mint:dark?blue:milk
     layer(1.005,dark?.605:.701,dark?14:18,[[.065,trim],[.83,main],[.86,trim],[.90,main],[.919,trim],[1,main]])
     if(dark)layer(1.03,.745,12,[[.08,silver],[.974,0x344978],[1,silver]])
   })
   stitch(name,'spine_03',(quad,tri,disk)=>{
     if(sailor){
       for(const d of [-1,1]){
         const a=[d*.055,1.422,.058],b=[d*.186,1.375,.061],c=[d*.018,1.187,.156]
         tri(a,b,c,sea)
         quad([d*.18,1.374,.067],[d*.166,1.376,.073],[d*.01,1.203,.159],[d*.018,1.195,.157],milk)
         quad([d*.01,1.191,.152],[d*.046,1.199,.149],[d*.075,1.052,.136],[d*.03,1.071,.139],sea)
         tri([0,1.199,.162],[d*.098,1.234,.151],[d*.089,1.162,.152],sea)
         quad([d*.044,1.42,-.067],[d*.175,1.373,-.076],[d*.157,1.186,-.134],[d*.005,1.186,-.148],sea)
         quad([d*.155,1.2,-.136],[d*.155,1.211,-.136],[0,1.211,-.15],[0,1.20,-.15],milk)
       }
       disk(0,1.2,.166,.024,0x227881)
     }else if(dark){
       for(let i=0;i<24;i++){
         const x=i*.011-.119,y=1.37-i*.007,z=.15-.73*x*x
         quad([x,y,z],[x+.011,y-.007,z],[x+.011,y-.037,z],[x,y-.03,z],silver)
         const end=y-.046-(i%5)*.008
         tri([x,y-.028,z],[x+.003,y-.028,z],[x,end,z+.005],milk)
         disk(x,end,z+.006,.0035,silver)
       }
       disk(-.121,1.357,.146,.045,milk,10)
       disk(-.121,1.357,.15,.011,silver)
       for(let j=0;j<7;j++){
         const x=-.126-j*.009
         quad([x,1.38,.109],[x-.01,1.366,.108],[x-.1,.986+j*.024,.112],[x-.085,.98+j*.024,.112],j%2?blue:0x334777)
       }
     }else{
       for(let i=0;i<6;i++)disk(0,1.302-i*.055,.143-i*.001,.009,milk)
       const top=[.082,1.31,.141]
       for(const x of [.062,.096]){
         tri(top,[x,1.259,.147],[x+.006,1.259,.147],sea)
         disk(x,1.25,.149,.018,0xad123a);disk(x-.006,1.255,.152,.004,milk)
       }
       tri(top,[.05,1.314,.146],[.053,1.298,.147],0x40a696)
     }
   })
 }
 return name=>{
   const worn=['shirt','flare','leather'].includes(name),dark=name==='leather',sailor=name==='shirt'
   if(worn&&!garments.has(name))tailor(name)
   for(const [key,items] of garments)for(const m of items)m.visible=key===name
   const c=new T.Color()
   for(const {p,v,src,type} of fabrics){
     if(!worn){v.copyArray(src.array);v.needsUpdate=true;continue}
     for(let i=0;i<v.count;i++){
       const x=Math.abs(p.getX(i)),y=p.getY(i)
       if(y<.126){v.setXYZ(i,src.getX(i),src.getY(i),src.getZ(i));continue}
       let color=dark?blue:sailor?milk:berry
       if(y<.84&&x<.18)color=dark?0x273255:0xffeedb
       else if(type==='hardware')color=dark?silver:milk
       else if(type==='trim'||(x>.191&&y<.952&&y>.855&&Math.sin(y*196)>.08))color=dark?silver:sailor?sea:berry
       else if(x>.18&&!dark)color=milk
       else if(y>1.36&&!dark)color=sailor?sea:berry
       c.setHex(color).multiplyScalar(.71+.29*Math.sqrt(Math.max(src.getX(i),src.getY(i),src.getZ(i))))
       v.setXYZ(i,c.r,c.g,c.b)
     }
     v.needsUpdate=true
   }
 }
}
