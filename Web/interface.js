'use strict';
const CampHUD=(()=>{
  const S=IslandSeason,T=CampTime,$=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0'),pi=Math.PI;
  const icons={
    coach:'<circle cx="8" cy="7" r="3"/><path d="M2 20v-2a6 6 0 0 1 12 0v2M17 14V6l5-1M17 14c0 3-5 3-5 1 0-1.5 2-2 5-2"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="m15.9 7.4-1.8 6.7-6.6 2.5 2.2-7z"/>',
    menu:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
    speaker:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q3 4 0 8m3-11q5 7 0 14"/>',
    mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3.1 3.1 0 1 1 4.7 2.7 3.3 3.3 0 0 0-1.7 2.1M12 17v.2"/>',
    bag:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M9 6V3h6v3M8 10v6m8-6v6"/>',
    chat:'<path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M8 9h8m-8 4h5"/>',
    home:'<path d="m2 11 10-9 10 9m-17-2v12h5v-7h4v7h5V9"/>',
    meal:'<path d="M3 11h18a9 9 0 0 1-18 0ZM8 21h8M7 3l-1 2 1 2m5-4-1 2 1 2m5-4-1 2 1 2"/>',
    flag:'<path d="M5 20V4c6-4 9 4 15 0v10c-6 4-9-4-15 0"/>',
    team:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a6 6 0 0 1 13 0v2M16 4q6 3 0 6m1 3q5 1 5 7"/>',
    bolt:'<path fill="currentColor" stroke-width="1" d="M13.5 1 4 14h7l-1 9L20 9h-7z"/>',
    right:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m6 10 6 6 6-6"/>',
    next:'<path d="M3 12h17m-6-6 6 6-6 6"/>',exit:'<path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/>',
    target:'<circle cx="12" cy="12" r="3"/><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0"/>',
    tick:'<path d="m4 12 5 5L20 6"/>',stop:'<path d="m5 5 14 14M19 5 5 19"/>'
  };
  const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[k]||icons.target}</svg>`;
  const sq=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  const last={};
  function html(id,str){if(last[id]!==str){$(id).innerHTML=str;last[id]=str}}
  function create(P){
    const point=new HH.Vector3(),tags=new Map();
    let objective=null,prompts=[],index=0,tipEnd=0,lastHUD=-1,tagWidth=0,tagHeight=0,tagScale=1;
    // 只比较同一局场景中的数值，读档和重开时重置显示。
    let skillOwner=null;
    const skillState=new Map();
    function abilityBar(s){
      if(skillOwner!==s){skillOwner=s;skillState.clear()}
      const visible=!$('field').hidden;
      const cells=CampSongs.skills.map(key=>{
        const value=s.stats[key],old=skillState.get(key);
        if(visible&&old?.value!==value){
          const gain=old?value-old.value:0;
          skillState.set(key,{value,gain,until:P.time+2.4});
        }
        const item=skillState.get(key),gain=item?.until>P.time?item.gain:0;
        const name=S.labels[key],meaning=CampAbilities.band(key,value).short;
        return `<button type="button" class="stat ability${gain?' changed':''}" data-skill="${key}" data-click="ability:${key}"
          aria-label="${name} ${value}，${meaning}，查看基本功" title="${name} ${value} · ${meaning}，点击查看练法"><span>${name}</span><b>${value}</b></button>`;
      });
      return '<span class="abilities" role="group" aria-label="基本功，满分 100">'+cells.join('')+'</span>';
    }
    function bar(){
      html('toolbar',`<button data-click="sound" title="音乐和音效">${icon(P.audio.enabled?'speaker':'mute')}</button><button data-click="full" title="全屏">${icon('full')}</button><button data-click="help" title="操作说明">${icon('help')}</button>`);
      if(window.IslandPhone)CampTouch.fullButton($('toolbar').querySelector('[data-click="full"]'));
    }
    function toggle(view,showStatus=false){
      P.player?.close();
      if(window.IslandPhone&&view!=='field')CampTouch.reset();
      const field=view==='field',walk=view==='follow'||field,busy=view==='act',shown=view==='show';
      $('opening').hidden=view!=='home';$('field').hidden=!walk&&!showStatus;$('spots').hidden=!field;
      // Reuse the live readouts without enabling the field actions under a dialogue.
      $('field').inert=showStatus;
      $('field').classList.toggle('cartStatus',showStatus);
      $('field').classList.toggle('pocketBalance',showStatus&&P.s.idx===1);
      $('prompt').hidden=view!=='dialog';$('broadcast').hidden=!shown;$('sub').hidden=!busy;
      $('shade').className=walk?'':shown||busy?'cinema':'quiet';
      $('toolbar').hidden=!walk&&!shown;
      if(view!=='dialog')prompts=[];
      if(!field)prompt('');
      lastHUD=-1;
      if(walk||shown)bar();
    }
    function note(message,sec=2.54){
      html('notices',message?`<div>${message}</div>`:'');
      tipEnd=P.time+sec;
    }
    function tick(){
      const gap=tipEnd-P.time;
      if(gap<0){if(last.notices)html('notices','');return}
      $('notices').style.opacity=Math.min(1,gap*4.8);
      $('notices').style.transform=`translateY(${(Math.min(0,gap-.32)*2.7).toFixed(3)}rem)`;
    }
    function ask({speaker='',number='',heart,tag='',text='',title='',caption='',footer='',style='dialog',options=[],extra='',focus=0}){
      const atCart=style==='snackOrder'||style==='snackDance';
      toggle('dialog',atCart);note('');$('prompt').className=style;
      if(atCart)update(true);
      prompts=options.filter(Boolean);index=Math.max(0,Math.min(prompts.length-1,focus));if(prompts[index]?.off)index=Math.max(0,prompts.findIndex(x=>!x.off));
      const head=speaker?`<div class="byline">${number?'<i class="id">'+number+'</i>':''}<b>${speaker}</b>${heart!=null?'<em>♥ '+heart+'</em>':''}${tag?'<span>'+tag+'</span>':''}</div>`:tag?`<div class="tagline">${tag}</div>`:'';
      html('prompt',`<div class="body">${head}${title?'<h2 class="heading">'+title+'</h2>':''}${text?'<div class="say">'+text+'</div>':''}${caption?'<p class="caption">'+caption+'</p>':''}${extra}${footer?'<div class="gains">'+footer+'</div>':''}</div>
        <div class="replies">${prompts.map((o,i)=>`<button class="reply${i===index?' on':''}${o.back?' back':''}" data-click="answer:${i}" ${o.off?'disabled':''}>${o.cover||''}<span>${o.title}${o.tip?'<small>'+o.tip+'</small>':''}</span>${o.listen?'<em class="listenFlag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.7 19.7 12 7 19.3Z" fill="currentColor" stroke="none"/></svg>听全曲<time>'+o.listen+'</time></em>':icon('right')}</button>`).join('')}</div>`);
      $('prompt').querySelectorAll('.replies .reply').forEach((b,i)=>{b.onpointerenter=()=>{if(!b.disabled)choose(i)}});
    }
    function choose(k){
      if(!prompts.length||prompts[k]?.off)return;index=k;
      $('prompt').querySelectorAll('.replies .reply').forEach((b,i)=>b.classList.toggle('on',i===k));
    }
    function cycle(dir){
      for(let i=1;i<=prompts.length;i++){
        const n=(index+prompts.length+dir*i)%prompts.length;
        if(!prompts[n].off){choose(n);P.audio.cue('cursor',.5);break}
      }
    }
    function answer(i=index){
      if(i<0)i=prompts.findIndex(k=>k.back);
      const q=prompts[i];if(!q||q.off)return;
      choose(i);P.audio.cue('choice');
      const el=$('prompt').querySelectorAll('.replies .reply')[i];el.classList.add('pressed');
      P.delayed(.105,q.do);
    }
    function prompt(text,detail='',cmd='use',cost=''){
      html('action',text?`<button class="command" data-click="${cmd}"><kbd>E</kbd>${text} ${cost?'<em class="cash">'+cost+'</em>':''}</button>${detail?'<small>'+detail+'</small>':''}`:'');
    }
    // 用排练选项的实际基础收益。满级时不显示虚假的 +6 或 +14%。
    function routeLabel(task,title){
      const a=task.training;
      if(!a)return task.purpose?`<span class="taskInfo"><b>${sq(title)}</b><span class="taskPurpose">${sq(task.purpose)}</span></span>`:sq(title);
      const q=a.practice,skill=a.plus[a.skill],gain=q.delta[q.i];
      const stat=skill?'+'+skill:'已满',xp=gain?'+'+gain+'%':'已满';
      // 带练会自动挑没练满的段落。全满后只加基本功，不再指定某一段。
      const part=gain||q.direct?q.part:'三段';
      return `<span class="taskInfo ${q.direct?'solo':'lesson'}">
        <span class="taskHeading"><b>${sq(title)}</b><span class="taskCost">${a.minutes} 分钟<span>体力 −${a.cost}</span></span></span>
        <span class="taskGains"><span class="skillGain">${S.labels[a.skill]} <b>${stat}</b></span><span class="partGain">${part}熟练度 <b>${xp}</b></span></span>
      </span>`;
    }
    function update(eager=false){
      const s=P.s,c=P.ctrl;if(!s||!c)return;
      if(!eager&&P.time-lastHUD<.103)return;
      lastHUD=P.time;
      const ep=S.ep(s),day=S.day(s),diff=ep.event-day;
      const loc=CampCampus.points[P.room]?.title||IslandGuide.places[P.room]?.title||(P.room==='studio'?c.p.x<0?'声乐室':'练习室':c.getDistrict());
      CampRehearsal.ribbon(s);
      objective=S.mission(s);
      const extra=P.life.suggestion(objective);
      const dining=objective.spot==='meal'&&P.room==='meal',menu=dining&&P.life.atCounter();
      const what=menu?'看看今天的菜单':dining?'去打饭窗口':objective.title;
      const at=s.clock.minute,watch=CampTime.period(at);
      const team=s.idx===1&&s.energy?`<em>${s.unit.length} / 2</em>`:'';
      html('heading',`<div class="day"><span>DAY</span><strong>${pad(day)}</strong></div><div class="place"><b>${loc}<time class="watch ${watch[1]}">${CampTime.stamp(at)}<em>${watch[2]}</em></time></b><small><i>${diff} 天后</i>　${ep.title}<span class="lights${at>=T.END-60?' soon':''}">　${T.stamp(T.END)} 熄灯</span></small></div>`);
      const social=S.candidates(s);
      const incoming=social.find(q=>q.incoming&&q.can);
      const party=s.idx>=1&&s.idx<4?`<button class="pair" data-click="team">${icon('team')}${s.unit.length?s.unit.map(k=>S.names(s,k)).join('　'):'我的队伍'}${incoming?'<i></i><b>'+incoming.name+' 邀请你</b>':s.idx===1&&s.unit.length===2?'<b>已组满</b>':''}</button>`:'';
      const dest=P.travelTitle?`<button data-click="cancel" class="target">${icon('target')}${P.travelTitle}　${Math.max(1,Math.ceil(Math.hypot(c.dest?.x-c.p.x||0,c.dest?.y-c.p.y||0)))} m　${icon('stop')}</button>`:'';
      const crate=s.pack?.crate===1&&!P.target?`<button class="parcel" data-click="delivery">${icon('bag')} 送冰饮到${CampMarket.sites[CampMarket.destination(s)]}　+¥${CampMarket.job.pay} ${icon('right')}</button>`:'';
      const route='<small><span>带路</span>'+icon('right')+'</small>';
      const symbol=!s.energy?'bolt':objective.kind==='wrap'?'tick':objective.person==='coach'?'coach':'flag';
      const primary=`<button class="task${!s.energy?' danger':''}" data-click="goal">${icon(symbol)} ${routeLabel(objective,what)} ${team}${!P.target&&objective.kind==='find'&&!menu?route:extra||menu?icon('right'):''}</button>`;
      const other=extra?`<button class="task option" data-click="goal:${extra.key}">${icon(extra.icon)} ${routeLabel(extra,extra.title)} ${route}</button>`:'';
      const paths=extra||objective.training||objective.purpose?`<div class="routes">${primary}${other}</div>`:primary;
      html('trail',paths+party+dest+crate);
      const missed=!s.today.food&&T.remaining(s)<T.durations.food;
      const attrs=abilityBar(s),limit=S.maxEnergy(s);
      const grade=s.grade&&s.idx>1?`<span class="badge" style="background:#${Venues.palette[s.grade].toString(16)}">${s.grade}</span>`:'';
      html('vitals',`${grade}${attrs}${s.idx>=2?'<button class="stat" data-click="shop">¥ <b>'+s.money+'</b></button>':s.idx===0?'<span class="stat cash">¥ <b>'+s.money+'</b></span>':''}<button data-click="go:meal" class="stat wellbeing${!s.today.food&&s.clock.minute>=1080?' due':''}" aria-label="健康 ${s.health}，${s.today.food?'已吃正餐':missed?'来不及用餐':'去食堂吃饭'}"><span>健康 <b>${s.health}</b></span><small>${s.today.food?'已用餐':missed?'错过正餐':'去吃饭 ›'}</small></button><span class="stat battery${s.energy<25?' low':''}"><span>${icon('bolt')}体力</span><b>${s.energy}<small> / ${limit}</small></b><span class="meter"><i style="width:${100*s.energy/limit}%"></i></span></span>`);
      const destTime=ep.days[s.date+1],next=day===1?'回寝收工':destTime?'到第 '+destTime+' 天':s.idx===1?'去选 C 位':'去录制';
      const pause=s.energy<T.rules.restLimit&&S.describe(s,'breather').go?`<button class="next rest" data-click="breather"><kbd>B</kbd> 原地歇脚 <em>${T.span(T.durations.breather)}　+${S.acts.breather.energy}<span> · 每天一次</span></em></button>`:'';
      html('options',`${pause}${P.room!=='island'?'<button class="next" data-click="exit">'+icon('exit')+' 出门</button>':''}${S.canWrap(s)?'<button class="next" data-click="advance"><span>'+next+'</span>'+icon('next')+'</button>':''}`);
      const pocket=CampMarket.canOpen(s)?'<button class="satchelKey" data-click="pocket"><kbd>I</kbd>'+icon('bag')+' 背包'+(s.idx?'<b>¥'+s.money+'</b>':'')+'</button>':'';
      html('controls',`<button data-click="map"><kbd>M</kbd> 岛上地图</button><button data-click="board" class="callKey">${icon('menu')} 通告</button>${pocket}${(day===1||P.time-P.start<14&&s.idx===0&&!CampTheme.active(s))&&!P.travelTitle?'<button data-click="help">W A S D　移动　·　Shift　小跑</button>':''}`);
    }
    function reset(list){
      $('spots').replaceChildren();tags.clear();
      for(const q of list){
        const b=document.createElement('button');b.className='site';b.dataset.click='spot:'+q.id;
        b.innerHTML='<b></b><small></small>';$('spots').appendChild(b);
        tags.set(q.id,{b,a:b.children[0],info:b.children[1],last:null});
      }
    }
    function signs(list,near,goal){
      const w=innerWidth,h=innerHeight,c=P.ctrl,s=P.s,cam=P.W.cam;
      if(w!==tagWidth||h!==tagHeight){
        tagWidth=w;tagHeight=h;
        tagScale=parseFloat(getComputedStyle(document.documentElement).fontSize);
      }
      const scale=tagScale,boxes=[];
      // 靠近镜前教学位时，隔壁声乐室的任务名牌不能盖住眼前的人。
      const mirror=P.room==='studio'&&(near==='coach'||P.visitors.some(r=>r.key==='mirror'&&r.id===near));
      const stand=P.reception?.stand;
      const atDesk=P.room==='island'&&stand?.visible&&Math.hypot(c.p.x-stand.position.x,c.p.y-stand.position.y)<4.5;
      const desk=P.room==='island'&&!P.target&&list.find(q=>q.id==='chen'&&Math.hypot(c.p.x-q.x,c.p.y-q.y)<3.2);
      const priority=desk?.id||(!P.target&&mirror?near:goal);
      const main=priority&&list.find(q=>q.id===priority);
      for(let i=main?-1:0;i<list.length;i++){
        const q=i<0?main:list[i];if(i>=0&&main===q)continue;
        const block=tags.get(q.id);if(!block)continue;
        const {b,a,info}=block,here=near===q.id,active=goal===q.id;
        const d=Math.hypot(q.x-c.p.x,q.y-c.p.y),out=P.room==='island';
        if(atDesk&&q.door&&d>12){b.hidden=true;continue}
        // From a cutaway view the entrance is between the player and the lens.
        if(q.exit&&P.room==='meal'&&cam.position.y<q.py+.26){b.hidden=true;continue}
        if((q.seat&&!active&&!here&&(s.today.bench||s.energy>=T.rules.restLimit))||(!active&&!here&&d>(q.far??(out?12.8:5.1)))||c.park||q.hide){if(!b.hidden)b.hidden=true;continue}
        point.set(q.px??q.x,q.py??q.y,q.z??1.99).project(cam);
        const x=w*(.5+.5*point.x),y=h*(.5-.5*point.y);
        if(point.z>1||point.z<-.1||x<scale*3.84||x>w-scale*3.84||y>h*.838||y<h*.153||y<h*(q.visitor||q.id==='coach'?.235:.311)&&x<w*.248){if(!b.hidden)b.hidden=true;continue}
        const person=!!q.peer;
        if(!s.idx&&x>w-scale*14.5&&y<h*.14+scale*(s.song?.id?10.4:5.5)){if(!b.hidden)b.hidden=true;continue}
        if(!person&&d<.97&&here){if(!b.hidden)b.hidden=true;continue}
        if(!person&&q.id!=='bed'&&q.id!=='pickup'&&d<2.42&&active&&!here){if(!b.hidden)b.hidden=true;continue}
        const gap=q.id==='rules'?7.1:q.visitor||q.id==='coach'||q.id==='zhou'?5.55:q.seat||q.id==='bed'||q.id==='replay'?6.2:(q.peer||q.door)?9.9:8.8;
        if(boxes.some(p=>Math.abs(p[0]-x)<scale*gap&&Math.abs(p[1]-y)<scale*4.04)){if(!b.hidden)b.hidden=true;continue}
        if(!active&&!here&&boxes.length>=(P.room==='dorm'?6:out?3:4)){if(!b.hidden)b.hidden=true;continue}
        if(!active&&!here&&!person&&x>w*.327&&x<w*.555&&y>h*.34&&y<h*.84&&d<2.48){if(!b.hidden)b.hidden=true;continue}
        boxes.push([x,y]);if(b.hidden)b.hidden=false;
        // 手机名牌保留原字号，避免远处的文字变小、变糊。
        const ratio=window.IslandPhone?1:Math.min(1.09,Math.max(.87,1.09-d*.016));
        const title=q.title+(q.visitor||q.id==='coach'?'':person?`<em>♥ ${s.bond[q.id]||0}</em>`:d>6.6?`<em class="dist">${Math.round(d)} m</em>`:'');
        const detail=q.hint||(person&&q.id!=='coach'&&active&&!P.target?'约好的人':'');
        const cls='site'+(person?' person':'')+(here?' here':active?' active':'');
        if(b.className!==cls)b.className=cls;
        if(block.last!==title){a.innerHTML=title;block.last=title}
        if(block.infoStr!==detail){info.innerHTML=detail;block.infoStr=detail}
        b.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-100%) scale(${ratio.toFixed(3)})`;
      }
    }
    // The guide owns only its page. Opening a hint never spends time or energy.
    function skillSheet(key){
      const s=P.s,g=CampAbilities.view(s,key),a=g.course;
      const tabs=CampSongs.skills.map(id=>{
        const value=s.stats[id],short=CampAbilities.band(id,value).short;
        return `<button type="button" data-ability="${id}" aria-pressed="${key===id}"><strong>${S.labels[id]} ${value}</strong>${short}</button>`;
      }).join('');
      const ranges=g.ranges.map(r=>`<div${r===g.current?' aria-current="true"':''}><dt>${r.min}–${r.max}</dt><dd>${r.text}</dd></div>`).join('');
      const course=!a?'':`<section class="skillLesson"><h4>${sq(a.title)}</h4>
        ${a.why?`<p>${sq(a.reason)}</p>`:`<small>${a.minutes} 分钟　体力 −${a.cost}</small>
          <dl>${a.rows.map(r=>`<div><dt>${r.name}</dt><dd>${r.from}${r.unit||''}${r.to===r.from?(r.from===100?'　已满':'　不变'):` → <b>${r.to}${r.unit||''}</b>`}</dd></div>`).join('')}</dl>`}
      </section>`;
      return `<p class="skillIntro">基本功满分 100，换歌也保留。熟练度只算当前这首歌。</p>
        <div class="skillTabs" role="group" aria-label="选择基本功">${tabs}</div>
        <div class="skillBody">
          <section><h3>${g.name} · 表现参考</h3><dl class="skillLevels">${ranges}</dl></section>
          <section class="skillUse" aria-live="polite"><h3>${g.title}</h3><p>${g.use}</p>${g.preview?`<p class="skillLesson">${g.preview}</p>`:course}<p class="skillNote">${g.note}</p></section>
        </div>`;
    }
    function help(ability=''){
      const touch=window.IslandPhone,r=T.rules,a=S.acts;
      const direct=CampSongs.skills.includes(ability);
      let active=direct?ability:'vocal';
      const pages=[
        ['岛上指南',[
          ['找路',('点左上角的目标，'+Tide.byRole.lin.name+'会自己走过去')],
          ['走动',touch?'拖摇杆，也可以直接点地面或人名':'按 <kbd>WASD</kbd> 走，也可以直接点地面或人名'],
          ['对话、练习',touch?'走近后点黄色按钮':'走近后按 <kbd>E</kbd>，或点画面上的提示'],
          ['吃饭','点「健康」去食堂。每天一顿，盒饭免费'],
          ['歇脚',`体力低于 ${r.restLimit} 时，找把椅子坐下，或点「${a.breather.title}」`]
        ]],
        ['体力和作息',[
          ['歇脚',`低于 ${r.restLimit} 点时，坐椅子 +${a.bench.energy}，${touch?'':'按 <kbd>B</kbd> '}原地歇脚 +${a.breather.energy}`],
          ['午睡',`回寝室睡一觉 +${a.bed.energy}。三种休息每天各一次`],
          ['椰子水',`每杯 ¥${a.water.price}，体力 +${a.water.energy}，不限次数`],
          ...(CampMarket.supplies(P.s)?[['随身补给','水摊买盒装椰水和能量棒，打开背包可用。不抵正餐']]:[]),
          ['走路',`走 ${r.walkMeters} 米或跑 ${r.runMeters} 米，体力 −1`],
          ['体力为零',`再走 ${r.strainMeters} 米就会累倒，提前收工`],
          ['早餐',`起床可选，送到 603，¥${S.breakfast.price} 回 ${S.breakfast.energy} 点`],
          ['正餐',`${S.menuPrices}，最晚 ${T.stamp(T.END-T.durations.food)} 开始吃`],
          ['没吃正餐',`健康 −${r.missedMeal}。打开背包看健康状态表`],
          ['时间',`每 ${r.secondsPerMinute} 秒过 1 分钟，站着也计时`],
          ['睡眠',`${T.stamp(T.END)} 查寝，睡一晚恢复 ${r.sleepMin} 到 ${r.sleepGain} 点体力`],
          ['生活费',CampMarket.allowance]
        ]],
        ['更多操作',[
          ['打拍子',touch?'星星到线时点一下，长条按住':'星星到线按 <kbd>空格</kbd>，长条按住'],
          ['小跑',touch?'点摇杆旁的人形图标，或把摇杆推到外圈':'按住 <kbd>Shift</kbd>，自动带路时也能跑'],
          ['地图带路',touch?'点地图选地点，拖摇杆停止':'按 <kbd>M</kbd> 选地点，按方向键停止'],
          ['转视角',touch?'划动画面':'拖动画面，滚轮调远近'],
          ['出门','走到门口，或点「出门」'],
          ...(!touch?[
            ['看人物','<kbd>C</kbd> 看近景，<kbd>R</kbd> 回到身后'],
            ...(CampMarket.canOpen(P.s)?[['背包','按 <kbd>I</kbd> 打开']]:[]),
            ['选对话','<kbd>↑ ↓</kbd> 选择，<kbd>Enter</kbd> 确定'],
            ['收工','按 <kbd>N</kbd> 进入下个日程']
          ]:[])
        ]],
        ['基本功',[]]
      ];
      const page=direct?3:$('list').hidden?(P.mode==='show'?2:0):Number($('list').querySelector('.guide')?.dataset.page)||0;
      list(`<section class="guide" aria-labelledby="guideTitle">
        <header><h2 id="guideTitle" tabindex="-1"></h2>${touch?CampPicture.menu():''}</header>
        <dl id="guideRows"></dl>
        <div id="skillSheet" hidden></div>
        <div class="guideTopics" role="group" aria-label="其他说明"></div>
      </section>`,direct);
      const panel=$('list').querySelector('.guide'),nav=panel.querySelector('.guideTopics'),sheet=$('skillSheet');
      function change(key){
        if(key===active)return;
        active=key;sheet.innerHTML=skillSheet(active);
        sheet.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      }
      sheet.onclick=e=>{
        const b=e.target.closest('[data-ability]');
        if(b)change(b.dataset.ability);
      };
      panel.onkeydown=e=>{
        if(sheet.hidden||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const keys=CampSongs.skills,n=keys.length;
        change(keys[(keys.indexOf(active)+(e.key==='ArrowRight'?1:-1)+n)%n]);
      };
      function select(index){
        const [title,rows]=pages[index];
        panel.dataset.page=index;
        $('guideTitle').textContent=title;
        $('guideRows').hidden=index===3;
        sheet.hidden=index!==3;
        sheet.innerHTML=index===3?skillSheet(active):'';
        $('guideRows').innerHTML=rows.map(([key,tip])=>`<div><dt>${key}</dt><dd>${tip}</dd></div>`).join('');
        nav.innerHTML=pages.map(([name],i)=>i===index?'':`<button type="button" data-topic="${i}">${i?name+icon('right'):icon('right')+name}</button>`).join('');
        panel.scrollTop=0;
        $('guideTitle').focus({preventScroll:true});
      }
      nav.onclick=e=>{
        const b=e.target.closest('button[data-topic]');
        if(b)select(+b.dataset.topic);
      };
      select(page);
    }
    function list(text,keepRoute=false){
      CampTouch.reset();
      if(keepRoute)P.ctrl?.keys.clear();
      else{P.ctrl?.stop();P.cancelRoute?.()}
      $('list').hidden=false;html('list',text+`<button data-click="close" class="close">${icon('stop')} 返回　<kbd>Esc</kbd></button>`);
      P.audio.pause(true);
    }
    function close(){$('list').hidden=true;P.audio.pause(false)}
    function map(){
      const q=P.s,p=P.room==='island'?P.ctrl.p:CampCampus.points[P.entry]||IslandGuide.places[P.entry||'dance'];
      const [snack]=S.cartMenu(q);
      const places=[
        ['dorm','603 寝室',q.today.bed?'今天已午休':'室友 · 午休'],
        ['vocal','声乐室',q.idx?'练副歌 · 顾瑛':CampTheme.active(q)?'声乐课 · 顾瑛':'排歌 · 顾瑛'],
        ['dance','练习室',q.idx?'齐舞 · 直拍':CampTheme.active(q)?('舞蹈课 · '+Tide.byRole.tang.name+''):('排歌 · '+Tide.byRole.tang.name+'')],
        ['waterTap','鲜椰水摊','¥'+S.acts.water.price+(q.idx?' · 进货 · 接单':CampMarket.supplies(q)?' · 随身补给':'/杯 · 体力 +'+S.acts.water.energy)],
        ['bench','最近的椅子',q.today.bench?'今天坐过了':'低于 '+T.rules.restLimit+' · 体力 +'+T.rules.benchRest],
        ['meal','学员食堂',q.today.food?(q.idx?'已用餐 · 收货':'已用餐'):S.menuPrices],
        ...(snack?[['cart','路边小吃摊',q.clock.minute<S.cartOpen?T.stamp(S.cartOpen)+' 出摊':'食堂门口 · '+snack.title+' ¥'+snack.price]]:[]),
        ...(S.day(q)>=3?[['radio','海边电台',CampTheme.canAudition(q)?'主题曲片头试音':q.today.voice?'录音已结账':'录台呼 +¥'+S.describe(q,'voice').pay],
          ['gym','健身房','18:00 · 跑步 · 拉伸'],['lounge','娱乐室',q.today.host?'18:00 · 节奏机':'18:00 · 驻唱 +¥'+S.describe(q,'host').pay]]:[]),
        ['fountain','许愿池','许愿'],['sea','双子沙滩','海边开嗓'],['pier','海上栈桥','看海']
      ];
      const pos=(x,y)=>`left:${50+x*.991}%;top:${28.63-y*1.179}%`;
      list(`<div class="mapMenu"><div class="tagline">第 ${S.day(q)} 天　·　22:00 熄灯</div><h2>岛上地图</h2>${places.map(([id,name,desc])=>`<button class="routeButton" data-click="go:${id}">${icon('target')} ${name} <small>${desc}</small></button>`).join('')}<p class="caption">选择地点自动走过去。<br>${window.IslandPhone?'点人形图标切换速度，拖摇杆接管。':'按住 Shift 小跑，随时可以自己走。'}</p></div>
      <div class="mapArt"><svg viewBox="0 0 540 400"><path fill="#478887" d="M63 32Q22 56 22 128t16 91q17 88 161 94c72 8 184-5 263-29 96-58 47-207 22-236Q339-10 63 32Z"/><path fill="#ecd6ae" d="M94 36Q29 58 39 141t27 91q17 61 144 63c72 8 140 9 241-29 61-57 40-159 12-203Q339 5 94 36Z"/><path fill="#9db887" d="M120 35Q39 52 55 125t34 93q19 39 116 48t221-23q73-66 16-171Q318 9 120 35Z"/><path stroke="#f7edcc" stroke-width="18" d="M80 122H452M87 225H450M117 122V223M270 104V230M428 122V227"/><path fill="#a28771" d="M265 265h11v95h-11zM253 348h34v15h-34z"/><rect x="77" y="64" width="81" height="45" fill="#fcf8e7"/><rect x="203" y="57" width="134" height="52" fill="#fcf8e7"/><rect x="385" y="76" width="73" height="34" fill="#fcf8e7"/><circle cx="270" cy="168" r="33" fill="#79c8cb" stroke="#fcf8e2" stroke-width="10"/></svg>${places.filter(([id])=>id!=='bench').map(([id,name])=>{const k=CampCampus.points[id]||IslandGuide.places[id];let x=k.x,y=k.y;if(id==='gym'){x=-8;y=16}if(id==='lounge'){x=8;y=16}if(id==='radio'){x=-32;y=-23}if(id==='vocal')x=-10;if(id==='dance')x=10;if(id==='waterTap')x=12;if(id==='cart'){x=28;y=-6.5}return `<button class="mapDot" style="${pos(x,y)}" data-click="go:${id}">${name}</button>`}).join('')}<i class="mapDot me" style="${pos(p.x,P.room==='island'?Math.min(17,p.y):Math.min(10,p.y-5.9))}"></i></div>`);
    }
    function progress(n,text='整理行李'){
      Tide.progress?.(n,text);
      $('loading').firstElementChild.innerText=text+'　'+Math.round(n*100)+'%';
      $('loading').lastElementChild.firstElementChild.style.transform='scaleX('+n+')';
    }
    return {bar,toggle,progress,update,ask,cycle,answer,note,tick,reset,signs,prompt,map,close,list,help,
      get objective(){return objective},get modal(){return !$('list').hidden},get index(){return index},get choices(){return prompts}};
  }
  return {create,$,icon,pad,html,sq};
})();
