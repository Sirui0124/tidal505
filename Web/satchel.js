/* The open bag is a paused field menu. Only nearby counters can be used.
   A price in another column starts a walking route, never a remote purchase. */
'use strict';
const CampSatchel=(()=>{
  const S=IslandSeason,M=CampMarket,T=CampTime,{icon,sq}=CampHUD;
  const siteNames={water:'水摊',food:'食堂',replay:'603'};
  const counters=Object.keys(siteNames);
  // 寄存单跟随这次报到。旧存档没有交手机记录时仍显示学员证。
  const handset=spare=>`<svg class="handset" viewBox="0 0 29 48" aria-hidden="true">
    <rect x="2" y="2" width="25" height="44" rx="5" fill="${spare?'#fbc064':'#9fdaef'}" stroke="#fcf3d9" stroke-width="1.4"/>
    ${spare?'<rect x="4" y="5" width="21" height="35" rx="2" fill="#344b68"/><path d="M4 30L15 18l10 11v11H4" fill="#e68c4a"/><circle fill="#fff4bf" cx="18" cy="14" r="4"/><circle cx="14.5" cy="43" r="1.4" fill="#6f4422"/>':'<rect x="4" y="4" width="21" height="40" rx="3.8" fill="#19546d"/><circle fill="#ffde70" cx="15" cy="21" r="6"/><path fill="#63c8c6" d="M4 24q8-5 21 1v15q0 4-4 4H8q-4 0-4-4z"/><path stroke="#162633" stroke-linecap="round" stroke-width="2" d="M12 7h5"/>'}
    </svg>`;
  function intake(s){
    const response=s.pack?.phones;
    if(!response)return `<div class="phoneInventory">${handset(false)}主用机<i></i>${handset(true)}备用机</div>`;
    const reward=response==='both',alarm=response==='one';
    return `<div class="phoneSlip${alarm?' detected':''}"><b>047</b><span>手机寄存单<small>主用机和备用机　共 2 部</small></span><span>${reward?'诚实奖 +¥'+M.phoneReward:alarm?'备用机已补交':'两部已收齐'}<small>生活费　¥${s.money}</small></span></div>`;
  }
  function packshot(k){
    const face=[
      '<path fill="#397967" d="m6 13 7-9h18l5 9v36L29 53H6z"/><path fill="#f9f5dd" d="M6 13h23v40H6z"/><path fill="#69b8a3" d="M6 13l7-9h18l-2 9zM6 41l23-8v20H6z"/><path fill="#fff" d="M13 2h18v3H13z"/><circle cx="17" cy="31" r="7" fill="#418573"/><circle cx="17" cy="30" r="5" fill="#e5efc0"/><path d="m18 29 3-10h5" fill="none" stroke="#c6823c" stroke-width="2"/><path d="M11 17H20" stroke="#478378" stroke-width="2"/>',
      '<path fill="#f1a343" d="M5 3h31l-3 6v37l3 7H5l3-7V9z"/><path fill="#84421f" d="M8 15l25-4v28L8 43z"/><path fill="#fff2be" d="m8 21 25-5v6L8 27z"/><path fill="#eca163" d="m14 31 11-4 3 8-11 3z"/><path stroke="#b76630" stroke-width="1" d="M7 6h27M7 50h27"/><circle fill="#ffdfa4" cx="18" cy="32" r="2"/><circle fill="#ffdfa4" cx="24" cy="33" r="2"/>',
      '<rect x="4" y="6" width="33" height="44" rx="8" fill="#ac4e52"/><rect x="4" y="4" width="33" height="42" rx="8" fill="#f7ecd0"/><rect x="6" y="6" width="29" height="38" rx="6" fill="#ce5b5a"/><circle fill="#fbeed6" cx="20" cy="26" r="11"/><path fill="#17776c" d="M21 32Q7 29 14 19q10 4 7 13M22 29q-2-10 6-8 0 7-6 8"/><path d="M16 11h9" stroke="white" stroke-width="2"/>'
    ][k];
    return `<svg class="bagGoods" viewBox="0 0 41 56" aria-hidden="true">${face}</svg>`;
  }
  const control=(key,body,cls='',off=false,title='')=>`<button type="button" class="${cls}" data-click="pack:${key}"${off?' disabled':''}${title?' title="'+sq(title)+'"':''}>${body}</button>`;
  const sign=x=>x>0?'+'+x:x<0?'−'+(-x):'±0';
  function totals(s,closing=false){
    const p=s.pack;
    const returned=closing&&p?.phones?'两部手机已领回':'';
    if(!p||closing&&!(s.pay.voice||s.pay.shows||p.used||p.wages||p.margin||p.cards||M.count(s)))return returned;
    if(!s.idx&&!closing)return p.phones==='both'?'入营诚实奖 +¥'+M.phoneReward+'　已入账':'行李和穿搭的加成已计入';
    const desk=closing?p.cards||p.hand:M.allowed(s);
    const jobs=s.pay.voice+s.pay.shows;
    return (jobs?'兼职 +¥'+jobs+'　':'')+'工钱 '+sign(p.wages)+'　转卖 '+sign(p.margin)+(desk?'　牌局 '+sign(p.cards):'')+
      (closing?'　余款 ¥'+s.money+(returned?'<br>'+returned:''):'');
  }
  const card=id=>{
    if(id===null)return '<i class="playing hiddenCard"></i>';
    const suit='♠♥♣♦'[Math.floor(id/13)],v=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'][id%13];
    return `<i class="playing${'♥♦'.includes(suit)?' scarlet':''}"><b>${v}</b>${suit}</i>`;
  };
  // 复用出发时的行李图，老档的录音设备没有对应切图。
  function belonging(tile,title,note){
    const t=CaseSheet.tiles[tile];
    let picture=icon('bag');
    if(t){
      const [x,y,w,h]=t.slice(4),sx=CaseSheet.width-w,sy=CaseSheet.height-h;
      picture=`<i data-tile="${tile}" style="width:${Math.min(4,3.65*w/h)}em;aspect-ratio:${w}/${h};background-size:${100*CaseSheet.width/w}% ${100*CaseSheet.height/h}%;background-position:${100*x/sx}% ${100*y/sy}%"></i>`;
    }
    return `<div class="bagItem keepsake"><div>${picture}</div><span>${title}<small>${note}</small></span></div>`;
  }
  function create(P){
    const {ui,life}=P;
    let view='market';
    function open(page='',message=''){
      const s=P.s;
      if(P.mode!=='field'||!M.canOpen(s))return;
      const site=life.marketHere(),p=s.pack;
      view=page==='table'&&site==='replay'&&M.allowed(s)?'table':
        !M.supplies(s)||page==='papers'?'papers':s.idx?'market':'supplies';
      const clock=`<div class="pocketClock">DAY ${S.day(s)}　/　${T.stamp(s.clock.minute)} <span>${icon('bolt')}体力 <b>${s.energy} / ${S.maxEnergy(s)}</b></span></div>`;
      const kit=CampProfiles.first(s.bag),look=CampProfiles.hasLook(s.look)&&CampProfiles.clothes[s.look];
      const personal=view==='papers';
      const mail=s.postcard?belonging('card','舞台明信片 · '+Tide.mailTo(s),s.reports.length?'已寄出 · 初舞台尾声查看回信':'第 4 天录制后寄出'):'';
      const stock=personal?[
        belonging('card','047 学员证',(''+Tide.byRole.lin.name+'　·　603 寝室')),
        belonging(s.bag,kit.title,CampProfiles.bonus(kit)),
        look?belonging('in_'+s.look,look.title,CampProfiles.bonus(look)):belonging('towel','毛巾','出发行李'),mail
      ].join(''):M.items.map((g,k)=>{
        const a=p.lots[k];
        if(g.energy){
          const use=M.quote(s,'','use',k);
          const tip=use.ok?'体力 +'+use.energy+' · '+T.span(use.minutes):'体力 +'+g.energy+' · '+T.span(T.durations[g.id]);
          const label=!a.length?'暂无':use.ok?g.verb:use.why;
          const source=a.length&&s.idx?'首件进价 ¥'+a[0]+' · ':'';
          return control('use:'+k,`${packshot(k)}<span>${g.name} <b>×${a.length}</b><small>${tip}</small></span><em>${label}</em>`,
            'bagItem'+(a.length?'':' empty'),!use.ok,source+(use.ok?g.verb+'，体力 '+s.energy+' → '+(s.energy+use.energy):use.why));
        }
        if(!s.idx)return '<div class="supplyNote">随身物品不占格。<br>没吃完的补给，明天还能用。</div>';
        const gift=M.hasGift(s);
        return control('gift',`${packshot(k)}<span>${g.name} <b>×${a.length}</b><small>${a.length?'进价 ¥'+a[0]:'暂无存货'}</small></span><em>${gift?'送人 ♥+1':a.length?'今天已送':'转卖'}</em>`,
          'bagItem'+(a.length?'':' empty'),!gift);
      }).join('');
      const side=`<aside class="bagSide">
        <header><span>${icon('bag')} 随身背包</span><b>${personal?'047':M.count(s)+' / '+M.capacity}</b></header>
        <div class="zipper"></div>
        ${personal?('<div class="kitPatch"><b>'+Tide.byRole.lin.name+'</b><span>入营随身物品</span></div>'):control('papers',('<b>047</b> '+Tide.byRole.lin.name+'<span>随身物品与健康表</span> ›'),'kitPatch')}
        <section>${stock}</section>
        <div class="wallet"><span>生活费</span><strong>¥ ${s.money}</strong>${s.idx>=2?control('shop','小卖部 '+icon('right')):'<small>第 '+S.ep(s).event+' 天录制</small>'}</div>
        <footer>${!personal&&!s.idx?'能量棒每天限吃一根':totals(s)}</footer>
      </aside>`;
      const panel=view==='table'?desk(s,clock):view==='market'?prices(s,site,clock,message):view==='supplies'?supplies(s,site,clock,message):journal(s,clock);
      ui.list(`<section class="carry" aria-label="训练营随身背包">${side}${panel}</section>`);
    }
    function journal(s,clock){
      const plan=S.nightPlan(s),r=T.rules;
      const record=s.pack.phones?`<div class="claimStub"><strong>047</strong><div><b>手机寄存单　·　${Tide.byRole.lin.name}</b>
          <small>主用机 1 部　备用机 1 部</small><small>录制和看消息时按号领用，离营归还。</small></div><em>已寄存</em></div>`:
        ('<div class="claimStub legacy"><strong>047</strong><div><b>潮汐岛　·　'+Tide.byRole.lin.name+'</b><small>603 寝室　　学员证</small></div></div>');
      const floor=100-(r.sleepGain-r.sleepMin)/r.healthPenalty;
      const thresholds=[];
      for(let n=100;n>floor;n-=r.healthGain)thresholds.push(n);
      thresholds.push(floor);
      const row=rest=>thresholds.map(n=>{
        const current=n===Math.max(floor,s.health);
        return `<td${current?' class="current"':''}>${rest?'+'+S.sleepGain(n):(n===floor?'≤ ':'')+n}</td>`;
      }).join('');
      const go=M.supplies(s)?control('market',(s.idx?'今日补给单':'随身补给')+'　'+M.count(s)+' / '+M.capacity+' '+icon('right'),'stockBuy'):'';
      return `<article class="orderSheet packBook"><header><h2>随身物品</h2>${clock}</header>
        ${record}
        <section class="healthPage">
          <h3>健康状态表　<b>${s.health} / 100</b><span>${s.today.food?'已吃正餐':T.remaining(s)<T.durations.food?'已错过正餐':'今天还没吃正餐'}</span></h3>
          <table><tbody><tr><th>健康</th>${row(false)}</tr><tr><th>睡眠恢复</th>${row(true)}</tr></tbody></table>
          <p>健康每少 1 点，睡眠少回 ${r.healthPenalty} 点体力。漏正餐扣 ${r.missedMeal} 点健康。<br>连续 ${r.healthyDays} 个训练日吃正餐，健康回升 ${r.healthGain} 点。${s.health<100?'已连续 '+s.mealStreak+' 天。':''}</p>
          <div class="nightEstimate">${s.today.food?'按现在收工':'若不吃正餐就收工'}　健康 ${plan.health}　·　体力 ${s.energy} → ${plan.wake}</div>
        </section>
        <footer><span>${s.errand?.state==='carry'?'另带林乃文的镜头包，送到练习室还给她。':M.allowance}</span>${go}</footer>
      </article>`;
    }
    function quickAction(s,site){
      const action=site&&S.describe(s,site);
      if(!action)return '';
      const label={water:'现喝鲜椰水 ¥'+action.price,food:'选餐',replay:'看回放'}[site];
      let detail=action.why;
      if(action.go){
        if(site==='food')detail=S.menuPrices;
        else{
          const {energy,camera}=action.plus;
          detail=T.span(action.minutes)+(energy?' 体力+'+energy:camera?' 镜头+'+camera:'');
        }
      }
      return control('activity',label+' · '+detail,'quickAct',!action.go);
    }
    function supplies(s,site,clock,message){
      const atTap=site==='water',p=s.pack;
      const stock=M.prices(s).rows.map(({buy,left},k)=>{
        const g=M.items[k],q=atTap&&M.quote(s,site,'buy',k);
        const button=atTap?control('buy:'+k,q.ok?'买一件':q.why,'provisionBuy',!q.ok):'';
        return `<div class="provisionLine">${packshot(k)}
          <div><b>${g.name}</b><small>体力 +${g.energy}　·　${g.daily?'每天限吃一根':'可以多次喝'}</small></div>
          <span>余 ${left} 件</span><strong>¥${buy}</strong>${button}</div>`;
      }).join('');
      return `<article class="orderSheet packBook provisions">
        <header><h2>随身补给</h2>${clock}</header>
        <div class="provisionIntro">${atTap?'鲜椰水摊　·　每买一件花 '+T.span(T.durations.trade):'去鲜椰水摊买补给，装进背包带走。'}</div>
        <section>${stock}</section>
        <div class="provisionHint">点左边的补给就能吃喝。<b>补给不抵正餐。</b></div>
        <div class="receipt" role="status">${sq(message||p.receipt||'')}</div>
        <footer><span>${s.today.food?'今天已吃正餐':'今天还没吃正餐'}</span>
          ${atTap?quickAction(s,site):control('go:water','去鲜椰水摊 '+icon('right'),'stockBuy')}</footer>
      </article>`;
    }
    function prices(s,site,clock,message){
      const p=s.pack,{rows,hot,next}=M.prices(s),where=hot.to;
      const directions=counters.map(w=>control('go:'+w,(w===site?'在':'去')+siteNames[w]+(w===site?icon('tick'):icon('right')),'goTrade'+(w===site?' here':''),w===site)).join('');
      const body=rows.map((row,k)=>{
        const g=M.items[k],cost=p.lots[k][0];
        const cells=counters.map(w=>{
          const source=w==='water',local=w===site,price=source?row.buy:row[w];
          const cmd=source?'buy':'sell',q=local?M.quote(s,w,cmd,k):null;
          const special=w===hot.to&&k===hot.item;
          let tip=source?'余 '+row.left+' 件':cost!==undefined?'此件 '+sign(price-cost):special?'热收':'收购';
          if(local&&!q.ok&&(source||cost!==undefined))tip=q.why;
          const label=local?(source?'买 ':'卖 '):'';
          return control(local?cmd+':'+k:'go:'+w,`<span>${label}¥${price}</span><small>${tip}</small>`,
            'bid'+(local?' counter':'')+(special?' wanted':'')+(!source&&price<cost?' risk':''),local&&!q.ok,
            local?(q.why||(source?'买一件':'卖一件')+' · '+T.span(T.durations.trade)):'走到'+M.sites[w]);
        }).join('');
        return `<div class="tradeRow"><b>${g.name}</b>${cells}</div>`;
      }).join('');
      const order=p.crate===2,held=p.crate===1,target=held?where:'water',here=site===target;
      const op=held?'deliver':'take',q=here?M.quote(s,site,op):null;
      const act=order?'已签收':here?q.ok?(held?'卸货领钱':'接下这单'):q.why:'去'+siteNames[target]+(held?'交货':'接单');
      const room=quickAction(s,site);
      const table=M.allowed(s)?control(site==='replay'?'table':'go:replay',
        (site==='replay'?'':'去 603 · ')+(p.hand?.result==='open'?'继续牌局':'21 点')+' '+icon('right'),'playHere'):'';
      const show=message||p.receipt;
      const note=site?'每次交易 '+T.span(T.durations.trade):'点地点带路，到场后'+(window.IslandPhone?'点黄色按钮':'按 E ')+'交易';
      const demand=next?'下次通告　'+siteNames[next.to]+'缺'+M.items[next.item].name:'最后一次排练，别忘了清货';
      return `<article class="orderSheet">
        <header><h2>今日补给单</h2>${clock}</header>
        <div class="marketNews"><b>${LinLines.rush[M.items[hot.item].id][s.idx-1]} · ${siteNames[hot.to]}急收${M.items[hot.item].name}</b><span>${demand}</span></div>
        <div class="tradeGrid"><div class="tradeRow stampRow"><span>水摊进货<br>食堂、603 收</span>${directions}</div>${body}</div>
        <div class="crateRow"><div><b>${order?'冰饮已送达':'送一箱冰饮到'+siteNames[where]}　<em>+¥${M.job.pay}</em></b><small>${order?'下一次通告可再接单':T.span(T.durations.unload)+'清点　体力 −'+M.job.cost+'　当天送到'}</small></div>
        ${control(here?op:'go:'+target,act,'haul',order||(here&&!q.ok))}</div>
        <div class="tradeFoot"><span>${note}</span>${room}${table}</div>
        <div class="receipt" role="status">${show?sq(show):'左侧补给可以随身吃喝，不抵正餐。护嗓糖可以送人。'}</div>
      </article>`;
    }

    function desk(s,clock){
      const v=M.table(s),active=v?.result==='open';
      const q=M.quote(s,'replay','deal'),hands=(cards,n,who)=>`<div class="hand"><span>${who}<strong>${n}</strong></span><div>${cards.map(card).join('')}</div></div>`;
      const title=!v?'谁更接近 21 点，谁赢。':active?'再拿一张，还是停牌？':v.result==='push'?'平局　退回 ¥'+M.stake:v.result==='win'?'你赢了　+¥'+M.stake:'这把输了　−¥'+M.stake;
      const row=!v?control('deal',q.ok?'发牌　¥'+M.stake+' · '+T.span(q.minutes):q.why,'tableGo',!q.ok):
        active?control('hit','再要一张','tableGo')+control('stand','停牌','tableStand'):control('market','回到补给单','tableGo');
      return `<article class="felt">
        <header>${control('market',icon('exit')+' 补给单')}${clock}</header>
        <div class="handZone">
        ${v?hands(active?[v.house[0],null]:v.house,active?'?':v.houseTotal,'庄家')+hands(v.you,v.youTotal,(''+Tide.byRole.lin.name+'')):
          '<div class="logo21"><span>603　/　寝室牌桌</span><b>21 点</b><div>'+card(0)+card(25)+'</div></div>'}
        </div>
        <h3>${title}</h3><div class="tableActs">${row}</div>
        <p>尽量接近 21 点，超过就输。A 算 1 或 11，花牌算 10，庄家满 17 停。<br>每天一局，输赢各 ¥${M.stake}，平局退回。${active?'收工前可回桌，收工自动停牌。':'只用游戏里的生活费。'}</p>
      </article>`;
    }
    function route(key){
      if(!counters.includes(key))return;
      ui.close();
      if(key==='replay')life.go('dorm','replay');else if(key==='food')life.go('meal','market');else life.go('waterTap');
    }
    function deliver(){
      if(P.s?.pack?.crate!==1)return;
      const id=M.destination(P.s);
      if(life.marketHere()===id)open();else route(id);
    }
    function command(cmd){
      if(!document.querySelector('#list:not([hidden]) .carry')||P.mode!=='field'||!M.canOpen(P.s))return;
      const [,op,k]=cmd.split(':'),site=life.marketHere(),s=P.s;
      if(!M.supplies(s))return;
      if(op==='papers'){open(op);return}
      if(op==='go'){if(s.idx||k==='water')route(k);return}
      if(op==='shop'&&s.idx>=2){ui.close();life.shop();return}
      if(op==='gift'&&M.hasGift(s)){ui.close();life.giftRoute();return}
      if(op==='activity'&&site){ui.close();if(site==='food')life.camp.meals();else life.task(site);return}
      if(op==='market'||op==='table'){open(op);return}
      if(op==='stand'||op==='hit'){
        if(view!=='table'||!M.play(s,site,op))return;
      }else{
        if(op==='deal'&&view!=='table')return;
        if(op==='use'&&view==='papers')return;
        const result=M.apply(s,site,op,k===undefined?undefined:Number(k));
        if(!result.ok){open(view,result.why);return}
        if(T.period(result.to)[1]!==T.period(result.from)[1])P.daylight.sync(result.to).catch(P.fail);
        if(op==='deliver'||op==='take')life.list();
      }
      ui.update(true);P.save();P.audio.cue(op==='deal'||op==='hit'?'tap':'choice');
      if(s.clock.minute>=T.END){ui.close();P.returnHome();return}
      open(view);
    }
    return {open,command,deliver};
  }
  return {create,totals,intake};
})();
