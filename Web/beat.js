/* A short call-and-response inside a take. Cue times are in seconds on
   the actual vocal edit. The optional exercise never advances the day. */
'use strict';
const CampBeat=(()=>{
  const windowSec=.245,perfect=.115,preview=2.12;
  function score(song,exercise=null,offset=0){
    const unit=60/song.bpm;
    if(!exercise)return (song.hits||song.lines.slice(1,7).map(([at])=>at)).map(at=>({at,hold:0}));
    const dance=exercise.type==='dance';
    const sustained=exercise.type==='sing'&&!exercise.joint;
    // Leave a clear count-in even on a short solo lesson. Dance marks track
    // the foot contacts, while a singer follows the voice after the cut.
    const span=Math.min(exercise.sec,song.sec-offset);
    const hold=sustained?Math.min(.78,1.25*unit):0;
    const max=Math.min(7.15,span-.54)-hold;
    const count=dance&&max>5.4?5:4;
    const voice=song.lines[exercise.clip?.line]||song.lines.find(v=>v[0]>=offset-.05);
    const origin=dance?0:Math.max(0,(voice?.[0]??offset)-offset);
    const start=origin>2.42?0:origin;
    if(exercise.clip){
      // Alternate straight beats, pickups and pauses on the half-beat grid.
      // Short lines tighten the rests. Never let two response windows touch.
      const rhythms=[[4,4,4,4],[3,5,4,3],[4,3,3,5],[5,3,4,4],[3,4,5,3],[4,4,3,3]];
      const {number,section}=exercise.clip;
      const pattern=rhythms[(number-1+section)%rhythms.length];
      const tick=unit/2,gap=Math.ceil((2*windowSec+.01)/tick);
      let at=start+Math.ceil((1.58-start)/unit)*unit;
      const slots=Math.floor((max-at)/tick);
      if(slots>=(count-1)*gap){
        let spare=slots-(count-1)*gap;
        return Array.from({length:count},(_,i)=>{
          if(i){
            const extra=Math.min(spare,Math.max(0,pattern[i-1]-gap));
            at+=(gap+extra)*tick;
            spare-=extra;
          }
          return {at,hold:i===count-1?hold:0};
        });
      }
    }
    const times=[];
    for(let n=-1;n<23;n++){
      const at=start+n*unit;
      if(at>=1.58&&at<=max)times.push(at);
    }
    const total=times.length-1;
    // The 5.74 second radio take has room for just four close entrances.
    const notes=Array.from({length:count},(_,i)=>{
      const index=Math.round(Math.min(total,2*(count-1))*i/(count-1));
      // If a whole beat is shorter than the two judgement windows,
      // space the response across the phrase rather than overlap them.
      const at=total>=2*(count-1)?times[index]:1.61+(max-1.61)*i/(count-1);
      return {at,hold:i===count-1?hold:0};
    });
    return notes;
  }
  function judge(notes){
    const scores=[];
    let index=0,chain=0,best=0,hits=0,pending=null;
    function mark(value,text){
      scores.push(value);index++;pending=null;
      chain=value>0?chain+1:0;
      best=Math.max(best,chain);
      if(value>0)hits++;
      return {text,value,chain};
    }
    function finish(value){
      return mark(value,value===1?'正好！':'跟上了');
    }
    function tick(now){
      if(pending)return now>=pending.end?finish(pending.value):null;
      let out=null;
      while(index<notes.length&&now>notes[index].at+windowSec)out=mark(0,'下一拍');
      return out;
    }
    function press(now){
      if(pending)return null;
      const missed=tick(now),note=notes[index];
      if(!note)return missed;
      const delta=now-note.at;
      if(delta<-windowSec)return missed||{text:'早了点',value:null};
      const value=Math.abs(delta)<=perfect?1:.73;
      if(!note.hold)return finish(value);
      pending={end:note.at+note.hold,value};
      return {text:'稳住…',value:null};
    }
    function release(now){
      if(!pending)return null;
      return now>=pending.end-.115?finish(pending.value):mark(0,'松早了');
    }
    function result(){
      const total=notes.length,done=index===total;
      // Skipped beats carry the same automatic score as unattended play.
      const timing=notes.reduce((v,_,i)=>v+(scores[i]||.42),0)/total;
      return {hits,best,total,timing,bonus:done&&hits===total?2:done&&hits>=3?1:0};
    }
    return {notes,scores,tick,press,release,result,get index(){return index},get holding(){return !!pending}};
  }
  // The media clock handles variable network start-up and slow frames.
  // Muted, unavailable or stalled media must not trap a player in a take.
  function clock(){
    let t=0,stall=0,fallback=false;
    function next(dt,media){
      if(media==null||fallback)return t+=dt;
      if(media>t+.0001){stall=0;t=media}
      else if((stall+=dt)>1.65){fallback=true;t+=dt}
      return t;
    }
    return {next,read:media=>fallback||media==null?t:Math.max(t,media)};
  }
  function create(P,screen,song,act=null,offset=0){
    const stage=!act,phone=window.IslandPhone,dance=act?.type==='dance';
    const notes=score(song,act,offset),round=judge(notes),timer=clock(),audio=P.audio;
    const start=Math.max(0,notes[0].at-preview),last=notes.at(-1),end=last.at+last.hold;
    const key=phone?'点拍':'空格';
    const box=document.createElement('div');
    box.className='cueStrip';box.hidden=true;
    const title=stage?'副歌接唱':dance?'跟跳':act.joint?'合拍':act.type==='look'?'找镜头':'跟唱';
    box.innerHTML='<div class="cueTitle"><strong>'+title+'</strong><span class="cueWords"></span></div>'+
      '<div class="cueLine"><div class="cueRail"><div class="cueTrack"><i class="cueGate"></i>'+
      notes.map(n=>'<i class="cueStar'+(n.hold?' long':'')+'" style="width:'+(100*n.hold/preview)+'%"></i>').join('')+
      '</div></div><button type="button" class="cuePad" data-click="hit" aria-label="合拍，长条按住">'+key+'</button></div>'+
      '<div class="cueRead"><span class="cueHint"></span><span class="cueDots">'+notes.map(()=>'<i></i>').join('')+'</span></div>';
    screen.append(box);
    const get=cl=>box.querySelector('.cue'+cl),words=get('Words'),noteEls=box.querySelectorAll('.cueStar');
    const dots=get('Dots').children,tip=get('Hint'),button=get('Pad');
    const media=()=>{const pos=audio.position;return pos==null||audio.name!==song.idx?null:Math.max(0,pos-offset)};
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
    let source=null,t=0,until=-1,feedback='',gone=false;
    const inputTime=()=>timer.read(media());
    function report(q){
      if(!q)return;
      if(q.value!=null){
        for(let i=0;i<round.index;i++){
          dots[i].className=round.scores[i]?'good':'miss';
          noteEls[i].hidden=true;
        }
        if(q.value>0){
          P.lastHit=P.time;
          audio.cue(q.value===1?'tap':'tick',.6);
        }
      }
      feedback=q.text+(q.chain>1?'　'+q.chain+' 连中':'');
      until=t+.52;
      box.dataset.result=q.value>0?'hit':q.value===0?'miss':'';
    }
    function draw(){
      const done=round.index===notes.length;
      const visible=t>=start&&(!!act?.clip||t<=end+1.18);
      if(box.hidden===visible)box.hidden=!visible;
      if(!visible)return;
      const line=song.lines.findLast(x=>x[0]<=offset+t+.095&&(!act?.clip||x[0]>=offset));
      set(words,line&&offset+t-line[0]<5.25?line[1]:act?.clip&&!line?song.lines[act.clip.line][1]:'《'+song.title+'》');
      for(let i=round.index;i<notes.length;i++){
        const delta=notes[i].at-t,el=noteEls[i];
        el.style.left=(100*delta/preview).toFixed(2)+'%';
        if(el.hidden!==(delta>preview))el.hidden=delta>preview;
      }
      const note=notes[round.index],hold=!!note?.hold;
      box.classList.toggle('onBeat',!!note&&Math.abs(note.at-t)<=perfect);
      box.classList.toggle('holding',round.holding);
      box.classList.toggle('sustain',hold);
      box.classList.toggle('resolved',done);
      set(button,done?round.result().hits+'/'+notes.length:hold?'按住':key);
      if(button.disabled!==done)button.disabled=done;
      const guide=hold?'长条到线，按住唱完':phone?'星星到线时点拍':'星星到线时按空格';
      const hits=done?round.result().hits:0;
      set(tip,done?(hits===notes.length?'全中！':hits?'接住了 '+hits+' 拍':'听完这一句'):
        round.holding?'稳住，等长条走完':t<until?feedback:guide);
      if(t>=until&&!done&&box.dataset.result)box.dataset.result='';
    }
    function down(id){
      if(gone||box.hidden||source!=null||P.trans||P.ui.modal||document.hidden||CampTouch.paused||window.IslandDelivery?.paused)return;
      source=id;report(round.press(inputTime()));draw();
    }
    function up(id){
      if(gone||source==null||source!==id&&id!==undefined)return;
      source=null;report(round.release(inputTime()));draw();
    }
    box.addEventListener('pointerdown',e=>{
      if(e.button!==0||(e.isTrusted&&!e.isPrimary)||button.disabled)return;
      e.preventDefault();
      if(e.isTrusted)box.setPointerCapture(e.pointerId);
      down(e.pointerId);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])box.addEventListener(type,e=>up(e.pointerId));
    box.addEventListener('contextmenu',e=>e.preventDefault());
    function step(dt){
      t=timer.next(dt,media());
      report(round.tick(t));draw();return t;
    }
    function close(){
      gone=true;box.remove();source=null;
      if(P.rhythm===api)P.rhythm=null;
      return round.result();
    }
    const api={down,up,step,close,notes,scores:round.scores,result:round.result,
      get position(){return offset+t}};
    P.rhythm=api;
    return api;
  }
  return {score,judge,clock,create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampBeat;
