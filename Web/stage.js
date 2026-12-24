// Place enamel plates over the original extruded lettering without changing geometry or walkable bounds.
function tideSigns(group){
 const T=HH
 function plaque(y,z,w,h,main,sub='',turn=0,baseX=0,baseY=0){
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=w>5?2048:768;c.height=Math.round(c.width*h/w)
  const W=c.width,H=c.height
  const paint=g.createLinearGradient(0,0,W,H)
  paint.addColorStop(0,'#60cbbd');paint.addColorStop(.5,'#fffbeb');paint.addColorStop(1,'#7dbdd2')
  g.fillStyle=paint;g.fillRect(0,0,W,H);g.lineWidth=H*.025;g.strokeStyle='#b392a5';g.strokeRect(0,0,W,H)
  g.textAlign='center';g.textBaseline='middle'
  g.font='800 '+Math.floor(H*(sub?.52:.68))+'px "PingFang SC",sans-serif';g.fillStyle='#272434'
  g.fillText(main,W*.5,H*(sub?.39:.5),W*.94)
  if(sub){g.font='600 '+Math.floor(H*.136)+'px sans-serif';g.fillStyle='#59364d';g.fillText(sub,W*.5,H*.808,W*.95)}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const face=new T.Mesh(new T.BoxGeometry(w,w>5?.36:.035,h),new T.MeshBasicMaterial({map}))
  face.rotation.z=turn;face.position.set(baseX-Math.sin(turn)*y,baseY+Math.cos(turn)*y,z)
  face.name='潮汐岛 · '+main
  group.add(face)
 }
 plaque(3.058,5.41,6.18,1.405,'海 盐 5 0 5','S E A  S A L T    I S L A N D    C A M P')
 plaque(31.057,6.198,9.84,2.29,'潮 汐 岛 演 播 厅','S E A  S A L T    L I V E    S T A G E')
 plaque(-.091,1.335,.748,.143,'潮汐岛救生站','',-Math.PI/2,3.082,-52.81)
 for(let i=0;i<4;i++)plaque(-3.131,.27,.946,.184,'海盐  ·  505','',i*Math.PI/2,0,-11)
}
/* Offline load paths + instancing. The vertex order, seams and topology come
   from the Blender build. Frustum rejection changes instance lists only. */
