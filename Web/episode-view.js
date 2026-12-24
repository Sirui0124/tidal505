/* 现场照片、同场曲目和个人回放。islandTake 与普通游戏共用播放器和按键。 */
'use strict';
const CampEpisode=(()=>{
  const {sq,icon,$,html,pad}=CampHUD,E=FirstEpisode;
  // 资源写出完整路径，离线版与带版本号的静态站使用同一份分镜表。
  const auditorium='Web/Open/record.png', stage='Web/Open/onstage.png',night='Web/Open/review.png'
  const singer=Tide.who==='player'?0:Tide.who==='g001'?1:2
  const crew=Tide.byRole.zhou.id==='player'?0:1, feature=Tide.byRole.tang.id==='player'?0:2
  const master=[auditorium,stage,night]
  const solo=4+singer
  const cuts={
    arrival:[0,3,1,1],desk:[4+crew,4+crew,0,4+crew],line:[4+feature,4+feature,0,4+feature],note:[7,7,0,7],
    eight:[0,1,0,3],relay:[4+crew,4+feature,7,1],seats:[3,3,3,3],
    solo:[solo,solo,solo,singer?3:8],judge:[2,2,2,3],
    grade:[0,1,2,3].map(()=>singer?solo:8),booth:[1,singer?1:10,singer?1:10,3],
    closing:[9,11,11,11],encore:[solo,solo,solo,7],afterair:[9,9,9,9],returns:[11,11,11,11]
  }
  const atlas=Object.fromEntries(Object.entries(cuts).map(([k,v])=>[k,master[Math.floor(v[0]/4)]]))
  // 在上一幕预解码接近的机位。缓存只留最近的五张图集，剧情退出后不持有照片。
  const photos=new Map();
  function warm(names){
    for(const name of names){
      if(!atlas[name])continue;
      const img=photos.get(name)||new Image();
      if(!img.src){img.src=atlas[name];img.decode().catch(()=>photos.delete(name))}
      photos.delete(name);photos.set(name,img);
      if(photos.size>5)photos.delete(photos.keys().next().value);
    }
  }
  function carry(el,previous){
    const next=el?.querySelector('img');
    if(!next||!previous||!previous.querySelector('img')?.naturalWidth)return;
    if(next.src===previous.querySelector('img').src||next.complete&&next.naturalWidth)return;
    previous.classList.add('epCarry');el.appendChild(previous);
    next.decode().then(()=>previous.remove(),()=>previous.remove());
  }
  const shot=key=>{
    const take=cuts[key.slice(0,-1)]?.[Number(key.slice(-1))]??0
    const n=take%4,src=master[Math.floor(take/4)];
    return `<div class="epMat" aria-hidden="true"><img class="epCell c${n}" src="${src}" alt=""></div>`;
  };
  const time=v=>Math.floor(v/60)+':'+pad(Math.floor(v%60));
  const clamp=(x,n)=>Math.max(0,Math.min(n,x));
  const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="m6 3 15 9-15 9Z"/></svg>';
  const pause='<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="4" d="M8 4v16m8-16v16"/></svg>';
  const music='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V5l11-2v13M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.4"/><ellipse cx="17" cy="16" rx="3" ry="2.4"/></svg>';
  const replay='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9a9 9 0 1 1 1 8M3 4v6h6"/></svg>';
  function open(P,chapter,returnTo,watch=null){
    const {s,ui,audio}=P,archive=chapter==='shelf',first=watch?null:E.first(s);
    const readOnly=archive||!!watch;
    if(!watch&&chapter!=='hall'&&!first)return returnTo();
    const info=s.episode&&typeof s.episode==='object'&&!Array.isArray(s.episode)?s.episode:{};
    if(!readOnly)s.episode=info;
    const grades=!watch&&(info.grades||E.board(s));
    let role=first?E.story(s):null,spoken=info.reply;
    const stageDay=s.calendar===1?6:4;
    const finish=first?E.ending(s):null;
    const report=first?.song;
    const extra=watch||(finish&&CampAftershow.debut(s,finish));
    const front={hall:'intro',stage:'live',feedback:'dorm',shelf:'shelf',watch:'extra0'}[chapter];
    const actions=new Map(),trail=[];
    let page='',film=null,primary='',ordered=[],bg=null,insert=null,bookmark=null;
    P.mode='episode';P.talk=null;ui.toggle('show');ui.note('');$('toolbar').hidden=true;
    function end(){
      film=null;P.episode=null;html('broadcast','');if(!watch)audio.track(null);photos.clear();
      if(!readOnly){
        delete info.cue;delete info.position;
        if(chapter==='hall')info.ready=true;
        if(chapter==='stage')info.rated=true;
        if(chapter==='feedback')info.endingSeen=true;
        P.save(false);
      }
      returnTo();
    }
    const skip=()=>archive?(page==='shelf'?end():go('shelf',true)):end();
    function command(a){
      if(actions.has(a))actions.get(a)();
    }
    function bind(k,fn){actions.set(k,fn);return 'data-click="ep:'+k+'"'}
    function button(k,label,fn,style='',mark=''){
      return `<button class="epBtn ${style}" ${bind(k,fn)}>${mark}<span>${sq(label)}</span></button>`;
    }
    function option(k,label,fn,star=false){
      if(!primary)primary=k;
      ordered.push(k);
      return button(k,label,fn,star?'epPrimary':'',star?icon('next'):'');
    }
    const scene=(cover)=>'<div class="epScene">'+shot(cover)+'</div>';
    function layout(cover,content,kind='',day=4,tag='初舞台录制',colors=[]){
      const exitLabel=watch?'返回结果':archive?(page==='shelf'?'退出回看':'节目单'):chapter==='hall'?'直接去候场':chapter==='stage'?'看四项点评':'看播出反馈';
      const stamp=watch?sq(watch.stamp):archive?'回看':'第 '+(day===4?stageDay:day)+' 天';
      const sound=()=>audio.enabled?'关闭声音':'开启声音';
      const head=`<header class="epTop"><div class="epMark"><img alt="" src="Web/mark.svg"><b>海盐<span>505</span></b><em>${stamp}</em><strong>${sq(tag)}</strong></div>
        <div class="epTools"><button class="epSound" title="${sound()}" aria-label="${sound()}" ${bind('sound',()=>{
          audio.start(!audio.enabled,film?film.start+film.t:undefined);
          const b=document.querySelector('.epSound');
          b.innerHTML=icon(audio.enabled?'speaker':'mute');b.title=sound();b.setAttribute('aria-label',b.title);
        })}>${icon(audio.enabled?'speaker':'mute')}</button>
        <button title="全屏" aria-label="全屏" data-click="full">${icon('full')}</button>
        ${button('leave',exitLabel,skip,'epExit',archive&&page==='shelf'?icon('stop'):icon('exit'))}</div></header>`;
      const lastImage=document.querySelector('.epScene .epMat:not(.epCarry)');
      html('broadcast',`<section class="epShow ${kind}" style="--epInk:${colors[0]||'var(--sun)'};--epBack:${colors[1]||'#243948'}" data-page="${page}">${scene(cover)}<div class="epShade"></div>${head}${content}</section>`);
      carry(document.querySelector('.epScene'),lastImage);
      if(kind!=='epSong')audio.cue('turn',.3);
    }
    function scoreTrack(id,vol,at=0){
      if(id!==bg){audio.track(id,vol,at,true);bg=id}
      else audio.ramp(vol);
    }
    // 在导师面前的加演只播放一次，不进入成绩、票数或正片镜头表。
    function reprise(id,label){
      const playAgain=()=>{bg=null;insert=id;audio.track(([0,3,2,21])[id-23],.83,id===26?E.acts[2].start:0,false)};
      playAgain();
      return button('encore',label,playAgain,'',replay);
    }
    function story(cover,tag,who,line,choices,opt={}){
      const nav=trail.length?button('back','上一幕',back,'epBack',icon('right')):'';
      const text=`<div class="epCopy">${opt.badge||''}<div class="epStrap">${sq(who)}</div>
        ${opt.title?'<h1>'+sq(opt.title)+'</h1>':''}<p>${sq(line)}</p>${opt.meta?'<small>'+sq(opt.meta)+'</small>':''}</div>`;
      layout(cover,`<div class="epDialogue">${text}<div class="epAnswers">${choices.join('')}${nav}</div></div>`,
        'epTalk '+(opt.kind||''),opt.day||4,tag,opt.colors);
    }
    function back(){
      if(!trail.length)return;
      go(trail.pop(),true);
    }
    function key(k){
      if(k==='Escape')return archive?skip():trail.length?back():watch?end():undefined;
      if(k==='KeyF')return film?film.end():skip();
      if(k==='Space'&&film)return command('pause');
      if(k==='KeyR'&&film)return command('restart');
      if(k==='ArrowLeft')return film?seek(film.t-5):back();
      if(k==='ArrowRight'&&film)return seek(film.t+5);
      if(['Enter','Space','ArrowRight','KeyE'].includes(k))return command(primary);
      if(/^Digit[1-6]$/.test(k))return command(ordered[+k.slice(5)-1]);
    }
    function go(to,replace=false){
      if(film&&!film.full&&to==='full'+film.i){
        bookmark=checkpoint(true);
      }else if(!/^track/.test(to))bookmark=null;
      if(film||insert!=null)audio.track(null);
      film=null;insert=null;
      if(to==='shelf')trail.length=0;
      else if(!replace&&page&&page!==to)trail.push(page);
      page=to;actions.clear();primary='';ordered=[];
      // 选看的几句不改主线存档。读档仍回到原来的评论页或本轮结果。
      if(!readOnly&&!/^(full|extra)/.test(page)){
        if(info.cue!==page)delete info.position;
        info.cue=page;
        if(/^aside[0-3]$/.test(page))info.asides=(info.asides||0)|(1<<Number(page.at(-1)));
        if(/^ask[0-3]$/.test(page))info.seen=(info.seen||0)|(1<<Number(page.at(-1)));
        P.save(false);
      }
      const next=(label,to)=>[option('next',label,()=>to?go(to):end(),true)];
      if(page.startsWith('extra')){
        const i=Number(page.slice(5)),row=extra.lines[i],last=i===extra.lines.length-1;
        if(i===0)warm([...new Set(extra.lines.map(q=>q.pic.slice(0,-1)))]);
        if(!watch)scoreTrack('home',.2);
        const proceed=last?next(watch?'返回结果':'回到窗边',watch?null:'last'):next('继续','extra'+(i+1));
        return story(row.pic,extra.title,row.who,row.text,proceed,{day:6,meta:(i+1)+' / '+extra.lines.length});
      }
      const song=CampSongs.songs.find(t=>t.id===(report?.id||s.song?.id));
      if(page==='shelf'){spoken=info.reply;role=E.story(s);return shelf()}
      if(/^(?:track|full|card|ask|grade|aside)[0-3]$/.test(page))return guest(Number(page.at(-1)));
      if(page==='intro'){
        scoreTrack('rank',.28);
        const line='第 '+stageDay+' 天，换上录制组发的蓝白外套，贴好 047 号牌。身边忽然空了几个座位。';
        const order=E.acts.map((a,i)=>`<i>${pad(i+1)}</i>${a.kind}`).join('')+('<i>05</i>'+Tide.byRole.lin.name+'');
        return layout('arrival0',`<div class="epHero"><strong>第 01 期　 /　初舞台</strong><h1>听得见吗<span>？</span></h1>
          <p>${line}</p><div class="epOrder">${order}</div>${option('next',('坐到'+Tide.byRole.zhou.name+'旁边'),()=>go('seat'),true)}</div>`,'epIntro',4,'录制现场');
      }
      if(page==='seat'){
        scoreTrack('home',.21);
        return story('arrival1','选手席',('022　'+Tide.byRole.zhou.name+''),E.seat(s),next('看第一组','card0'),{meta:'她在膝盖上敲了两下。是小剧场排练时催我进歌的暗号。'});
      }
      if(page==='wait'){
        scoreTrack('home',.21);
        const choices=E.acts.flatMap((a,i)=>(info.seen&(1<<i))?[option('pick'+i,a.focus,()=>{info.aim=i;go('walk')})]:[]);
        if(!choices.length)return go('walk',true);
        return story('arrival2','侧幕候场','跟拍导演',(''+Tide.byRole.lin.name+'，轮到你了。刚才坐在下面，有哪个瞬间让你也想站上去？'),choices,
          {meta:'你记住的这一幕会留在备采里。'});
      }
      if(page==='walk'){
        scoreTrack('rank',.24);
        return story('arrival3','侧幕候场',('047　'+Tide.byRole.lin.name+''),E.waitForMe(s),next('选开场方式'),{title:'《'+song.title+'》',meta:'夏姐工作室　 /　个人舞台'});
      }
      if(page==='live'){
        warm(['judge','grade','booth','encore']);
        scoreTrack('rank',.17);
        return story(role.shot,'现场回放',('047　'+Tide.byRole.lin.name+''),role.moment,next('看导师席','question'),{
          meta:'《'+report.title+'》　 /　'+(report.style==='dance'?'卡点起跳':'先唱第一句')+'　·　'+(report.parts[report.focus]>=60?'记忆点站住了':'记忆点还没站稳')});
      }
      if(page==='question'){
        scoreTrack('rank',.15);
        const respond=value=>()=>{
          spoken=value;
          if(!archive)info.reply=value;
          role=E.story({...s,episode:{...info,reply:value}});
          go('answer');
        };
        const alt=info.reply==='again'?'signal':'again',repeat=archive&&!!info.reply;
        const choices=repeat?[
          option('next','听当时的回答',respond(info.reply),true),
          option(alt,alt==='again'?role.a.need:'问台下「听得见吗」',respond(alt))]:[
          option('signal','问台下「听得见吗」',respond('signal')),
          option('again',role.a.need,respond('again'))];
        return story(role.weak?'solo3':'judge0','导师追问','方老师',role.assess+'\n'+role.question,choices,
          {meta:archive?'可以试试另一种回答。回看不会改动当天的记录。':'导师已经写好等级。你还有一句话的时间。'});
      }
      if(page==='answer'){
        const a=role.response;
        const choices=next('等老师亮牌','pending');
        if(spoken==='again')choices.push(reprise(role.a.extra,report.id==='tide'?'再听一次舞曲片段':'再听一次原曲片段'));
        else scoreTrack('home',.2);
        return story(a.pic,'台上多留的一句话',a.by,a.line,choices,{meta:(''+Tide.byRole.lin.name+'　“')+role.line+'”'});
      }
      if(page==='pending'){
        audio.cue('reveal',.62);scoreTrack('rank',.18);
        return story('judge2','初舞台评级','方老师',('下面公布，夏姐工作室，'+Tide.byRole.lin.name+'。'),next('翻开等级牌','result'));
      }
      if(page==='result'){
        const g=first.grade;
        scoreTrack('home',.25);
        audio.cue(g==='A'?'win':g==='B'?'clap':'snap',.76);
        return story(role.gradeShot,'导师评级',('047　'+Tide.byRole.lin.name+''),role.result,next('去备采间','corridor'),{
          badge:`<div class="epGrade"><b>${sq(g)}</b><span>导师评级<small>《${sq(report.title)}》</small></span></div>`,kind:'epReveal'});
      }
      if(page==='corridor'){
        scoreTrack('home',.2);
        return story('booth0','录制结束','跟拍导演',spoken==='again'?'刚才都要下来了，你为什么又站回去了？':'你问听不听得见的时候，往台下找了好久。在等谁回答？',next('听听我的回答','interview'),{
          meta:!archive&&first.fee?'录制日餐补 +¥'+first.fee+'　·　已到账':''});
      }
      if(page==='interview'){
        warm(['booth','closing']);
        scoreTrack('home',.24);
        return story(role.plus?'booth1':'booth2','个人备采　/　未播',('047　'+Tide.byRole.lin.name+''),role.answer,next(archive?'回到节目单':'看四项点评',archive?'shelf':null),{
          meta:info.aim!=null?'选手席上记住的瞬间　·　'+(E.acts[info.aim]?.focus||''):''});
      }
      if(page==='dorm'){
        warm(['afterair','closing']);scoreTrack('home',.2);
        const borrow=LinLines.arrival.phones[s.pack?.phones]?.borrow;
        const badge=borrow?'<aside class="epBorrow"><b>凭单领手机</b><span>签到员　“'+sq(borrow)+'”</span></aside>':'';
        return story(finish.pic,'正片播出以后',finish.speaker,finish.line,next('往下翻一条','message'),{
          badge,day:6,title:finish.title,meta:'正片播出了'+finish.shown+'　·　共 '+first.seconds+' 秒'});
      }
      if(page==='message'){
        scoreTrack('home',.2);
        const choices=next('回到寝室窗边','last');
        choices.push(option('extra',extra.label,()=>go('extra0')));
        return story(finish.commentPic,'评论区','观众留言',finish.reaction,choices,{
          day:6,meta:'本期人气 '+first.audience.popularity+'　·　新增粉丝 +'+first.audience.newFans.toLocaleString('zh-CN')});
      }
      if(page==='last'){
        scoreTrack('home',.24);
        if(s.postcard)return story(finish.lastPic,'初舞台尾声',('047　'+Tide.byRole.lin.name),finish.last,next('拆开回信','saltMail'),{day:6,meta:'海盐邮亭　·　有一封回信'});
        return story(finish.lastPic,'初舞台尾声',('047　'+Tide.byRole.lin.name+''),finish.last,next(archive?'回到节目单':'看播出反馈',archive?'shelf':null),{day:6,meta:'下一站　·　第 7 天，主题曲教学'});
      }
      if(page==='saltMail'&&s.postcard){
        return story(s.postcard==='home'?'closing1':'closing2','海盐邮亭　·　第一张舞台照',s.postcard==='home'?Tide.origin.voice:Tide.mailTo(s),Tide.mailText(s),
          next(archive?'回到节目单':'看播出反馈',archive?'shelf':null),{day:6,meta:'回信来自　'+(s.postcard==='home'?Tide.origin.home:'603 寝室')});
      }
      throw Error('未找到初舞台镜头');
    }
    function guest(i){
      const a=E.acts[i],tag=pad(i+1)+' / 04　'+a.agency;
      const lineup=a.members.map(id=>s.league.people[id].name).join('　');
      const next=(label,to)=>option('next',label,()=>go(to),true);
      if(page==='card'+i){
        warm([a.cover.slice(0,-1),'seats','relay','judge']);
        scoreTrack('home',.18);
        return story(a.cover,tag,a.kind+'　·　'+a.genre,E.introduction(s,i),[
          next('看表演','track'+i),button('listen','听全曲',()=>go('full'+i),'',music)
        ],{title:'《'+a.title+'》',meta:lineup,colors:a.colors});
      }
      if(page==='track'+i||page==='full'+i)return perform(i,page.startsWith('full'));
      if(page==='ask'+i){
        scoreTrack('rank',.17);
        return story('judge1',tag,'方老师',a.question,[next('听她怎么说','grade'+i)],{meta:'《'+a.title+'》　·　现场追问',colors:a.colors});
      }
      const onward=()=>next(archive?'回到节目单':i===3?'轮到我了':'下一组',archive?'shelf':i===3?'wait':'card'+(i+1));
      if(page==='aside'+i){
        scoreTrack('home',.2);
        const m=E.aside(s,i,grades);
        return story('returns'+i,i===3?'侧幕　/　离场':'选手席　/　散场以后',m.by,m.line,[onward()],{meta:m.meta,colors:a.colors});
      }
      if(page==='grade'+i){
        warm(['returns',E.acts[i+1]?.cover.slice(0,-1)||'arrival']);
        if(i!==2)scoreTrack('home',.22);
        const slots=a.members.map(id=>{
          const g=grades[id],p=s.league.people[id];
          return `<span>${sq(p.name)}${g?'<b>'+sq(g)+'</b>':''}</span>`;
        }).join('');
        const marks=`<div class="epBoard"><small>${grades[a.members[0]]?'个人等级':'表演成员'}</small>${slots}</div>`;
        const label=[('等'+Tide.byRole.zhou.name+'坐回来'),'看看贺遥','听听顾瑛怎么说','往侧幕看一眼'][i];
        const opts=[onward(),option('aside',label,()=>go('aside'+i))];
        if(i===2)opts.push(reprise(26,'再听一次原曲片段'));
        opts.push(button('listen','听全曲',()=>go('full'+i),'',music));
        return story(a.spot,tag,a.who,a.answer,opts,{badge:marks,meta:'方老师　“'+E.verdict(a,grades)+'”',kind:'epReview',colors:a.colors});
      }
    }
    function shelf(){
      scoreTrack('home',.21);
      const rows=E.acts.map((a,i)=>{
        const open='watch'+i;
        ordered.push(open);
        return `<article style="--epInk:${a.colors[0]}"><button class="epThumb" ${bind(open,()=>go('card'+i))}>
          <div>${shot(a.cover)}<i>${pad(i+1)}</i>${play}</div><strong>${a.title}</strong><span>${a.agency}　·　${a.kind}</span></button>
          ${button('full'+i,'听全曲　'+time(Math.round(a.sec)),()=>go('full'+i),'epRecord',music)}</article>`;
      }).join('');
      primary='watch0';
      const own=button('review','我的评级和备采',()=>go('live'),'',replay);
      const done=button('ending','重温结局',()=>go('dorm'),'',icon('next'));
      ordered.push('review','ending');
      layout('arrival0',`<div class="epShelf"><div class="epShelfHead"><h1>初舞台</h1><span>看同场表演与导师追问　·　回看不占用岛上时间</span></div>
        <div class="epGrid">${rows}</div>
        <div class="epMine"><span class="epTag">${sq(first.grade)}</span><div><small>047　${Tide.byRole.lin.name}　/　《${sq(report.title)}》　正片 ${first.seconds} 秒</small>
          <h2>${sq(finish.title)}</h2></div>${own}${done}</div></div>`,'epLibrary',4,'节目单');
    }
    // Full-song listening returns to the calling card. Only the performance ends on a mentor question.
    function perform(i,full){
      const a=E.acts[i],start=full?0:a.start,duration=full?a.sec:a.end-a.start;
      const close=()=>full?(trail.length?back():go('shelf')):go('ask'+i);
      // 全曲返回原来的表演时间；正式存档只记现场，不记录独立试听或回看。
      const last=full?null:bookmark||(!archive&&info.position);
      const t=last?.i===i&&Number.isFinite(last.t)?clamp(last.t,duration-.025):0;
      const paused=last?.i===i&&last.paused===true;
      if(!full)bookmark=null;
      bg=null;film={i,a,full,start,duration,t,end:close,paused,still:'',waiting:0,saved:t};
      const row=`<div class="epMusic">
        <div class="epNow"><span>${a.agency}　/　${a.kind}</span><h1>${a.title}</h1><small data-role="singer"></small></div>
        <div class="epWords" data-role="line"></div>
        <div class="epDeck">
          <button class="epPlay" title="暂停或继续 · 空格" ${bind('pause',toggle)}>${pause}</button>
          <button class="epRestart" title="从头播放" aria-label="从头播放" ${bind('restart',()=>seek(0))}>${replay}</button>
          <time data-role="at">0:00</time><input aria-label="播放进度" class="epSeek" type="range" step=".01" min="0" max="${duration}" value="0">
          <time>${time(Math.round(duration))}</time>
          ${full?'':button('listen','听全曲',()=>go('full'+i),'epSwitch',music)}
          ${option('next',full?'返回':'看导师追问',close,true)}</div></div>`;
      layout(a.cover,row,'epSong',4,full?'全曲试听':'同场舞台　'+pad(i+1)+' / 04',a.colors);
      const root=document.querySelector('.epShow'),get=name=>root.querySelector(name);
      Object.assign(film,{image:get('.epScene'),line:get('[data-role="line"]'),name:get('[data-role="singer"]'),
        play:get('.epPlay'),at:get('[data-role="at"]'),range:get('.epSeek')});
      film.range.oninput=e=>seek(Number(e.target.value),false);
      film.range.onchange=()=>checkpoint(true);
      audio.track(a.track,full?.78:.075,start+t,false);
      if(paused)audio.hold(true);
      paint();
    }
    function checkpoint(force=false){
      const f=film;
      if(!f||f.full)return;
      const progress={i:f.i,t:+f.t.toFixed(2),paused:f.paused};
      if(!archive&&(force||Math.abs(f.t-f.saved)>=4)){
        f.saved=f.t;info.position=progress;P.save(false);
      }
      return progress;
    }
    function toggle(){
      if(!film)return;
      audio.hold(film.paused=!film.paused);checkpoint(true);
      paint();
    }
    function seek(t,save=true){
      if(!film||!Number.isFinite(t))return;
      film.t=clamp(t,film.duration-.025);film.waiting=0;
      audio.seek(film.start+film.t);if(save)checkpoint(true);paint();
    }
    function paint(){
      const f=film,a=f.a,pos=f.start+f.t;
      const outside=pos<a.start||pos>=a.end;
      const seq=a.images;
      const [_,pic,caption]=outside?seq[Math.floor((pos<a.start?pos:pos-a.end+6)/6)%seq.length]:seq.findLast(q=>q[0]<=pos);
      const voice=outside?(pos>=a.tail?a.soloEnd:a.genre):caption||a.genre;
      if(pic!==f.still){
        const last=f.image.querySelector('.epMat:not(.epCarry)');
        f.image.innerHTML=shot(pic);carry(f.image,last);f.still=pic;
      }
      if(f.name.textContent!==voice)f.name.textContent=voice;
      const word=a.notes.findLast(q=>q[0]<=pos+.1);
      const lyric=word&&word[0]>=f.start-.1&&pos-word[0]<7.35?word[1]:'';
      if(f.line.textContent!==lyric)f.line.textContent=lyric;
      const sec=time(f.t);if(f.at.textContent!==sec)f.at.textContent=sec;
      f.range.value=String(f.t);f.range.style.setProperty('--played',(100*f.t/f.duration)+'%');
      const label=f.paused?'继续播放':'暂停';
      if(f.play.getAttribute('aria-label')!==label){
        f.play.setAttribute('aria-label',label);f.play.innerHTML=f.paused?play:pause;
      }
      const gain=f.full?1:Math.min(1,.1+f.t/.48,(f.duration-f.t)/1.14);
      audio.ramp(.8*Math.max(0,gain));
    }
    function step(dt){
      if(!film||film.paused)return;
      const f=film,at=audio.position,state=audio.listenState();
      if(audio.enabled&&state.ended)return f.end();
      if(at==null)f.t+=dt;
      else if(at-f.start>f.t+.0001){f.waiting=0;f.t=at-f.start}
      else if((f.waiting+=dt)>1.7)f.t+=dt;
      if(f.t>=f.duration)return f.end();
      if(!archive&&!f.full&&f.t-f.saved>=4)checkpoint();
      paint();
    }
    P.episode={command,key,step,get page(){return page},get playing(){return film}};
    const canResume={hall:/^(?:intro|seat|wait|walk|(?:track|ask|grade|card|aside)[0-3])$/,stage:/^(?:live|question|answer|pending|result|corridor|interview)$/,feedback:/^(?:dorm|message|last)$/};
    const start=!archive&&canResume[chapter]?.test(info.cue)?info.cue:front;
    go(start);
  }
  function library(P,back){
    const music=P.audio.name,at=P.audio.offset;
    open(P,'shelf',()=>{
      P.audio.track(music,music==='home'?.268:.25,Math.max(0,at),true);
      back();
    });
  }
  function watch(P,clip,back){
    const {audio}=P;
    audio.ramp(.18);
    open(P,'watch',()=>{audio.ramp(.302);back()},clip);
  }
  return {open,library,warm,shot,watch};
})();
