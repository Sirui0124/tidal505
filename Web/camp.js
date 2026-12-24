/* 潮汐岛 90 天 — PC edition. The UI, motion and event clock are shared
   by live input and deterministic screen capture. No servers or accounts. */
'use strict';
(()=>{
  const S=IslandSeason,{$,icon,html,pad,sq}=CampHUD,{opt,back}=IslandLife;
  const {ease,clamp}=CampMotion,pi=Math.PI;
  const take=window.islandTake||null;
  const P=window.IslandGame={time:0,mode:'home',ready:false,room:'',entry:'',lastHit:-1,sceneAt:0,
    s:null,trans:null,after:null,target:'',travelTitle:'',start:0,frames:0,err:null,act:null,talk:null};
  Object.defineProperty(P,'waitingForInput',{get(){
    return !!(take||CampTouch.paused||ui.modal||StarWelcome.reading||P.mode==='home'&&!selected);
  }});
  P.pace=IslandGuide.createPace();
  const slot='tidal505.island.2',historySlot='tidal505.ends.2',canvas=$('island');
  const audio=P.audio=CampAudio.create(P),ui=P.ui=CampHUD.create(P);
  P.player=CampPlayer.create(P);
  let W,V,island,cast,play,dir,life,selected,previous=null,drag,saveAt=0;
  let lastClock=performance.now(),process=false,taps,phaseAt=0;
  const trace=[];
  function fail(error){
    if(P.err)return;
    const text=String(error?.message||error);
    P.err=text;
    if(Tide.problem){Tide.problem(text);console.error(error);return}
    $('err').hidden=false;
    $('err').innerText=window.IslandLAN?'载入没有完成。\n'+text+'\n请用手机浏览器重新打开，确认和电脑连着同一 Wi-Fi。':'这次载入没有完成。\n'+text+'\n保留文件旁边的 Web 文件夹，用电脑版 Edge 或 Chrome 重新打开。';
    console.error(error?.stack||error);
  }
  function read(){
    try{
      const q=Tide.loaded;
      if(q&&S.validate(q)&&Tide.valid(q)){
        previous=q;if(Tide.importing){if(!Tide.save(q,S.day(q),true)){previous=null;return}Tide.importing=false}
      }
    }catch(_){}
    html('return',previous?`<button class="command" data-click="resume"><span>${previous.phase==='end'?'回看结局':'读取存档'}</span>${icon('next')}</button>`:'');
    StarWelcome.saved(previous);
  }
  function save(position=true){
    const s=P.s;if(!s||P.err)return;
    if(position&&s.phase==='field'&&!s.night&&!S.breakfastDue(s)&&P.ctrl&&P.room!=='show'&&!P.act){
      const c=P.ctrl;
      s.spot={room:P.room,entry:P.entry,at:[c.p.x,c.p.y,c.yaw],face:c.face,dist:c.targetDist,pitch:c.pitch};
      if(P.visitors?.length)s.spot.visitors=Object.fromEntries(P.visitors.map(r=>[r.key,r.id]));
    }
    saveAt=P.time;
    Tide.save(s,S.day(s));
  }
  function snapshot(){
    const s=P.s,c=P.ctrl,rep=s?.reports.at(-1);
    return {time:P.time,mode:P.mode,phase:s?.phase,ready:P.ready,day:s&&S.day(s),room:P.room,target:P.target,travel:P.travelTitle,
      pos:c&&[c.p.x,c.p.y,c.face,c.yaw],route:c?.route.length,guard:P.guard,near:life?.nearby?.id,transition:!!P.trans,
      choices:ui.choices.map(o=>o.title),episode:P.episode?.page,act:P.act?.id,speaker:P.talk?.id,energy:s?.energy,health:s?.health,ate:!!s?.today?.food,stats:s?.stats,bond:s?.bond,
      unit:s?.unit,vote:s?.vote,rank:s?.rounds.at(-1)?.rank,air:rep&&[rep.seconds,rep.grade,rep.kind],event:s?.activeEvent,
      night:s?.night,strain:s?.clock?.strain,money:s?.money,minute:s?.clock?.minute,meters:s?.clock?.meters,goal:s?.phase==='field'?S.mission(s):null,sky:W?.sky,clock:P.showTime,beat:P.beat,score:P.scores,error:P.err,triangles:W?.count?.triangles,programs:W?.renderer.info.programs.length};
  }
  function transition(apply,tag='',out=.265,inc=.48){
    if(P.trans)return;
    const status=typeof tag==='string'?{title:tag}:tag;
    const hold=status?.title?.length?1.064:0;
    P.trans={at:P.time,apply,done:false,status,out,inc,hold};
    $('fade').className='screen';ui.note('');
  }
  async function curtain(){
    const j=P.trans;if(!j)return;
    const t=P.time-j.at,rest=t-j.out;
    if(rest>=0&&!j.done){
      j.done=true;
      const l=j.status;
      $('fade').style.opacity='1';
      if(j.hold){
        $('jump').style.opacity='1';
        html('jump',`<b>${l.day?'DAY '+pad(l.day):''}</b><em>${l.title}</em>${l.caption?'<small>'+l.caption+'</small>':''}`);
      }
      await j.apply();
      // Finish the first outfit upload behind the scene transition.
      await cast.ready();lastClock=performance.now();
    }
    if(j.hold&&j.done)$('jump').style.opacity=1-ease((rest-j.hold*.71)/(.30*j.hold));
    $('fade').style.opacity=t<j.out?ease(t/j.out):1-ease((rest-j.hold)/j.inc);
    if(rest>=j.hold+j.inc){
      P.trans=null;$('fade').className='';$('fade').style.opacity='0';html('jump','');
      if(P.ctrl)P.ctrl.keys.clear();
    }
  }
  function delayed(t,fun){P.after={at:P.time+t,fun}}
  function intro(bag){
    if(selected||bag!=='last'&&!CampProfiles.hasBag(bag))return;
    const s=bag==='last'?previous:S.create(crypto.getRandomValues(new Uint32Array(1))[0],bag,Admission.reply,Admission.look);
    if(!s)return;
    StarWelcome.hide();
    if(bag!=='last')s.arrival='desk';
    selected=s;
    // Keep the first departure in memory for a retry. Persist only a valid
    // on-island checkpoint, never overwrite an older save on network failure.
    Tide.departure=JSON.parse(JSON.stringify(s));
    audio.start();if(bag==='last')audio.cue('zip');audio.track('home',.39,0,true);
    const dwell=Admission.ticket(s,bag==='last');
    P.departAfter=take?0:performance.now()+dwell*1000;
    if(P.ready)launch();
  }
  let departure=0;
  function launch(){
    if(P.mode!=='home'||!selected||P.trans)return;
    clearTimeout(departure);
    const left=P.departAfter-performance.now();
    if(left>4){departure=setTimeout(launch,left);return}
    $('arrive').hidden=true;P.s=selected;
    transition(async()=>{
      P.start=P.time;P.mode='chapter';
      await phase(true);
    },P.s.phase==='field'?{day:S.day(P.s),title:'潮汐岛',caption:S.ep(P.s).title+' · '+(S.ep(P.s).event-S.day(P.s))+' 天后'}:'',.43,.73);
  }
  function home(){Tide.leave();return;
    previous=P.s;P.s=null;selected=null;P.mode='home';P.ctrl=null;P.room='';
    W?.actor?.driver?.releasePortrait();P.cast?.hide();ui.toggle('home');$('loading').hidden=true;
    Admission.reset();read();
    audio.track('home',.47,0,true);
  }
  function opening(){
    read();
    P.departAfter=0;
    ui.progress(.01,'去潮汐岛的船');
    if(Tide.loaded&&!previous){fail(Error('海岛进度未通过校验，原进度保留。'));return}
    if(previous)intro('last');else if(Admission.queued)intro(Admission.queued);
  }
  function stageDialog(data){P.mode='dialog';P.talk=null;ui.ask(data);save()}
  function mark(){P.sceneAt=P.time;phaseAt=P.time}
  function dayName(s){
    const d=S.day(s),e=S.ep(s);
    if(CampTheme.active(s)&&s.phase==='field')return {day:d,title:CampThemeLines.days[s.date].title,caption:'《第五拍》 · 主题曲教学 '+(s.date+1)+' / 7 天'};
    if(s.phase==='field')return {day:d,title:s.idx===1&&s.date===0?'第一次公演 · 自由组队':d===2?'分段排练':d===3?'初舞台 · 最后彩排':d===38?'第二次公演 · 分组':d===60?'第三次公演 · 原创':d===82?'决赛周':'排练日',caption:(e.event-d)+' 天后 · '+e.title};
    if(s.phase==='rank')return {day:d,title:s.idx===4?'成团名单':'顺位公布',caption:'前 '+e.cut+' 名'+(s.idx===4?'成团':'留下')};
    return {day:d,title:s.phase==='vote'?'开拍前 · 选 C 位':e.title,caption:'录制现场'};
  }
  async function newDay(resume){
    const s=P.s,day=S.day(s),pos=s.spot;
    const location=pos&&['island','studio','dorm','meal','gym','lounge'].includes(pos.room);
    if(day===3)CampEpisode.warm(['arrival','desk']);
    if(S.breakfastDue(s)){
      // 把当天原定的起点留给早餐之后。读档回到尚未作答的寝室，避免跳过通告。
      await life.scene('dorm','dorm',S.bedside().at);
      if(!resume||audio.name!=='home')audio.track('home',.268,0,true);
      life.camp.morning(()=>{
        save(false);
        if(pos?.room==='dorm'||!location&&(day===2||day===3)){
          life.field();startSchedule(s,day,false);
        }else transition(()=>newDay(false),'',.18,.32);
      });
      return;
    }
    if(location){
      await life.scene(pos.room,pos.entry,pos.at);
      P.ctrl.face=pos.face??pos.at[2];P.ctrl.pitch=pos.pitch??.107;
      P.ctrl.targetDist=P.ctrl.dist=clamp(pos.dist||3.87,1.035,8.6);
      P.ctrl.camera(.01);
    }else if(day===1)await life.scene('island','fountain',s.arrival?[-6.42,-15.36,0]:null);
    else if(CampTheme.active(s)&&!s.theme.introduced)await life.scene('studio','vocal',[-3.55,1.61,0]);
    else if(s.idx===1&&s.date===0){
      await life.scene('island','sea');
    }else if(day===2||day===3)await life.scene('dorm','dorm',S.bedside().at);
    else if(s.date===0)await life.scene('island',day===60?'pier':'fountain');
    else if(CampTheme.active(s)||s.idx===1&&s.date===1||day===45)await life.scene('dorm','dorm');
    else await life.scene('studio',CampProfiles.first(s.bag).entry==='vocal'?'vocal':'dance');
    if(!resume||audio.name!=='home')audio.track('home',.268,0,true);
    startSchedule(s,day,resume);
  }
  function startSchedule(s,day,resume){
    if(s.activeEvent)life.incident();
    else if(day===1&&s.arrival&&s.arrival!=='met'&&s.arrival!=='explore')life.welcome(s.arrival);
    else if(CampTheme.active(s)&&!s.theme.introduced)life.music.intro();
    else if(!resume&&(day===2||day===3))ui.note('<span class="dormNote">'+CampSongTalk.morning(s,day)+'</span>',6.5);
    else if(!resume&&CampClassmates.newcomer(s)){
      const id=CampClassmates.newcomer(s),next=CampClassmates.location(s,id);
      const first=id==='p001'?'周岚在琴边留了把椅子。“谁来跟我分第一句？”':
        S.names(s,id)+' · '+CampClassmates.byId[id].role;
      const tail=s.idx===1&&s.date===0?'背包里多了一张补给单，去水摊接单，给队友送冰饮。':
        s.idx===1&&s.date===1?'603 寝室的书桌边，有人喊你一起玩 21 点':'打开通告里的同学录，可以带路。';
      ui.note('<em>'+(next?.title||'岛上同学录')+'　·　新同学</em><br>'+first+'<br><small>'+tail+'</small>',5.2);
    }
    else if(!resume&&s.idx===1&&s.date===0)ui.note('背包里多了一张补给单，去水摊接单，给队友送冰饮。',4.2);
    else if(!resume&&s.idx===1&&s.date===1)ui.note('603 寝室的书桌边，有人喊你一起玩 21 点',4);
    ui.update(true);save();
  }
  async function phase(resume=false){
    const s=P.s,e=S.ep(s);
    dir.reset();P.act=P.talk=null;P.target='';P.travelTitle='';mark();
    // Reopening a broadcast or ending can skip the field's wardrobe setup.
    // 同场表演与导师评级仅在第一场启用，主题曲也用 idx=0。
    const firstStage=!s.idx&&!CampTheme.active(s)&&['plan','show','aired'].includes(s.phase);
    if(s.phase!=='field')Venues.color(W.actor.mesh,s.grade,s.equipped,s.look);
    if(firstStage)CampEpisode.warm(s.phase==='plan'?['arrival','desk']:['solo','judge','grade']);
    if(s.phase==='end'){
      if(!s.end)return;
      const memo=s.end;
      let count=1;
      try{
        const history=JSON.parse(localStorage.getItem(historySlot)||'[]');
        if(Array.isArray(history)){
          if(!history.includes(memo.key))history.push(memo.key);
          count=history.length;localStorage.setItem(historySlot,JSON.stringify(history));
        }
      }catch(_){}
      if(P.room!=='show'){
        await V.enter(null);P.cast.hide();P.room='island';P.ctrl=island;island.warp('pier');P.ctrl.pitch=.092;
        P.ctrl.update(.03);
      }
      audio.track('home',.497,10.67,true);
      stageDialog({style:'panel',tag:'第 '+memo.day+' 天　·　结局收集 '+count+' / 8',title:memo.title,text:memo.body,
        caption:'练习 '+s.done+' 次　·　正片 '+s.reports.reduce((a,b)=>a+b.seconds,0)+' 秒',
        footer:CampSatchel.totals(s,true),options:[opt('回到首页',()=>transition(home)),opt('去海边走走',()=>postcard()),
          ...(s.rounds.length===4?[opt('看十一人成团名单',()=>document.querySelector('#tide-roster').click())]:[])]});
      return;
    }
    if(s.phase==='field'){
      if(s.night||CampTime.collapsed(s)||s.clock.minute>=CampTime.END){
        if(!s.night)S.returnHome(s);
        await bedside();
      }else await newDay(resume);
      return;
    }
    if(P.ctrl)P.ctrl.stop();P.room='show';
    await V.enter('show');dir.lineup();W.show=true;
    const nextPhase=async()=>{S.next(s);save();audio.cue('turn');transition(()=>phase(),dayName(s),.31,.67)};
    const id=k=>S.names(s,k),peers=['lin',...s.unit],joint=k=>S.candidateStats(s,k);
    if(s.phase==='plan'&&!s.idx&&!CampSongs.current(s)){
      life.music.choose(()=>phase(),true);return;
    }
    const song=CampAudio.performance(s);
    if(s.phase==='vote'){
      audio.track('rank',.39,0,true);
      const chosen=s.manual===2?'你们三人各投一票，可以投自己。':'有 '+(2-s.manual)+' 个空位由节目组补齐。每人一票，可以自荐。';
      stageDialog({style:'cardinal',tag:'第一次公演　·　组内投票',title:'谁站 C 位？',caption:chosen+' 同票看综合实力，队友会考虑实力和交情。',
        options:peers.map(k=>{const b=joint(k);return opt(k==='lin'?'我想试试':id(k)+(b.bond?'　♥ '+b.bond:''),()=>{
          const q=S.elect(s,k);if(!q)return;
          audio.cue('snap');save();transition(()=>phase(),'',.21,.35);
        },'声乐 '+b.vocal+'　舞蹈 '+b.dance+'　镜头 '+b.camera)})});
    }else if(s.phase==='elected'){
      const v=s.vote;
      audio.cue('friend');
      const vote=peers.map(k=>id(k)+' → '+id(v.votes[k])).join('　　');
      stageDialog({style:'cardinal',tag:'三票已开　·　'+(v.tied?'同票，综合实力决胜':v.total[v.winner]+' 票当选'),title:id(v.winner)+' 站 C 位',
        text:v.winner==='lin'?'“副歌我来，最后四拍我们一起。”':LinLines.chat(v.winner,'part')||'“这四拍我来领。”',
        caption:vote,options:[opt('选舞台策略',async()=>{S.next(s);await phase()})]});
    }else if(s.phase==='plan'){
      function plan(){
        const song=CampAudio.performance(s);
        const choices=S.styles(s).map(a=>opt(a.title,()=>{
          if(S.record(s,a.id)){audio.cue('step');save();transition(()=>phase(),'',.36,.38)}
        },a.tag+'　·　'+a.brief));
        if(CampTheme.canAudition(s))choices.push(opt('参加主题曲片头试音',()=>life.camp.audition(plan),'自愿参加，开拍前截止'));
        audio.track(song.idx,.264,0,true);
        const group=IslandMusic.tracks[CampSongs.track(s)].group;
        const versions=group==null?'':`<div class="songVersion" role="group" aria-label="选择本场演唱版本">
          <span>试听副歌</span><button data-click="version:group" aria-pressed="${song.idx===group}">女团合唱 · ${Tide.formation(s,true).length} 人</button>
          <button data-click="version:solo" aria-pressed="${song.idx!==group}">${Tide.byRole.lin.name}独唱</button></div>`;
        stageDialog({style:'panel musicPanel planSong',extra:versions+CampPlayer.empty,tag:e.title+'　/　录制前',title:'《'+song.title+'》',text:CampTheme.active(s)?(s.theme.submission?'片头试音已交（'+s.theme.submission+'）。':'')+'从前奏开始录。老师要看你一边跳，一边把副歌唱稳。':s.idx===0?'镜头亮起来，你先做什么？两种开场都按跳过六拍试算，导师取四项平均分。':'这次，想让观众记住哪一段？',
          caption:s.idx===1?'C 位　'+id(s.center)+'<br>队友　'+s.unit.map(id).join(' · '):!s.idx?CampSongs.rows(s).map(r=>r.name+' '+r.value+'%').join('　'):song.mood,options:choices});
        P.player.mount(song.idx);
      }
      if(firstStage&&!s.episode?.ready)return CampEpisode.open(P,'hall',plan);
      plan();
    }else if(s.phase==='show'){
      playStage();
    }else if(s.phase==='aired'){
      audio.track(song.idx,.302,CampAudio.part(song.idx,1),true);audio.cue('snap');
      // 一键仍可进入下一轮。想多看几句时，在原结算页上打开这一期的片段。
      const clip=CampAftershow.program(s);
      function showReport(data){
        if(clip){
          clip.stamp=e.short||e.title;
          data.options.push(opt(clip.label,()=>CampEpisode.watch(P,clip,()=>stageDialog(data)),CampTheme.active(s)?clip.title:''));
        }
        stageDialog(data);
      }
      if(CampTheme.active(s)){
        const r=s.theme.result;
        showReport({style:'panel',tag:'主题曲考核　·　方老师',title:'MV 站位　'+r.slot,text:CampThemeLines.conclude[r.review],
          caption:'唱跳考核 '+r.score+' 分　·　'+(r.bonus?'镜头感 +'+r.bonus+'　·　':'')+'录制日餐补 +¥'+r.fee,
          options:[opt('去找队友',nextPhase,e.post)]});
        return;
      }
      const r=s.reports.at(-1);
      if(!s.idx&&r.audience&&r.song?.values)return CampDebutShow.open(P,stageDialog,nextPhase,opt,e.post);
      const start=S.ep(s).rank;
      const hint=start?'第 '+start+' 天 · 公布前 '+e.cut+' 名':e.post;
      showReport({style:'panel airReport',tag:e.title+'播出　·　《'+sq(song.title)+'》',title:clip?.title||(''+Tide.byRole.lin.name+'的正片镜头'),extra:`<div class="tally">${r.seconds}<small>秒　${Tide.byRole.lin.name}的正片镜头</small></div><p class="caption">${r.song?'《'+sq(r.song.title)+'》　'+sq(r.song.review):sq(r.note)}${s.idx===0&&s.debut?.together?'<br>'+sq(LinLines.firstMeet[s.debut.mentor]?.echo||''):''}</p><div class="feed">${CampAftershow.comments(s,r).map(b=>'<div>'+sq(b)+'</div>').join('')}</div><div class="caption">${s.idx===1?'分班　<b>'+r.grade+' 班</b>　·　':''}新增支持 <em>+${r.support.toLocaleString('zh-CN')}</em>${r.fee?'　录制日餐补 +¥'+r.fee:''}</div>`,
        options:[opt(start?'去听顺位':'去领主题曲任务',nextPhase,hint)]});
    }else if(s.phase==='rank'){
      showRank();
    }
    save();
  }
  function showRank(){
    const s=P.s,e=S.ep(s),q=s.rounds.at(-1);
    audio.track('rank',.596,0,true);
    P.mode='count';P.revealed=false;phaseAt=P.time;ui.toggle('show');
    html('broadcast',`<div class="corner"><img src="Web/mark.svg" alt="">海盐505　·　顺位发表　/　${q.total} 进 ${q.cut}</div><div class="trackname"><b>047　${Tide.byRole.lin.name}</b>${q.cut} 个席位，最后一张是谁的？</div>`);
  }
  function reveal(){
    if(P.revealed)return;
    P.revealed=true;
    const s=P.s,q=s.rounds.at(-1),report=s.reports.at(-1),final=s.idx===4;
    audio.cue(q.pass?'win':'reveal');
    const status=q.pass?(final?'成团':'晋级'):'止步';
    const go=()=>{
      S.next(s);save();transition(()=>phase(),s.phase==='end'?'':dayName(s),.343,.57);
    };
    const title=q.pass?(final?'你的名字亮起来了。':'你留下来了。'):'这一轮，没能留下。';
    const gap=Math.abs(q.votes-q.threshold);
    const margin=gap&&Math.abs(q.rank-q.cut)<=6?(q.pass?'比第 '+q.cut+' 名多 ':'离第 '+q.cut+' 名还差 ')+gap.toLocaleString('zh-CN')+' 票。':'';
    const sources=q.sources?`<p class="demoHint">初舞台 ${q.sources[0].toLocaleString('zh-CN')} 票 ＋ 一公 ${q.sources[1].toLocaleString('zh-CN')} 票 ＝ ${q.votes.toLocaleString('zh-CN')} 票</p>`:'';
    const rows=q.near.map(r=>`<div class="${r.id==='lin'?'self':''}"><i>${pad(r.rank)}　${r.name}</i><b>${r.votes.toLocaleString('zh-CN')} 票</b></div>`).join('');
    stageDialog({style:'panel',tag:'第 '+S.day(s)+' 天　·　'+q.total+' 进 '+q.cut+'　/　'+status,
      extra:`<div class="tally">${q.rank}<small>名　${title}</small></div>${sources}<div class="summary">${rows}</div><p class="caption">${margin}${report.reason}</p>`,
      options:[opt(q.pass&&!final?'下一轮':'看我的结局',go,q.pass&&!final?S.ep(s).post:'第 '+q.day+' 天') ]});
  }
  function postcard(){
    transition(async()=>{
      P.mode='sea';P.cast.hide();await V.enter(null);
      P.room='island';P.ctrl=island;island.warp('pier');P.play.clear();island.reset();
      ui.toggle('show');html('broadcast',`<button class="skip" data-click="home">回到出发前夜　${icon('next')}</button>`);
    });
  }
  function advance(confirmed=false,skippedMeal=false){
    const s=P.s;if(P.mode!=='field')return;
    if(!confirmed&&CampErrand.pending(s)&&S.canWrap(s)){
      life.ask({tag:'林乃文的镜头包',text:LinLines.errand.miss,options:[
        ...(CampErrand.mission(s)?[opt('接着跑这一趟',()=>{life.field();life.goals()})]:[]),
        opt('今天先收工',()=>{life.field();advance(true)}),back(()=>life.field(),'我再想想')]});
      return;
    }
    if(!confirmed&&s.pack?.crate===1&&CampTime.remaining(s)>=CampTime.durations.unload){
      const site=CampMarket.sites[CampMarket.destination(s)];
      life.ask({tag:'冰饮送货单',text:'还有一箱冰饮没送到'+site+'。今天不送，工钱就领不到了。',
        options:[opt('继续送货',()=>{life.field();P.satchel.deliver()},'卸货 '+CampTime.span(CampTime.durations.unload)+'　体力 −'+CampMarket.job.cost+'　+¥'+CampMarket.job.pay),
          opt('放弃这单，收工',()=>{life.field();advance(true)}),back(()=>life.field(),'再想想')]});
      return;
    }
    if(!S.canWrap(s)){ui.note('先选歌，跟方老师上课或自己排一段');return}
    if(!skippedMeal&&!s.today.food&&S.describe(s,'food').go&&(s.energy||life.nearby?.id==='food')){
      const here=life.nearby?.id==='food';
      const plan=S.nightPlan(s,false);
      life.ask({tag:'收工前　·　饭卡还没刷',text:'今天还没吃正餐。要去食堂吃点东西再回去吗？',
        footer:'现在 '+CampTime.stamp(s.clock.minute)+'　·　健康 '+s.health,options:[
          opt(here?'看看今天的菜':'去食堂',()=>{life.field();if(here)life.camp.meals();else life.go('meal')},'盒饭免费　·　用餐 '+CampTime.durations.food+' 分钟'),
          opt('今天不吃了，收工',()=>{life.field();advance(confirmed,true)},'健康 '+s.health+' → '+plan.health+'　体力 '+s.energy+' → '+plan.wake),
          back(()=>life.field(),'再想想')]});
      return;
    }
    if(s.idx===1&&s.date===S.ep(s).days.length-1&&s.unit.length<2){
      life.ask({tag:'最后一次合练',text:'队里还空着 '+(2-s.unit.length)+' 个位置。',options:[opt('我再去问问',()=>life.field()),opt('让节目组补位',nextDay,'余下队友随机安排，之后不能再换')]});
    }else nextDay();
  }
  function returnHome(){
    const s=P.s;
    if(P.trans||!S.returnHome(s))return false;
    life.cancel();CampTouch.reset();P.mode='night';P.act=null;
    save(false);
    P.daylight.prepare(s.night==='first'?CampTime.END:s.clock.minute);
    if(s.night==='collapse'){
      P.mode='faint';mark();dir.release();ui.toggle('act');ui.note('');
      html('sub','<small>体力耗尽</small><span class="roomLine">“'+LinLines.homecoming.help+'”</span>');
    }else transition(bedside,'',.3,.43);
    return true;
  }
  function bedtimeLine(i){
    const a=P.act,s=P.s;
    if(!a?.pages||P.mode!=='night')return;
    if(i>=a.pages.length){finishDay();return}
    const [who,line,recall]=a.pages[i],last=i===a.pages.length-1;
    const fell=s.night==='collapse',late=s.night==='curfew';
    const note=fell?'提前收工':late?'熄灯查寝':'登岛第一晚';
    const tag=recall?'回忆　·　'+({school:'初中小剧场演出',sing:Tide.origin.home,onair:'直播间'})[recall]:
      i===0?'603 寝室　·　'+note+(!fell&&s.reply==='rival'?'　·　加练  舞蹈 +2':''):'603 寝室';
    const panel=$('sub').querySelector('.bedStory');
    panel.dataset.memory=recall||'';
    panel.querySelector('.bedSpeaker').textContent=who+'　·　'+tag;
    panel.querySelector('.roomLine').textContent=line;
    panel.querySelector('.bedNext').textContent=last?'睡吧':'继续';
    a.page=i;
    a.until=a.time+Math.max(4.1,1.7+line.length*.16);
    s.bedLine=i;
    save(false);
  }
  async function bedside(){
    const s=P.s,fell=s.night==='collapse',lines=LinLines.homecoming;
    await life.scene('dorm','dorm');
    const a=P.act={id:'bed',type:'rest',sec:fell?5.1:4.2,time:0};
    if(S.day(s)===1){
      a.firstNight=true;a.pages=LinLines.firstNight(s);
      const page=Number.isInteger(s.bedLine)&&s.bedLine>=0&&s.bedLine<a.pages.length?s.bedLine:0;
      html('sub',`<div class="bedStory">
        <button data-click="bedline" class="bedContinue">
          <span class="bedWords" aria-live="polite" aria-atomic="true"><span class="bedSpeaker"></span><span class="roomLine"></span></span>
          <span class="bedArrow"><span class="bedNext"></span>${icon('right')}</span>
        </button>
        <button data-click="skip" class="bedSkip">跳过 <kbd>F</kbd></button>
      </div>`);
      bedtimeLine(page);
      dir.introAct(a);dir.bedside(a,0);return;
    }
    dir.introAct(a);dir.bedside(a,0);
    const who=cast.visible[0],name=who?S.names(s,who.id):'室友';
    const line=fell?lines.collapse:'值班老师刚点完名。小点声，我给你留了盏灯。';
    const tag=fell?'体力耗尽，室友把你送回了 603 · 提前收工':'熄灯查寝 · 已回 603';
    html('sub',`<small>${CampTime.stamp(fell?s.clock.minute:CampTime.END)}　${tag}</small><span class="roomLine">${sq(name)}　“${line}”</span><button data-click="skip">继续　<kbd>F</kbd></button>`);
    save(false);
  }
  function nextDay(){
    if((S.day(P.s)===1||P.s.clock.minute>=CampTime.END)&&returnHome())return;
    finishDay();
  }
  function finishDay(){
    const s=P.s;
    if(P.trans||!S.advanceDay(s))return;
    delete s.bedLine;
    life.cancel();
    // A refresh inside the fade must not collect a second order or respawn
    // in yesterday's room. The bed shot is cosmetic, never a daytime nap.
    save(false);audio.cue('turn');
    transition(()=>{
      if(P.mode==='night'&&P.act)dir.endAct(P.act);
      return phase();
    },{...dayName(s),caption:dayName(s).caption+(s.lastMeal?.change?'　·　健康 '+(s.lastMeal.change>0?'+':'−')+Math.abs(s.lastMeal.change):'')},.31,.6);
  }
  function playStage(){
    const song=CampAudio.performance(P.s);P.mode='show';ui.toggle('show');
    if(!P.s.idx&&!CampTheme.active(P.s))Venues.color(W.actor.mesh,'',false,P.s.look);
    else W.actor.mesh.fabric?.('chorus',0);
    P.beat=0;P.showTime=0;P.lastHit=-10;P.played=-1;
    P.beatSong=song;
    phaseAt=P.time;audio.track(song.idx,.87,0,false);
    html('broadcast',`<div class="corner"><img src="Web/mark.svg" alt="">海盐505　·　${S.ep(P.s).title}<em>ON AIR</em></div>
      <div class="trackname"><b>${song.title}</b><i>047</i>${Tide.byRole.lin.name}${!P.s.idx&&!CampTheme.active(P.s)?'　·　夏姐工作室':''}${P.band.length>3?'　·　'+P.band.length+' 人合唱':P.s.unit.length?'　·　'+P.s.unit.map(k=>S.names(P.s,k)).join('　'):''}</div>
      <button class="skip" data-click="skip">跳过　<kbd>F</kbd></button>`);
    const screen=$('broadcast'),lyric=document.createElement('div');
    lyric.className='stageLyric';screen.append(lyric);
    taps={lyric,track:screen.querySelector('.trackname')};
    P.scores=CampBeat.create(P,screen,song).scores;
  }
  function performing(dt){
    const q=P.beatSong,t=P.rhythm.step(dt);
    P.showTime=t;P.beat=t*q.bpm/60;
    const row=q.lines?.findLast(line=>line[0]<=t+.115);
    const words=row&&t<q.sec-.38&&t-row[0]<5.3?row[1]:'';
    if(taps.lyric.textContent!==words)taps.lyric.textContent=words;
    const n=Math.floor(P.beat);
    if(P.played<n){P.played=n;if(n===0||n===47)audio.cue('clap',.28)}
    const {track}=taps;
    if(P.beat>=5&&track.style.opacity!=='0.03')track.style.opacity=P.beat>=7?.03:1-.97*ease((P.beat-5)/2);
    if(t>=q.sec-.081)finishStage();
  }
  function finishStage(){
    if(P.trans||P.mode!=='show')return;
    const {timing}=P.rhythm.close();
    audio.cue('clap');transition(()=>{S.broadcast(P.s,timing);return phase()},'',.31,.571);
  }
  function modal(cmd){
    if(cmd.startsWith('picture:')&&window.IslandPhone){
      if(CampPicture.choose(cmd.slice(8))){resize();ui.help()}
      return;
    }
    if(cmd.startsWith('pack:')){P.satchel.command(cmd);return}
    if(cmd==='close'||cmd==='help')ui.close();
    if(cmd==='call:goal'){ui.close();life.goals();return}
    if(cmd==='call:audition'&&CampTheme.canAudition(P.s)){ui.close();life.camp.audition();return}
    if(cmd==='call:rules'){ui.close();life.rules();return}
    if(cmd==='call:episode'&&P.mode==='field'&&FirstEpisode.first(P.s)){
      ui.close();
      CampEpisode.library(P,()=>{P.mode='field';ui.toggle('field');ui.update(true);life.camp.board()});
      return;
    }
    if(cmd==='call:mates'){life.camp.album();return}
    if(cmd==='board'){ui.close();life.camp.board();return}
    if(cmd.startsWith('go:')){ui.close();life.go(cmd.slice(3))}
  }
  function click(cmd){
    if(P.err||P.trans||P.after||!cmd)return;
    if(P.mode==='field'&&P.s.clock.minute>=CampTime.END){if(ui.modal)ui.close();returnHome();return}
    if(ui.modal){modal(cmd);return}
    const [kind,key]=cmd.split(':');
    if(take)trace.push([+P.time.toFixed(4),cmd,P.mode,P.s?.phase]);
    if(P.mode==='episode'&&kind!=='full'){if(kind==='ep')P.episode.command(key);return}
    if(kind==='papers'&&P.mode==='home'){Admission.sign();return}
    if(P.mode==='home'){
      if(kind==='packCase')Admission.openCase();
      if(kind==='coat')Admission.wear(key);
      if(kind==='bag')Admission.choose(key);
      if(kind==='depart'&&Admission.page==='case'&&Admission.packed)intro(Admission.choice);
      if(kind==='resume'&&Admission.page==='story'&&!$('return').hidden)intro('last');
      if(kind==='arrive'&&P.ready&&selected){P.departAfter=0;launch()}
      return;
    }
    if(kind==='home'&&P.mode==='sea'){transition(home);return}
    if(kind==='version'&&P.mode==='dialog'&&P.s?.phase==='plan'){
      const base=CampSongs.track(P.s);
      if(IslandMusic.tracks[base].group==null||!['solo','group'].includes(key))return;
      if(key==='solo')P.s.soloSong=base;else delete P.s.soloSong;
      const song=CampAudio.performance(P.s);dir.lineup();
      for(const b of $('prompt').querySelectorAll('.songVersion button'))b.setAttribute('aria-pressed',b.dataset.click===cmd);
      audio.track(song.idx,.51,CampAudio.part(song.idx,1),true);P.player.mount(song.idx);save();
      return;
    }
    if(kind==='listen'&&P.mode==='dialog'){P.player.command(key);return}
    if(kind==='answer'&&P.mode==='dialog'){ui.answer(+key);return}
    if(kind==='sound'){audio.start(!audio.enabled,P.rhythm?.position);ui.bar();return}
    if(kind==='full'){
      if(window.IslandPhone){CampTouch.toggleFull();return}
      if(!document.documentElement.requestFullscreen)return;
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>ui.note('可用 F11 切换全屏'));return;
    }
    if(kind==='help'&&['field','show'].includes(P.mode)){ui.help();return}
    if(kind==='hit'){P.rhythm?.down('click');P.rhythm?.up('click');return}
    if(kind==='bedline'&&P.mode==='night'&&P.act?.pages){bedtimeLine(P.act.page+1);return}
    if(kind==='skip'){if(P.mode==='recut')P.recut.finish();else if(P.mode==='show')finishStage();else if(P.mode==='act')life.complete(true);else if(P.mode==='night')finishDay();return}
    if(P.mode==='count'){reveal();return}
    if(P.mode!=='field')return;
    switch(kind){
      case 'spot':life.toSpot(key);break;
      case 'use':life.use();break;
      case 'goal':life.goals(key);break;
      case 'breather':life.breather();break;
      case 'team':life.team();break;
      case 'shop':life.shop();break;
      case 'pocket':P.satchel.open('papers');break;
      case 'delivery':P.satchel.deliver();break;
      case 'song':life.music.open();break;
      case 'songhelp':life.music.help();break;
      case 'ability':ui.help(key);break;
      case 'board':life.camp.board();break;
      case 'map':ui.map();break;
      case 'advance':advance();break;
      case 'exit':life.exit();break;
      case 'cancel':life.cancel();break;
      case 'go':life.go(key);break;
    }
  }
  const directions=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'];
  document.addEventListener('click',e=>{
    const q=e.target.closest('[data-click]');
    if(q&&!q.disabled){if(q.dataset.click==='hit'&&e.detail)return;e.preventDefault();q.blur();click(q.dataset.click)}
  });
  addEventListener('keydown',e=>{
    const {code:k}=e;
    if(k==='ShiftLeft'||k==='ShiftRight'){P.pace.shifts.add(k);return}
    if(e.altKey||e.metaKey||e.ctrlKey||StarWelcome.reading)return;
    if(ui.modal){if(!e.repeat&&['Escape','KeyM','KeyH','KeyI'].includes(k))ui.close();return}
    if(P.err||P.trans||P.after)return;
    if(k==='Space'&&P.rhythm&&e.target?.dataset?.click!=='skip'){
      e.preventDefault();if(!e.repeat)P.rhythm.down('key');return;
    }
    if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(k))return;
    if(P.mode==='episode'){
      if(e.target.matches('.epSeek')&&k.startsWith('Arrow'))return;
      if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
      if(!e.repeat)P.episode.key(k);return;
    }
    if(e.target.matches('.playHead')&&k!=='Escape'&&k!=='Space')return;
    if(k==='Space'&&P.player.active){e.preventDefault();if(!e.repeat)P.player.command('play');return}
    if(P.mode==='home')return; // Admission owns the entire opening, including cold starts.
    if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
    if(e.repeat&&!directions.includes(k))return;
    if(P.mode==='dialog'){
      if(e.repeat)return;
      if(['Enter','Space','KeyE'].includes(k))ui.answer();
      if(k==='Escape'&&!CampAudition.collapse())ui.answer(-1);
      if(/^Digit[1-6]$/.test(k))ui.answer(+k.slice(5)-1);
      if(['ArrowUp','KeyW'].includes(k))ui.cycle(-1);
      if(['ArrowDown','KeyS'].includes(k))ui.cycle(1);
      return;
    }
    if(P.mode==='night'&&P.act?.pages&&['Enter','Space','KeyE'].includes(k)){
      if(e.target.dataset?.click!=='skip'){e.preventDefault();click('bedline')}
      return;
    }
    if(k==='KeyF'&&['act','show','night','recut'].includes(P.mode)){click('skip');return}
    if(P.mode==='count'&&(k==='Enter'||k==='Space')){reveal();return}
    const c=P.ctrl;if(!c||!['field','sea'].includes(P.mode))return;
    if(directions.includes(k)){e.preventDefault();if(e.repeat&&c.keys.has(k))return}
    if(k==='Escape'){if(P.mode==='sea'){click('home');return}life.cancel();c.reset();return}
    if(k==='KeyB'&&!e.repeat)click('breather');else if(k==='KeyE')click('use');else if(k==='KeyN')click('advance');
    else if(k==='KeyR')c.reset();else if(k==='KeyC')c.portrait();
    else if(k==='KeyI')click('pocket');else if(k==='KeyM')click('map');else if(k==='KeyH')click('help');
    else c.key(k,true);
  });
  addEventListener('keyup',e=>{
    if(P.pace.shifts.delete(e.code))return;
    if(e.code==='Space')P.rhythm?.up('key');
    P.ctrl?.key(e.code,false);
  });
  function releaseInput(){
    P.rhythm?.up();P.ctrl?.keys.clear();P.pace.shifts.clear();drag=null;
  }
  addEventListener('blur',releaseInput);
  function saveField(){
    if(P.mode==='field'&&P.s?.phase==='field'&&!P.trans&&!P.act)save();
  }
  addEventListener('pagehide',saveField);
  document.addEventListener('visibilitychange',()=>{
    if(!P.s)return;
    audio.pause(document.hidden||ui.modal);
    if(P.player.active)P.player.update(true);
    if(document.hidden){releaseInput();saveField()}
    lastClock=performance.now();
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!P.s||P.trans||ui.modal||!['field','sea'].includes(P.mode)||!P.ctrl)return;
    if(drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,side:e.button,moved:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.pointer!==e.pointerId||P.trans||!P.ctrl)return;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;
    if(drag.moved){P.ctrl.rotate(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY}
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const d=drag;drag=null;
    if(d.moved||d.side!==0||P.trans||ui.modal||!P.ctrl||!['field','sea'].includes(P.mode))return;
    const hit=P.ctrl.locate(e.clientX,e.clientY);
    if(hit){life.cancel();P.ctrl.move(hit);audio.cue('cursor',.43)}
  });
  for(const name of ['lostpointercapture','pointercancel'])canvas.addEventListener(name,e=>{if(e.pointerId===drag?.pointer)drag=null});
  canvas.addEventListener('wheel',e=>{if(!P.trans&&!ui.modal&&['field','sea'].includes(P.mode))P.ctrl?.zoom(e.deltaY)},{passive:true});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  function resize(){
    if(!W)return;
    if(W.pref.handheld)Object.assign(W.pref,CampPicture.settings());
    const px=take?.scale||(W.pref.handheld?W.pref.scale:Math.min(1.35,devicePixelRatio||1,Math.sqrt(1530000/(innerHeight*innerWidth))));
    W.resize(innerWidth,innerHeight,px);
    if(P.ctrl&&P.mode==='field')P.ctrl.camera(.01);
  }
  addEventListener('resize',resize);
  async function step(dt=.01667,draw=true,fieldSeconds=dt){
    if(P.err||!P.ready||ui.modal||StarWelcome.reading)return;
    P.time+=dt;
    try{
      if(P.after&&P.after.at<=P.time){
        const q=P.after;P.after=null;await q.fun();
      }
      await curtain();ui.tick();
      if(P.mode==='home'||P.mode==='chapter'||!P.s)return;
      if(P.mode==='episode'){
        if(!P.trans)P.episode.step(dt);
        audio.step(null,'show');P.frames++;return;
      }
      const s=P.s,sceneTime=P.time-phaseAt;
      let pair=[0,1];
      W.travel.meter=W.travel.twist=W.travel.ahead=W.travel.push=0;
      if(P.mode==='field'&&P.ctrl){
        if(!P.trans)pair=life.walk(dt,fieldSeconds);
        else P.ctrl.camera(dt);
        if(P.time-saveAt>4&&!P.trans)save();
      }else if(P.mode==='act'){
        if(!P.trans||P.trans.done)life.doing(dt);
      }else if(P.mode==='faint'){
        dir.stumble(sceneTime,dt);
        if(!P.trans&&sceneTime>=1.42)transition(bedside,'',.36,.44);
      }else if(P.mode==='night'&&P.act){
        const a=P.act;
        if(!P.trans)a.time+=dt;
        dir.bedside(a,a.time);
        if(!P.trans&&a.pages&&a.time>=a.until)bedtimeLine(a.page+1);
        else if(!P.trans&&!a.pages&&a.time>=a.sec)finishDay();
      }else if(P.mode==='dialog'&&P.talk)dir.chat(P.talk);
      else if(P.mode==='show'){if(!P.trans||P.trans.done)performing(dt)}
      else if(P.mode==='recut')P.recut.step(dt);
      else if(P.mode==='count'&&sceneTime>=2.23)reveal();
      else if(P.mode==='sea')pair=P.ctrl.update(dt);
      if(P.mode==='dialog'){
        P.player.update();
        if(s.arrival==='claim'||s.arrival==='receipt')P.reception?.tickPhones();
      }
      if(P.room==='show')dir.monitor(sceneTime,P.mode==='recut'?'show':s.phase,P.beat);
      if(P.room==='meal'&&P.mode!=='field')CampDining.idle(P);
      if(cast.visible.some(a=>a.ready))await cast.ready();
      for(const a of cast.visible)a.update(dt);
      dir.smooth();
      if(P.mode==='field'||P.mode==='sea')audio.step(P.ctrl,P.room);
      else audio.step(null,P.room==='show'?'show':'inside');
      if(draw){
        IslandCooler.follow(P,pair[0]);
        dir.draw(dt,...pair);
        if(P.mode==='field'){
          life.hud();
          if(!P.trans&&pair[0]<.12)P.refine?.();
        }
      }else W.cam.updateMatrixWorld(true);
      P.frames++;
    }catch(e){fail(e);if(take)throw e}
  }
  function frame(t){
    if(process||P.err)return;
    // Bound the physics step on slow frames without changing the rate of the clock.
    const elapsed=Math.max(0,(t-lastClock)*.001);lastClock=t;
    const dt=Math.max(.001,Math.min(.119,elapsed));
    if(document.hidden||CampTouch.paused||ui.modal||P.mode==='home'&&!P.trans){requestAnimationFrame(frame);return}
    process=true;step(dt,true,P.trans?0:elapsed).finally(()=>{process=false;requestAnimationFrame(frame)});
  }
  async function load(){
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('手机暂时无法显示 3D 画面，请关闭其他占用内存的页面后重试。'))});
    CampTouch.mount(P);opening();
    if(P.err)return;
    const prefs={...(window.IslandPhone&&!take?CampPicture.settings():{}),adapt:true,prewarm:!window.IslandPhone,sunSize:take?.shadow||(window.IslandPhone?1024:2048),samples:take?.samples||0};
    if(!take)await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)));
    let reported=0;
    function loading(v){
      const pct=Math.round(v*91);
      if(pct<=reported)return;
      reported=pct;
      ui.progress((2+pct)/100,pct<34?'去潮汐岛的船':pct<71?'航行中':'准备靠岸');
    }
    const [w,paths]=await Promise.all([IslandWorld.load(canvas,{initial:'day',prefs,progress:(_,v)=>loading(v)}),IslandPaths.load()]);
    W=P.W=w;P.paths=paths;if(window.IslandPhone)W.actor.driver.skipLens=true;resize();if(take)W.pref.adapt=false;
    await W.actor.driver.farRequest;
    W.pace=P.pace;
    V=P.V=Venues.create(W);island=P.island=IslandGuide.build(W,paths);
    P.daylight=CampLight.create(W,V);
    play=P.play=CampMotion.bind(W.actor);
    cast=P.cast=CampCast.create(W);dir=P.dir=CampDirection.create(P);life=P.life=IslandLife.create(P);
    P.cancelRoute=life.cancel;P.satchel=CampSatchel.create(P);
    island.warp('fountain');island.update(.01);W.render(.01);
    ui.progress(.982,'码头已经到了');
    // Optional refinements and supporting actors must not hold the departure.
    W.populate();
    ui.progress(1,'已靠岸');
    CampPicture.stream(P);
    P.ready=true;$('loading').hidden=true;
    if(selected){$('arrive').hidden=selected===previous;launch()}
    if(!take){lastClock=performance.now();requestAnimationFrame(frame)}
  }
  Object.assign(P,{step,save,transition,delayed,phase,advance,returnHome,fail,click,snapshot,trace});
  load().catch(fail);
})();
