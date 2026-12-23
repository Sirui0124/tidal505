/* A portable broadcast desk on the seafront. Dimensions in metres. */
'use strict';
const CampRadio=(()=>{
  const x=-35.04,y=-22.25,w=.55,d=1.07;
  // The counter is seasonal. Detour only the affected route segments and keep
  // the island's original raster intact when this group is out of season.
  function obstacle(group,p,x,y,w,d){
    const base={...p},r=p.rad;
    const gap=(a,b)=>Math.max(Math.abs(a-x)-w,Math.abs(b-y)-d);
    function project(a,b,m){
      const u=a-x,v=b-y;
      if(gap(a,b)<m){
        if(Math.abs(u)-w>Math.abs(v)-d)a=x+(Math.sign(u)||1)*(w+m);
        else b=y+(Math.sign(v)||1)*(d+m);
      }
      return {x:a,y:b};
    }
    function hit(a,b,m){
      let lo=0,hi=1;
      for(const k of ['x','y']){
        const u=a[k]-(k==='x'?x:y),v=b[k]-a[k],h=m+(k==='x'?w:d);
        if(Math.abs(v)<1e-8){if(Math.abs(u)>h)return Infinity;continue}
        lo=Math.max(lo,-u/v-h/Math.abs(v));hi=Math.min(hi,-u/v+h/Math.abs(v));
        if(lo>hi)return Infinity;
      }
      return lo;
    }
    const corners=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>({x:x+i*(w+.43),y:y+j*(d+.43)}));
    const options=corners.flatMap((a,i)=>[[a],[a,corners[(i+1)%4]],[a,corners[(i+3)%4]]]);
    p.clearance=(a,b)=>group.visible?Math.min(base.clearance(a,b),gap(a,b)):base.clearance(a,b);
    p.open=(a,b,m=r)=>p.clearance(a,b)>=m;
    p.nearest=(a,b,m=.33,max)=>{
      const q=group.visible?project(a,b,m+.002):{x:a,y:b};
      return base.nearest(q.x,q.y,m,max);
    };
    p.step=(a,dx,dy)=>{
      if(!group.visible||gap(a.x,a.y)>.34+Math.abs(dx)+Math.abs(dy))return base.step(a,dx,dy);
      const b={...a},n=Math.ceil(Math.hypot(dx,dy)/.073);
      for(let i=0;i<n;i++){
        base.step(a,dx/n,dy/n);
        Object.assign(a,project(a.x,a.y,r+.002));
      }
      return p.dist(a,b);
    };
    p.boom=(a,b)=>{
      const len=base.boom(a,b);
      if(!group.visible)return len;
      return Math.min(len,Math.max(.16,hit(a,b,.097)*Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)-.14));
    };
    p.line=(a,b,m=r+.021)=>base.line(a,b,m)&&(!group.visible||hit(a,b,m)>1);
    p.find=(a,b)=>{
      if(!group.visible||!a||!b)return base.find(a,b);
      const out=[];
      for(const dest of base.find(a,project(b.x,b.y,.34))){
        if(hit(a,dest,r)<=1){
          let best=Infinity,via;
          for(const route of options){
            let cost=0,q=a;
            for(const v of [...route,dest]){
              if(!p.line(q,v,r)){cost=Infinity;break}
              cost+=p.dist(q,v);q=v;
            }
            if(cost<best){best=cost;via=route}
          }
          if(!via)return [];
          out.push(...via);
        }
        out.push(dest);a=dest;
      }
      return out;
    };
  }
  function mount(W,paths){
    const T=HH,group=new T.Group(),half=Math.PI/2;
    group.position.set(x,y,.002);group.name='Seafront FM';group.visible=false;
    const blue=0x087475,ink=0x112632,dark=0x111a25,gold=0xd5a360,red=0xd83a2c,cream=0xfff1ce,metal=0xb8c3c4;
    const {add,box,bar,mesh,q,axis,sphere}=CampProps.batch();
    function panel(bg,draw){
      const cv=document.createElement('canvas');cv.width=512;cv.height=192;
      const a=cv.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,512,192);
      a.textAlign='center';a.textBaseline='middle';
      draw((title,b,size,color='#fff2cf')=>{
        a.fillStyle=color;a.font='900 '+size+'px Arial, "Microsoft YaHei", sans-serif';a.fillText(title,256,b,472);
      },a);
      const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      return new T.MeshBasicMaterial({map});
    }
    function sign(mat,a,b,z,l,h,yaw=half){
      const mesh=new T.Mesh(new T.PlaneGeometry(l,h),mat);
      mesh.position.set(a,b,z);mesh.rotation.set(half,0,yaw,'ZXY');group.add(mesh);
    }
    const logo=panel('#085052',text=>{text('海 边 电 台',72,89);text('T I D E   5 0 5    /    F M',152,34,'#fbd892')});
    const on=panel('#bc2823',text=>text('●  ON AIR',103,99,'#fffbdf'));
    // Slatted case, brass edge guards, timber worktop and striped canvas canopy.
    box(ink,0,0,.458,.926,2,.91);
    for(let i=0;i<18;i++){
      const b=(i-8.5)*.11;
      for(const f of [-1,1])box(i%3?blue:0x136a6d,f*.48,b,.481,.035,.103,.764);
    }
    for(const z of [.1,.865])box(gold,0,0,z,1.01,2.023,.042);
    for(const f of [-1,1]){
      box(blue,0,f*1.015,.483,.982,.054,.736);
      sign(logo,0,f*1.046,.5,.872,.327,f>0?Math.PI:0);
      const b=f*.942;
      bar(ink,.036,-.427,b,.952,-.427,b,2.352);
      for(const z of [1.012,2.176])bar(gold,.042,-.427,b,z-.061,-.427,b,z+.061);
      bar(ink,.023,-.427,b,1.938,.194,b,2.45);
      bar(ink,.022,-.427,b,2.361,.667,b,2.361);
      for(const k of [-1,1])box(gold,k*.441,f*1.045,.489,.014,.011,.575);
      box(ink,0,f*1.118,2.266,1.182,.084,.304);
      sign(on,0,f*1.165,2.265,.861,.261,f>0?Math.PI:0);
    }
    box(0x995c35,0,0,.927,1.063,2.119,.106);
    box(gold,0,0,.968,1.077,2.126,.019);
    box(0xbe865c,0,0,.984,1.062,2.108,.026);
    box(ink,.616,0,2.183,.068,.972,.282);
    sign(on,.653,0,2.184,.912,.239);
    sign(logo,.503,0,.466,1.576,.592);
    sign(logo,-.503,0,.466,1.576,.592,-half);
    for(let j=0;j<13;j++){
      const b=(j-6)*.183,t=j%2?0x008883:cream;
      for(const f of [-1,1]){
        box(t,f*.343,b,2.493,.711,.183,.062,q.setFromAxisAngle(axis,f*.244));
        bar(t,.081,f*.681,b-.0915,2.341,f*.681,b+.0915,2.341);
      }
    }
    box(ink,0,0,2.586,.043,2.403,.052);
    // Monitor speakers and a small mixing console.
    for(const f of [-1,1]){
      box(ink,-.172,f*.73,1.183,.307,.287,.372);
      for(const [z,r] of [[1.129,.097],[1.291,.041]]){
        bar(gold,r,-.02,f*.73,z,.002,f*.73,z);
        bar(dark,r*.89,0,f*.73,z,.009,f*.73,z);
        add(sphere,metal,.011,f*.73,z,r*.31,r*.31,r*.31);
      }
    }
    box(ink,.203,.409,1.034,.482,.433,.076);
    for(let j=0;j<8;j++){
      const b=.228+j*.05;
      box(metal,.297,b,1.074,.191,.006,.004);
      box(j%3?cream:red,.294+.051*Math.sin(8*j),b,1.086,.026,.033,.021);
      for(let i=0;i<3;i++)bar(i?metal:gold,.016,.046+i*.048,b,1.073,.046+i*.048,b,1.1);
    }
    box(dark,-.28,.04,1.232,.064,.78,.424);
    sign(panel('#14242e',(text,a)=>{
      text('●   R E C    /    T I D E    5 0 5',31,26,'#ff8562');
      for(let i=0;i<116;i++){
        const h=6+55*Math.abs(Math.sin(i*.17)*Math.cos(i*.81));
        a.fillStyle=i<77?'#43efb4':'#47838a';a.fillRect(24+i*4,111-h,3,h*2);
      }
    }),-.245,.04,1.232,.739,.384);
    box(cream,.231,-.496,1.003,.381,.278,.009);
    for(let i=0;i<9;i++)box(ink,.126+.023*i,-.496,1.009,.004,.207,.003);
    bar(blue,.009,.135,-.653,1.01,.36,-.676,1.01);
    // Jointed broadcast arm, shock cradle and a red foam microphone.
    const points=[[-.064,-.538,1],[-.064,-.538,1.252],[.314,-.279,1.699],[.61,-.04,1.459]];
    points.forEach(([a,b,z],i)=>{
      add(sphere,ink,a,b,z,.037,.037,.037);
      if(i)bar(dark,.021,...points[i-1],a,b,z);
    });
    bar(gold,.035,.609,-.042,1.448,.707,0,1.567);
    bar(ink,.052,.637,-.026,1.486,.714,0,1.579);
    add(sphere,red,.735,0,1.611,.071,.072,.082);
    box(cream,.68,-.025,1.531,.126,.144,.082);
    for(const f of [-1,1])sign(on,.68,-.025+f*.073,1.531,.112,.05,f>0?Math.PI:0);
    // Headphones hanging next to the mixer.
    bar(ink,.079,.24,.827,1,.24,.827,1.018);
    bar(metal,.01,.24,.827,1.014,.24,.827,1.281);
    add(new T.TorusGeometry(.11,.015,7,22,Math.PI),ink,.24,.827,1.173,1,1,1,q.setFromAxisAngle(new T.Vector3(1,0,0),half));
    for(const k of [-1,1]){
      bar(ink,.058,.24+k*.062,.827,1.164,.24+k*.125,.827,1.164);
      bar(gold,.047,.24+k*.126,.827,1.164,.24+k*.137,.827,1.164);
    }
    group.add(mesh());
    W.scenery.add(group);obstacle(group,paths,x,y,w,d);
    return {group,block:{x,y,w:2*w,d:2*d},mic:[x+.735,y,1.613]};
  }
  return {mount,obstacle};
})();

