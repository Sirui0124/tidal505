/* Small offline build. Decode, animate and draw with no external requests. */
'use strict';
const IslandPack=(()=>{
  function worker(code,data,transfer=[]){
    return new Promise((ok,no)=>{
      const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      const job=new Worker(url);
      const timer=setTimeout(()=>{end();no(Error('场景解码超时。'))},30000);
      const end=()=>{clearTimeout(timer);job.terminate();URL.revokeObjectURL(url)};
      job.onmessage=({data})=>{end();if(data.error)no(Error(data.error));else ok(data)};
      job.onerror=e=>{end();no(Error(e.message+' @'+e.lineno))};
      job.postMessage(data,transfer);
    });
  }
  let libraries=null,following=null;
  function tools(){
    return libraries??=Promise.all([LocalIsland.get('Reader'),LocalIsland.get('Wasm')]);
  }
  function preheat(){
    // Start the lightweight follow mesh in parallel with the primary glTF.
    
    tools().catch(()=>{});
  }
  const decoder={
    preload(){tools().catch(()=>{})},
    decodeDracoFile(binary,ready,attrs,types,cs,reject){
      tools().then(([code,wasm])=>worker(code,{binary,wasm,attrs,types},[binary]))
      .then(({idx,keys})=>{
        const g=new HH.BufferGeometry();
        g.setIndex(new HH.BufferAttribute(idx,1));
        for(const [k,a]of Object.entries(keys))g.setAttribute(k,new HH.BufferAttribute(a.array,a.size));
        ready(g);
      }).catch(reject);
    }
  };
  async function unpack(buffer,base,spec){
    const src=new Uint8Array(buffer,base),grid=[];
    function attr(n,d,offset,lo,scale){
      const normal=!lo;
      const a=normal?new Int16Array(n*d):new Float32Array(n*d);
      for(let c=0;c<d;c++){
        let v=0,head=offset+2*c*n;
        const p=normal?0:lo[c],s=normal?32767/2047:scale[c];
        if(normal){
          for(let i=0;i<n;i++){
            const q=src[head+i]+(src[head+n+i]<<8);
            v+=(q>>>1)^-(q&1);
            a[i*d+c]=Math.round(v*s);
          }
        }else{
          for(let i=0;i<n;i++){
            const q=src[head+i]+(src[head+n+i]<<8);
            v=(v+((q>>>1)^-(q&1)))&65535;
            a[i*d+c]=v*s+p;
          }
        }
      }
      return a;
    }
    function indices(n,s,p){
      let a=new (s===2?Uint16Array:Uint32Array)(n),i=0,v=0;
      while(i<n){
        let q=src[p++];
        if(q>=128){
          q=(q&127)|(src[p++]<<7);
          if(q>=16384)q=(q&16383)|(src[p++]<<14);
        }
        v+=(q>>>1)^-(q&1);a[i++]=v;
      }
      return a;
    }
    for(const it of spec.items)for(const d of it.sub)if(d.grid)grid.push(d);
    // Both LOD index buffers and the worker must use identical grid dimensions.
    const blocks=grid.map(d=>{
      const g=d.grid, nx=g[1],ny=g[2];
      if(window.IslandPhone){
        g[1]=1+Math.ceil((nx-1)/3);g[2]=1+Math.ceil((ny-1)/3);
      }
      return [...g.slice(0,8),nx,ny];
    });
    // Independent tiles share the original coordinates. Partition by vertex
    // count so that the large sea borders cannot stall a single worker.
    const task=grid.length?shoreTiles(blocks):null;
    for(const it of spec.items)for(const d of it.sub){
      if(d.grid)continue;
      const a=d.v;
      d.data={position:attr(a,3,...d.p),normal:attr(a,3,d.n),matId:new Uint16Array(src.subarray(d.m,d.m+a)),
        uv:d.u?attr(a,2,...d.u):null,index:indices(d.size,d.b,d.f)};
    }
    if(task)(await task).forEach((a,i)=>{grid[i].data=a});
  }
  async function shoreTiles(blocks){
    const count=Math.min(blocks.length,window.IslandPhone?2:4,Math.max(1,(navigator.hardwareConcurrency||4)-2));
    const jobs=Array.from({length:count},()=>({slots:[],n:0})),out=[];
    const pixels=i=>blocks[i][1]*blocks[i][2];
    for(const i of blocks.map((_,i)=>i).sort((a,b)=>pixels(b)-pixels(a))){
      const job=jobs.reduce((a,b)=>a.n<=b.n?a:b);
      job.slots.push(i);job.n+=pixels(i);
    }
    const code='self.onmessage='+String(makeShore);
    await Promise.all(jobs.map(async({slots})=>{
      const results=await worker(code,slots.map(i=>blocks[i]));
      slots.forEach((j,k)=>{out[j]=results[k]});
    }));
    return out;
  }
  // Same tide and dune functions as Scripts/coast.py. The regular grid has
  // 3.29 million triangles. We send the boundaries instead of every sample.
  function makeShore(evt){
    const {sin,cos,max,min,abs}=Math;
    const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x));
    const line=x=>-44.74+.00237*x*x+.53*sin(.235*x)+.38*sin(.427*x+.84)+.224*cos(.69*x);
    const edge=(x,y)=>max(line(x)-y,abs(x)-57.31+max(0,abs(y-3)-18)*.45+.58*sin(.172*y)+.347*sin(y*.55),y-54.16+max(abs(x)-12,0)*.263+.67*sin(x*.53));
    function level(x,y){
      const d=edge(x,y),f=min(max(-y-27.93,abs(x)-42.37,y-39.29),16);
      const u=ease(f/2.6),v=ease((d+10.45)/9.6);
      let h=-.079-u*.145-.088*ease(f/8.6);
      h=h*(1-v)+(-.872+d*-.076)*v;
      if(!u)return h;
      let dune=.046*sin(x*.721+y*.521)+.045*cos(.364*x-y*.76)+.033*sin(1.53*x+.914*y);
      dune+=.037*cos(2.07*x-.33*y+.88*sin(.74*x))+.032*cos(2.16*x+.848*y);
      dune+=.0076*sin(16.44*x+4.8*y+.92*sin(2.1*y))+.0086*sin(9.3*x-6.4*y);
      return h+dune*u*(1.-.68*v)*(.12+.88*ease((abs(x)-1)/3));
    }
    function water(x,y){
      const d=edge(x,y);
      const h=.068*sin(1.185*y+.428*x+.42*sin(.32*y))+.092*sin(.526*y-.093*x)
        +.044*cos(1.72*y-.294*x+.68*cos(.51*x))+.033*sin(.39*y+.88*x)
        +.0236*sin(2.08*y+1.465*x+.26*sin(1.661*y))+.015*sin(3.16*y-1.58*x+.72)
        +.016*cos(4.683*y+1.299*x-.295*sin(1.567*x))+.0097*sin(7.972*y-.827*x+.97*sin(.71*y-.93*x))
        +.007*sin(6.3*y+4.23*x)+.005*sin(12*y-3.1*x);
      const ph=2.21*d+.92*sin(.76*x-.11*y)+.146*sin(2.42*x+1);
      return -.872+max(.08,ease((d+1.2)/7))*h+(.043*sin(ph)+.013*sin(ph*2)+.0087*cos(ph*3-1))*(1-ease((d-1)/8));
    }
    const remap=(t,a,b,step,n)=>{
      const k=step*n;
      if(!step)return a+t*(b-a);
      const s=a<0?-1:1,u=a<0?1-t:t,lo=min(abs(a),abs(b)),hi=max(abs(a),abs(b));
      return s*(lo+k*u+(hi-lo-k)*Math.pow(u,3.28));
    };
    const buffers=[],out=[];
    for(const [sea,nx,ny,x0,y0,x1,y1,mid,sx,sy] of evt.data){
      const count=nx*ny;
      const position=new Float32Array(3*count),normal=new Int16Array(3*count),uv=new Float32Array(2*count),matId=new Uint16Array(count);
      const index=new (count>=65535?Uint32Array:Uint16Array)((nx-1)*(ny-1)*6);
      const f=sea?water:level,e=sea?.031:.025,dx=sea&&max(abs(x0),abs(x1))>100?.19:0,dy=sea&&max(abs(y0),abs(y1))>100?.186:0;
      matId.fill(mid);
      let m=0,t=0;
      for(let j=0;j<ny;j++){
        const y=remap(j/(ny-1),y0,y1,dy,sy-1);
        for(let i=0;i<nx;i++,m++){
          const x=remap(i/(nx-1),x0,x1,dx,sx-1),z=f(x,y);
          position[3*m]=x;position[3*m+1]=y;position[3*m+2]=z;
          const damp=sea?1.-ease((max(abs(x),abs(y))-73.)/280.)*.82:1.;
          const a=(f(x-e,y)-f(x+e,y))*(damp/(2*e)),b=(f(x,y-e)-f(x,y+e))*(damp/(2*e));
          const r=32767/Math.sqrt(a*a+b*b+1.);
          normal[3*m]=Math.round(a*r);normal[3*m+1]=Math.round(b*r);normal[3*m+2]=Math.round(r);
          if(sea){
            uv[2*m]=min(1,max(-.07,z-level(x,y)));uv[2*m+1]=max(0,(z+.872)*2.65+.22);
          }else{
            const u=x+.184*sin(y*.73)+.063*cos(2.44*x),v=y+.267*sin(.35*x)+.12*cos(1.53*y+x*.15);
            uv[2*m]=u+.092*v;uv[2*m+1]=v-.092*u;
          }
          if(i===nx-1||j===ny-1)continue;
          index[t++]=m;index[t++]=m+1;index[t++]=m+nx+1;
          index[t++]=m;index[t++]=m+nx+1;index[t++]=m+nx;
        }
      }
      out.push({position,normal,uv,matId,index});
      buffers.push(position.buffer,normal.buffer,uv.buffer,matId.buffer,index.buffer);
    }
    postMessage(out,buffers);
  }
  function lens(name){
    if(name==='LC_Far'&&following){const task=following;following=null;return task}
    return loadMesh(name);
  }
  function loadMesh(name){
    return LocalIsland.get(name).then(binary=>new Promise((resolve,reject)=>{
      decoder.decodeDracoFile(binary,resolve,
        {position:0,normal:1,uv:2,skinIndex:3,skinWeight:4},
        {position:'Float32Array',normal:'Float32Array',uv:'Float32Array',skinIndex:'Uint8Array',skinWeight:'Uint16Array'},null,reject);
    })).then(g=>{g.attributes.skinWeight.normalized=true;return g});
  }
  return {decoder,unpack,lens,preheat};
})();
