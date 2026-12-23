/* One economy for the field, the dorm and the existing shop. A lot records the
   price actually paid. The practice schedule, not the browser clock, sets demand.
   This module has no DOM, real payments or dependency on the casting RNG. */
'use strict';
const CampMarket=(()=>{
  const T=typeof CampTime==='undefined'?require('./timetable.js'):CampTime;
  const C=typeof CampProfiles==='undefined'?require('./profiles.js'):CampProfiles;
  const capacity=6,stake=6,dayFee=100,pocket=50,coconutPrice=15,job={pay:18,cost:14};
  const allowance='入营自带 '+pocket+' 元。仅舞台录制日发 '+dayFee+' 元餐补，其他日子不发。';
  const items=[
    {id:'tea',name:'盒装椰水',base:coconutPrice,limit:3,energy:12,verb:'喝一盒'},
    {id:'bar',name:'能量棒',base:8,limit:3,energy:8,verb:'吃一根',daily:true},
    {id:'mint',name:'护嗓糖',base:13,limit:2}
  ];
  const sites={water:'鲜椰水摊',food:'学员食堂',replay:'603 寝室'};
  // The ten pre-show training days have their own visit ids. Day 16 must
  // remain market visit 0 so an existing season keeps its prices and orders.
  const index=s=>s.idx>=1?(s.idx-1)*3+s.date:(s.theme?.active?-7:-10)+s.date;
  const free=s=>!!s&&s.phase==='field'&&!s.activeEvent&&!s.night&&!T.collapsed(s);
  // 初舞台后的主题曲训练期，只开放买入和自用。交易、送货仍沿用一公日程。
  const supplies=s=>!!s&&(s.idx>=1||!!s.theme?.active);
  const available=s=>free(s)&&s.idx>=1;
  const canOpen=s=>free(s)&&!!s.pack&&(s.idx>=1||s.date>0||s.theme?.active||
    s.arrival==='explore'||s.arrival==='met'||(!s.arrival&&s.done>0));
  const phoneReward=20,phoneAnswers=['both','one','none'];
  // The receipt is the single source of truth. Reopening it cannot credit the wallet.
  function deposit(s,reply){
    if(!free(s)||s.idx!==0||s.date!==0||s.theme?.active||s.arrival!=='phones'||
       !phoneAnswers.includes(reply)||!s.pack||s.pack.phones!=null)return false;
    s.pack.phones=reply;
    if(reply==='both')s.money+=phoneReward;
    s.arrival='claim';
    return true;
  }
  const tableUnlocked=s=>index(s)>=1;
  const allowed=s=>available(s)&&tableUnlocked(s);
  const count=s=>s.pack.lots.reduce((n,a)=>n+a.length,0);
  const int=(n,a=0,b=999999)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
  function payday(s,day){
    if(s.phase!=='show'||!int(day,1,90)||s.pay.last>=day)return 0;
    s.pay.last=day;s.pay.fees+=dayFee;s.money+=dayFee;
    return dayFee;
  }
  // Older saves may contain purchased goods. Preserve the lots and prices. No back-payment to later rounds.
  function prepare(s){
    if(!int(s.money))return false;
    // Keep old balances intact. Never issue an allowance on load.
    if(s.pay==null)s.pay={fees:0,voice:0,shows:0,last:0};
    if(!['fees','voice','shows','last'].every(k=>int(s.pay[k]))||s.pay.last>90)return false;
    if(!s.pack)s.pack={lots:[[],[],[]],wages:0,margin:0,cards:0};
    const p=s.pack;
    if(p.phones!=null&&!phoneAnswers.includes(p.phones))return false;
    if((s.arrival==='claim'||s.arrival==='receipt')&&!p.phones||s.arrival==='phones'&&p.phones)return false;
    if(!Array.isArray(p.lots)||p.lots.length!==items.length||
      !p.lots.every(a=>Array.isArray(a)&&a.length<=capacity&&a.every(c=>int(c,1,50)))||
      count(s)>capacity||!int(p.wages)||!int(p.margin,-999999)||!int(p.cards,-999999))return false;
    if(p.visit!==index(s)){
      // A player may have left the table for rehearsal. Carry the automatic
      // result across a broadcast until they can open the bag again.
      if(!p.hand?.auto)p.receipt='';
      p.visit=index(s);p.bought=[0,0,0];p.ate=false;p.crate=0;p.hand=null;
    }
    if(p.ate!=null&&typeof p.ate!=='boolean')return false;
    if(!Array.isArray(p.bought)||p.bought.length!==items.length||
       !p.bought.every((n,k)=>int(n,0,items[k].limit))||!int(p.crate,0,2))return false;
    if(p.hand&&(!int(p.hand.hits,0,20)||!['open','win','push','loss'].includes(p.hand.result)))return false;
    // Receipt text is generated for display only and is escaped on render.
    return typeof p.receipt==='string'&&p.receipt.length<=90;
  }
  function random(s,salt,round=index(s)){
    let x=(s.seed^Math.imul(1+round,0x85ebca6b)^salt)>>>0;
    return max=>{
      x=(x+0x6d2b79f5)>>>0;
      let z=x;z=Math.imul(z^(z>>>15),z|1);
      z^=z+Math.imul(z^(z>>>7),z|61);
      return Math.floor((((z^(z>>>14))>>>0)/4294967296)*max);
    };
  }
  function demand(s,n){
    if(n<2)return {item:n,to:n?'replay':'food'};
    // From the third order on, change the destination and mix of goods by season.
    // Forecast and fulfillment read the same schedule, even across eliminations.
    const pick=random(s,82741,0);
    let item=2,to=pick(2);
    for(let k=3;k<=n;k+=3){
      const first=(item+1+pick(2))%3,step=1+pick(2),start=pick(2),i=Math.min(n-k,2);
      item=(first+step*i)%3;to=(start+i)%2;
    }
    return {item,to:to?'replay':'food'};
  }
  function prices(s){
    if(!s.idx)return {rows:items.filter(g=>g.energy).map((g,k)=>({buy:g.base,left:g.limit-s.pack.bought[k]}))};
    const pick=random(s,17345),n=index(s),hot=demand(s,n);
    const rows=items.map((g,k)=>{
      const variable=g.base+pick(4)-1,buy=k===0?coconutPrice:variable;
      const bid=id=>g.base+(hot.item===k&&hot.to===id?6+pick(3):pick(7)-3);
      const food=bid('food'),replay=bid('replay');
      return {buy,food,replay,left:Math.max(0,(n>0&&hot.item===k?1:g.limit)-s.pack.bought[k])};
    });
    return {rows,hot,next:n<11?demand(s,n+1):null};
  }
  const destination=s=>demand(s,index(s)).to;
  // Re-evaluate every operation at its point of use. Arrival and menu previews
  // are free. Cash, capacity and the curfew are checked before mutation.
  function quote(s,site,action,k){
    const deny=why=>({ok:false,why});
    if(!canOpen(s))return deny('请先完成入营报到');
    if(!supplies(s))return deny('初舞台后开放');
    if(!available(s)&&!((action==='use'||action==='buy')&&int(k,0,items.length-1)&&items[k].energy))
      return deny('第 16 天开放');
    const p=s.pack,g=items[k],lot=p.lots[k];
    let id='',money=0,energy=0,profit=0;
    if(action==='use'){
      if(!int(k,0,items.length-1)||!g.energy)return deny('不能食用');
      if(!lot.length)return deny('背包里没有');
      if(g.daily&&p.ate)return deny('今天吃过了');
      energy=Math.min(g.energy,C.maxEnergy(s)-s.energy);
      if(energy<=0)return deny('体力已满');
      id=g.id;
    }else if(action==='buy'||action==='sell'){
      if(!int(k,0,items.length-1))return deny('没有这种补给');
      const r=prices(s).rows[k];id='trade';
      if(action==='buy'){
        if(site!=='water')return deny('去水摊进货');
        if(r.left<1)return deny('今天售完');
        if(count(s)>=capacity)return deny('背包已满');
        money=-r.buy;
      }else{
        if(site!=='food'&&site!=='replay')return deny('到收货点再卖');
        if(!lot.length)return deny('背包里没有');
        money=r[site];profit=money-lot[0];
      }
    }else if(action==='take'){
      if(site!=='water'||p.crate!==0)return deny('今天已接过');
      if(T.remaining(s)<T.durations.unload+10)return deny('来不及送了');
      return {ok:true,from:s.clock.minute,to:s.clock.minute,minutes:0,money,energy};
    }else if(action==='deliver'){
      if(site!==destination(s)||p.crate!==1)return deny('没有待交的货箱');
      id='unload';energy=-job.cost;money=job.pay;
    }else if(action==='deal'){
      if(!tableUnlocked(s)||site!=='replay')return deny('一公第二个训练日起到 603');
      if(p.hand)return deny('一天一局');
      id='table';money=-stake;
    }else return deny('暂时不能用');
    const q=T.quote(s,id);
    if(!q.fits)return deny('收工前来不及');
    if(s.money+money<0)return deny('还差 ¥'+(-money-s.money));
    if(s.energy+energy<0)return deny('还差 '+(-energy-s.energy)+' 体力');
    return {...q,ok:true,money,energy,profit};
  }
  function apply(s,site,action,k){
    const q=quote(s,site,action,k);
    if(!q.ok)return q;
    if(q.minutes&&!T.finish(s,q))return {ok:false,why:'时间变了'};
    const p=s.pack,g=items[k];
    s.money+=q.money;s.energy+=q.energy;
    if(s.energy>0)s.clock.strain=0;
    if(q.money)p.used=true;
    if(action==='use'){
      p.lots[k].shift();
      if(g.daily)p.ate=true;
      p.receipt=g.name+'　体力 +'+q.energy;
    }else if(action==='buy'){
      p.lots[k].push(-q.money);p.bought[k]++;
      p.receipt='买入'+g.name+'　−¥'+(-q.money);
    }else if(action==='sell'){
      p.lots[k].shift();p.margin+=q.profit;
      p.receipt=g.name+'到手 ¥'+q.money+'　'+(q.profit?'本件'+(q.profit>0?'赚':'亏')+' ¥'+Math.abs(q.profit):'平价卖出');
    }else if(action==='take'){
      p.crate=1;p.receipt='接到冰饮箱　今天送到'+sites[destination(s)];
    }else if(action==='deliver'){
      p.crate=2;p.wages+=job.pay;p.receipt='冰饮签收　工钱 +¥'+job.pay;
    }else if(action==='deal'){
      p.hand={hits:0,result:'open'};
      const v=table(s);
      if(v.youTotal===21||v.houseTotal===21)settle(s,v);
      else p.receipt='603 牌桌　已放入 ¥'+stake;
    }
    if(q.minutes)p.receipt+='　'+T.stamp(q.from)+' → '+T.stamp(q.to);
    return {...q,receipt:p.receipt};
  }
  function hasGift(s){
    return available(s)&&!s.today.gift&&!!s.pack?.lots[2].length;
  }
  function give(s,id,name){
    if(!hasGift(s)||!(s.bond[id]<5))return false;
    s.pack.lots[2].shift();s.bond[id]++;s.today.gift=1;
    s.pack.receipt='给'+name+'留了一盒护嗓糖　♥ +1';return true;
  }
  // Dorm twenty-one. A single deck, soft aces, dealer stands on 17, even payout.
  // Replay the same shuffle from the day and the number of hits after a reload.
  function total(cards){
    let n=0,hasAce=false;
    for(const id of cards){const rank=id%13+1;n+=Math.min(rank,10);if(rank===1)hasAce=true}
    return hasAce&&n<=11?n+10:n;
  }
  function table(s,stand=false){
    const h=s.pack.hand;if(!h)return null;
    const deck=Array.from({length:52},(_,i)=>i),pick=random(s,452059);
    for(let i=51;i>0;i--){const j=pick(i+1);[deck[j],deck[i]]=[deck[i],deck[j]]}
    const you=[deck[0],deck[2],...deck.slice(4,4+h.hits)],house=[deck[1],deck[3]];
    const youTotal=total(you);
    if((stand||h.result!=='open')&&youTotal<=21){
      let next=4+h.hits;
      while(total(house)<17)house.push(deck[next++]);
    }
    return {you,house,youTotal,houseTotal:total(house),result:h.result};
  }
  function settle(s,v){
    const p=s.pack;
    const a=v.youTotal,b=v.houseTotal;
    const delta=a>21?-stake:b>21||a>b?stake:a===b?0:-stake;
    p.hand.result=delta>0?'win':delta<0?'loss':'push';
    s.money+=stake+delta;p.cards+=delta;
    p.receipt=(p.hand.auto?'603 收工停牌　'+a+' 对 '+b+'　':'603 牌桌　')+(delta?(delta>0?'赢了 ¥':'输了 ¥')+stake:'平局，退还 ¥'+stake);
  }
  function play(s,site,action){
    if(!allowed(s)||site!=='replay'||s.pack?.hand?.result!=='open'||!['hit','stand'].includes(action))return false;
    if(action==='hit'){
      s.pack.hand.hits++;
      if(table(s).youTotal<21)return true;
    }
    settle(s,table(s,true));
    return true;
  }
  function wrap(s){
    const p=s.pack;if(!p)return;
    if(p.crate===1)p.crate=0;
    if(p.hand?.result==='open'){
      p.hand.auto=true;
      settle(s,table(s,true));
    }
  }
  return {items,sites,capacity,stake,dayFee,allowance,payday,pocket,coconutPrice,job,index,supplies,available,canOpen,allowed,prepare,prices,count,destination,quote,apply,hasGift,give,total,table,play,wrap,phoneAnswers,phoneReward,deposit};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampMarket;
