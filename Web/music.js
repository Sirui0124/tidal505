/* Stage recordings. Rehearsals, camera cues and shoe contacts
   are driven by the game's clock. All sounds are available from file://. */
'use strict';
const CampAudio=(()=>{
  // The three edit points are seconds on the stage master, not on the full single.
  function part(id,index){
    const song=IslandMusic.tracks[id];
    return song.parts?.[index]??(index*16*60/song.bpm);
  }
  // Keep the song ID used for scoring independent of the recorded arrangement.
  function performance(s){
    const song=IslandMusic.tracks[CampSongs.track(s)];
    return song.group!=null&&s.soloSong!==song.idx?IslandMusic.tracks[song.group]:song;
  }
  function album(id){
    const stage=IslandMusic.tracks[id];
    return {...stage,...CampAlbum[id]};
  }
  // 试听、看菜单和取消都不占次数。上课、合练和自练共用每首录音的分句进度。
  function training(s,a){
    const round=a.practice||s.idx&&(CampSongs.lesson(a.id)||a.joint);
    const base=round?CampSongs.track(s):a.type==='dance'?1:a.type==='sing'?0:null;
    if(base==null)return null;
    const i=a.practice?.i,theme=CampTheme.active(s);
    const ensemble=round&&(a.joint||a.practice?.direct&&i===2&&theme);
    const track=ensemble?performance(s).idx:base;
    const song=album(track),counts=s.reels?.[track]||[0,0,0];
    // 固定项目轮换自己的句子。没有指定段落的练习轮流取主歌、副歌和尾声。
    const section=i==null?counts.indexOf(Math.min(...counts)):theme?[1,0,2][i]:i;
    const pool=song.cuts[section],k=counts[section]%pool.length;
    const [offset,duration,line]=pool[k];
    return {id:song.idx,track,song,offset,duration,bpm:song.bpm,section,line,number:k+1,count:pool.length};
  }
  function remember(s,clip){
    if(!clip)return;
    const reels=s.reels??={};
    const counts=reels[clip.track]??=[0,0,0];
    counts[clip.section]++;
  }
  function create(P){
    const trace=[],recording=!!window.islandTake;
    let devicePlayer,ctx,enabled=false,held=false,stopped=false,cursor=0,white,compress,main,ambience,beat,playing,last=0,room='',source='',time=0;
    function mark(kind,data){if(recording)trace.push({t:+P.time.toFixed(5),kind,...data})}
    const volume=(target,n,r=.06)=>target.gain.setTargetAtTime(n,ctx.currentTime,r);
    function init(){
      if(ctx||recording||!window.AudioContext)return;
      ctx=new AudioContext();
      main=ctx.createGain();compress=ctx.createDynamicsCompressor();compress.threshold.value=-14;compress.ratio.value=5;
      main.connect(compress).connect(ctx.destination);
      white=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);
      let seed=2494355;
      for(let j=0;j<2;j++){
        const a=white.getChannelData(j);
        for(let i=0;i<a.length;i++){seed=seed*16807%2147483647;a[i]=2*seed/2147483647-1}
      }
      function wind(freq,Q){
        const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
        s.buffer=white;s.loop=true;g.gain.value=.00001;f.type='bandpass';f.Q.value=Q;f.frequency.value=freq;
        s.connect(f).connect(g).connect(main);s.start();return g;
      }
      ambience=[wind(311,.56),wind(1836,.47),wind(627,.81)];
    }
    function start(value=true,position){
      enabled=value;
      if(enabled&& !recording){init();ctx?.resume().catch(()=>{})}
      if(main)volume(main,enabled?1:0);
      if(playing){
        playing.muted=!enabled;
        if(enabled&&Number.isFinite(position)&&Math.abs(heard()-position)>.085)playing.currentTime=position+lead();
        if(enabled&&!held&&!stopped&&!playing.ended)playing.play().catch(()=>{});
      }
      return enabled;
    }
    const lead=()=>IslandMusic.tracks[source]?.offset||0, heard=()=>Math.max(0,(playing?.currentTime||0)-lead());
    function track(id,vol=.44,offset=0,loop=true){
      const same=playing&&id===source&&!playing.error;
      mark('music',{id,vol,offset,loop});source=id;time=P.time-offset;held=false;cursor=offset;
      if(recording)return;
      if(playing){playing.pause();playing=null}
      if(id==null)return;
      const a=playing=devicePlayer??=new Audio();
      // The plan, stage and replay can all use the same recording.
      if(!same)a.src=TidalAudio.urls[id]||TidalAudio.urls.home;
      if(Number.isInteger(id)&&id>=0&&id<9)offset+=IslandMusic.tracks[id].offset;
      a.loop=loop;a.volume=vol;a.muted=!enabled;
      if(same||offset>0)a.currentTime=offset;
      if(enabled&&!stopped)a.play().catch(()=>{});
    }
    function hold(on){
      if(held===on)return;
      if(on)cursor=playing?heard():P.time-time;
      else time=P.time-cursor;
      held=on;
      if(playing){
        if(held)playing.pause();
        else if(enabled&&!stopped)playing.play().catch(()=>{});
      }
    }
    function seek(sec){
      if(!Number.isFinite(sec)||sec<0)return;
      time=P.time-sec;cursor=sec;
      if(playing)playing.currentTime=sec+(IslandMusic.tracks[source]?.offset||0);
    }
    function listenState(){
      const active=enabled&&!held&&!stopped;
      if(recording)return {at:held?cursor:P.time-time,held,running:active};
      // A play request can still be waiting for data, seeking or blocked by the browser.
      const running=active&&!!playing&&!playing.paused&&!playing.ended&&!playing.error&&!playing.seeking&&playing.readyState>=3;
      return {at:Math.max(0,(playing?.currentTime||0)-(IslandMusic.tracks[source]?.offset||0)),held,running,ended:playing?.ended,loading:playing&&playing.readyState<2,error:!!playing?.error};
    }
    function ramp(level){
      if(playing)playing.volume=Math.max(0,Math.min(1,level));
    }
    function cue(name,level=1){
      mark('fx',{name,level});
      if(!enabled||!ctx||recording)return;
      const now=ctx.currentTime;
      function tone(f,f1,length,v,delay=0,wave='sine'){
        const o=ctx.createOscillator(),g=ctx.createGain(),t=now+delay;
        o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f1,t+length*.7);
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*level,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+length);
        o.connect(g).connect(main);o.start(t);o.stop(t+length+.018);
      }
      function brush(freq,length,v,delay=0,res=.91){
        const b=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter(),t=now+delay;
        b.buffer=white;f.type='bandpass';f.frequency.value=freq;f.Q.value=res;
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*level,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+length);
        b.connect(f).connect(g).connect(main);b.start(t,Math.random()*2.77);b.stop(t+length);
      }
      if(name==='fold'){
        brush(551,.31,.13,0,.58);brush(1911,.17,.053,.06,.64);
        tone(119,53,.12,.06,.08);
      }else if(name==='packet'){
        for(const [i,f] of [2720,4140,2210,3225].entries())brush(f,.064,.043,i*.035,.83);
        tone(157,65,.11,.033,.085);
      }else if(name==='case'){
        brush(402,.26,.11,.04);tone(125,41,.28,.14,.105);
        brush(2117,.067,.14,.14);tone(750,327,.064,.034,.149);
      }else if(name==='ping'){
        tone(784,784,.29,.043);tone(1174.66,1174.66,.48,.036,.093);
      }else if(name==='detector'){
        for(const delay of [0,.16])tone(1550,1550,.117,.043,delay,'triangle');
      }else if(name==='phone'){
        for(const delay of [0,.29]){
          tone(128,104,.18,.054,delay,'triangle');brush(159,.18,.086,delay,.65);
        }
      }else if(['wood','shoe','sand','deck'].includes(name)){
        const deep=name==='wood'||name==='deck';
        brush(name==='sand'?1528:2760,.119,.052);brush(520,.128,.068,.016);
        if(name!=='sand')tone(deep?114:179,deep?57:82,.102,deep?.063:.041,.014);
      }else if(name==='door'){
        tone(138,61,.244,.164,.132);brush(1806,.071,.077);brush(418,.219,.21,.127);brush(823,.61,.038,.069);
      }else if(name==='win'||name==='friend'||name==='plus'){
        for(const [j,n] of (name==='friend'?[523,784,988]:name==='win'?[440,554,659,988]:[784,1047]).entries())tone(n,n,.42,.047,.074*j);
      }else if(name==='tick'||name==='tap'){
        if(name==='tap')tone(110,60,.19,.097);
        tone(name==='tick'?591:1318,880,.108,.047);brush(2608,.15,.025);
      }else if(name==='turn'||name==='step'){
        brush(628,.55,.089);tone(167,45,.365,.065,.143);
      }else if(name==='snap'){
        brush(2410,.065,.21);brush(1054,.171,.16,.04);tone(90,62,.116,.083);
      }else if(name==='clap'){
        brush(421,.67,.29);brush(1136,.47,.16,.149);brush(2227,.11,.093);
      }else if(name==='reveal'){
        tone(200,41,.69,.192);brush(577,.47,.18);tone(880,880,.616,.035,.12);
      }else if(name==='zip'){brush(1324,.56,.162);brush(301,.16,.25,.324)}
      else{tone(733,916,.079,.028);brush(1380,.055,.023)}
    }
    function step(ctrl,loc){
      const k=ctrl?.travel?.contacts??0;
      if(k!==last&&ctrl?.motion>.1){
        const a=loc!=='island'?'wood':ctrl.p.y<-35&&Math.abs(ctrl.p.x)<1.81?'deck':ctrl.p.y<-28.1?'sand':'shoe';
        cue(a,ctrl.motion>2?1.04:.82);
      }
      last=k;
      if(loc!==room){mark('room',{id:loc});room=loc}
      if(P.time-(beat??-1)<.18)return;
      beat=P.time;
      const shore=loc==='island'?Math.min(1,Math.exp(-.093*(ctrl.p.y+37.))):0;
      const near=loc==='island'?Math.exp(-.22*Math.max(0,Math.hypot(ctrl.p.x,ctrl.p.y+11)-3.)):0;
      mark('wind',{shore,near,loc});
      if(enabled&&ctx){
        const wave=.6+.23*Math.sin(.96*P.time)+.21*Math.sin(1.83*P.time+.97);
        volume(ambience[0],loc==='island'?.031+.17*shore*wave:.002,.154);
        volume(ambience[1],loc==='island'?.012+shore*.075*wave:.0001,.154);
        volume(ambience[2],.095*near,.213);
      }
    }
    function pause(bool){
      stopped=bool;
      if(playing&&enabled){if(bool)playing.pause();else if(!held&&!playing.ended)playing.play().catch(()=>{})}
      if(ctx){if(bool)ctx.suspend();else if(enabled)ctx.resume().catch(()=>{})}
    }
    return {trace,track,cue,step,pause,start,hold,seek,listenState,ramp,get enabled(){return enabled},get name(){return source},
      // During a seek the element can still report the previous chorus position.
      get position(){return !playing||!enabled||playing.error||playing.ended?null:
        playing.seeking||!playing.readyState?0:heard()},
      get offset(){return playing&&!playing.paused&&enabled?heard():P.time-time}};
  }
  return {create,part,album,training,remember,performance};
})();
