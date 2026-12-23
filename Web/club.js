/* These rooms are built once on demand. All coordinates are in metres,
   with +Z up and +Y facing the stage. One batch per finish and cutaway. */
'use strict';
const CampClub=(()=>{
  const T=HH,V=T.Vector3,pi=Math.PI,half=pi/2;
  const dark=0x151721,steel=0x939cab,ink=0x282c38,white=0xfff8e2,gold=0xffaf35,
    rose=0xff3892,ice=0x3be9ff;
  function build(key,group,lamp,roomTime){
    const gym=key==='gym',dining=key==='meal',accent=gym?gold:ice;
    const block=[],meshes=[],parts=new Map(),batches=new Map(),surfaces=[];
    const plan={block,tight:true},metal=1,led=2,wood=3;
    let area='',seed=404;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const solid=(x,y,w,d,tag='desk')=>block.push({x,y,w,d,tag,r:0});
    const finishes=[
      new T.MeshStandardMaterial({vertexColors:true,roughness:.69}),
      new T.MeshStandardMaterial({vertexColors:true,roughness:.33,metalness:.47}),
      new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.3,2.3,2.3)})
    ];
    if(gym||dining){
      // One narrow, repeating oak grain for the slats, locker doors and seat.
      const map=image(256,512,(a,w,h)=>{
        a.fillStyle='#ffffff';a.fillRect(0,0,w,h);
        for(let j=0;j<440;j++){
          const u=random()*w,phi=random()*6.28;
          a.strokeStyle='rgba(87,44,9,'+(.027+random()*.24)+')';a.lineWidth=.28+random()*1.51;
          a.beginPath();
          for(let i=0;i<=48;i++){
            const t=i/48;
            a.lineTo(u+Math.sin(phi+t*2*pi)*.82+Math.sin(phi+6*pi*t)*.47,t*h);
          }
          a.stroke();
        }
      });
      map.wrapS=map.wrapT=T.RepeatWrapping;
      finishes.push(new T.MeshStandardMaterial({vertexColors:true,map,roughness:.51}));
    }
    function mount(g,m,wall=area,cast=false){
      const o=new T.Mesh(g,m);o.name=(dining?'meal_':'club_')+wall;
      o.receiveShadow=true;o.castShadow=cast;
      o.userData.flags={cut:wall,clearance:wall==='east'?.25:wall==='west'?.47:wall==='north'?.28:.36};
      if(wall==='top')o.userData.flags.height=3.61;
      group.add(o);meshes.push(o);return o;
    }
    // Transform indexed primitives on the CPU at entry, then submit static geometry.
    const v=new V(),s=new V(),c=new T.Color(),m=new T.Matrix4(),n=new T.Matrix3(),
      q=new T.Quaternion(),e=new T.Euler(),up=new V(0,1,0);
    function shape(g,t,x,y,z,w,d,h,f=0,rot=0){
      const id=area+f;
      let a=batches.get(id);
      if(!a)batches.set(id,a={area,f,pos:[],norm:[],rgb:[],idx:[]});
      const base=a.pos.length/3,{position,normal}=g.attributes;
      m.compose(v.set(x,y,z),rot.isQuaternion?rot:q.setFromEuler(e.set(0,0,rot)),s.set(w,d,h));
      n.getNormalMatrix(m);c.setHex(t);
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(m);
        a.pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(normal,i).applyNormalMatrix(n);
        a.norm.push(v.x,v.y,v.z);a.rgb.push(c.r,c.g,c.b);
      }
      for(const i of g.index.array)a.idx.push(i+base);
    }
    const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,18,12),pipe=new T.CylinderGeometry(1,1,1,16);
    const box=(t,x,y,z,w,d,h,f,r)=>shape(cube,t,x,y,z,w,d,h,f,r);
    function soft(t,x,y,z,w,d,h,r,f){
      // Project the eight corners to a smaller box plus radius for soft edges.
      const id=[w,d,h,r].join('_');
      if(!parts.has(id)){
        const g=new T.BoxGeometry(w,d,h,5,5,5),{position:p,normal:b}=g.attributes;
        const inner=new V(w/2-r,d/2-r,h/2-r),lo=inner.clone().negate();
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i);
          for(const a of ['x','y','z']){
            const l=inner[a]+r,u=Math.round((v[a]/l+1)*2.5);
            v[a]=[ -l,-l+.29*r,-l+r,l-r,l-.29*r,l ][u];
          }
          s.copy(v).clamp(lo,inner);
          v.sub(s).normalize();b.setXYZ(i,v.x,v.y,v.z);s.addScaledVector(v,r);p.setXYZ(i,s.x,s.y,s.z);
        }
        parts.set(id,g);
      }
      shape(parts.get(id),t,x,y,z,1,1,1,f);
    }
    function rod(t,r,x,y,z,X,Y,Z,f=metal){
      v.set(X-x,Y-y,Z-z);const d=v.length();
      shape(pipe,t,(x+X)/2,(y+Y)/2,(z+Z)/2,r,d,r,f,q.setFromUnitVectors(up,v.normalize()));
    }
    const post=(t,x,y,z,r,h,f)=>rod(t,r,x,y,z-h/2,x,y,z+h/2,f);
    const orb=(t,x,y,z,w,d=w,h=w,f=0)=>shape(ball,t,x,y,z,w,d,h,f);
    function ring(t,x,y,z,r,l,flat=false,f=led){
      const id='o'+r+'_'+l;
      if(!parts.has(id))parts.set(id,new T.TorusGeometry(r,l,6,40));
      shape(parts.get(id),t,x,y,z,1,1,1,f,q.setFromEuler(e.set(flat?0:half,0,0)));
    }
    function image(w,h,draw){
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      draw(canvas.getContext('2d'),w,h);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
    }
    function text(a,title,x,y,size,tint,max,style='900'){
      a.fillStyle=tint;a.textAlign='center';a.textBaseline='middle';
      a.font=style+' '+size+'px Arial, "Microsoft YaHei", sans-serif';a.fillText(title,x,y,max);
    }
    function screen(map,x,y,z,w,h,yaw=0,tilt=half,bright=1){
      let mat=surfaces.find(m=>m.map===map);
      if(!mat){mat=new T.MeshBasicMaterial({map,color:new T.Color(bright,bright,bright)});surfaces.push(mat)}
      const o=mount(new T.PlaneGeometry(w,h),mat);
      o.position.set(x,y,z);o.rotation.set(tilt,0,yaw,'ZXY');return o;
    }
    function badge(title,sub,tint='#fff0c8'){
      return image(768,192,a=>{
        a.fillStyle='#141721';a.fillRect(0,0,768,192);
        for(const i of [0,1,2]){
          a.fillStyle=tint;a.beginPath();a.moveTo(27+i*29,142);a.lineTo(70+i*29,49);a.lineTo(89+i*29,49);a.lineTo(46+i*29,142);a.fill();
        }
        text(a,title,438,78,106,'#fffbf1',538,'italic 900');text(a,sub,429,149,28,tint,524);
      });
    }
    function drink(x,y,z,t=gold){
      post(0xd6dfec,x,y,z+.12,.044,.24);post(t,x,y,z+.12,.045,.121,0);
      post(dark,x,y,z+.246,.045,.019);post(white,x,y,z+.266,.024,.022);
    }
    function room(){
      const wall=gym?0x323944:0x25243b;
      area='top';box(dark,0,0,4.1,10,9,.2);
      for(let i=-5;i<=5;i++)box(ink,0,i*.8,3.95,10,.065,.1);
      for(const x of [-3.37,-1.21,1.21,3.37]){
        box(0x393943,x,0,3.8,.17,8.95,.16,metal);
        for(let i=-3;i<=3;i++){
          box(gym?white:x<0?rose:ice,x,i*1.18,3.709,.088,1.06,.024,led);
          box(steel,x,i*1.18,3.91,.031,.04,.16,metal);
        }
      }
      area='south';box(wall,0,-4.56,2,10,.12,4);
      for(const i of [-1,1]){
        box(0x10131d,i*.49,-4.463,1.22,.971,.076,2.44);
        box(0x4f5763,i*.49,-4.407,1.22,.92,.05,2.37,metal);
        box(0x19253d,i*.49,-4.377,1.59,.48,.029,1.08);
        box(steel,i*.49,-4.319,1.02,.795,.09,.072,metal);
        for(let j=0;j<15;j++)box(j%2?wall:ink,i*(1.17+j*.26),-4.471,1.74,.23,.073,3.47);
        box(accent,i*2.98,-4.421,.14,4,.026,.025,led);
      }
      screen(image(384,88,a=>{a.fillStyle='#117752';a.fillRect(0,0,384,88);text(a,'出 口   EXIT',192,47,62,'white',348)}),0,-4.36,2.68,1.04,.238,pi,half,1.45);
      area='north';box(wall,0,4.56,2,10,.12,4);
      box(ink,0,4.458,3.78,10,.21,.32);box(accent,0,4.32,3.619,9.85,.065,.025,led);
      area='west';box(wall,-5.06,0,2,.12,9,4);
      // Numbered storage lockers in the gym, acoustic fins and records in the lounge.
      if(gym){
        solid(-4.81,-1.2,.38,5.32,'bed');
        box(dark,-4.86,-1.2,1.33,.36,5.31,2.66);
        for(let i=0;i<11;i++)for(let j=0;j<2;j++){
          const y=-3.59+i*.478,z=.715+j*1.26;
          box(i%2?0x6b4b37:0x8d654e,-4.65,y,z,.062,.466,1.248,wood);
          box(dark,-4.601,y-.149,z,.043,.09,.178,metal);
          box(gold,-4.577,y-.149,z+.03,.01,.017,.04,led);
          for(let k=0;k<3;k++)box(dark,-4.615,y,z-.45-k*.035,.012,.259,.013);
        }
        const tags=image(1024,488,(a,w,h)=>{
          for(let i=0;i<11;i++)for(let j=0;j<2;j++){
            const x=(i+.5)*w/11,y=(j+.2)*h/2;
            a.fillStyle='#27242b';a.fillRect(x-20,y-11,40,22);
            text(a,String(i+1+j*11).padStart(2,'0'),x,y+1,16,'#e5c899',27);
          }
        });
        const labels=screen(tags,-4.612,-1.2,1.345,5.258,2.52,half);
        labels.material.alphaTest=.5;
        box(0xffd398,-4.65,-1.2,2.683,.035,5.21,.032,led);
        screen(badge('LOCKERS','T I D E    /    5 0 5'),-4.967,-1.2,3.089,2.4,.6,half);
      }else{
        for(let i=0;i<53;i++)box(i%3?0x3c2d48:0x302447,-4.939,-4.422+i*.17,1.82,.135,.085,3.64);
        for(const y of [-3.62,-2.31,-1,.31,1.62]){
          box(ink,-4.81,y,1.82,.09,1.06,1.12,metal);
          rod(0x12111a,.424,-4.763,y,1.82,-4.739,y,1.82);
          for(let j=1;j<=6;j++)rod(j===6?rose:j%2?0x242232:dark,.426-j*.049,-4.74+j*.004,y,1.82,-4.736+j*.004,y,1.82,j===6?led:metal);
          rod(white,.025,-4.718,y,1.82,-4.71,y,1.82);
        }
        for(const z of [.25,3.02])box(rose,-4.87,0,z,.07,8.94,.018,led);
        screen(badge('VINYL','T I D E    5 0 5    /    唱 片 架','#ff81c2'),-4.828,-1,2.682,1.785,.446,half);
      }
      area='east';
      // Frame the ocean outside the window even when a cutaway exposes the
      // edge of the set in the corner of a wide shot.
      for(const sign of [-1,1])box(0x0b0e16,5.03,sign*12.5,2,.125,16,4);
      // The actual island sky, palms and water remain visible between mullions.
      for(const z of [.43,3.72])box(wall,5.03,0,z,.135,9,z<1?.86:.56);
      for(let i=-3;i<=3;i++)box(dark,4.984,i*1.48,2.15,.183,.103,2.65,metal);
      for(const z of [.885,3.42])box(ink,4.98,0,z,.218,9,.08,metal);
      box(accent,4.869,0,.83,.028,8.94,.03,led);
      for(let i=0;i<5;i++)box(0x555566,4.92,0,3.34-i*.083,.115,8.91,.044,metal);
      area='';
    }
    function fitness(){
      area='north';
      for(let i=0;i<72;i++){
        const t=[0x9a6846,0xad7a54,0x855434,0xb5805d][i%4];
        box(t,(i-35.5)*.139,4.439,1.855,.115,.124,3.71,wood);
      }
      box(dark,-2,4.322,2.5,4.75,.126,1.318);
      screen(badge('MOVE','T I D E    5 0 5     /     T R A I N I N G    C L U B','#f9b635'),-2,4.251,2.5,4.61,1.153,0,half,1.31);
      for(const z of [1.786,3.204])box(gold,-2,4.28,z,4.76,.039,.019,led);
      screen(badge('STRETCH','0 2    /    拉   伸   区','#f9b635'),2.34,4.351,2.49,2.86,.715);
      area='';
      const monitor=image(384,194,a=>{
        a.fillStyle='#141c23';a.fillRect(0,0,384,194);
        text(a,'06:43',104,48,50,'white',140);text(a,'8.0 km/h',283,48,38,'#fcd14f',153);
        for(let i=0;i<35;i++){
          a.fillStyle=i<15?'#ffcb52':'#2c6074';a.fillRect(16+i*10,155,7,-12-55*Math.abs(Math.sin(i*.24)));
        }
        text(a,'P A C E      /      C A R D I O',192,175,14,'#a9dce7',300);
      });
      for(const x of [-3.42,-2,-.58]){
        solid(x,2.237,1.069,2.048);solid(x,2.994,1.092,.661,'camera');
        soft(ink,x,2.25,.113,.99,2.05,.158,.06,metal);
        // Narrow rubber treads, exposed rear roller and safety strips.
        box(0x14151b,x,2.142,.184,.691,1.861,.018);
        for(let i=0;i<35;i++)box(0x1d1e24,x,1.26+i*.049,.193,.664,.013,.002);
        rod(0x4a4c55,.076,x-.365,1.218,.116,x+.365,1.218,.116);
        for(const sign of [-1,1]){
          const t=x+sign*.434;
          soft(0x464855,t,2.218,.163,.17,2.081,.104,.032,metal);
          box(gold,t-sign*.05,2.14,.216,.013,1.72,.004);
          for(const y of [1.35,3.096])post(dark,t,y,.044,.058,.088);
          rod(steel,.057,t,3.11,.188,t,2.806,1.269);
          rod(dark,.047,t,2.76,1.107,t,2.176,1.01);
          rod(ink,.05,t,2.5,1.064,t,2.176,1.01);
          rod(gold,.051,t,2.209,1.016,t,2.176,1.01);
          rod(ink,.055,t,2.812,1.242,x,2.86,1.191);
          for(const y of [1.256,2.956])post(steel,t,y,.217,.017,.008);
        }
        soft(0x282b31,x,3.046,.263,1,.504,.182,.063);
        box(gold,x,2.791,.291,.309,.009,.021);
        soft(dark,x,2.818,1.166,.972,.277,.144,.051);
        for(const sign of [-1,1]){
          post(0x09111b,x+.367*sign,2.803,1.244,.065,.028);
          post(steel,x+.367*sign,2.803,1.26,.056,.006);
          post(dark,x+.367*sign,2.803,1.264,.047,.008);
        }
        soft(0x111319,x,2.866,1.404,.609,.104,.354,.04,metal);
        screen(monitor,x,2.812,1.408,.534,.271,0,half,1.54);
        for(let j=0;j<7;j++)post(j===3?0xd93a2c:j===4?0x69e6b6:0x677182,x+.058*(j-3),2.727,1.244,.024,.018);
      }
      // Three roll-out mats can be walked across. Raised props stay by the wall.
      for(const x of [1.086,2.16,3.234]){
        const tint=x>2&&x<3?0xb2733a:0x354453;
        box(tint,x,.782,.005,.864,2.046,.01);
        for(const i of [-1,1])box(0xe5c492,x+.39*i,.782,.011,.005,1.956,.002);
        for(let i=0;i<5;i++)box(0xe5c492,x,-.098+i*.046,.011,.044+i*.048,.008,.002);
        rod(tint,.089,x-.433,1.821,.09,x+.433,1.821,.09,0);
        for(const s of [-1,1])rod(ink,.093,x+s*.259,1.821,.09,x+s*.338,1.821,.09,0);
      }
      solid(2.16,1.848,3.075,.183);
      // Storage rack, paired hand weights, medicine balls and towel rolls.
      solid(2.219,3.651,3.206,1.15,'stand');
      for(const x of [.775,3.66]){
        for(const y of [3.267,3.756])box(steel,x,y,.756,.065,.082,1.515,metal);
        box(ink,x,3.517,.052,.19,.932,.105,metal);
      }
      for(let i=0;i<3;i++){
        const z=.278+.393*i;
        box(ink,2.218,3.5,z,3.07,.587,.067,metal);
        for(const y of [3.28,3.73])box(steel,2.218,y,z+.049,3.064,.041,.053,metal);
        for(let j=0;j<8;j++){
          const x=.982+.353*j,r=.123-i*.014;
          rod(steel,.027,x,3.272,z+r+.075,x,3.773,z+r+.075);
          for(const y of [3.348,3.681])rod(dark,r,x,y-.067,z+r+.075,x,y+.067,z+r+.075,0);
          rod(j%4<2?gold:steel,.042,x,3.269,z+r+.075,x,3.284,z+r+.075);
        }
      }
      for(let j=0;j<3;j++){
        const x=-4.468;
        orb([0xa46231,0x526877,0x332d38][j],x,3.19-j*.783,.353,.708);
        ring(dark,x,3.19-j*.783,.353,.353,.009,true,0);
        ring(dark,x,3.19-j*.783,.353,.353,.009,false,0);
      }
      solid(-4.471,2.44,.742,2.32,'chair');
      solid(4.485,-1.68,.746,2.486,'chair');
      for(const y of [-2.717,-.643]){
        for(const x of [4.249,4.711])post(ink,x,y,.221,.035,.43);
        box(steel,4.48,y,.32,.604,.073,.064,metal);
      }
      for(let i=0;i<5;i++)soft(i%2?0xb78354:0xc48e60,4.193+i*.141,-1.68,.422,.123,2.468,.076,.017,wood);
      for(let i=0;i<3;i++)soft(i===2?0x6992a5:white,4.477,-.819,.49+i*.054,.454,.437,.06,.025);
      drink(4.61,-2.672,.462);
    }
    function live(){
      area='north';
      // Pleated curtains and a pair of nested illuminated portals.
      for(let i=0;i<=42;i++){
        const x=-4.842+i*.139;
        post(i%2?0x4a193a:0x712951,x,4.371,1.87,.089,3.724,0);
      }
      for(const s of [-1,1])for(let j=0;j<2;j++){
        const x=-1.95+s*(2.213+j*.187),z=3.228+j*.164;
        post(j?rose:ice,x,4.15,.5*z,.017,z,led);
        rod(j?rose:ice,.017,x,4.15,z,-1.95,4.15,z,led);
      }
      const sign=image(864,338,(a,w,h)=>{
        const bg=a.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#181131');bg.addColorStop(.5,'#2d1448');bg.addColorStop(1,'#161135');
        a.fillStyle=bg;a.fillRect(0,0,w,h);
        for(let j=0;j<280;j++){
          a.fillStyle=random()>.5?'#77468c':'#4c477c';a.fillRect(random()*w,random()*h,2,2);
        }
        a.shadowBlur=26;a.shadowColor='#fe2f95';
        a.save();a.translate(420,147);a.rotate(-.063);
        text(a,'Night Live',0,0,151,'#ff72c9',758,'italic 900');a.shadowBlur=7;
        text(a,'Night Live',0,0,151,'#ffdde6',758,'italic 900');a.restore();
        a.shadowColor='#05ebff';a.shadowBlur=13;
        text(a,'★   潮 汐   5 0 5    /    开 放 麦   ★',432,269,32,'#8efdff',632);
      });
      box(dark,-1.95,4.118,2.239,3.782,.091,1.532,metal);
      screen(sign,-1.95,4.067,2.239,3.688,1.444,0,half,1.64);
      area='';
      solid(-1.95,3.147,5.16,2.486);
      soft(0x282333,-1.95,3.147,.085,5.16,2.486,.17,.066,metal);
      box(0x4e394a,-1.95,3.148,.173,5.073,2.425,.014);
      box(rose,-1.95,1.896,.106,4.982,.022,.025,led);
      for(const x of [-4.49,.59])box(ice,x,3.113,.114,.027,2.306,.019,led);
      ring(0xad7393,-1.95,2.68,.183,.58,.007,true,metal);
      // Paired PA stacks, with visible baskets, cones and dust caps.
      for(const x of [-4.056,.156]){
        solid(x,3.189,.786,.797,'camera');
        for(let j=0;j<2;j++){
          const z=.55+j*.704;
          soft(0x151422,x,3.209,z,.677,.613,.693,.034);
          rod(0x383948,.278,x,2.858,z,x,2.917,z);
          ring(j?rose:ice,x,2.85,z,.248,.008);
          rod(0x11121b,.221,x,2.842,z,x,2.895,z);
          ring(0x434255,x,2.835,z,.184,.012,false,0);
          orb(ink,x,2.831,z,.172,.112,.172,metal);
          for(const i of [-1,1])for(const k of [-1,1])rod(steel,.011,x+i*.283,2.888,z+k*.287,x+i*.283,2.919,z+k*.287);
        }
      }
      // The 18 cm riser puts the microphone capsule 1.77 m above the floor.
      const x=-1.95,y=2.23;
      post(dark,x,y,.198,.162,.034);post(steel,x,y,.914,.014,1.428);
      for(const z of [.24,.986,1.624])post(ink,x,y,z,.023,.089);
      rod(dark,.028,x,y-.087,1.596,x,y+.085,1.744);
      rod(steel,.029,x,y+.058,1.722,x,y+.073,1.738);
      orb(0xb5bcc8,x,y+.101,1.77,.083,.087,.089,metal);
      ring(ink,x,y+.101,1.77,.043,.0027,true,metal);
      for(const u of [-3.37,-.532]){
        post(ink,u,3.71,.277,.169,.193);
        rod(u<-2?rose:ice,.127,u,3.71,.347,u,3.738,.474,led);
      }
      // Two cabinets sharing a rhythm chart, with physical control decks.
      const game=image(480,608,(a,w,h)=>{
        const bg=a.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#17225e');bg.addColorStop(.55,'#441357');bg.addColorStop(1,'#161428');
        a.fillStyle=bg;a.fillRect(0,0,w,h);
        text(a,'BEAT ★ 505',240,55,55,'#cfefff',396,'italic 900');
        text(a,'S T A G E    0 1',240,113,23,'#ff77d0',311);
        for(let i=0;i<5;i++){
          const tint=['#fa5ca9','#56dcff','#fed760','#75effd','#ea68fe'][i];
          a.fillStyle='#ffffff20';a.fillRect(52+80*i,164,4,377);a.fillStyle=tint;a.shadowBlur=14;a.shadowColor=tint;
          for(let j=0;j<3;j++)a.fillRect(57+80*i,168+random()*302,63,13);
          a.fillRect(57+80*i,506,63,35);a.shadowBlur=0;
        }
        text(a,'T A P   T O   P L A Y',240,577,20,'#97fdff',397);
      });
      const topper=badge('BEAT','M U S I C    /    A R C A D E','#80fcff');
      solid(3.169,3.451,2.523,1.429,'bed');
      for(const u of [2.55,3.785]){
        const hue=u<3?ice:rose;
        soft(0x26223e,u,3.637,1.083,1.13,1.024,2.166,.077,metal);
        box(ink,u,3.103,1.509,.978,.129,1.161);
        const display=screen(game,u,3.034,1.524,.792,1.004,0,half,1.37);
        // Scroll only the note lanes on the GPU. No per-frame canvas uploads.
        display.material.customProgramCacheKey=()=>'club-note-lanes';
        display.material.onBeforeCompile=shader=>{
          shader.uniforms.clubTime=roomTime;
          shader.fragmentShader='uniform float clubTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
            vec2 clubUV=vMapUv;
            if(clubUV.y>.18&&clubUV.y<.72)
              clubUV.y=.18+mod(clubUV.y-.18+clubTime*.27,.54);
            diffuseColor*=texture2D(map,clubUV);
          `);
        };
        box(dark,u,3.18,2.241,1.157,.428,.329);
        screen(topper,u,2.958,2.244,1.05,.262,0,half,1.55);
        for(const sign of [-1,1]){
          box(hue,u+.516*sign,3.093,1.506,.029,.117,1.071,led);
          box(hue,u+.465*sign,3.115,.451,.018,.045,.672,led);
          for(const h of [.423,.632])rod(ink,.083,u+.333*sign,3.061,h,u+.333*sign,3.129,h);
        }
        soft(0x39374e,u,3.071,.914,1.147,.631,.138,.062);
        box(hue,u,2.745,.908,1.024,.023,.024,led);
        for(let i=0;i<5;i++){
          post(dark,u+.169*(i-2),2.93,.99,.075,.035);
          post([rose,ice,white,ice,rose][i],u+.169*(i-2),2.93,1.015,.064,.019,led);
        }
        box(steel,u,3.108,.617,.294,.04,.17,metal);box(dark,u,3.084,.648,.198,.01,.021);
      }
      area='north';
      screen(badge('PLAY','双   人   /   节   奏   挑   战','#ff9fcc'),3.099,4.436,3.002,2.708,.677);
      area='';
      // One continuous upholstered banquette. The centre cushion is the seat point.
      solid(4.418,-1.68,1.012,3.86,'chair');
      soft(0x362548,4.422,-1.68,.221,.975,3.86,.312,.076);
      soft(0x684476,4.827,-1.68,.609,.218,3.739,.922,.092);
      for(const y of [-3.459,.099])soft(0x744573,4.42,y,.521,.974,.251,.511,.097);
      for(let i=-1;i<=1;i++){
        const y=-1.68+1.091*i;
        soft(0x8b5175,4.314,y,.373,.844,1.084,.134,.065);
        soft(0x945a80,4.603,y,.752,.263,1.084,.625,.112);
        if(i)soft(i<0?0xc79b53:0x486993,4.392,y+.168*i,.693,.203,.552,.52,.092);
      }
      box(rose,3.924,-1.68,.136,.043,3.629,.021,led);
      // Wall-side drink ledge with a stack of records and a pair of takeaway cups.
      solid(-4.541,-2.707,.76,2.311,'stand');
      box(0x473146,-4.579,-2.697,.512,.686,2.197,1.024);
      soft(0xab6c58,-4.507,-2.697,1.071,.784,2.315,.096,.033);
      drink(-4.329,-2.097,1.121,rose);drink(-4.376,-2.364,1.121,ice);
      for(let i=0;i<5;i++)box(i%2?0x827da1:0xaa6570,-4.512,-3.177,1.135+i*.031,.444,.495,.03,0,i*.091);
    }
    function flooring(){
      // Contact shadows, woven rubber flecks and light spill share a single albedo.
      const map=image(1024,1024,(a,w,h)=>{
        a.fillStyle=dining?'#bbafa0':gym?'#49484b':'#413853';a.fillRect(0,0,w,h);
        for(let j=0;j<12;j++)for(let i=0;i<12;i++){
          a.fillStyle='rgba(255,245,214,'+(.045*random())+')';a.fillRect(i*w/12,j*h/12,w/12,h/12);
          a.strokeStyle=dining?'#593e292b':'#17131b6b';a.strokeRect(i*w/12,j*h/12,w/12,h/12);
        }
        if(gym){
          for(const x of [345,357,547,559]){
            a.fillStyle='#dbaa68';a.fillRect(x,70,2,914);
          }
          for(let i=0;i<41;i++){
            a.fillStyle='#e5c897';a.fillRect(566,64+22*i,i%5?6:14,2);
          }
          text(a,'T I D E   /   5 0 5',450,885,17,'#eec68d',161);
          text(a,'TRAINING',450,856,28,'#fbefcd',152,'italic 900');
        }
        const px=a.getImageData(0,0,w,h),data=px.data;
        for(let i=0;i<data.length;i+=4){
          const f=(random()-.51)*(gym?22:11)+(gym&&random()>.972?random()*61:0);
          data[i]+=f;data[i+1]+=f;data[i+2]+=f;
        }
        a.putImageData(px,0,0);
        a.translate(w/2,h/2);a.scale(w/10,-h/9);
        for(const b of block){
          // Offset the source rectangle off-canvas. Only the soft shadow is visible.
          a.shadowColor=dining?'#361a0c71':'#07040cd7';a.shadowBlur=22;a.shadowOffsetX=-2048;a.fillStyle='#110d18d8';
          a.fillRect(20+b.x-b.w*.45,b.y-b.d*.44,b.w*.9,b.d*.88);
        }
        a.shadowBlur=a.shadowOffsetX=0;
        const pool=(x,y,rx,ry,color)=>{
          a.save();a.translate(x,y);a.scale(rx,ry);
          const g=a.createRadialGradient(0,0,0,0,0,1);
          g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
          a.fillStyle=g;a.fillRect(-1,-1,2,2);a.restore();
        };
        if(dining){
          for(const x of [-2.87,2.87])pool(x,-1.25,1.57,2.75,'#ffcf9037');
        }else if(gym){
          for(const x of [-3.42,-2,-.58])pool(x,.98,.719,1.4,'#eaac5738');
          pool(4,1.219,2.5,3.5,'#ffe8ac34');
        }else{
          pool(-1.95,1.911,3.738,1.674,'#ff34917e');pool(2.55,2.721,1.1,2.242,'#21deff80');
          pool(3.785,2.721,1.1,2.242,'#ff39ac7a');pool(4,-1.68,.98,2.615,'#ff33ad68');
          pool(-4.79,-.529,1.4,4.66,'#ff33ae5a');
        }
      });
      const skirting=mount(new T.PlaneGeometry(40,80),dining?new T.MeshStandardMaterial({map,roughness:.65}):new T.MeshBasicMaterial({color:0x0d1020}));
      skirting.position.set(-15,0,dining?-.004:-.082);skirting.userData.flags.floor=true;
      const floor=mount(new T.PlaneGeometry(10,9),new T.MeshStandardMaterial({roughness:gym?.77:.46,map}));
      floor.userData.flags.floor=true;return floor;
    }
    if(dining){
      CampDining.furnish({group,cut:side=>area=side,solid,box,soft,orb,rod,post,ring,shape,screen,image,text,metal,wood,led,random});
    }else{
      room();if(gym)fitness();else live();
    }
    const floor=flooring();
    for(const b of batches.values()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));
      g.setIndex(b.idx);
      if(b.f===wood){
        const uv=[];
        for(let k=0;k<b.pos.length;k+=3){
          const x=b.pos[k],y=b.pos[k+1],z=b.pos[k+2];
          uv.push(b.area==='west'?2.4*y:2.6*x,b.area?z*.82:y);
        }
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      }
      mount(g,finishes[b.f],b.area,(!b.area||dining&&b.area==='east')&&b.f!==led);
    }
    const {sun,bulbs}=lamp;
    sun.position.set(5.4,-3.1,7.2);
    bulbs[0].position.set(-2.66,1.51,3.04);bulbs[1].position.set(2.31,2.06,3.12);
    bulbs[2].position.set(.314,-2.17,3.26);
    bulbs[0].color.setHex(gym?0xffcf91:0xff649e);bulbs[1].color.setHex(gym?0xffe8bc:0x50cbff);
    bulbs[2].color.setHex(gym?0xffe3c1:0xffc2a8);
    if(dining){
      sun.position.set(8.6,2.6,4.94);
      bulbs[0].position.set(-2.87,-.18,2.32);bulbs[1].position.set(2.87,-.18,2.32);
      bulbs[2].position.set(.4,2.08,2.63);
      for(const b of bulbs)b.color.setHex(0xffebcc);
    }
    // The shoulder offset may push the lens through a parallel wall while
    // walking along it. Keep a side-on camera just inside the wall, but leave
    // the doorway cutaway wide open when entering the room.
    function adjust(camera,player){
      const eye=camera.position;
      for(const axis of ['x','y']){
        const bound=(axis==='x'?5:4.5)-.51;
        if(Math.abs(eye[axis])<bound)continue;
        const blend=T.MathUtils.smoothstep(Math.abs(eye[axis]-player[axis]),.71,1.92);
        eye[axis]=T.MathUtils.lerp(Math.sign(eye[axis])*bound,eye[axis],blend);
      }
    }
    return {plan,meshes,floor,adjust};
  }
  return {build};
})();

