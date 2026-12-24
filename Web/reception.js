'use strict';
async function makeReception(P){
 const artwork=new Image();
 artwork.src=StagePhotos[0];
 await artwork.decode();
 const {W,V,cast,paths}=P,T=HH,pi=Math.PI,half=pi/2;
 // 许愿池西侧。接待台、寄存处和公告板使用同一处地标。
 const X=-6.62,Y=-13.68,z=paths.height(X,Y),stand=new T.Group();
 W.scenery.add(stand);stand.position.set(X,Y,z);
 const {box,bar,add,sphere,mesh}=CampProps.batch();
 const navy=0x063d50,teal=0x009c96,aqua=0xbcf2de,honey=0xff725b,paper=0xfffaeb,metal=0x779ea8;
 const ink='#fff9e9',jade='#a4e8d9',white='#073549',gold='#ba3939';
 function art(width,height,paint){
   const a=document.createElement('canvas');a.width=width;a.height=height;
   const c=a.getContext('2d');
   const fill=(color,...p)=>{c.fillStyle=color;c.fillRect(...p)};
   function text(str,color,x,y,size,align='left'){
     c.font='900 '+size+'px "Microsoft YaHei",sans-serif';
     c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
   }
   paint(fill,text,c);
   const u=new T.CanvasTexture(a);u.colorSpace=T.SRGBColorSpace;u.anisotropy=8;return u;
 }
 function sign(x,y,h,w,l,map){
   const p=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshStandardMaterial({map,roughness:.46,metalness:.08}));
   p.rotation.x=half;p.position.set(x,y,h);stand.add(p);return p;
 }
 function sun(c,x,y,r){
   c.fillStyle=gold;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
   for(let i=0;i<4;i++){c.fillStyle=jade;c.fillRect(x-r,y+6+i*14,r*2,5)}
 }

 for(const x of [-1.89,1.89])for(const y of [-.62,1.04]){
   box(navy,x,y,.04,.22,.23,.08);bar(paper,.032,x,y,.02,x,y,2.49);
   bar(paper,.016,x,y,2.05,x-(x>0?.37:-.37),y,2.41);
 }
 box(teal,0,.21,2.57,3.99,1.89,.19);
 box(aqua,0,.21,2.7,3.93,1.83,.08);
 box(honey,0,-.752,2.353,4,.036,.048);
 box(teal,0,-.727,2.53,4.02,.058,.35);
 sign(0,-.762,2.533,3.98,.334,art(2048,172,(fill,text,c)=>{
   fill(jade,0,0,2048,172);sun(c,117,86,58);
   text('海 盐 505',white,210,91,82);
   fill('#238789',680,49,2,83);text('入 岛 邮 亭',white,795,91,92);
   text('POST  /  01',gold,1933,93,55,'right');
 }));
 // Stripe the lip of the awning. Eight pennants hang above the counter.
 for(let i=0;i<24;i++)box(i%2?paper:teal,(i-11.5)/6,-.782,2.325,.166,.12,.094);
 for(let i=0;i<8;i++){
   const x=(i-3.5)*.473;
   const cloth=new T.BufferGeometry();
   cloth.setAttribute('position',new T.Float32BufferAttribute([x-.158,-.779,2.29,x,-.779,2.074+(i%3)*.028,x+.158,-.779,2.29],3));
   cloth.computeVertexNormals();
   stand.add(new T.Mesh(cloth,new T.MeshStandardMaterial({color:[honey,teal,paper][i%3],side:T.DoubleSide})));
 }
 box(navy,0,.98,1.32,3.73,.056,2.32);
 sign(0,.94,1.36,3.73,2.17,art(2048,1190,(fill,text,c)=>{
   const backing=c.createLinearGradient(0,0,1910,1190);
   for(const [at,tone] of [[0,'#73cddd'],[.31,'#fff9ea'],[.66,'#d6f7e9'],[1,'#69c7b7']])backing.addColorStop(at,tone);
   fill(backing,0,0,2048,1190);fill(jade,0,0,46,1190);
   for(let i=0;i<7;i++)for(let k=0;k<4;k++){
     text('✧  海盐505',i%2?'#94c8be':'#78b8b2',55+k*545+(i%2)*90,i*183+70,47);
   }
   text('第一班船',white,1010,197,105,'center');
   text('S E A   S A L T     /     5 0 5',gold,1010,300,50,'center');
 }));
 box(teal,0,-.218,.488,3.38,.658,.942);
 box(paper,0,-.219,.984,3.45,.711,.051);
 box(honey,0,-.552,.854,3.39,.02,.021);
 sign(0,-.562,.492,3.35,.657,art(1675,328,(fill,text,c)=>{
   fill(jade,0,0,1675,328);sun(c,1470,188,236);
   text('海盐 505   /   学员报到',white,92,141,81);
   text('I S L A N D   P O S T      /      0 1',gold,97,238,36);
 }));
 function nameCard(x,value){
   box(navy,x,-.495,1.096,.551,.08,.178);
   sign(x,-.539,1.096,.539,.163,art(512,154,(fill,text)=>{
     fill(ink,0,0,512,154);text(value,white,256,81,77,'center');
   }));
 }
 nameCard(-1.322,'寄 存');nameCard(1.094,'签 到');
 for(const x of [-.512,.48]){
    box(navy,x,-.307,1.024,.43,.299,.023);box(paper,x,-.307,1.043,.41,.29,.016);
    for(let i=0;i<9;i++)box(0xb5bfcb,x,-.417+.028*i,1.052,.344,.003,.001);
    bar(navy,.009,x+.125,-.389,1.06,x+.17,-.237,1.063);
 }
 for(let i=0;i<6;i++){
   box(i%2?honey:paper,-1.256,-.188,1.027+i*.027,.553,.293,.027);
   box(i%2?0xe8b9cd:paper,1.267,-.206,1.026+i*.024,.405,.277,.024);
 }
 for(const x of [-.87,1.542]){
   bar(navy,.047,x,-.393,1.011,x,-.393,1.132);
   for(let i=-1;i<=1;i++)bar(i===1?honey:teal,.006,x+i*.015,-.39,1.124,x+i*.043,-.4,1.214+i*.011);
 }
 // 广场电子屏。与近景公告板共用画稿、字体和深色机框。
 const bx=3.49,by=-.017,bz=1.517,frame=0x19222b,lip=0x46505b;
 for(const s of [-1,1]){
    const x=bx+s*.745;
    box(frame,x,by,.578,.103,.117,1.1);
    box(lip,x-.037,by-.061,.467,.011,.008,.78);
    box(frame,x,by,.045,.201,.67,.072);
    box(lip,x,by,.084,.159,.25,.018);
 }
 box(frame,bx,by,bz,2.248,.137,1.466);
 box(lip,bx,by-.048,bz+.73,2.248,.044,.01);
 box(0x080c11,bx,by-.069,bz+.01,2.17,.012,1.393);
 box(0xf1f6ff,bx+.997,by-.071,bz-.703,.027,.009,.007);
 const face=getComputedStyle(document.documentElement).getPropertyValue('--ui-type').trim();
 const board=art(1500,958,(fill,_,c)=>{
   function label(str,x,y,size,color='#fff',weight=700,align='left'){
     c.font=weight+' '+size+'px '+face;
     c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
   }
   fill('#061626',0,0,1500,958);
   c.drawImage(artwork,0,0,1500,844);
   const shade=c.createLinearGradient(0,0,905,0);
   shade.addColorStop(0,'#03111f99');shade.addColorStop(.72,'#03111fa6');shade.addColorStop(1,'#03111f00');
   c.fillStyle=shade;c.fillRect(0,0,905,844);
   const fade=c.createLinearGradient(0,468,0,797);
   fade.addColorStop(0,'rgba(3,17,31,0)');fade.addColorStop(1,'#03111f');
   c.fillStyle=fade;c.fillRect(0,468,1500,400);
   label('海盐 505',75,121,57);
   label('比赛公告板',66,295,132);
   label('101 位学员    /    11 个出道位',75,458,51,'#fff',500);
   const [debut,first,second,third,last]=IslandSeason.editions;
   const events=[debut,CampTheme.edition,first,second,third,last];
   fill('rgba(255,255,255,.66)',56,682,1388,3);
   for(const [i,name] of ['初舞台','主题曲','一公','二公','三公','决赛'].entries()){
     const x=145+242*i,color=i?'#fff':'#ffdf72';
     c.save();c.translate(x,683);c.rotate(pi/4);
     fill(color,-12,-12,24,24);c.restore();
     if(!i)fill(color,46,679,198,8);
     label(name,x,778,59,color,700,'center');
     label('第 '+events[i].event+' 天',x,864,44,color,500,'center');
   }
   const glass=c.createLinearGradient(0,0,1200,640);
   glass.addColorStop(0,'#ffffff12');glass.addColorStop(.32,'#ffffff00');
   c.fillStyle=glass;c.fillRect(0,0,1500,958);
 });
 const screen=new T.Mesh(new T.PlaneGeometry(2.143,1.369),new T.MeshBasicMaterial({map:board,toneMapped:false}));
 screen.rotation.x=half;screen.position.set(bx,by-.077,bz+.01);stand.add(screen);
 for(const [x,y,h,t] of [[-2.26,-.14,.64,0xbd7897],[-2.83,.074,.72,teal],[-3.33,-.22,.56,navy]]){
   box(t,x,y,.07+h*.5,.43,.257,h);
   for(let i=-2;i<=2;i++)box(paper,x+.068*i,y-.133,.07+h*.5,.007,.011,h*.86);
   for(const s of [-1,1]){
     bar(metal,.012,x+s*.072,y,h+.067,x+s*.072,y,h+.31);
     add(sphere,navy,x+s*.158,y,.048,.04,.04,.048);
   }
   bar(navy,.021,x-.085,y,h+.317,x+.085,y,h+.317);
   box(paper,x-.079,y-.144,h-.011,.093,.007,.127);
 }
 const solid=mesh(.69,.071);solid.castShadow=solid.receiveShadow=true;stand.add(solid);CampRadio.obstacle(stand,paths,X+.45,Y+.16,4.23,.96);
 W.shadows.buildings();

 const profiles=CampCast.profiles;
 profiles.greeter={...profiles.xu,height:.994,width:1.104,band:navy,skin:[.93,.858,.701],hair:[5.17,2.24,.91],cover:'staff',no:'签到'};
 profiles.leader={...profiles.tang,height:1.039,width:1.164,band:navy,skin:[1.04,.878,.749],hair:[2.36,1.85,1.51],cover:'cap',no:'带队'};
 function actor(id,x,y,yaw,pose='stand',beat=2.4,look=0,nod=.04){
    const outside=!V.room,parent=outside?W.shadows.guests:V.scene;
    const p=cast.add(parent,id,P.s.league.people[id],cast.visible.length);
    const a=outside?X+x:x,b=outside?Y+y:y;
    p.home={x:a,y:b,yaw,z:outside?paths.height(a,b):0};p.place(a,b,yaw,p.home.z);
    p.play.pose(pose,beat,pose==='stand'?.18:.85,look,nod);
    if(id==='leader'||id==='greeter'){
      p.root.traverse(m=>{
        if(!m.isMesh)return;
        if(m.material.name==='M_047_edge')m.visible=false;
        const param=m.material.map?.image;
        if(param&&param.width===350&&param.height===184&&!m.userData.staff){
          m.material.map=art(350,184,(fill,text)=>{
            fill(ink,0,0,350,184);text('STAFF',gold,175,95,90,'center');
          });m.userData.staff=true;
        }
      });
      if(id==='greeter')for(const child of p.actor.driver.byName.head.children){if(child.isGroup)child.visible=false}
      if(id==='leader'&&!p.wardrobe){
        p.mesh.tint(0x06776d);
        p.wardrobe=true;
      }
    }
    for(let i=0;i<4;i++)p.update(.034);
    return p;
 }
 function hero(x,y,yaw,pose='stand',look=0,nod=.05){
    if(!V.room){x+=X;y+=Y}
    W.show=true;W.position(x,y,V.room?0:paths.height(x,y),pi-yaw);
    P.play.pose(pose,2.6,pose==='stand'?.12:.8,look,nod);
 }
 let parcel,devices;
 function checkPhones(stage){
   if(!devices){
     const tray=new T.Group(),pair=[],base=CampProps.batch();
     stand.add(tray);
     // 托盘放在两张签到表中间，手机交出后才出现在托盘里。
     base.box(navy,-.076,-.324,1.021,.374,.312,.021);
     base.box(aqua,-.076,-.324,1.034,.348,.29,.008);
     for(const s of [-1,1]){
       base.box(teal,-.076+s*.176,-.324,1.045,.017,.302,.041);
       base.box(teal,-.076,-.324+s*.146,1.045,.351,.017,.041);
       const phones=CampProps.batch(),x=-.076+s*.078;
       phones.box(s===1?honey:0x809ca9,x,-.321,1.048,.111,.221,.02);
       phones.box(0x132135,x,-.321,1.06,.101,.211,.006);
       phones.box(0x98bebe,x,-.235,1.064,.034,.007,.002);
       const phone=phones.mesh();
       phone.name=s===1?'checkin-spare':'checkin-main';
       pair.push(phone);
     }
     base.box(navy,.19,-.303,1.044,.137,.181,.067);
     base.box(metal,.19,-.282,1.177,.09,.063,.245);
     base.box(navy,.19,-.282,1.32,.143,.08,.155);
     for(let i=0;i<4;i++)base.box(metal,.19,-.324,1.264+.013*i,.084,.005,.005);
     const led=new T.Mesh(new T.BoxGeometry(.104,.006,.034),new T.MeshBasicMaterial());
     led.position.set(.19,-.324,1.352);
     tray.add(base.mesh(),...pair,led);devices={tray,pair,led};
   }
   // 签到员说话时，托盘上只放已经交出的手机。收单时两部才都到齐。
   const reply=P.s.pack?.phones;
   const count=stage==='phones'?0:stage==='receipt'||reply==='both'?2:reply==='one'?1:0;
   const from=devices.count??count;
   devices.tray.visible=true;
   devices.count=count;devices.from=from;
   devices.alarm=count===1;
   devices.start=count>from&&!matchMedia('(prefers-reduced-motion: reduce)').matches?P.time:null;
   devices.pair.forEach((phone,i)=>{phone.visible=i<count;phone.position.set(0,0,0)});
   devices.led.material.color.set(!count?honey:devices.alarm?0xff3d1f:0x08ffab);
   tickPhones();
 }
 function tickPhones(){
   if(devices?.start==null)return;
   const {pair,alarm,led,from,count}=devices,t=P.time-devices.start;
   if(alarm)led.material.color.set(t>=.117&&t<.16?navy:0xff3d1f);
   for(let i=from;i<count;i++){
     const at=(i-from)*.13;
     const u=Math.min(1,Math.max(0,(t-at)/.095));
     pair[i].visible=t>=at;
     pair[i].position.set(0,-.018*(1-u),.044*(1-u*u));
   }
   if(t>=.38)devices.start=null;
 }
 function group(name){
   cast.hide();P.play.clear();P.talk=null;W.show=true;
   if(parcel)parcel.visible=false;
   if(devices)devices.tray.visible=false;
   const close=name==='brief',front=name==='desk',pickup=name==='pickup',intake=name==='phones'||name==='claim'||name==='receipt';
   actor('greeter',front||pickup||intake?-.044:-.886,.146,pi-(intake?.37:.054),front?'read':name==='claim'?'talk':'stand',3.42,.056,.14);
   if(intake){
     checkPhones(name);
     hero(-.64,-1.085,.48,'stand',.12,.08);
   }else if(!pickup){
     actor('leader',2.03,-1.044,-2.104,'talk',1.3,-.28,.02);
     actor('tang',front?-2.545:-1.878,-1.425,1.56,'stand',1.65,.3);
     actor('xu',front?-1.024:-.734,-2.242,1.16,'stand',1.82,-.17);
     actor('zhou',close?-.394:front?.609:.017,-2.608,.663,'stand',1.23,.22);

     hero(front?-.17:.38,front?-1.07:-1.55,front?.07:1.31,front?'hello':'stand',.1);
   }else{
     hero(-.895,-.995,.41);
     if(parcel)parcel.visible=true;else{
     const bag=parcel=new T.Group();stand.add(bag);
     const {box,bar,mesh}=CampProps.batch();
     box(0x1d2630,-.49,-.19,1.211,.521,.298,.31);
     box(0x253443,-.49,-.19,1.337,.539,.32,.092);
     for(const s of [-1,1]){
       box(honey,-.49+s*.174,-.36,1.268,.062,.03,.08);
       bar(navy,.015,-.49+s*.064,-.19,1.38,-.49+s*.064,-.19,1.466);
     }
     bar(navy,.019,-.56,-.19,1.466,-.42,-.19,1.466);bag.add(mesh());
     bag.add(sign(-.49,-.358,1.28,.191,.1,art(360,190,(fill,text)=>{
        fill(ink,0,0,360,190);text('032',white,180,100,124,'center');
     })));
     }
   }
   const cam=intake?[[1.38,-3.08,2.21],[.274,-.335,1.26],30]:
    front?[[3.11,-5.27,1.95],[.926,-.547,1.258],20]:
    close?[[.961,-3.83,1.657],[1.29,-.725,1.394],36]:
    pickup?[[1.72,-3.46,1.799],[-.519,-.215,1.35],54]:
    [[1.425,-4.659,1.752],[.994,-.02,1.295],17.8];
   const at=([x,y,z])=>[x+X,y+Y,z];
   W.shot(at(cam[0]),at(cam[1]),cam[2]);
   W.cam.updateMatrixWorld(true);
 }

 function reset(){
   if(parcel)parcel.visible=false;
   if(devices)devices.tray.visible=false;
   P.play.clear();P.dir.choosePeers();P.ctrl.camera(.01);
 }
 return {group,stand,reset,tickPhones,staff:()=>actor('greeter',-.56,.17,pi,'read')};
}
