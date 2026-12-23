/* Camera bag or cooler worn only during a delivery. Coordinates in metres relative
   to Lin's upper spine. Rounded shells, harness and piping share one draw. */
'use strict';
const IslandCooler=(()=>{
  function build(actor,camera){
    const T=HH,V=T.Vector3,spine=actor.driver.byName.spine_03;
    const xyz=[],normals=[],uv=[],tint=[],tri=[];
    const [navy,edge,green,cream,ice,gold]=camera?
      [0x121621,0x282b35,0x303743,0x444957,0xe6ac45,0xffbb3a]:
      [0x18364b,0x254659,0x249d98,0xf2ecd8,0x93e2d1,0xffbe45];
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fcfcfc';ctx.fillRect(0,0,512,256);
    ctx.fillStyle=camera?'#1b1e28':'#0c4050';ctx.fillRect(6,6,500,174);
    ctx.strokeStyle=camera?'#eab04c':'#a5ece0';ctx.lineWidth=4;ctx.setLineDash([10,8]);ctx.strokeRect(16,16,480,154);
    ctx.fillStyle='#ffcf54';ctx.font='italic 900 101px Arial';ctx.fillText(camera?'032':'047',40,129);
    ctx.fillStyle='#fff8df';ctx.font='bold 44px "Starlight Sans","Microsoft YaHei",sans-serif';ctx.fillText(camera?'陈  放':'潮汐岛',258,86);
    ctx.font='bold 24px Arial';ctx.fillText(camera?'LENS  /  KIT':'ISLAND  /  ICE',263,129);
    ctx.strokeStyle='#ececec';ctx.setLineDash([]);ctx.lineWidth=1;
    for(let i=-70;i<512;i+=4){ctx.beginPath();ctx.moveTo(i,193);ctx.lineTo(i+66,256);ctx.stroke()}
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=3;
    const color=new T.Color();
    function point(v,n,t,u=.42,w=.11){
      xyz.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);uv.push(u,w);
      color.setHex(t);tint.push(color.r,color.g,color.b);
    }
    function grid(w,h,fn,flip=false){
      const start=xyz.length/3;
      for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
        fn(i,j);
        if(!i||!j)continue;
        const d=start+j*(w+1)+i,c=d-1,b=d-w-1,a=b-1;
        if(flip)tri.push(a,c,b,b,c,d);else tri.push(a,b,c,b,d,c);
      }
    }
    // Sample each fillet uniformly, keeping the large cloth panels flat.
    function box(x,y,z,w,h,d,r,paint){
      const size=[w/2,h/2,d/2],centre=new V(x,y,z),v=new V(),n=new V();
      const pos=(q,i)=>i<4?-q+i*r/3:q-(7-i)*r/3;
      for(let f=0;f<3;f++)for(const sign of [-1,1]){
        const a=(f+1)%3,b=(f+2)%3;
        grid(7,7,(i,j)=>{
          v.setComponent(f,size[f]*sign);v.setComponent(a,pos(size[a],i));v.setComponent(b,pos(size[b],j));
          n.copy(v);
          for(let k=0;k<3;k++){
            const limit=size[k]-r,at=Math.min(limit,Math.max(-limit,v.getComponent(k)));
            v.setComponent(k,at);
          }
          n.sub(v).normalize();v.addScaledVector(n,r).add(centre);
          point(v,n,paint,.08+.83*i/7,.045+.121*j/7);
        },sign<0);
      }
    }
    function ribbon(centres,r,t,paint,count=20,axis=new V(1,0,0)){
      const curve=new T.CatmullRomCurve3(centres.map(x=>new V(...x)));
      const a=new V(),b=new V(),u=new V(),n=new V(),v=new V(),tangent=new V();
      grid(10,count,(i,j)=>{
        const k=j/count;
        if(!i){
          curve.getPoint(k,u);curve.getTangent(k,tangent);
          b.crossVectors(tangent,axis).normalize();a.crossVectors(b,tangent).normalize();
        }
        const c=Math.cos(i*Math.PI/5),s=Math.sin(i*Math.PI/5);
        n.copy(a).multiplyScalar(c/r).addScaledVector(b,s/t).normalize();
        v.copy(u).addScaledVector(a,r*c).addScaledVector(b,t*s);
        point(v,n,paint,.02+.96*k,.06+i*.008);
      });
    }
    // Dark insulated base, zip lid, reflective tape and front pocket.
    box(0,-.068,-.192,.294,.346,.181,.041,navy);
    box(0,-.063,-.194,.302,.306,.19,.038,green);
    box(0,.06,-.195,.307,.03,.199,.014,navy);
    box(0,.091,-.195,.309,.07,.202,.025,cream);
    box(0,.071,-.195,.311,.007,.204,.003,ice);
    box(0,-.123,-.284,.242,.142,.063,.024,edge);
    box(0,-.076,-.299,.239,.02,.035,.009,gold);
    box(.069,-.091,-.319,.012,.038,.005,.002,cream);
    const label=(x,y,z,w,h)=>{
      grid(1,1,(i,j)=>point(new V(x+w*(.5-i),y+h*(j-.5),z),new V(0,0,-1),0xffffff,i,.29+j*.71));
    };
    label(0,-.137,-.3168,.148,.055);
    ribbon([[-.076,.117,-.217],[-.06,.149,-.219],[.06,.149,-.219],[.076,.117,-.217]],.006,.012,navy,18,new V(0,0,1));
    for(const side of [-1,1]){
      const pts=[[.098,.046,-.161],[.113,.139,-.097],[.12,.176,-.049],[.123,.178,.003],[.126,.146,.076],[.131,.041,.109],[.146,-.098,.089],[.161,-.146,.021],[.147,-.174,-.097],[.12,-.166,-.157]].map(([x,y,z])=>[x*side,y,z]);
      ribbon(pts,.022,.009,edge,42);
      ribbon(pts.slice(0,6).map(([x,y,z])=>[x,y+.005,z+.004]),.013,.009,ice,18);
      box(side*.147,-.122,-.191,.018,.121,.13,.008,navy);
      box(side*.151,-.092,-.191,.016,.019,.125,.006,ice);
    }
    const geometry=new T.BufferGeometry();
    for(const [name,arr,stride]of [['position',xyz,3],['normal',normals,3],['uv',uv,2],['color',tint,3]])
      geometry.setAttribute(name,new T.Float32BufferAttribute(arr,stride));
    geometry.setIndex(tri);
    const fabric=new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.81,metalness:.03});
    const pack=new T.Mesh(geometry,fabric);pack.name='Delivery047';pack.castShadow=true;
    pack.userData.camera=camera;spine.add(pack);actor.parcel=pack;
    return pack;
  }
  function follow(P,weight){
    const camera=P.s?.errand?.state==='carry';
    const actor=P.W.actor,wear=P.s?.phase==='field'&&(camera||P.s.pack?.crate===1)&&
      (P.mode==='field'||P.mode==='dialog')&&P.room!=='show';
    if(!actor.parcel&&!wear)return;
    if(wear&&actor.parcel&&actor.parcel.userData.camera!==camera){
      const old=actor.parcel;
      old.removeFromParent();old.geometry.dispose();old.material.map.dispose();old.material.dispose();actor.parcel=null;
    }
    const mesh=actor.parcel||build(actor,camera);
    mesh.visible=wear;
    if(wear){
      const beat=actor.driver.travel*4.5;
      mesh.rotation.set(.011+Math.cos(beat*2)*weight*.008,0,Math.sin(beat)*weight*.017);
      mesh.position.y=.002*Math.sin(beat*2)*weight;
    }
  }
  return {follow};
})();