'use strict';
const IslandStage=(()=>{
  const T=HH,compact=typeof IslandPack!=='undefined';
  const types=['base','glow','fiber','leaf','petal','fruit','paving','sand','window','glass','pool','water','ocean','foam'];
  function palette(plan){
    // Only dye the named fabric, trim and printed panels in their own room.
    // Preserve the original texture maps, UVs, normal strength and emissive masks.
    const pearl='f6f2f0',sakura='e8b9cd',rose='d9a5bd',silver='bfc6d0';
    const local=plan.parts.length===1?plan.parts[0]:'Island';
    const colors={
      Bunk:{duvet:'f4d4df',greyCotton:sakura,oxford:'bc829f',scarf:rose,rugBlue:'795c72',
        skyCloth:rose,woolBlue:'ad728f',uniform:pearl,paintWhite:pearl,paintDeep:'a27689',
        china1:'c387a3',china2:'945870',mint:sakura,salmon:rose,teal:'7b566a',steel:silver,aluminium:'dadde2'},
      Studio:{studioMoss:'c793aa',studioTeal:'845e74',darkTeal:'513e4c',teal:rose,
        paintDeep:'a6718d',scarf:rose,studioTube:'fff3f6',frost:'e5dce1',jade:rose,mint:sakura,
        aluminium:silver,steel:silver,brass:'ccaaba',chrome:'e8e9ee',gold:silver,plaster:pearl},
      Concert:{stageGilt:silver,stagePewter:'887388',stageCut:'b38fa4',stageFilament:'ffeef8',stageIce:'f9e6ee'},
      Island:{cladding:'eedbe2',purpleWall:rose,ochreWall:'e2b2be',trimBlue:'b6879c',
        china1:'ac6f89',china3:'c585a0',china5:rose,pearl:pearl,curtain2:'be99a9'}
    }[local]||{};
    const names=Object.keys(plan.mats),w=names.length;
    const data=new Float32Array(w*12),color=new T.Color();
    names.forEach((n,i)=>{
      const m=plan.mats[n],paint=colors[n],metal=paint&&/^(steel|chrome|aluminium|stageGilt|gold)$/.test(n);
      color.set('#'+(paint||m.c)).multiplyScalar(m.gain);
      data.set([color.r,color.g,color.b,metal?.32:m.r],4*i);
      data.set([metal?.53:m.m,metal?.27:m.coat,m.normal,m.scale],(w+i)*4);
      data.set([types.indexOf(m.k),m.emit,m.detail,m.alpha??1],(2*w+i)*4);
    });
    const t=new T.DataTexture(data,w,3,T.RGBAFormat,T.FloatType);
    t.needsUpdate=true;
    return {names,t};
  }
  async function bc7(k){
    return bcBuffer(k,await LocalIsland.get(k));
  }
  function bcBuffer(k,b){
    const [n,flags]=new Uint32Array(b,0,2),srgb=flags&1,h=(flags>>8)||n;
    const lod=[];let seek=8;
    for(let i=n,j=h;;i=Math.max(1,i>>1),j=Math.max(1,j>>1)){
      let size=Math.max(4,i)*Math.max(4,j);
      lod.push({data:new Uint8Array(b,seek,size),width:i,height:j});seek+=size;if(i===1&&j===1)break;
    }
    if(seek!==b.byteLength)throw Error('纹理层数不正确 '+k);
    const map=new T.CompressedTexture(lod,n,h,T.RGBA_BPTC_Format,T.UnsignedByteType);
    map.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
    map.name=k;map.needsUpdate=true;
    return map;
  }
  async function sky(key){
    if(compact){
      const t=await LocalIsland.texture('Sky_'+key,T.NoColorSpace,false);
      t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;
      return t;
    }
    const raw=await LocalIsland.get('Sky_'+key);
    const img=new T.HDRLoader().parse(raw);
    const t=new T.DataTexture(img.data,img.width,img.height,T.RGBAFormat,img.type);
    t.flipY=true;t.name=key;t.colorSpace=T.LinearSRGBColorSpace;
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;
    t.generateMipmaps=true;t.needsUpdate=true;
    return t;
  }
  function matrixAt(a,k){
    const i=k*12;
    return new T.Matrix4().set(a[i+3],a[i+4],a[i+5],a[i],
      a[i+6],a[i+7],a[i+8],a[i+1],a[i+9],a[i+10],a[i+11],a[i+2],0,0,0,1);
  }
  // Coarser interior tide samples share the full-resolution boundary with
  // every adjacent cell. This avoids a seam when just one cell changes level.
  function tideIndex(geo,grid){
    const [sea,nx,ny]=grid,ix=geo.index.array;
    const step=sea?4:3,idx=[];
    function point(i,j){
      if(i===0||j===0||i===nx-1||j===ny-1)return i+nx*j;
      const x=Math.min(nx-2,1+step*Math.round((i-1)/step));
      const y=Math.min(ny-2,1+step*Math.round((j-1)/step));
      return x+nx*y;
    }
    const emit=(a,b,c)=>{if(a!==b&&b!==c&&c!==a)idx.push(a,b,c)};
    for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
      emit(a,b,c);emit(a,c,d);
    }
    return new ix.constructor(idx);
  }
  // The generic simplifier pulls bevel normals across entire paver tops.
  // Retain tops, edge strips and grout-facing sides. Only the buried base
  // and tiny corner facets (4.3 mm radius) can be dropped at distance.
  function paverIndex(geo){
    const src=geo.index.array,{normal:n,position:p}=geo.attributes,idx=[];
    const spansTile=(a,b)=>Math.abs(p.getX(a)-p.getX(b))>.01||Math.abs(p.getY(a)-p.getY(b))>.01;
    for(let i=0;i<src.length;i+=3){
      const a=src[i],b=src[i+1],c=src[i+2];
      if(n.getZ(a)<0||n.getZ(b)<0||n.getZ(c)<0)continue;
      if(spansTile(a,b)||spansTile(b,c)||spansTile(c,a))idx.push(a,b,c);
    }
    return new src.constructor(idx);
  }
  async function distant(){
    const buffer=await LocalIsland.get('Leaves'),view=new Uint8Array(buffer);
    const size=new Uint32Array(buffer,0,1)[0],data=JSON.parse(new TextDecoder().decode(view.subarray(4,size+4)));
    return (name,geo,grid)=>{
      const spec=data[name];
      let index,d;
      if(grid){
        index=tideIndex(geo,grid);d=grid[0]?25:22;
      }else if(!spec||spec[3]!==geo.index.count){
        return;
      }else if(name.startsWith('Ground_Pavers_')){
        index=paverIndex(geo);d=spec[2];
      }else{
        const [pos,n,dist]=spec;d=dist;
        index=new geo.index.array.constructor(n);
        let last=0,p=pos+size+4;
        for(let i=0;i<n;i++){
          let v=view[p++];
          if(v>=128){v=(v&127)|(view[p++]<<7);if(v>=16384)v=(v&16383)|(view[p++]<<14)}
          last+=(v>>>1)^-(v&1);index[i]=last;
        }
      }
      const g=new T.BufferGeometry();
      for(const [k,v]of Object.entries(geo.attributes))g.setAttribute(k,v);
      g.setIndex(new T.BufferAttribute(index,1));g.boundingBox=geo.boundingBox;g.boundingSphere=geo.boundingSphere;
      return [g,d];
    };
  }
  // Each rectangle lies strictly inside a solid modeled in campus.py, dorm.py
  // or ground.py. Never use the glass facade, a tree crown or a screen mask.
  function islandWalls(){
    const faces=[],active=[];
    const face=(x,y,z,w,d,h)=>{
      const a=new T.Vector3(x,y,z),b=new T.Vector3(x+w,y+(w?0:d),z);
      const c=new T.Vector3(x+w,y+d,z+h),e=new T.Vector3(x,y+(w?d:0),z+h);
      faces.push({v:[a,b,c,e],center:a.clone().lerp(c,.5),planes:Array.from({length:5},()=>new T.Plane())});
    };
    const core=(x,y,z,w,d,h)=>{
      face(x,y,z,w,0,h);face(x,y+d,z,w,0,h);
      face(x,y,z,0,d,h);face(x+w,y,z,0,d,h);
    };
    core(-12.93,8.69,.10,25.86,6.91,7.76);
    core(-36.83,8.56,.10,17.66,6.39,10.02);
    core(20.19,9.28,.16,15.62,5.54,5.51);
    face(-42.2,-27.7,-.14,84.4,67,0);
    function aim(eye,frustum){
      active.length=0;
      for(const {v,planes,center} of faces){
        const p=planes[0].setFromCoplanarPoints(v[0],v[1],v[2]);
        if(p.distanceToPoint(eye)>0)p.negate();
        if(p.distanceToPoint(eye)>-.2)continue;
        let outside=false;
        for(const f of frustum.planes){
          if(f.distanceToPoint(v[0])<0&&f.distanceToPoint(v[1])<0&&
             f.distanceToPoint(v[2])<0&&f.distanceToPoint(v[3])<0){outside=true;break}
        }
        if(outside)continue;
        for(let i=0;i<4;i++){
          const side=planes[i+1].setFromCoplanarPoints(eye,v[i],v[(i+1)%4]);
          if(side.distanceToPoint(center)<0)side.negate();
        }
        active.push(planes);
      }
    }
    function hidden(box,pad){
      // The minimum signed distance over all eight corners proves full
      // coverage. Keep the entire object if even one corner can be seen.
      const a=box.min,b=box.max;
      outer:for(let j=0;j<active.length;j++){
        const planes=active[j];
        for(let i=0;i<5;i++){
          const p=planes[i],n=p.normal;
          if(n.x*(n.x<0?b.x:a.x)+n.y*(n.y<0?b.y:a.y)+n.z*(n.z<0?b.z:a.z)+p.constant<=pad)continue outer;
        }
        return true;
      }
      return false;
    }
    return {aim,hidden};
  }
  async function build(renderer,target,makeMaterial,progress,prefs={},plan=IslandPlan){
    const lodTask=compact&&plan===IslandPlan&&prefs.adapt!==false?distant():null;
    if(lodTask)lodTask.catch(()=>{});
    const useBC=!compact&&renderer.extensions.has('EXT_texture_compression_bptc')&&!prefs.jpg;
    const mats=new Map(),chunks=[],meshes=[],liveMaps=new Set(),pal=palette(plan);
    const flat=(a)=>{const q=new T.DataTexture(new Uint8Array(a),1,1);q.needsUpdate=true;return q};
    const blank=flat([57,51,43,255]),normal=flat([128,128,149,255]);
    // Overlap the independent map uploads with the procedural coastline.
    // Do not keep decoded pixel buffers alive while the slower tiles finish.
    const expectedMaps=new Set(Object.values(plan.mats).map(m=>m.tex).filter(Boolean)).size;
    const early=new Map(),lanes=Array.from({length:window.IslandPhone?2:3},()=>Promise.resolve());
    function schedule(typ){
      if(!compact||plan!==IslandPlan||early.has(typ)||prefs.skip?.includes(typ))return;
      const lane=early.size%lanes.length;
      const pair=lanes[lane].then(async()=>{
        const maps=await Promise.all([LocalIsland.texture('D_'+typ,T.SRGBColorSpace),LocalIsland.texture('N_'+typ)]);
        for(const t of maps){renderer.initTexture(t);t.image?.close?.()}
        progress('材质',++doneMaps/Math.max(expectedMaps,liveMaps.size));
        return maps;
      });
      lanes[lane]=pair.catch(()=>{});early.set(typ,pair);
    }
    let doneMaps=0;
    function material(typ,flags){
      const key=typ+(flags.foliage?'_wind':'')+(flags.surface||'')+(flags.reflection?'_mirror':'')+(flags.lacquer?'_floor':'');
      if(mats.has(key))return mats.get(key);
      const uniforms={atlas:{value:pal.t}};
      if(typ&&typ[0]!=='@'){
        uniforms.colorMap={value:blank};uniforms.dataMap={value:normal};
        liveMaps.add(typ);schedule(typ);
      }
      const mat=makeMaterial(typ,flags,uniforms);
      mat.name=key;mat.userData.type=typ;mats.set(key,mat);
      return mat;
    }
    async function add(name){
      const buffer=await LocalIsland.get('G_'+name);
      const size=new Uint32Array(buffer,0,1)[0];
      const spec=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)));
      const start=4+Math.ceil(size/4)*4;
      if(compact)await IslandPack.unpack(buffer,start,spec);
      const byDistance=await lodTask;
      const xref=spec.mats.map(n=>pal.names.indexOf(n));
      if(xref.includes(-1))throw Error('材质版本不匹配 '+name);
      for(const it of spec.items){
        const loc=new Float32Array(buffer,start+it.loc,it.count*12);
        const matrices=Array.from({length:it.count},(_,idx)=>matrixAt(loc,idx));
        for(const [index,s] of it.sub.entries()){
          const geo=new T.BufferGeometry();
          const a=s.data,id=a?a.matId:new Uint16Array(buffer,start+s.m,s.v);
          for(let i=0;i<id.length;i++)id[i]=xref[id[i]];
          geo.setAttribute('position',new T.BufferAttribute(a?a.position:new Float32Array(buffer,start+s.p,3*s.v),3));
          geo.setAttribute('normal',new T.BufferAttribute(a?a.normal:new Int16Array(buffer,start+s.n,3*s.v),3,true));
          geo.setAttribute('matId',new T.BufferAttribute(id,1));
          if(a?a.uv:s.u>=0)geo.setAttribute('uv',new T.BufferAttribute(a?a.uv:new Float32Array(buffer,start+s.u,2*s.v),2));
          const Indices=s.b===2?Uint16Array:Uint32Array;
          geo.setIndex(new T.BufferAttribute(a?a.index:new Indices(buffer,start+s.f,s.size),1));
          geo.computeBoundingSphere();geo.computeBoundingBox();
          const mat=material(s.typ,it.flags),inst=it.count>1;
          const mesh=inst?new T.InstancedMesh(geo,mat,it.count):new T.Mesh(geo,mat);
          mesh.name=it.name;mesh.matrixAutoUpdate=false;
          mesh.castShadow=!it.flags.noShadow&&!mat.transparent&&!['@ocean','@foam'].includes(s.typ);
          mesh.userData.ground=it.zone==='Ground';mesh.userData.part=name;
          mesh.userData.flags=it.flags;mesh.renderOrder=mat.transparent?(s.typ==='@water'?4:2):0;
          const bounds=matrices.map(m=>geo.boundingSphere.clone().applyMatrix4(m));
          if(inst){
            mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
            matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
          } else mesh.matrix.copy(matrices[0]);
          const boxes=matrices.map(m=>geo.boundingBox.clone().applyMatrix4(m));
          const reflect=it.zone==='Fleet'||it.zone==='Pier'||it.zone==='Skyline'||it.name.startsWith('Coast_Granite');
          const low=byDistance?.(it.name+'#'+index,geo,s.grid);
          let remote=null,limit=0,region=null;
          if(inst&&low){
            remote=new T.InstancedMesh(low[0],mat,it.count);
            remote.name=mesh.name+'.far';remote.frustumCulled=false;remote.matrixAutoUpdate=false;
            remote.visible=false;remote.instanceMatrix.setUsage(T.DynamicDrawUsage);
            remote.userData=mesh.userData;remote.renderOrder=mesh.renderOrder;
            limit=low[1]+geo.boundingSphere.radius*.45;region=new Uint8Array(it.count);
            target.add(remote);meshes.push(remote);
          }
          chunks.push({it,mesh,bounds,matrices,inst,boxes,reflect,count:it.count,hash:-1,remote,limit,region,hashFar:-1,original:geo,low:!inst&&low});
          meshes.push(mesh);target.add(mesh);
        }
      }
    }
    tideSigns(target);let done=0;
    await Promise.all(plan.parts.map(async n=>{await add(n);progress('景物',++done/plan.parts.length)}));
    target.updateMatrixWorld(true);
    const frustum=new T.Frustum(),proj=new T.Matrix4();
    const walls=plan===IslandPlan?islandWalls():null;
    function cull(camera,shadow=false,skipGround=false,reflect=false){
      frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const occlude=walls&&!shadow&&!reflect&&!skipGround&&prefs.occlusion!==false;
      if(occlude)walls.aim(camera.position,frustum);
      for(const item of chunks){
        const {mesh,bounds,matrices,inst,remote,limit,region}=item;
        if(remote)remote.visible=false;
        if((reflect&&!item.reflect)||(shadow&&!mesh.castShadow)||(skipGround&&mesh.userData.ground)){mesh.visible=false;continue}
        const pad=item.it.flags.boat ? .72 : item.it.flags.foliage ? .15 : .08;
        if(!inst){
          mesh.visible=frustum.intersectsSphere(bounds[0])&&frustum.intersectsBox(item.boxes[0])&&(!occlude||!walls.hidden(item.boxes[0],pad));
          if(mesh.visible&&item.low){
            const cut=item.low[1]+(mesh.geometry===item.original?1.2:-1.2);
            const far=!shadow&&prefs.distance!==false&&item.boxes[0].distanceToPoint(camera.position)>cut;
            mesh.geometry=far?item.low[0]:item.original;
          }
          continue;
        }
        let n=0,hash=0,m=0,hashFar=0;
        for(let j=0;j<bounds.length;j++)if(frustum.intersectsSphere(bounds[j])&&frustum.intersectsBox(item.boxes[j])&&(!occlude||!walls.hidden(item.boxes[j],pad))){
          if(remote&&!shadow&&prefs.distance!==false){
            const dist=limit+(region[j]?-.68:.68);
            const far=reflect||camera.position.distanceToSquared(bounds[j].center)>dist*dist;
            if(!reflect)region[j]=+far;
            if(far){remote.setMatrixAt(m++,matrices[j]);hashFar=(Math.imul(hashFar,31)+j+1)|0;continue}
          }
          mesh.setMatrixAt(n++,matrices[j]);hash=(Math.imul(hash,31)+j+1)|0;
        }
        if(remote&&m){
          remote.visible=true;
          if(item.hashFar!==hashFar||remote.count!==m){
            item.hashFar=hashFar;remote.count=m;remote.instanceMatrix.needsUpdate=true;
          }
        }
        mesh.visible=n>0;
        if(hash!==item.hash||mesh.count!==n){
          item.hash=hash;mesh.count=n;
          if(n>0)mesh.instanceMatrix.needsUpdate=true;
        }
      }
    }
    const streaming=useBC&&!prefs.once;
    let complete=0;
    const full=()=>complete===liveMaps.size||!streaming;
    async function textures(refine=false){
      const all=[...liveMaps];
      const order=prefs.coast?['timber','sand','rock','teak','palm','turf','terrazzo','cement','plaster','iron','dry']:
        ['terrazzo','plaster','palm','turf','cement','timber','teak','sand','dry','rock','iron'];
      all.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
      tideSigns(target);let done=0;
      const worker=async()=>{
        while(all.length){
          const name=all.shift();
          if(prefs.skip?.includes(name)){complete++;continue}
          let c,n;
          const ready=early.get(name);
          if(ready)[c,n]=await ready;
          else if(streaming&&!refine){
            const b=await LocalIsland.get('M_'+name),split=4+new Uint32Array(b,0,1)[0];
            c=bcBuffer('M_'+name+'_color',b.slice(4,split));
            n=bcBuffer('M_'+name+'_normal',b.slice(split));
          }else [c,n]=await Promise.all(useBC?[bc7('B_'+name),bc7('C_'+name)]:
            [LocalIsland.texture('D_'+name,T.SRGBColorSpace),LocalIsland.texture('N_'+name)]);
          if(!ready){renderer.initTexture(c);c.image?.close?.();}
          if(refine)await new Promise(ok=>requestAnimationFrame(ok));
          if(!ready){renderer.initTexture(n);n.image?.close?.();}
          const expired=new Set();
          for(const mat of mats.values())if(mat.userData.type===name){
            if(refine){expired.add(mat.uniforms.colorMap.value);expired.add(mat.uniforms.dataMap.value)}
            mat.uniforms.colorMap.value=c;mat.uniforms.dataMap.value=n;
          }
          for(const t of expired)t.dispose();
          if(refine){complete++;await new Promise(ok=>requestAnimationFrame(ok))}
          else if(!ready)progress('材质',++done/liveMaps.size);
        }
      };
      if(refine)await worker();
      else await Promise.all([worker(),worker(),worker()]);
    }
    function trees(){
      // The window faces the beach. Visible crowns and trunks are native island
      // instances, with the same vertex buffers and wind motion as the promenade.
      const group=new T.Group();
      for(const {it,mesh,matrices,remote}of chunks){
        if(it.zone!=='Palms')continue;
        const list=matrices.filter(m=>m.elements[13]<-26.1&&m.elements[12]<-.5&&m.elements[12]>-36.67);
        if(!list.length)continue;
        const inst=new T.InstancedMesh(remote?.geometry||mesh.geometry,mesh.material,list.length);
        list.forEach((m,i)=>inst.setMatrixAt(i,m));
        inst.frustumCulled=false;inst.name=mesh.name+'-view';group.add(inst);
      }
      group.rotation.z=Math.PI/2;return group;
    }
    return {cull,textures,trees,meshes,mats,useBC,full,streaming,get complete(){return complete},total:liveMaps.size};
  }
  return {build,sky};
})();
