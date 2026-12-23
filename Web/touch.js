/* Phone input shares the desktop route planner and simulation. */
'use strict';
window.IslandPhone=matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints>0 && /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent));
window.CampTouch=(()=>{
  const root=document.documentElement;
  const phone=window.IslandPhone;
  if(phone)root.classList.add('touch');
  if(!phone&&(!root.requestFullscreen||!document.fullscreenEnabled))root.classList.add('no-full');
  // The cast picker lives in a shadow root and the HUD is rebuilt on sound changes.
  let castButton,barButton,tipTimer,changing=false;
  const full=()=>document.fullscreenElement||document.webkitFullscreenElement;
  function syncFull(){
    const active=!!full(),label=active?'退出全屏':'全屏';
    const path=active?'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5';
    for(const b of [castButton,barButton]){
      if(!b||b.getAttribute('aria-pressed')===String(active))continue;
      b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',label);b.title=label;
      b.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="'+path+'"/></svg>'+(b===castButton?label:'');
    }
  }
  function fullButton(button,home=false){
    if(!phone)return;
    if(home){castButton=button;button.onclick=toggleFull}
    else barButton=button;
    syncFull();
  }
  function screenHelp(){
    const tip=document.getElementById('screenTip');
    const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
    tip.textContent=app?'已从主屏幕打开，当前为独立窗口。':apple?
      '在 Safari 点地址栏左侧的「页面菜单」→「更多」→「隐藏工具栏」。也可点「分享」→「添加到主屏幕」。':
      '当前浏览器未允许全屏，请用系统浏览器打开后再试。';
    tip.hidden=false;
    clearTimeout(tipTimer);tipTimer=setTimeout(()=>{tip.hidden=true},6000);
  }
  async function toggleFull(){
    if(changing)return;
    reset();changing=true;
    document.getElementById('screenTip').hidden=true;
    try{
      // Call directly from the tap so the browser retains user activation.
      if(full()){
        const leave=document.exitFullscreen||document.webkitExitFullscreen;
        if(leave)await leave.call(document);else screenHelp();
      }else if(root.requestFullscreen&&document.fullscreenEnabled!==false){
        await root.requestFullscreen({navigationUI:'hide'});
      }else if(root.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false){
        await root.webkitRequestFullscreen();
      }else screenHelp();
    }catch{screenHelp()}
    finally{changing=false;syncFull()}
  }
  if(phone){
    const changed=()=>{reset();syncFull();document.getElementById('screenTip').hidden=true};
    for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,changed);
    for(const event of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(event,screenHelp);
    document.getElementById('screenTip').onclick=e=>{e.currentTarget.hidden=true};
  }
  let game,stick,knob,owner,active,landscape;
  function reset(){
    if(owner)owner.stick=null;
    if(knob)knob.style.transform='';
    if(stick)stick.classList.remove('run','held');
    active=null;owner=null;
  }
  function move(e){
    if(active!==e.pointerId)return;
    if(!owner||game.trans||game.ui.modal||game.ctrl!==owner||!['field','sea'].includes(game.mode)){reset();return}
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const radius=r.width*.40,mag=Math.hypot(x,y),t=Math.min(1,mag/radius);
    const v=mag>0?radius*t/mag:0;
    knob.style.transform='translate3d('+(x*v).toFixed(2)+'px,'+(y*v).toFixed(2)+'px,0)';
    const sprint=t>.85;
    stick.classList.toggle('run',sprint);
    owner.stick=t<.14?null:{x:x/mag,y:-y/mag,sprint,speed:Math.min(CampTime.rules.runSpeed,.77+.97*t+Math.max(0,t-.74)*4.5)};
  }
  function mount(P){
    if(!phone)return;
    game=P;
    stick=document.getElementById('walkPad');
    knob=stick.querySelector('i');
    const toggle=document.getElementById('paceToggle');
    toggle.onclick=()=>{
      if(P.trans||P.ui.modal||!['field','sea'].includes(P.mode))return;
      P.pace.run=!P.pace.run;
      toggle.setAttribute('aria-pressed',String(P.pace.run));
      toggle.blur();
    };
    landscape=matchMedia('(orientation: landscape)');
    const orient=()=>{
      reset();P.rhythm?.up();
      if(P.s)P.audio.pause(!landscape.matches||document.hidden||P.ui.modal);
    };
    landscape.addEventListener('change',orient);
    stick.addEventListener('pointerdown',e=>{
      if(active!=null||P.trans||P.ui.modal||!P.ctrl||!['field','sea'].includes(P.mode))return;
      e.preventDefault();
      P.cancelRoute?.();
      owner=P.ctrl;owner.takeControl();active=e.pointerId;
      stick.setPointerCapture(active);stick.classList.add('held');move(e);
    });
    stick.addEventListener('pointermove',move);
    for(const name of ['pointerup','pointercancel','lostpointercapture']){
      stick.addEventListener(name,e=>{if(e.pointerId===active)reset()});
    }
    addEventListener('blur',reset);
    document.addEventListener('visibilitychange',reset);
    document.addEventListener('pointerdown',e=>{
      if(e.target.closest('[data-click]'))reset();
    },true);
    const resize=()=>{if(active!=null&&(P.ctrl!==owner||P.trans||P.ui.modal||!['field','sea'].includes(P.mode)))reset()};
    new MutationObserver(resize).observe(document.getElementById('field'),{attributes:true,attributeFilter:['hidden']});
  }
  return {mount,reset,fullButton,toggleFull,get paused(){return phone&&landscape&&!landscape.matches}};
})();
