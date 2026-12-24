/* The packing table is usable before the 3-D runtime arrives. Only departure
   commits a look and an item to the season. Geometry is in camera pixels. */
'use strict';
const CasePacking=(()=>{
  const {clothes,luggage,bonus}=CampProfiles,{tiles,width,height}=CaseSheet;
  const script=LinLines.arrival,text=script.packing;
  const $=id=>document.getElementById(id),home=$('opening'),table=$('tabletop'),tray=$('bags');
  const caption=$('intro'),depart=$('depart'),change=$('changeLook'),undo=$('unpack');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const wear=Object.keys(clothes),extras=Object.keys(luggage),props={},buttons={};
  const sound=(key,level=.75)=>window.IslandGame?.audio?.cue(key,level);
  const scene={right:[1183,639]};
  const timers=new Set();
  let look='',choice='',stage='',drag=null;
  function later(fn,ms){
    if(!ms){fn();return}
    const t=setTimeout(()=>{timers.delete(t);fn()},ms);
    timers.add(t);
  }
  function place(o,key,draw=true){
    o.dataset.tile=key;
    if(key==='card')o.dataset.name=Tide.byRole.lin.name;
    const [x,y,w,h,u,v,sw,sh]=tiles[key];
    Object.assign(o.style,{left:(x+256)/25.6+'%',top:(y+224)/21.12+'%',width:w/25.6+'%',height:h/21.12+'%'});
    if(draw){
      o.style.backgroundPosition=u*100/(width-sw)+'% '+v*100/(height-sh)+'%';
      o.style.backgroundSize=width*100/sw+'% '+height*100/sh+'%';
    }
  }
  function layer(id,key=id){
    const o=document.createElement('i');
    o.className='cut '+id;o.hidden=true;
    table.append(o);props[id]=o;place(o,key);
    return o;
  }
  const lid=layer('lid','cover');
  ['towel','wash','card','basics',...extras].forEach(key=>layer(key));
  const left=layer('tucked','in_shirt'),right=layer('bay right','in_thermos');
  function zoom(id=''){
    if(stage!=='wardrobe'||drag)return;
    if(id)tray.dataset.zoom=id;
    else delete tray.dataset.zoom;
    for(const k of wear){
      const sheet=props[k],show=id===k;
      sheet.classList.toggle('large',show);
      const btn=sheet.querySelector('.inspect');
      btn.setAttribute('aria-expanded',String(show));
      btn.setAttribute('aria-label',(show?'收起':'放大')+clothes[k].title+'试穿照');
    }
    caption.hidden=!!id;
    if(!id)hint(text.clothes,text.gesture);
  }
  function photo(b,id,item){
    const frame=document.createElement('div'),view=document.createElement('button');
    frame.className='mount '+id;frame.hidden=true;
    b.innerHTML='<span class="print" aria-hidden="true"></span><span class="label"><b>'+item.title+'</b><em>'+bonus(item)+'</em></span>';
    b.setAttribute('aria-label','带上'+item.title+'，'+bonus(item));
    view.type='button';view.className='inspect';view.dataset.view=id;
    view.setAttribute('aria-expanded','false');
    view.setAttribute('aria-label','放大'+item.title+'试穿照');
    view.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><path d="M6 6l12 12M18 6 6 18"/></svg>';
    view.addEventListener('click',e=>{
      e.stopPropagation();zoom(tray.dataset.zoom===id?'':id);
      if(e.detail)view.blur();
    });
    frame.append(b,view);tray.append(frame);props[id]=frame;
  }
  const sheet=(items,role)=>Object.entries(items).map(([id,item],i)=>{
    const b=document.createElement('button');
    b.type='button';b.className=(role==='coat'?'coat':'pick')+' '+id;
    b.dataset.click=role+':'+id;b.dataset.id=id;b.hidden=true;
    b.setAttribute('aria-keyshortcuts',String(i+1));b.setAttribute('aria-pressed','false');
    buttons[id]=b;
    if(role==='coat')photo(b,id,item);
    else{
      b.innerHTML='<span class="tag"><b><i aria-hidden="true">'+(i+1)+'</i>'+item.title+'</b><em>'+bonus(item)+'</em>'+
        '<small>'+script[id].plan+'</small></span>';
      place(b,id,false);
      b.style.setProperty('--bias',(tiles[id][0]+256)/tiles[id][2]);
      tray.append(b);
    }
    function preview(active){
      if(b.hidden||drag||tray.dataset.zoom||active===props[id].classList.contains('lifted'))return;
      props[id].classList.toggle('lifted',active);
      if(role==='coat'&&stage==='wardrobe')hint(text.clothes,active?text[id]:text.gesture);
    }
    b.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)preview(true)});
    b.addEventListener('pointerleave',()=>preview(false));
    b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))preview(true)});
    b.addEventListener('blur',()=>preview(false));
    return b;
  });
  sheet(clothes,'coat');sheet(luggage,'bag');
  function hint(title,sub=''){
    $('packTitle').textContent=title;$('hometown').textContent=sub;
  }
  function stop(o){
    o.getAnimations().forEach(a=>a.cancel());
    o.classList.remove('air','held','lifted');o.style.removeProperty('transform');
  }
  function clear(){
    for(const t of timers)clearTimeout(t);
    timers.clear();
    drag=null;zoom();tray.classList.remove('dropping');home.classList.remove('latched');
    for(const o of Object.values(props)){stop(o);o.hidden=true}
    place(lid,'cover');lid.hidden=false;
    for(const b of Object.values(buttons)){b.hidden=true;b.setAttribute('aria-pressed','false')}
    stage=choice=look='';delete home.dataset.pack;
    caption.hidden=tray.hidden=change.hidden=undo.hidden=depart.hidden=depart.disabled=true;
  }
  const flyTime=()=>reduced.matches?0:435;
  function move(id,delta,finish,back=false,angle=0,offset=[0,0],duration=flyTime()){
    const o=props[id],w=tiles[id][2],h=tiles[id][3];
    stop(o);o.hidden=false;
    if(!duration||!o.animate){finish();return}
    o.classList.add('air');
    const pose=(x,y,r,s)=>'translate('+x*100/w+'%,'+y*100/h+'%) rotate('+r+'deg) scale('+s+')';
    const [x,y]=delta,[a,b]=offset;
    const reach=id==='keys' ? .60 : extras.includes(id) ? .935 : 1;
    const k=[
      {transform:pose(a,b,0,1)},
      {transform:pose(.57*a+.43*x,.57*b+.43*y-76,angle*.58-5,1.07),offset:.42},
      {transform:pose(x,y,id==='keys'?angle:0,reach*.97),offset:.91},
      {transform:pose(x,y,id==='keys'?angle:0,reach)}
    ];
    const anim=o.animate(back?k.reverse().map(({transform})=>({transform})):k,
      {duration,easing:'cubic-bezier(.32,.02,.25,1)'});
    anim.onfinish=()=>{o.classList.remove('air');finish()};
  }
  function step(next){
    if(drag){stop(props[drag.id]);drag=null;tray.classList.remove('dropping')}
    stage=home.dataset.pack=next;
    for(const [key,b] of Object.entries(buttons)){
      const coat=wear.includes(key);
      props[key].classList.remove('lifted');
      if(coat)props[key].inert=next!=='wardrobe';
      b.hidden=!coat&&next!=='gear';
      b.setAttribute('aria-pressed',String((coat?look:choice)===key));
    }
    change.hidden=next!=='gear';
    undo.hidden=next!=='gear'||!choice;
    depart.hidden=depart.disabled=undo.hidden;
    $('skipBasics').hidden=next!=='daily';
    $('keepLook').hidden=next!=='wardrobe'||!look;
  }
  function restore(){
    for(const id of ['card','towel','wash',...wear,...extras])stop(props[id]);
    props.towel.hidden=props.wash.hidden=true;
    stop(left);props.card.hidden=props.basics.hidden=false;
    left.hidden=!look;right.hidden=!choice;
    if(look)place(left,'in_'+look);
    if(choice)place(right,'in_'+choice);
    for(const id of wear)props[id].hidden=true;
    for(const id of extras)props[id].hidden=id===choice;
  }
  // Keep the other pieces in view until the camera has travelled past them.
  function passBy(id){
    const o=props[id];
    if(o.hidden||!o.animate||reduced.matches){o.hidden=true;return}
    stop(o);
    const fade=o.animate([{opacity:1},{opacity:1,offset:.58},{opacity:0}],{duration:375});
    fade.onfinish=()=>{o.hidden=true};
  }
  function wardrobe(){
    if(stage!=='daily'&&stage!=='gear')return;
    for(const t of timers)clearTimeout(t);
    timers.clear();
    restore();step('wardrobe');
    for(const id of wear)props[id].hidden=false;
    for(const id of extras)passBy(id);
    left.hidden=true;props.basics.hidden=false;
    hint(text.clothes,text.gesture);
    tray.setAttribute('aria-label','挑一件衣服装箱');
  }
  function open(){
    clear();tray.hidden=caption.hidden=false;
    step('daily');hint(text.basics);
    for(const id of extras)props[id].hidden=false;
    if(reduced.matches){wardrobe();return}
    const bits=[['towel',-650,468,'fold'],['wash',814,310,'fold'],['card',-482,906,'turn']];
    bits.forEach(([key,x,y,cue],i)=>{
      later(()=>move(key,[0,0],()=>{
        if(key==='wash'){
          props.towel.hidden=props.wash.hidden=true;
          props.basics.hidden=false;
        }
        sound(cue);
      },false,i*3,[x,y],423),30+410*i);
    });
    later(wardrobe,1830);
  }
  function info(){
    step('gear');tray.setAttribute('aria-label','选一件随身物品');
    hint(choice?script[choice].keepsake:text.left,
      clothes[look].title+'　'+bonus(clothes[look])+(choice?'　　 '+luggage[choice].title+'　'+bonus(luggage[choice]):''));
    change.setAttribute('aria-label',clothes[look].title+'已装好，换一套');
    undo.setAttribute('aria-label',choice?'取出'+luggage[choice].title:'取出物品');
  }
  function into(id,destination,done,offset,reverse=false){
    const [x,y,w,h]=tiles[id],dx=destination[0]-x-w/2,dy=destination[1]-y-h/2;
    move(id,[dx,dy],done,reverse,id==='keys'?-82:dx<0?-9:10,offset);
  }
  function dress(id,offset){
    if(stage!=='wardrobe'||!wear.includes(id))return;
    // Convert the actual print centre to the moving camera's local coordinates.
    const a=props[id].getBoundingClientRect(),b=tray.getBoundingClientRect(),scale=b.width/2560;
    const [x,y,w,h]=tiles['in_'+id],[u,v]=offset||[0,0];
    const dx=(a.x+a.width/2-b.x)/scale+u-(x+256+w/2);
    const dy=(a.y+a.height/2-b.y)/scale+v-(y+224+h/2);
    zoom();look=id;info();
    props[id].hidden=true;
    for(const key of wear)if(key!==id)passBy(key);
    for(const key of extras){stop(props[key]);props[key].hidden=key===choice}
    stop(left);place(left,'in_'+id);left.hidden=false;
    if(!flyTime()||!left.animate){sound('fold');return}
    left.classList.add('air');
    const pose=(x,y,k,r)=>'translate('+x*100/w+'%,'+y*100/h+'%) rotate('+r+'deg) scale('+k+')';
    const flight=left.animate([
      {transform:pose(dx,dy,1.37,-7)},
      {transform:pose(dx*.62,dy*.58-107,1.21,3),offset:.39},
      {transform:pose(0,2,.965,0),offset:.91},{transform:'none'}
    ],{duration:515,easing:'cubic-bezier(.32,.05,.28,1)'});
    flight.onfinish=()=>{left.classList.remove('air');sound('fold')};
  }
  function choose(id,offset){
    if(stage!=='gear'||(id&&!extras.includes(id))||choice===id)return;
    const old=choice;
    choice=id;info();
    right.hidden=true;
    if(old)into(old,scene.right,()=>{},undefined,true);
    if(!id){sound('fold',.55);return}
    into(id,scene.right,()=>{
      props[id].hidden=true;place(right,'in_'+id);right.hidden=false;
      sound(id==='thermos'?'case':id==='book'?'turn':'fold');
    },offset);
  }
  function seal(resume){
    if(resume){clear();return}
    if(stage==='closed')return;
    restore();step('closed');
    caption.hidden=tray.hidden=true;
    const instant=reduced.matches;
    if(!instant)sound('zip',.74);
    for(let i=1;i<=13;i++){
      later(()=>{
        props.card.hidden=true;place(lid,'shut'+i);
        if(i===9)sound('case');
        if(i===13){left.hidden=right.hidden=true;home.classList.add('latched')}
      },instant?0:35+i*31);
    }
  }
  const take=(id,offset)=>wear.includes(id)?dress(id,offset):choose(id,offset);
  function key(code){
    if(drag)return;
    const enter=code==='Enter'||code==='Space';
    if(tray.dataset.zoom){
      if(code==='Escape'){zoom();return}
      if(enter){dress(tray.dataset.zoom);return}
      if(code==='ArrowLeft'||code==='ArrowRight'){
        const n=wear.indexOf(tray.dataset.zoom),step=code==='ArrowLeft'?-1:1;
        zoom(wear[(n+step+wear.length)%wear.length]);return;
      }
    }
    if(stage==='daily'){
      if(enter||code==='Escape')wardrobe();
      return;
    }
    if(code==='Escape'){
      if(stage==='gear')wardrobe();
      else if(look)dress(look);
      return;
    }
    if(enter){
      if(stage==='wardrobe'&&look)dress(look);
      else if(stage==='gear'&&choice)depart.click();
      return;
    }
    const id=(stage==='wardrobe'?wear:extras)[Number(code.slice(-1))-1];
    if(id)take(id);
  }
  $('skipBasics').addEventListener('click',wardrobe);
  change.addEventListener('click',wardrobe);
  undo.addEventListener('click',()=>choose(''));
  $('keepLook').addEventListener('click',()=>dress(look));
  // Tap, drag and keyboard share the same commit path. A missed drop never
  // chooses an item. Pointer capture keeps the active piece under the finger.
  let blocked=null;
  tray.addEventListener('pointerdown',e=>{
    const button=e.target.closest('[data-id]');
    blocked=null;
    if(!button||e.button!==0||drag||!e.isPrimary)return;
    const id=button.dataset.id;
    if(props[id].hidden||props[id].classList.contains('air')||tray.dataset.zoom)return;
    button.setPointerCapture(e.pointerId);
    drag={button,id,p:e.pointerId,x:e.clientX,y:e.clientY,scale:tray.getBoundingClientRect().width/2560};
  });
  tray.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.p)return;
    const {id,x,y,scale}=drag,dx=e.clientX-x,dy=e.clientY-y;
    if(!drag.offset&&Math.hypot(dx,dy)<7)return;
    drag.offset=[dx/scale,dy/scale];
    const o=props[id];
    o.classList.add('held');
    o.style.transform='translate('+dx+'px,'+dy+'px) scale('+(wear.includes(id) ? .72 : 1.045)+') rotate(-3deg)';
    tray.classList.add('dropping');
  });
  function drop(e){
    if(!drag||e.pointerId!==drag.p)return;
    const {id,button,offset,scale}=drag;
    drag=null;tray.classList.remove('dropping');
    // Some touch browsers suppress the click following a drag, particularly
    // when the next tap lands on a label outside the prop's bounding box.
    if(!offset){
      if(e.type==='pointerup'&&e.pointerType!=='mouse'){
        blocked=button;
        take(id);
      }
      return;
    }
    blocked=button;
    const o=props[id];stop(o);
    if(stage==='wardrobe')hint(text.clothes,text.gesture);
    const b=tray.getBoundingClientRect(),x=(e.clientX-b.left)/scale-256,y=(e.clientY-b.top)/scale-224;
    const inside=x>=537&&x<=1490&&y>=250&&y<=(stage==='wardrobe'?974:896);
    if(e.type==='pointerup'&&inside)take(id,offset);
    else if(!reduced.matches&&o.animate)o.animate([{transform:'translate('+offset[0]*scale+'px,'+offset[1]*scale+'px)'},{transform:'none'}],{duration:220,easing:'ease-out'});
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])tray.addEventListener(event,drop);
  tray.addEventListener('click',e=>{
    const b=e.target.closest('[data-id]');
    if(!b){if(tray.dataset.zoom)zoom();return}
    e.stopPropagation();
    if(tray.dataset.zoom&&tray.dataset.zoom!==b.dataset.id){zoom(b.dataset.id);return}
    if(blocked===b&&e.detail){blocked=null;return}
    if(e.detail)b.blur();
    take(b.dataset.id);
  });
  clear();
  return {open,clear,key,seal,dress,choose,get look(){return look},get choice(){return choice},
    get packed(){return stage==='gear'&&!!look&&!!choice},get stage(){return stage}};
})();
