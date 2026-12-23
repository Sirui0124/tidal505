/* 小道具合并为一份顶点色网格。饭菜按选择即时摆盘，离开镜头就释放。 */
'use strict';
const CampProps=(()=>{
  const T=HH,pi=Math.PI;
  function ingredients(seed){
    const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
    return {rand,pick:a=>a[Math.floor(rand()*a.length)]};
  }
  function batch(){
    const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,16),sphere=new T.SphereGeometry(1,16,10);
    const pos=[],norm=[],rgb=[],idx=[],q=new T.Quaternion(),m=new T.Matrix4(),
      n=new T.Matrix3(),u=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3(0,1,0),c=new T.Color();
    function add(g,t,a,b,z,l,s,h,rot){
      const start=pos.length/3;
      c.setHex(t);m.compose(u.set(a,b,z),rot||q.identity(),v.set(l,s,h));n.getNormalMatrix(m);
      for(let i=0;i<g.attributes.position.count;i++){
        u.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m);pos.push(u.x,u.y,u.z);
        u.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(n);norm.push(u.x,u.y,u.z);
        rgb.push(c.r,c.g,c.b);
      }
      for(const i of g.index.array)idx.push(start+i);
    }
    const box=(...args)=>add(cube,...args);
    function bar(t,r,a,b,z,A,B,Z){
      u.set(A-a,B-b,Z-z);
      add(rod,t,(A+a)/2,(B+b)/2,(Z+z)/2,r,u.length(),r,q.setFromUnitVectors(axis,u.normalize()));
    }
    function mesh(roughness=.59,metalness=.14){
      const g=new T.BufferGeometry();
      for(const [name,values] of [['position',pos],['normal',norm],['color',rgb]])
        g.setAttribute(name,new T.Float32BufferAttribute(values,3));
      g.setIndex(idx);
      return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}));
    }
    return {box,add,bar,mesh,sphere,q,axis};
  }
  function plate(id){
    const {add,box,bar,mesh,q}=batch(),chicken=id==='chicken',beef=id==='beef';
    const low=new T.SphereGeometry(1,7,5),bulb=new T.SphereGeometry(1,15,10),globe=new T.SphereGeometry(1,42,23);
    const disc=new T.CylinderGeometry(1,1,1,48),dish=new T.CylinderGeometry(1,.63,1,56);
    const zAxis=new T.Vector3(0,0,1),xAxis=new T.Vector3(1,0,0);
    const turn=a=>q.setFromAxisAngle(zAxis,a),up=()=>q.setFromAxisAngle(xAxis,pi*.5);
    const tile=(c,x,y,z,r,h)=>add(disc,c,x,y,z,r,h,r,up());
    const rim=(c,x,y,z,r,h)=>add(new T.TorusGeometry(r,h,7,55),c,x,y,z,1,1,1);
    const {rand,pick}=ingredients(432);
    // 食材切面保留钝角和细小起伏。桌面、汤汁都不与盘沿共面。
    const cut=(power,wobble)=>{
      const g=new T.SphereGeometry(1,18,11),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getY(i),w=p.getZ(i),f=1+wobble*(Math.sin(5*u+3*v)+.45*Math.cos(9*v-2*u))*.5;
        const soften=n=>Math.sign(n)*Math.pow(Math.abs(n),power);
        p.setXYZ(i,soften(u)*f,soften(v)*f,soften(w)*(1+wobble*Math.sin(9*u-9*v)));
      }
      g.computeVertexNormals();return g;
    };
    const slice=cut(.42,.079),cube=cut(.55,.18),wedge=cut(.79,.31);
    const ink=0x274653,green=0x175356,ceramic=0xfff8de;
    // 餐盘单独放在窗边的实景桌上。
    box(0x482719,.003,.004,-.002,.483,.323,.002);
    box(ink,0,0,.002,.476,.316,.009);
    box(green,0,0,.008,.47,.312,.005);
    for(const sign of [-1,1]){
      box(green,0,.154*sign,.014,.466,.009,.016);
      box(0x82aca0,0,.154*sign,.022,.465,.004,.002);
      box(green,.234*sign,0,.014,.009,.312,.016);
      box(0x86aca0,.234*sign,0,.022,.004,.308,.002);
    }
    function bowl(x,y,r,h,color=ceramic){
      tile(0x102c30,x+.003,y+.003,.0108,r*.86,.001);
      tile(0x9a896d,x,y,.013,r*.53,.006);
      add(dish,color,x,y,.015+h*.5,r,h,r,up());
      rim(color,x,y,.015+h,r,.0023);
      rim(ink,x,y,.007+h,r-.002,.00135);
      tile(0xdcc9a9,x,y,.015+h,r*.955,.001);
    }
    // 左侧米饭，少量熟芝麻。米粒只做表层。
    const X=-.093,Y=.016;
    bowl(X,Y,.105,.036);
    tile(0xf3e9cc,X,Y,.052,.097,.001);
    add(globe,0xfff7e3,X,Y,.051,.089,.086,.043);
    for(let i=0;i<510;i++){
      const d=Math.sqrt(rand()),a=rand()*pi*2;
      add(low,pick([0xfffcf3,0xfff7dc,0xf3e9d0,0xeddfbb]),X+.087*d*Math.cos(a),Y+.084*d*Math.sin(a),.051+.043*Math.sqrt(1-d*d),.0038,.00181,.0015,turn(a*6));
    }
    for(let i=0;i<32;i++){
      const x=rand()*.046-.023,y=rand()*.043-.021;
      add(low,i%3?0x302115:0xcc9951,X+x,Y+y,.096-3*(x*x+y*y),.0024,.0011,.0012,turn(i));
    }
    const x=.118,y=.042;
    bowl(x,y,.089,.032);
    tile(beef?0x662c13:0xbb722c,x,y,.048,.085,.0015);
    if(chicken){
      for(let i=-2;i<=2;i++){
        const u=x+i*.0205-.008,v=y-.018+i*.004,h=.067+.005*Math.cos(i*.87),l=.049-.004*Math.abs(i),yaw=.31-.058*i;
        add(slice,0x91441b,u+.002,v,h-.004,.0113,l,.01,turn(yaw));
        add(slice,0xe8bd7a,u,v-.001,h,.0113,l,.011,turn(yaw));
        add(slice,0xffdba5,u-.002,v-.004,h+.003,.011,l,.0102,turn(yaw));
        add(slice,i%2?0xd68829:0xefaa38,u+.0007,v+.003,h+.009,.0087,l*.89,.0067,turn(yaw));
      }
    }else{
      for(let i=0;i<26;i++){
        const a=i*2.4,d=.061*Math.sqrt(i/26),u=x+d*Math.cos(a),v=y+d*Math.sin(a)-.008;
        const c=beef?pick([0x582316,0x682815,0x882907,0x983e12,0x643319]):pick([0xffbf38,0xffda5d,0xffb21a,0xb12108,0xe93910]);
        const h=.076-.019*(i/26)+rand()*.009;
        add(beef?cube:wedge,c,u,v,h,.017+rand()*.006,.012+rand()*.003,.013,turn(a*.78));
        if(beef&&i%3===1)add(low,0xa9602a,u,v,h+.013,.011,.0016,.0014,turn(a*.78));
      }
    }
    if(chicken||beef){
      const count=beef?2:1;
      for(let i=0;i<count;i++){
        const u=x+(i?-.017:.026),v=y+.042;
        add(bulb,0x834317,u,v,.075,.023,.029,.014,turn(-.63));
        add(bulb,0xffdfad,u,v,.081,.0215,.027,.009,turn(-.63));
        add(bulb,0xda6a04,u,v-.002,.088,.014,.015,.006);
      }
    }
    for(let i=0;i<36;i++){
      const a=rand()*2*pi,d=rand()*.044;
      add(low,pick([0x277016,0x4a8612,0xc5c953]),x+Math.cos(a)*d,y+Math.sin(a)*d-.019,.094-.009*d/.07,.0039,.0019,.0018,turn(a));
    }
    // 两份小菜、筷架和竹筷。
    for(const f of [-1,1]){
      const u=x+f*.048,v=-.091;
      bowl(u,v,.044,.025);
      for(let i=0;i<14;i++){
        const a=i*2.4,d=.024*Math.sqrt(i/14);
        const c=f>0?pick([0x246015,0x6d9b22,0x0b470f]):beef?pick([0x8b3a13,0xc87526,0xcf8436]):pick([0xbdd566,0xc4e980,0xd1de96]);
        add(f>0?wedge:cube,c,u+d*Math.cos(a),v+d*Math.sin(a),.055-.009*i/14,.015,.008,.008,turn(a*.63));
      }
    }
    box(ceramic,-.052,-.115,.016,.014,.034,.011);
    for(const f of [-1,1]){
      const v=-.115+f*.0054;
      bar(0xb56828,.0041,-.203,v,.025,.014,v-.0002,.024);
      bar(0x602719,.0043,-.199,v,.025,-.171,v,.025);
      bar(0xeec776,.0044,-.173,v,.025,-.17,v,.025);
    }
    const item=mesh(.47,.045);
    item.name='Canteen '+id;return item;
  }
  // Cached with the dining room. One opaque draw call for the steam table,
  // the ceramic stacks and the contactless terminal. Units are metres.
  function buffet(){
    const {add,box,bar,mesh,q}=batch();
    const curve=new T.CylinderGeometry(1,.77,1,22);
    const tilt=new T.Vector3(1,0,0),oval=new T.SphereGeometry(1,9,6),axis=new T.Vector3(0,0,1);
    const steel=0xbfc6d0,edge=0xf6f2f0,teal=0xc89db0,dark=0x49384b;
    const {rand,pick}=ingredients(281);
    box(dark,0,.056,-.5,7.7,.75,.94);
    for(let i=0;i<63;i++){
      const x=(i-31)*.122;
      box(pick([0xd9a5bd,0xe6b9cb,0xdab5c3]),x,-.321,-.524,.119,.024,.866);
    }
    box(0x927588,0,-.335,-.087,7.7,.052,.062);
    box(0xf6f2f0,0,-.362,-.065,7.7,.003,.007);
    box(steel,0,0,-.033,7.7,.86,.064);
    box(edge,0,-.431,-.014,7.7,.007,.026);
    bar(steel,.018,-3.83,-.504,-.056,3.83,-.504,-.056);
    const colors=[[0x365d23,0x6fa837,0xb2c253],[0xe87522,0xf0b538,0x9b4623],
      [0xb23c1d,0xffc448,0xffd152],[0x77331a,0x974520,0x993523],
      [0xc18d4e,0xdbb365,0xf5d696],[0x73af3b,0x2d6a15,0xc3da60]];
    for(let i=-8;i<=8;i++){
      const x=i*.432,swatch=colors[(i+8)%colors.length];
      // Stainless steel rims, sauce and the serving spoon.
      box(0x677679,x,0,.007,.417,.541,.016);
      box(steel,x,0,.016,.406,.533,.013);
      box(0x465353,x,0,.024,.376,.495,.006);
      box(swatch[0],x,0,.028,.364,.482,.005);
      for(let j=0;j<34;j++){
        const dx=(j%5-2)*.068+rand()*.026-.013,dy=(Math.floor(j/5)-3)*.063+rand()*.03-.015;
        add(oval,pick(swatch),x+dx,dy,.034+rand()*.016,.04+rand()*.018,.035,.012+rand()*.022,q.setFromAxisAngle(axis,rand()*6.28));
      }
      add(oval,steel,x+.092,-.05,.092,.049,.065,.011);
      bar(0xc6d7d8,.008,x+.1,-.075,.096,x+.138,.21,.164);
      bar(dark,.013,x+.13,.155,.152,x+.15,.301,.19);
    }
    for(const x of [-3.16,-1.06,1.06,3.16]){
      bar(steel,.016,x,-.31,.005,x,-.166,.444);
      bar(steel,.015,x,.36,0,x,.36,.444);
      for(let k=0;k<2;k++){
        for(let i=0;i<5+k;i++){
          const z=.43+i*.025,u=x+.134+k*.26;
          add(curve,0xf7edda,u,.246,z+.059,.102,.042,.102,q.setFromAxisAngle(tilt,pi*.5));
          bar(teal,.1025,u,.246,z+.068,u,.246,z+.073);
        }
      }
    }
    box(steel,0,.17,.449,7.69,.72,.035);
    box(0x6c8184,0,-.198,.454,7.69,.03,.053);
    box(0xffe3b0,0,-.216,.44,7.69,.006,.011);
    for(const x of [-1.61,.398,2.781]){
      box(0x41474c,x,-.33,.023,.206,.121,.035);
      bar(dark,.022,x,-.321,.018,x,-.321,.221);
      box(dark,x,-.344,.221,.21,.049,.182);
      box(0x339c9c,x,-.37,.236,.177,.005,.095);
      for(let i=0;i<4;i++)box(0xecffde,x-.028+i*.02,-.374,.232,.011,.003,.035+i*.008);
      bar(0x84e4ce,.008,x+.07,-.376,.16,x+.07,-.369,.16);
    }
    const item=mesh(.47,.19);
    item.name='Canteen service';return item;
  }
  return {batch,plate,buffet};
})();
