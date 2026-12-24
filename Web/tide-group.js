'use strict'
const Tide=parent.TideActive
document.documentElement.dataset.lead=Tide.who
Tide.valid=s=>{
 const counts=[101,61,35,22,11]
 const n=s.rounds.length
 if(n>4||s.league.next!==s.reports.length||s.rounds.some((r,i)=>r.cut!==counts[i+1]||r.total!==counts[i]))return false
 if(Object.values(s.league.people).filter(p=>p.active).length!==counts[n])return false
 if(s.phase==='field'&&s.unit.some(id=>!s.league.people[id]?.active))return false
 const a=Object.values(s.league.people)
 return a.length===101&&a.every(p=>Tide.byRole[p.id]?.id===p.memberId&&Tide.byRole[p.id].name===p.name&&Tide.byRole[p.id].no===p.no)&&new Set(a.map(p=>p.memberId)).size===101
}
Tide.portrait=id=>{
 const n=Tide.ordered.find(q=>q.id===id)?.number||0
 if(n===1||n===2||n===13)return 'assets/cast-sheet.png#face'+(n===13?0:n)
 if(n>2&&n<13){const j=n%2?n:n-1;return 'assets/portraits/g'+String(j).padStart(3,'0')+'_g'+String(j+1).padStart(3,'0')+'.png#pair'+(n-j)}
 return 'assets/tide.svg'
}
Tide.images=[]

// The programme scores the contestant's own take. Stage partners in a group
// recording do not add teammate bonuses or consume the season's RNG.
Tide.formation=(s,group)=>{
 const active=Object.values(s.league.people).filter(p=>p.active)
 const solo=['lin',...s.unit.filter(k=>k!=='lin'&&s.league.people[k]?.active)]
 if(!group||!['plan','show','aired'].includes(s.phase))return solo
 if(s.idx===4&&active.length===22){
   const side=s.league.people.lin.rank%2
   return active.filter(p=>p.rank%2===side).sort((a,b)=>a.rank-b.rank).map(p=>p.id)
 }
 if(s.theme?.active){
   const mates=active.filter(p=>p.id!=='lin').sort((a,b)=>(s.bond[b.id]||0)-(s.bond[a.id]||0)||b.votes-a.votes||+a.no-+b.no)
   return ['lin',...mates.slice(0,4).map(p=>p.id)]
 }
 return solo
}

// The boarding pass, dorm conversation and first broadcast share a keepsake.
// A late start (skip or legacy save) may have no postcard recipient.
Tide.origin={
 player:{
  home:'渡口照相馆',item:'渡口合照',unit:'张',voice:'陈师傅',
  history:'在舟山渡口拍证件照。小客人一哭，我就在相机后面唱歌。',
  wish:'想寄一张自己唱歌的照片回去，摆在那张合照旁边。',
  scenes:[
    ['舟山','渡口照相馆','小姑娘攥着妈妈的手，怎么也不肯坐上高凳。','你躲在镜头后唱起渡口的小白船。','“姐姐，你再唱一遍，我再拍一张。”'],
    ['打烊后','倒计时十秒','离店前拍大合照。你按了自拍，跑去给师傅翻衣领。','咔嚓。照片最右边，只来得及留下一截袖子。','“先别扔，等我回来，拿一张好的换。”'],
    ['一周后','试唱回放','试唱录了十七遍。你挑了张笑得最整齐的给师傅看。','他指着旁边那张连后槽牙都露出来的。','“就这张。隔着相纸，我都听得出你唱到哪儿了。”']
  ],
  line:'我想把跑进镜头的那十秒，也唱完。',
  note:'那截袖子还在。边上给你腾了一格。',night:'你看最右边。瞧见那一小截白袖子了吗？那就是我。',
  echo:'来，枕头往边上推一推。这儿站得下两个人。明天咱俩挤一张。',
  received:'小汐，你的舞台照我摆进橱窗了，正挨着那截袖子。今天有个小姑娘来拍照，指着你说，姐姐唱的那首歌，我也会。',
  together:'我在照片背面画了两截袖子。下次自拍我按快门，你先站好。十秒够我跑回来了。'
 },
 g001:{
  home:'泉州小剧场',item:'旧点歌牌',unit:'块',voice:'调音师阿荣',
  history:'在泉州的小剧场打了三年鼓。主唱失声的一个月，我把话筒挪到了鼓架旁。',
  wish:'下次有人点歌，希望点歌牌上写的是唐小满。',
  scenes:[
    ['泉州','小剧场后排','第三年打鼓，你已经能从客人落座的脚步声猜出她要点哪首。','今晚主唱说不出话。开场前，话筒递到了你手里。','“别搬鼓，我坐这儿唱就行。”'],
    ['一个月后','最后一晚代班','主唱回来，你把话筒还给她。收工时，一块点歌牌卡在鼓架里。','正面是空的。背面有一行字，墨水蹭到了手上。','“想再听鼓手唱。”'],
    ['昨晚','排练室','你把鼓凳搬到台口，试着空手唱了一首。','手一直在找鼓槌。唱到最后一句，你朝台下伸出了手。','“下回再来点歌，写唐小满就行。”']
  ],
  line:'我叫唐小满。今晚，想请鼓手替我数拍子。',
  note:'麦架没收。等你回来，放在台口。',night:'牌子上写的是鼓手。你说，她要是知道我叫什么，还会来听吗？',
  echo:'笔借我一下。唐、小、满。写这面了。我是第一个点你歌的人。',
  received:'小满，你的舞台照刚挂上，台下就递来张点歌单。上头写着“唐小满，随便哪首”。这回我可没替你报名字。',
  together:'照片背面那只小鼓是我画的。凭这张票，能坐唐小满专场的第一排吗？我还想给那位点歌的客人留个座。'
 },
 g002:{
  home:'大连舞团',item:'七色走位图',unit:'张',voice:'领舞陶姐',
  history:'跟舞团跑了两轮巡演。谁缺席我就顶谁，七个人的走位，全画在鞋底。',
  wish:'这次想自己决定，第一步从哪儿起。',
  scenes:[
    ['大连','巡演后台','红箭头往左，黄箭头退两步。鞋底七种颜色，记着七个人的位置。','开演前十分钟，舞监探头进来。','“今天全员到齐。许今，歇一场吧。”'],
    ['散场后','空舞台','最后一辆道具车开走了。你拿起扫帚，把七条胶带一条条揭掉。','台口留了一道白印。你站上去，没动。','“要是没人缺席，我从哪儿上场？”'],
    ['凌晨','寄出的试镜带','你把手机搁在第一排。从观众席起步，翻过扶手，跳到台上。','最后八拍跑出了画面。你决定就寄这一条。','“走位图麻烦空一行，我自己画。”']
  ],
  line:'我是许今。今天的第一步，从观众席开始。',
  note:'你那把椅子还在。第一排，靠过道。',night:'我把每个人的路线都画下来了。白的这块呢？这块才轮到我。',
  echo:'从这儿，一直走到正中间？这条路好长。前半截我陪你走。',
  received:'许今，你的舞台照贴在排练室门口了。你再看走位表，第一排通到台口那条白线，我把你的名字写上了。',
  together:'我照着你的脚步，在照片上画了两行脚印。边上那一串小小的虚线是我。你跳到台口，我在台下也跳完了。'
 }
}[Tide.who]
Tide.mailTo=s=>s.postcard==='friend'?Tide.byRole.zhou.name:Tide.origin.home
Tide.mailText=s=>s.postcard==='friend'?Tide.origin.together:Tide.origin.received

;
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

;
/* 人物档案。名单顺序决定入营号码。固定演员的数值依次为
   标识、年龄、专长、声乐、舞蹈、镜头、初始观众基础。 */
'use strict';
const CampProfiles=(()=>{
  const names=Tide.ordered.map(p=>p.name);
  const entrants=Object.fromEntries(['p001','p090'].map(k=>[k,{age:Tide.byRole[k].age,job:Tide.byRole[k].title}]))
  function identity(p){
    if(!p||!Object.hasOwn(entrants,p.id))return;
    Object.assign(p,entrants[p.id],{name:names[Number(p.id.slice(1))-1]});
  }
  const cast={
    '顾瑛':['xu',22,'声乐',46,29,23,8],
    [names[21]]:['zhou',Tide.byRole.zhou.age,'节奏',35,37,24,9],
    '林乃文':['chen',21,'人气',29,28,44,19],
    [names[46]]:['lin',Tide.byRole.lin.age,'主唱',36,24,18,1],
    [names[68]]:['tang',Tide.byRole.tang.age,'主舞',25,48,23,6]
  };
  const friends=['xu','zhou','tang','chen','p090','p001'];
  const guest={
    xu:{at:'vocal',skill:'vocal',second:'camera',title:'一起和声',type:'声乐'},
    zhou:{at:'dorm',skill:'vocal',second:'dance',title:'一起看回放',type:'唱跳'},
    tang:{at:'dance',skill:'dance',second:'vocal',title:'一起练齐舞',type:'舞蹈'},
    chen:{at:'camera',skill:'camera',second:'dance',title:'帮你拍直拍',type:'镜头'},
    p090:{at:'dance',skill:'dance',second:'vocal',title:'换位接唱',type:'换位接唱'},
    p001:{at:'vocal',skill:'vocal',second:'camera',title:'对唱第一句',type:'分句对唱'}
  };
  const profiles={
    p001:{no:'001',name:names[0],height:1.03,width:.997,jaw:1.09,eye:.974,chin:1.09,hair:[4.16,3.91,4.11],skin:[1.034,.988,.978],band:0x35466e,cover:'plain'},
    p090:{no:'090',name:names[89],height:1.009,width:.985,jaw:.962,eye:1.046,chin:.946,hair:[.57,.61,.67],skin:[1.01,.93,.9],band:0x147565,cover:'round'},
    tang:{no:'069',name:names[68],height:1.022,width:1.083,jaw:1.19,eye:1.09,chin:.984,hair:[1.54,1.19,.93],skin:[.945,.792,.724],band:0xd14728,cover:'cap'},
    zhou:{no:'022',name:names[21],height:.973,width:.972,jaw:1.086,eye:.922,chin:1.161,hair:[1.52,1.09,.77],skin:[1.012,.941,.85],band:0x35827c,cover:'wool'},
    xu:{no:'008',name:'顾瑛',height:1.012,width:.924,jaw:.96,eye:.965,chin:.97,hair:[4.15,1.87,.97],skin:[1.05,1.008,.939],band:0x265294,cover:'rim'},
    chen:{no:'032',name:'林乃文',height:.986,width:1.01,jaw:1.121,eye:1.076,chin:1.12,hair:[4.12,3.025,2.52],skin:[.981,.894,.863],band:0x735b99,cover:'shades'}
  };
  // 同一人从宿舍走到琴房或餐桌时，沿用同一套造型，跟入场顺序无关。
  function look(n,base,band,cover,hair,height,width){
    const no=String(n).padStart(3,'0');
    profiles['p'+no]={...profiles[base],no,name:names[n-1],band,cover,hair,height,width};
  }
  look(2,'zhou',0x994037,'plain',[1.27,1.05,.92],.989,1.026);
  look(4,'xu',0x57607d,'rim',[.83,.72,.78],1.03,1.018);
  look(12,'tang',0x286278,'rim',[1.63,1.35,1.1],1.019,1.045);
  look(14,'xu',0x20778f,'bucket',[2.9,2.38,1.65],.986,1.032);
  look(19,'chen',0x315572,'rim',[1.35,.92,.87],1.009,.958);
  look(20,'zhou',0xc47b31,'cap',[1.4,1.39,1.19],1.025,1.01);
  look(36,'tang',0x684682,'sport',[2.24,1.77,1.38],1.043,1.048);
  look(38,'chen',0x87344e,'plain',[1.62,1.26,1.21],1.041,1.095);
  look(50,'tang',0x345836,'plain',[.82,.78,.72],1.054,1.119);
  look(52,'xu',0xaf5c37,'wool',[2.16,1.38,.88],.965,.956);
  look(58,'zhou',0x603041,'rim',[2.6,1.81,1.42],1.01,1.031);
  look(63,'chen',0x207476,'sport',[1.1,.85,.78],.993,1.064);
  look(70,'xu',0x49597a,'plain',[3.31,2.52,1.85],1.025,.98);
  look(74,'zhou',0x60517a,'cap',[1.63,1.66,1.79],.99,.948);
  look(89,'chen',0x344d5c,'plain',[1.17,.97,.89],1.028,1.068);
  const bio={
    lin:{no:'047',name:names[46],age:cast[names[46]][1],occupation:Tide.byRole.lin.title,room:'603',image:Tide.portrait(Tide.who),
      history:Tide.origin.history,wish:Tide.origin.wish},
    xu:{name:'顾瑛',habit:'唱前先按一个琴键',want:'找一个能把和声接住的人'},
    zhou:{name:names[21],history:'在小剧场认识的朋友，习惯用四拍把大家的呼吸凑齐。',habit:'敲着膝盖数拍子',want:'在转身前找到换气的空当'},
    tang:{name:names[68],habit:'用鞋尖点镜子里的地标',want:'想找个能跟上最后两拍的搭档'},
    chen:{name:'林乃文',history:'家里经营连锁酒店，出门有人接送。喜欢拍直拍，舍得花钱买镜头。',habit:'盯着回放找眼神',want:'想拍一条能让人记住名字的直拍'}
  };
  // 试穿不入账。启程时各计一件，节目分班后班服配色优先。
  const clothes={
    shirt:{title:'海风水手服',boost:{vocal:3},band:0x115262},
    flare:{title:'樱桃棒球衫',boost:{dance:3},band:0xf45268},
    leather:{title:'星夜礼裙',boost:{camera:3},band:0x192b57}
  };
  const hasLook=id=>typeof id==='string'&&Object.hasOwn(clothes,id);
  const luggage={
    thermos:{title:'保温杯',boost:{maxEnergy:5},coach:'xu',room:'声乐室',entry:'vocal'},
    shoes:{title:'旧舞鞋',boost:{dance:6},coach:'tang',room:'练习室',entry:'dance'},
    keys:{title:'小键盘',boost:{vocal:3,dance:3},coach:'zhou',room:'603 寝室',entry:'dorm'},
    book:{title:'练习本',boost:{camera:6},coach:'chen',room:'练习室',entry:'dance'}
  };
  const base={vocal:cast[names[46]][3],dance:cast[names[46]][4],camera:cast[names[46]][5]};
  // Old seasons keep their original stats and practice partner. This item is not offered again.
  const former={...luggage.thermos,title:'录音设备',boost:{vocal:6}};
  const hasBag=id=>typeof id==='string'&&(id==='mic'||Object.hasOwn(luggage,id));
  const first=id=>id==='mic'?former:hasBag(id)?luggage[id]:luggage.thermos;
  const maxEnergy=s=>100+(luggage[s.bag]?.boost?.maxEnergy||0);
  const skills={vocal:'声乐',dance:'舞蹈',camera:'镜头感',energy:'体力',maxEnergy:'体力上限'};
  const bonus=kit=>Object.entries(kit.boost).map(([k,n])=>skills[k]+' +'+n).join('　');
  return {names,cast,friends,guest,profiles,bio,entrants,identity,clothes,hasLook,luggage,base,hasBag,first,maxEnergy,skills,bonus};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampProfiles;

;
'use strict';
const LinLines=(()=>{
  // 入营与首练。只在第一次见面时播出。返回、试唱或合练都由玩家选择。
  const self=Tide.byRole.lin.name,friend=Tide.byRole.zhou.name,origin=Tide.origin;
  const arrival={
    formTitle:'入营报到单',planTitle:'你的安排',series:'海盐505',file:'S505 / 047',
    // 序章只交代来路。报名、行李、试排邀约都由原来的入口处理。
    prologue:[
      ...origin.scenes.map(([when,where,a,b,quote])=>({when,where,lines:[a,b],quote})),
      {when:'23:47',where:'海盐505  ·  候补来电',
       lines:['“'+self+'吗？有一张明早的船票空出来了。”','你把那'+origin.unit+origin.item+'塞进登岛证。'],
       quote:'“潮汐岛，第一班船。你来吗？”',reply:'来。把票留给我。'},
      {when:'23:48',where:friend+'赞了你的朋友圈',
       lines:['明早上岛。欠你们一张舞台照。','和'+friend+'上回同台，还是在海边的小剧场。'],
       relation:'小剧场搭档',agency:'潮声剧场',
       likes:['妈妈','晓蓓','阿哲',origin.voice,'夏姐','木木','老高','七喜','陈老师'],
       comments:[[origin.voice,origin.note],['晓蓓','你终于等到那张票了！'],['夏姐','行李呢？我看箱子怎么还是空的？'],['妈妈','码头风大，带件外套。']],
       quote:'我也上岛！船上给你留靠窗那座？',reply:'好，咱俩挨着坐。',rival:'先约个舞？今晚分胜负。',
       seatHint:friend+'好感 +1',rivalHint:'首晚一起加练　舞蹈 +2'}
    ],
    packing:{
      basics:'毛巾，洗漱包……差点忘了登岛证。',
      clothes:'再带套衣服吧。上岛第一天穿哪身？',
      gesture:'点照片选，或直接拖进箱子',
      left:'还剩一格，塞点什么进去？',
      shirt:'海风一吹，领结就跑到肩上去了。',
      flare:'甩袖转身，胸口的两颗樱桃也跟着跳。',
      leather:'灯一亮，裙摆就像一小片夜海。'
    },
    instructions:'带好登岛证。上岛后，跟约好的人碰个面。',
    statement:[origin.history,origin.wish],
    signLabel:'签名报到',signed:(''+Tide.byRole.lin.name+''),
    phones:{
      ask:'047，手机关机，放托盘里。备用机也一起交啊。',
      aside:'右边口袋里是我拿来开播的手机。左边还有一部，专门用来看弹幕。',
      both:{label:'交两个手机',line:'两部都交啦？来，二十块诚实奖。<br>拿好，买杯椰子水还能剩五块。',
        action:'签到员把一张二十块夹在寄存单里，递给了我。',
        borrow:'047，手机拿好。那二十块，买椰水了没？'},
      one:{label:'交一个手机',line:'哎，047，先别走。<br>你左边口袋里那位，也来报到啦？',
        action:'滴、滴！才迈出半步，旁边的探测仪就响了。我只好交出备用机。',
        borrow:'047，你的手机。喏，左口袋那位也来了。'},
      none:{label:'我没有手机',line:'噗……047，换个借口吧。<br>刚才谁问我，这儿能不能同时充两部手机？',
        action:'签到员笑着把托盘往我面前推了推。我把两部都放了上去。',
        borrow:'咦，047？你那天不是说，没带手机吗？'}
    },
    event:4,home:'101 名学员，11 个出道位。报到起练三天，第 4 天录初舞台。',
    days:['报到选曲','分段排练','最后彩排','初舞台录制'],
    more:{xu:'找顾瑛试和声',tang:('找'+Tide.byRole.tang.name+'练换位')},
    lens:'找林乃文试一次直拍',
    thermos:{plan:'练完喝口热水',keepsake:'杯盖拧紧了。明早灌满热水再走。',call:'初舞台试排群  ·  008 号',message:'我叫顾瑛。明早我去声乐室弹琴，有人来接副歌吗？',target:'去声乐室找顾瑛'},
    shoes:{plan:'练急停转身',keepsake:'鞋底都磨平了，转圈倒是刚好。',call:'初舞台试排群  ·  069 号',message:('我是'+Tide.byRole.tang.name+'。明早我在练习室磨那个急停。有人帮我看一眼吗？'),target:('去练习室找'+Tide.byRole.tang.name+'')},
    keys:{plan:'试弹前奏',keepsake:'第一条翻唱的前奏，就是拿它弹的。',call:('小剧场搭档  ·  '+Tide.byRole.zhou.name+''),message:'我睡你上铺！明早带上你那把小琴，咱俩在寝室改改前奏？',target:('去 603 寝室找'+Tide.byRole.zhou.name+'改前奏')},
    book:{plan:'画机位',keepsake:'第一页就写了句「抬头，看镜头」。',call:'初舞台试排群  ·  032 号',message:'我叫林乃文。明早谁来练习室？我连家里那套灯都带来了，给你们拍直拍。',target:'去练习室找林乃文试直拍'}
  };
  const firstMeet={
    xu:{ask:'我听过你的试唱。渡船靠岸，广播把后半首盖过去了。一起唱完？',
      together:'你起调，我接副歌',alone:'让我先清唱一遍',solo:'vocal',
      shared:'顾瑛松开琴键，你们俩的尾音还留在一起。',personal:'顾瑛把琴盖合上了。你第一次没问「听得见吗」。',
      echo:'顾瑛在台下跟着唱了你的下半句。'},
    tang:{ask:'看镜子里的蓝十字。第四拍我往左让，你是跟我换位，还是先跳一遍给我看？',
      together:'跟她练双人换位',alone:'先把我的八拍跳稳',solo:'dance',
      shared:('这回没撞肩。'+Tide.byRole.tang.name+'往蓝十字旁边又贴了一条胶带。'),personal:(''+Tide.byRole.tang.name+'用鞋尖点了点地板。最后一下，正好踩在线上。'),
      invite:'嘿，谁都没踩线。要不要一起把这段跳给她们看？',
      echo:('镜头一转，'+Tide.byRole.tang.name+'在台下给你数着拍子。')},
    zhou:{ask:'我听了你发的前奏。第四拍把琴停掉，咱俩一起转身。你觉得呢？',
      together:('跟'+Tide.byRole.zhou.name+'试一次停拍'),alone:'让我先听一遍回放',solo:'replay',
      shared:'琴声一停，你俩同时回头。上铺有人探出脑袋：“再来一遍！”',personal:'你把回放拖回开头，给第四拍画了个圈。',
      echo:('台下的'+Tide.byRole.zhou.name+'跟你一起，在第四拍转了身。')},
    chen:{ask:(''+Tide.byRole.lin.name+'，你老盯着屏幕看自己干吗？够帅了。来，看我这儿，我给你拍一条？'),
      together:'请她拍，试着直视镜头',alone:'对着支架自己练',solo:'camera',
      shared:'林乃文把相机递给你。“看看，我说什么来着？这张够当头像了吧。”',personal:'你把小屏幕扣上，这回终于没盯着自己的脸看。',
      echo:'林乃文在台下指了指眼睛。你抬起头，刚好赶上那个近景。'}
  };
  const errand={
    tag:'家里经营连锁酒店的摄影爱好者',
    ask:'我家司机把镜头包寄存在报到处了。我赶着试灯，没空排队。帮我取了送到练习室，两百够吗？',
    cash:'两百？行，取件码给我。',trade:'钱就算了，帮我拍条直拍',no:'我也赶着排练，找别人吧',
    cashReply:'谢了！报到处左边，取件码 032。黑包黄扣，练习室见。',
    tradeReply:'行啊！取件码 032。包送到练习室，头一个拍你。',
    declined:'行，你先忙。哎，麻烦问一下，队尾在哪儿啊？',
    pickup:'寄存处摆着一只黑色相机包，搭扣上贴着 032。前面还有两组人等着领行李。',
    paid:'给，两百，辛苦了。平时我一下车就有人把包递过来，真不知道得排这么久。',
    cues:['来，窗边这儿。',(''+Tide.byRole.lin.name+'，看我！'),'哎，笑了！'],
    shot:'这条我给你存着。你笑起来还挺上镜的嘛。',
    miss:'镜头包还没交到林乃文手里。现在收工，这趟就白跑了。',
    later:'包我拿回来了，没事儿。哎，刚才你回头那一下挺帅的，再来一遍？我给你拍。'
  };
  const retake={ask:'上回那条我看了好几遍，拍远了。今天我站近点儿。你唱到最后一句再看我，试试？',
    together:'让林乃文再拍一条',alone:'我架好相机自己练',solo:'camera',
    shared:'林乃文把两条视频摆在一起。“这回连你偷笑都看得见。”',personal:'这回你记得看镜头，没再去找屏幕上的自己。'};
  const homecoming={
    help:(''+Tide.byRole.lin.name+'！我扶你回去。'),
    collapse:'你刚才腿一软，吓死我了。今天别练了。',
    mic:'还在哼副歌？小点声，上铺刚睡着。',
    thermos:'你那杯水还烫呢，我给你搁床头了。',
    shoes:'腿还在打拍子？床架都跟着你响。',
    seat:'车上坐同桌，寝室睡上下铺。又得看你三个月了。',
    rival:'不是要比吗？来，熄灯前再练一遍。我跳，你跟。',
    keys:'琴借我搁一晚？明早我再试试那个空拍。',
    book:'本子在枕头边。林乃文给你画了个机位，在最后一页。',
    quiet:'床给你铺好了。闹钟我来定。'
  };
  // 603 的第一晚。回忆与今天选的歌相连，没选歌也能入睡。
  function firstNight(s){
    const opening=s.night==='collapse'?'刚才腿都软了，还睡不着啊？':
      s.reply==='rival'?'陪我练了这么久，还不困？想什么呢？':
      s.reply==='seat'?'咱俩睡上下铺，你一翻身我就知道。想什么呢？':(''+Tide.byRole.lin.name+'，还没睡啊？想什么呢？');
    const song={
      window:['《借我一晚》最后那句，能不能留给台下唱？','你要是怕没人接，就看我。我坐第一排。'],
      tide:['《反向开场》第一步，我想背对镜头。','好啊，等你转过来，我刚好能看见你的脸。'],
      lamp:['《等潮水写完》唱到最后，我想把灯关掉。','留一盏给我吧。我举着，你就知道我坐在哪儿了。']
    }[s.song?.id];
    const memory=[
      ...(song?[[self,song[0]],[friend,song[1]]]:[]),
      [self,(song?'还有件事。':'睡不着。')+'你看，我把那'+origin.unit+origin.item+'也带来了。'],
      [self,origin.night,'sing'],
      [friend,origin.echo]
    ];
    const address=s.postcard==='friend'?'你那张舞台照，我要贴在上铺。一睁眼就看得见。':
      '明早陪你去邮亭，看看寄到'+origin.home+'要几天。';
    return [[friend,opening],...memory,...(s.postcard?[[friend,address]]:[])];
  }
  const cues={
    zhou:['一、二、三、四。','五、六、七、八！','听我数，第四拍再转。'],
    tang:['你踩左边，我踩右边，转！','跟着鼓点，再来一次。','抬头，看镜子。'],
    p090:'第四拍换我，你接下一句！',p001:'我先收声，你把这句接住。',
    xu:'这一次，听着彼此的声音。',chen:'三、二、一。看镜头！',
    food:'今天的番茄炒蛋，拌饭刚好。',chicken:'卤蛋留到最后一口。',beef:'牛肉底下还压着半颗卤蛋。',
    bed:'窗帘缝里的光挪了半寸。',breather:'弯下腰，慢慢把气喘匀。',bench:'坐下来松一松鞋带。',water:'冰凉的椰子水，一口气喝掉了半杯。'
  };
  // 在窗口、端着餐盘时各说一句。对白只回应当局经历，不替玩家做决定。
  function dining(s,day,late=false){
    if(s.today.food)return '“你这张卡今天刷过啦。筷子没拿？在你左手边。”';
    if(late)return '“这边收档了。明天别练到这么晚，早点来啊。”';
    if(s.clock.minute>=1200)return '“总算来啦，给你留了一份。汤还热着，自己盛。”';
    if(day===1)return '“新来的吧？刷一下饭卡，盒饭免费。鸡饭和双拼要加钱。”';
    if(s.lastMeal?.ate===false)return '“上回给你留的饭都凉了。今天在这儿吃完再走啊。”';
    if(s.theme?.active&&day===13)return '“明天都要上镜了吧？鸡饭给你少浇点汁？”';
    if(s.theme?.active&&day%2)return '“你们今天唱的那首歌，我在这儿都学会了。”';
    if(s.clock.minute<660)return '“来得早啊，第一锅刚出。要卤蛋就拿鸡饭。”';
    if(s.clock.minute>=1080)return '“练完了？饭刚蒸好，锅底那点锅巴要不要？”';
    return '“盒饭刷卡就行。鸡饭里有颗卤蛋，牛肉双拼还剩两份。要哪个？”';
  }
  function table(s,day,dish){
    if(day===1&&s.reply==='seat')return (''+Tide.byRole.zhou.name+'把包挪开。窗边还留着一个位子。');
    if(day===1&&s.reply==='rival')return (''+Tide.byRole.zhou.name+'隔着两排桌子比了个八。晚上还得练。');
    if(s.theme?.active&&day===13)return '你用筷子在桌边敲了一遍明天的起拍。';
    if(s.theme?.active&&day%2===0)return '隔壁桌有人哼起副歌，又有人接上了下一句。';
    if(s.unit?.length&&day%2){
      const mate=s.league.people[s.unit[0]]?.name;
      if(mate)return mate+'抬手招呼你。“坐这儿，等会儿一起走。”';
    }
    return cues[dish];
  }
  function rehearsal(id,n,idx){
    if(id==='zhou')return cues.zhou[Math.min(2,n>>2)];
    if(id==='tang')return idx<=1?(n<6?cues.tang[0]:n>10?'':cues.tang[1]):cues.tang[2];
    return cues[id]||'';
  }
  // 每行是一场排练。前三句随熟悉程度变化，后两句是练完时的小动作。
  const sessions={
    p090:[
      ['你站我后面好吗？我想试一次自己领拍。','四拍以后，你从我左边接进来。',(''+Tide.byRole.lin.name+'，这遍换你跟着我。'),'罗沫转身唱了第一句。这一次，她没有往后退。','你们擦肩换位，她朝镜子里的你眨了下眼。'],
      ['我总怕挡住前面的人。试一次并排走？','咱俩擦肩那一下，你接着唱。','我把后背交给你了，数到四就换。','罗沫往旁边让了半步，又踩回了胶带正中。','两个人换过一次位置，歌声没断。'],
      ['这一小段，你愿意跟我互换吗？','你领前四拍，我来接后四拍。','这遍别回头，我能跟上。','罗沫第一次主动往前走了一步。','你们脚跟碰了一下，笑着接上了下一句。'],
      ['这段留个空拍，听听脚底下的声音？','我想把鞋底那一声当作起拍。','你听，我这步像不像敲门？','罗沫把那声脚响记进了伴奏。','她拿脚尖敲了三下，你把最后一下补齐。'],
      ['最后一遍彩排，你来当我的镜子吧。','你往前走，我也往前走。','最后这一步，谁也不许让。','镜子里，罗沫和你站在同一条线上。','你们走到最前面，一起向空座位鞠了个躬。']
    ],
    p001:[
      ['我叫周岚。第一句你想怎么分？','这一句你先挑，我听你的。','你一起调，我就知道该在哪儿接。','周岚把谱子转了半圈，笔也一起推给你。','你刚收声，她接上最后一个字，轻得像回音。'],
      ['我试试只唱后半句，你肯把前半句接过去吗？','你唱到这里，我再把麦举起来。','这遍你给我一个眼神就够了。','周岚把麦放下，认真听你从头唱到尾。','你只抬了一下眉毛，她已经接上了。'],
      ['能不能替我看一眼，我唱歌时手放哪儿了？','我一紧张就想给人打拍子。','你看，我今天两只手都空出来了。','周岚的手悬在半空，又轻轻落回膝盖。','她松开一直攥着的左手，尾音也松了。'],
      ['我想试一句没有伴奏的。你听听。','给我留一口气，再接上来。','这段听得见换气声，我舍不得剪。','录音里先传来吸气声，然后才是两个人的歌声。','她把开头的呼吸声也留在了小样里。'],
      ['谢幕前那一句，你想唱给谁？','咱俩换一换，今天你坐台下。',(''+Tide.byRole.lin.name+'，最后一句还给你。'),'周岚往台下看，唱完才问你听清了没有。','她把话筒递过来，自己在台下陪你唱完。']
    ],
    xu:[
      ['047，你平时开播怎么试麦？',(''+Tide.byRole.lin.name+'，你试麦那个「喂」唱出来试试。'),'来，借你开播那声「喂」给我起个调。','顾瑛在琴上按了一下，正好是你那声「喂」。','琴一响，你俩同时拖长了那声「喂」。'],
      ['能帮我听听，这句在哪儿喘气？','借支笔，咱俩把换气的地方圈出来。','你那口气借我一半，副歌就够了。','你俩在谱上各画了一道杠，差了一个字。','你先换气，她把那个字多唱了半拍。'],
      ['耳机分你一边，帮我听听和声？','你唱高的，我戴半边耳机听你。','右边归你，今天咱俩换个声部玩。','你俩一人戴一边，脑袋越凑越近。','两个尾音合到一块儿，顾瑛忘了按暂停。'],
      ['关掉伴奏，能陪我唱一遍吗？','先别放音乐，我想听清你那个尾音。','咱俩清唱一遍，看谁先跑。','唱完再按琴键，你们只差了半个音。','最后一个音停了，门外有人轻轻接了一句。'],
      ['最后一句，你想拖多长？','你把最后一句唱完，我替你看秒表。','咱俩比一回，最后一口气谁先笑？','顾瑛的秒表还在走，你俩已经笑岔了气。','唱完，她把秒表翻过来。刚好八秒。']
    ],
    zhou:[
      ['搭档，还记得咱俩在后台敲桌子那八拍吗？','回寝室前，陪我数完这八拍。','我数到四你接，上铺敲床板都没咱俩齐。','你在膝盖上敲四下，她接了后四下。','你们停下手，嘴里还在同时数着八。'],
      ['转身还得开口，这两拍怎么分？','你唱，我数，看咱们在哪拍转身。','再转一遍，这次我跟你的气口走。',(''+Tide.byRole.zhou.name+'把转身的箭头挪到换气那一格。'),('你唱到第二个字，'+Tide.byRole.zhou.name+'正好转过来。')],
      ['借两个瓶盖，我想试个换位。','蓝盖当你，红盖当我，走一遍？','给你挑了个新瓶盖，正好是你衣服的颜色。','两个瓶盖在桌边撞了一下。你们各退半步再走。','瓶盖换了个位置，刚才打结的脚步也顺了。'],
      ['这段空了两拍，你靠什么进？','这两拍我敲手腕，你接下一句。','别看我嘴，听我敲两下就进。',(''+Tide.byRole.zhou.name+'用指尖敲了两下，你们同时开口。'),'第二遍她只动了动手指，你就接上了。'],
      ['台阶有点窄，一起量量步子？','上台阶那四拍，步子收小一点。','数了这么久，最后四拍你带我走。','走到最后一级，你俩的鞋尖刚好平齐。',('下楼时'+Tide.byRole.zhou.name+'还在数，你跟着把楼层数错了。')]
    ],
    chen:[
      ['你老往下瞄，是不是等人给你刷弹幕呢？','你直播时怎么跟人打招呼的？冲我来一遍。','欢迎陈老板进直播间。哎，这句你得对着我说啊！','林乃文拿纸画了个 1，贴在镜头旁边。','林乃文把相机转过来。屏幕里的你正笑得直不起腰。'],
      ['你刚才那个转身挺帅，再转一回？我没来得及拍。','这回转慢点，我想把你回头那一下也拍进去。','你尽管转。真撞墙了我就把那段剪了，够意思吧？','林乃文把两次转身接起来，你在屏幕里转了整整一圈。','林乃文截了张你回头的照片。“封面有了。”'],
      ['给你五秒，跟大家打个招呼。我帮你录。','开头那串客套话省了吧。来，就五秒，随便说。','上回你说了五秒「大家好」。这回好歹报个名吧，大主播？',('林乃文掐着表。你刚说完“我是'+Tide.byRole.lin.name+'”，正好五秒。'),'五秒还剩一秒，你朝镜头眨了下眼。'],
      ['你往我这边站站。背后那扇窗比你亮多了。','别动啊，我找张白纸给你补点光。','我带了两箱灯，结果这儿没插座。还得靠这张白纸。','林乃文举起白纸，屏幕里你的眼睛亮了一点。','拍完才发现，林乃文拿来反光的那张纸，背面抄满了歌词。'],
      ['唱完别急着走啊。多站两秒，我想拍个结尾。','你每回唱完都松口气。我想把那两秒也拍下来。','唱完冲我挥个手呗。拍你这么久，给我留个纪念。','镜头又多录了两秒，刚好录到你松一口气。','回放最后两秒，你朝画面外的林乃文挥了挥手。']
    ],
    tang:[
      ['你跳舞盯脚尖啊？抬头，跟着我踩。','我喊一声哒，你就踩一下。','闭眼，踩错了我再喊，信不信我？',(''+Tide.byRole.tang.name+'把鼓点念成几声「哒」，你一脚踩准了。'),'你抬起头，镜子里两双鞋同时落地。'],
      ['地上有条胶带，咱俩试着换边？','你踩左边，我踩右边，转！','来赌一瓶水，谁先踩到胶带？','你俩擦肩过去，地上那条胶带一点也没翘。','胶带上多了半个鞋印。你们蹲下来比鞋底。'],
      ['转两圈会晕吗？先找个地方盯住。','盯住我这根手指，再转一次。','瞄准我鼻尖，转完还得对着我。',('你转回来，'+Tide.byRole.tang.name+'伸手在旁边护着，等你站稳。'),('最后一圈停稳了，'+Tide.byRole.tang.name+'在你眼前比了个耶。')],
      ['我落地有点重，你帮我听一下？','来，咱俩比谁落地更轻。','谁落地响谁去关音箱，来不来？','你们踮脚试了三回，终于只听见一声轻响。','第三遍落地，屋里只剩音箱的电流声。'],
      ['最后那个定格，要不要再撑两拍？','最后两拍看我肩膀，别急着松。','陪我定住两拍，谢幕咱俩再喘。',('音乐停了，'+Tide.byRole.tang.name+'的肩膀和你的一起落下来。'),'两个人多撑了两拍，一松劲就坐到了地上。']
    ]
  };
  function practice(id,level,idx){
    const row=sessions[id][idx],n=Math.max(0,Math.min(5,Math.trunc(level)));
    return {say:row[Math.floor(n/2)],answer:row[3+n%2]};
  }
  const talk={
    p090:{
      invite:'你领第一拍，我接第一句，咱俩试一组？',yes:'好。我去把咱俩的名字写在同一行。',
      no:'咱俩换位时都在往后让。再对一遍脚步吧。',center:'我以前站最后一排。这次我想试试站中间。',
      out:'这回我先下台了。那句开头，我唱给你听过了。',part:'好，第一句归我。别给我数拍，我自己来。'
    },
    p001:{
      invite:'我留了半张空白的词页。想请你一起写。',yes:'好，先说说你想唱哪句，别让我一个人分。',
      no:'后半句还接不上。咱俩去琴边再对一次？',center:'我也想站中间。这回我们三个一起投。',
      out:'那张词页留给你。有空再一起唱。',part:'我来起调，你们俩接。'
    },
    xu:{
      invite:'我缺个能接住尾音的人，来我这组吗？',yes:'好，谱子给我一份，咱俩对个调。',
      no:'我想试试别的声部，这回先不去了。',center:'中间那句得唱得稳，我想试试 C 位。',
      out:'我先走了。你下回开播，给我留首歌。',part:'第一句我起。听见我换气，你就进。'
    },
    zhou:{
      invite:'初中咱俩坐一桌，一公也搭一回吧？',yes:'算我一个。走位图我来画。',
      no:'转身那一下咱俩差了半拍。我还想再看看。',center:'我想站 C 位，转身时好给两边领拍。',
      out:'床头那张拍子表留给你。回家了，老地方吃面。',part:'好，我开口前会给你们数四拍。'
    },
    chen:{
      invite:(''+Tide.byRole.lin.name+'，跟我一组呗？我想跟你一起唱副歌。'),yes:'行啊！排练你挑时间，拍花絮的事包我身上。',
      no:'这回我想跟别人试试。缺人拍花絮你还找我，随叫随到。',center:'C 位我想争一争。上回我妈为了找我，按了六次暂停。',
      out:'我先撤了。你以后来我这儿开演唱会，住的地方我包了。',part:'我唱第一句啊？行。要是我忘词，你可得接着唱。'
    },
    tang:{
      invite:'跟我一组吧，咱俩换位肯定好看。',yes:'行！最后那八拍，咱俩就这么换位。',
      no:'我还想找首跳得更过瘾的，先不组了。',center:'中间那段舞我想领，C 位我也争。',
      out:'我先回了。下回见面，我要看你跳整支。',part:'第一句给我？行，你帮我打个拍子。'
    }
  };
  // 同一场组队，根据登岛那天的相处换一句话。是否愿意入队仍由赛程判断。
  const memory={
    seat:{
      invite:'组里还有个空位。老规矩，给你留着？',
      yes:'这回换你给我占座了。行，我来。',
      no:'搭档归搭档。刚才转身我俩差了半拍，再对一次？'
    },
    rival:{
      invite:'那晚没比出输赢。来我组？咱俩跳同一段。',
      yes:'行，约好了啊。谁跳错谁给对方洗一周袜子。',
      no:'你说要比一场。我想先看看你这段怎么跳。'
    },
    cash:{
      invite:(''+Tide.byRole.lin.name+'，一公跟我一组呗？这回真不找你跑腿了。'),
      yes:'行啊！包给我，这回我帮你拎。放心，不收你两百。',
      no:'你帮我取包那回我记着呢。不过这支舞，我想换个搭档试试。'
    },
    shoot:{
      invite:'给你拍直拍那天，我就想跟你跳一回了。咱俩一公组个队？',
      yes:'好啊。上回我给你拍，这回咱俩一起跳。相机架那儿就行。',
      no:'给你拍直拍随时都行。组队嘛，咱俩跳不到一块儿去，这次算了。'
    },
    declined:{
      invite:'头一天你说赶着排练，连两百块都不要。我就想跟你这样的人一组。来吗？',
      yes:'成！我保证这回自己背包。你教我跳刚才那段就行。',
      no:'这回我想跟别人试试。哎，你别多想啊，真跟那个包没关系。'
    }
  };
  function chat(id,kind,s){
    if(s?.idx===1){
      if(['invite','yes'].includes(kind)){
        const joined=other=>s.unit?.includes(other);
        if(id==='p001'&&joined('p090'))return kind==='invite'?'罗沫在你这组？那我能来唱第二句吗？':'好。这次我站她旁边。你留好中间的位置，等下咱们投票。';
        if(id==='p090'&&joined('p001'))return kind==='invite'?'周岚也在？让我来试试她的开头。':'好。这回我的名字写在她旁边，别写在后头。';
        if(id==='p090'&&s.preTalk?.p090===1)return kind==='invite'?'最后一排举手那个人，这次上来跟我一起唱吗？':'我看见你举的那个一了。这次咱俩并排站。';
        if(id==='p090'&&s.preTalk?.p090===0)return kind==='invite'?'上回你把手放下，让我自己唱。这回换我给你起调？':'好。头一句我自己来，你接第二句。';
        if(id==='p001'&&s.preTalk?.p001===0)return kind==='invite'?'上次你让我把笔递出去。这回接笔的人，愿不愿意是你？':'给，还是那支笔。这回换你来分第一句。';
        if(id==='p001'&&s.preTalk?.p001===1)return kind==='invite'?'上回咱俩坐台下。今天一起上去唱一遍？':'好。观众席的两个空位，留给下一组。';
      }
      const e=s.errand;
      let key='';
      if(id==='zhou'&&(s.reply==='seat'||s.reply==='rival'&&s.moments?.some(m=>m.kind==='rematch')))key=s.reply;
      if(id==='chen'&&e?.state==='done')key=e.deal;
      if(id==='chen'&&e?.state==='declined')key='declined';
      if(memory[key]?.[kind])return memory[key][kind];
    }
    return talk[id]?.[kind]||'';
  }

  // 只有主动选中相应选项才会转到下一场。舆论是处理后的程度。
  const events={
    storm:{
      title:'两张预约单',where:'练习室门口',
      body:'门上两张预约单，都写着今晚八点。隔壁组的选手把你的音箱搬到走廊上。「还站着干吗？让让。」',
      choices:[
        {label:'商量一下，轮着用',tip:'等半小时，体力 −8，留好印象',result:'你把闹钟摆在镜子前。时间一到，她主动给你腾了地方，还留下两瓶水。',fx:{energy:-8,dance:1,story:1}},
        {label:'去楼梯间练声',tip:'少练一段舞，声乐 +2',result:'楼梯间的回声有点长。你把最后一句唱了两遍，听清了自己在哪儿换气。',fx:{energy:-5,vocal:2}},
        {label:'推她一把，挤进去',tip:'会起冲突，再动手会被开除',result:'她被你推得撞上了门框。走廊里一下子静了。',fx:{next:'fight'}}
      ]
    },
    fight:{
      title:'门口围满了人',where:'练习室门口',
      body:'她往前逼了一步。「有本事你再来一下？」场务赶来拉人。你攥紧拳头，手心里全是汗。',
      choices:[
        {label:'松开手，向她道歉',tip:'保留资格，推人仍会挨批',result:'你先退开，说了声对不起。她没接话。你们各写了一份情况说明，练习室也锁门了。',fx:{energy:-12,scandal:1}},
        {label:'挥拳打她',tip:'立即开除，本局结束',result:'拳头落下，场务把你们拉开。节目组看完监控，当场通知你退赛，收回了通行证。',fx:{expelled:true}}
      ]
    },
    clip:{
      title:'被剪掉的七分钟',where:'寝室',
      body:('旧直播被翻了出来。连麦的女生唱破了音，你笑着学了一遍。画面一跳，她下线了。标题写着「'+Tide.byRole.lin.name+'赶走新人」。'),
      choices:[
        {label:'找出原片，准备澄清',tip:'翻一晚备份，体力 −16',result:'你把整场回放另存了一份。热帖里，从你笑到她下线，中间少了七分钟。',fx:{energy:-16,next:'truth'}},
        {label:'先为学她破音道歉',tip:'承认失言，仍有人质疑',result:'你把道歉发了出去。她回了一句「下次别这样了」。底下还有人在追问，你到底赶没赶人。',fx:{energy:-4,scandal:1}},
        {label:'关掉消息，照常练舞',tip:'舞蹈 +2，风波扩大，可能丢票',result:'你把转身练顺了。再打开手机，连以前的点歌视频下面都在问这件事。',fx:{dance:2,energy:-6,scandal:2}}
      ]
    },
    truth:{
      title:'她还唱了第二首',where:'寝室',
      body:'原片里，你给她降了个调，陪她唱到最后。她确实没被赶走，也确实小声说过一句「姐，别学我破音了」。',
      choices:[
        {label:'征得同意，发原片道歉',tip:'再花 8 点体力，平息风波',result:'她同意公开那七分钟。你把道歉放在开头。当天晚上，发帖的人改了标题，补上了原片。',fx:{energy:-8,story:1,scandal:0}},
        {label:'只发文字说明和道歉',tip:'留出练声时间，争议未平',result:'你没有再放她的声音。有人接受了解释，也有人坚持要看回放。你关上手机，赶上了晚课。',fx:{vocal:2,scandal:1}}
      ]
    },
    harbor:{
      title:'海上的一个 1',where:'栈桥',
      body:'你冲海面喊了句「听得见吗？」靠岸的小船上，一只戴黄手套的手慢慢举起来，比了个 1。',
      choices:[
        {label:'给船上的人唱两句',tip:'声乐 +2，意外入镜',result:'你挑了首老歌。第二句才唱一半，船上的大叔就抢着接了副歌。岸边的摄影师笑得镜头直抖。',fx:{vocal:2,story:1}},
        {label:'也朝他比个 1',tip:'吹会儿风，体力 +15',result:'他收回手，又比了个 2。你们隔着水面，一直数到十。',fx:{energy:15}}
      ]
    },
    night:{
      title:'再来一遍？',where:'寝室走廊',
      body:'熄灯了。你盯着练舞回放，转身那一拍，脚总比鼓快一点。走廊尽头的玻璃门正好能当镜子。',
      choices:[
        {label:'戴上耳机再跳半小时',tip:'舞蹈 +4，体力 −20',result:'你脱了鞋，穿着袜子一遍遍转。等脚和鼓点终于合上，小腿已经开始发抖。',fx:{dance:4,energy:-20}},
        {label:'记下那一拍，回去睡',tip:'留到明天练，体力 +18',result:'你在手背写了个「慢」。睡醒一照镜子，脸上也印了个反过来的「慢」。',fx:{energy:18}}
      ]
    },
    mail:{
      title:'家里来信了',where:'寝室',
      body:'信封里掉出一张照片。窗台上一排小葱，头顶是你开播用的补光灯。妈妈在背面写「借用几天，行不？」',
      choices:[
        {label:'给小葱录个开场白',tip:'练习看镜头，镜头感 +3',result:'「欢迎新来的三根葱。」你一开口就笑，录了五条，最后还是把第一条发给了妈妈。',fx:{camera:3}},
        {label:'趴在床边写回信',tip:'歇一会儿，体力 +12',result:'你写了半页食堂的饭菜。最后补上一句「灯可以借，别把葱花掉进我键盘里」。',fx:{energy:12}}
      ]
    }
  };

  function ending(key,bag,rank){
    const detail=(mic,shoes,keys,book)=>{
      if(bag!=='thermos')return {mic,shoes,keys,book}[bag]??mic;
      return {
        fight:'门边搁着你的保温杯。拧开盖，水还是热的。你没好意思再敲门。',
        scandal:'你拧开保温杯。以前催你多喝水的几个头像，今晚都没亮。',
        one:'她朝屏幕外指了一下。「先喝口水，嗓子都哑了。」',
        two:'「047 睡着了。保温杯是她的，别拿错。」',
        three:'你举起保温杯当话筒。「那下一首，谁点？」',
        final:('你把保温杯上那几个磨花的数字拍给 603。'+Tide.byRole.zhou.name+'回了一句：「047，明天还早起吗？」'),
        debut:(''+Tide.byRole.zhou.name+'把保温杯塞回你手里。「我给你接的温水，这次不用等凉了。」'),
        first:('你朝后台看了一眼。'+Tide.byRole.zhou.name+'正把你的保温杯举过头顶，杯身上的 047 对着台口。')
      }[key];
    };
    const place=Number.isInteger(rank)&&rank>0?'第 '+rank+' 名。':'';
    switch(key){
      case 'fight':return {title:'被收回的通行证',body:'你因动手打人被开除。离岛前，你向她当面道了歉。门里又响起数拍子的声音。'+detail('箱子合不上。你把直播麦拿出来，一路抱到码头。','你弯腰系好旧舞鞋，提起箱子。','门卫替你捡起掉在地上的琴包。你低着头，说了声谢谢。','你在本子上写了句对不起，撕下来，从门缝里塞了回去。')};
      case 'scandal':return {title:'空下来的点歌单',body:place+'风波过后，几个常来点歌的老观众说，这轮没给你投票。你没能留下。'+detail('回家开播，你把麦搁到一边，先把留言一条条读完。','回家那晚，你坐在玄关，慢慢解开旧舞鞋上打死的结。','你把小键盘接上。屏幕上没人点歌，都在等你开口。','你翻开练习本，划掉了写了半页的开场白。')};
      case 'one':return {title:'暂停一下，在这儿',body:place+'回家看重播，妈妈拿着遥控器，一帧一帧地找你。'+detail('你还没入画，她就按了暂停。「这声换气，我隔着墙听了两年。」','「停！」画面边上露出半只鞋。鞋尖那道线是她缝的。','「这儿！」画面只带过你的手。那块磕掉角的琴键，她给你粘过。','「看见啦！」你刚抬起头，画面就切走了。她又倒回去看了一遍。')};
      case 'two':return {title:'空出来的插座',body:place+'离岛前，你拔下充电头，露出第一晚贴的纸条。'+detail('「047 的麦，占十分钟，唱完就还。」','「047 烘鞋中，明早六点拔。」','「047 的琴，没电了先拔我的。」','「给 047 的相机充上电。明早补拍。」')+'你把纸条揭下来，贴进了箱盖里。'};
      case 'three':return {title:'沙发前的返场',body:place+'决赛那晚，你和爸妈坐在沙发上。电视里响起熟悉的前奏。'+detail('妈妈把直播麦塞到你手上。「家里这场，轮到你开头。」','爸爸把茶几往旁边拖了拖。「去，换鞋。给我跳一遍。」','你把琴搁在膝盖上。弹到第四拍，爸爸居然也知道在哪儿停。','妈妈举起手机。「站灯底下去，妈给你拍条单人的。」')};
      case 'final':return {title:'散场以后',body:place+'成团名单念完，你朝看台鞠了个躬。回家第一次开播，满屏都在点决赛那首歌。'+detail('你重新接好那支麦。「行，今天连返场一起唱。」','你把手机往下压了压。「今天教你们最后两个八拍。」','你按下第一个音。这回，大家在弹幕里替你唱完了副歌。','你翻开练习本。「欠你们条直拍，今晚补。谁帮我数个拍？」')};
      case 'debut':return {title:'直播间有点挤',body:place+'你成团了。头一次和队友开播，手机屏幕还是只够装下一张脸。'+detail('你把直播麦往旁边递。轮了一圈，再拿回来，已经唱到第二首。','你把镜头压低，十几双脚抢着往前挤。旧舞鞋站在最边上。','你弹了四个音，队友挤过来，一人一句唱到了最后。','你翻到当年画的第一个机位。身边的队友把小人补成了十一个。')};
      case 'first':return {title:'满场的 1',body:('「第一名，047，'+Tide.byRole.lin.name+'。」')+detail('你接过话筒，拇指下意识去找那支直播麦的开关。','你走到正中间，想起那双从来没在直播间露过面的旧舞鞋。','你按了按空着的左手。上台前那四个音，还在指尖。','你抬起头。练习本上画过好多次的那盏红灯，亮了。')+'「听得见吗？听得见扣个 1。」看台上，一只只手举了起来。'};
    }
  }

  // 每行先是本轮观众的反应，再按随身物品接一条老观众的弹幕。
  const comments={
    hot:[
      ['靠窗那位：舞台照记得寄啊','这声我在直播间听过！','她直播怎么从来不拍脚啊'],
      ['047那个镜头再放一遍吧','耳机党听到她换气了','这步能出个慢放吗'],
      ['室友问我怎么一直单曲循环','好嘛又唱到我点的歌了','结束排练直播偷偷练了多少啊'],
      ['刚才那片尖叫里有我的份','她一开口我妈就认出来了','想学，腿说它不想'],
      [(''+Tide.byRole.lin.name+'你看台下啊全在喊你'),'以前扣1的都来了没','电视机前跟着跳完了！']
    ],
    fair:[
      ['靠窗那位：说好八点播，原来在这播','声音跟直播里差不多诶','比我想的会跳'],
      ['等下，刚才那人我好像认识','听着耳熟，唱过晚间点歌？','她脚底下还挺稳的'],
      [('这回我认得出'+Tide.byRole.lin.name+'了'),'她开口前总会吸一下鼻子','终于能看清她怎么转了'],
      ['一路看过来，她松快多了','这段想听她回家再唱一遍','这回没低头看脚了'],
      ['047，从第一期看到今天了','有点像她每晚开播的样子','从半身主播看到全身了']
    ],
    quiet:[
      ['靠窗那位：倒回去三遍才找到你','那声谁唱的，没看清脸','只看到半个转身'],
      [('等'+Tide.byRole.lin.name+'等到字幕了'),'声音有了，人呢','远景里我靠鞋认人'],
      ['047在几分几秒啊','听见她了，镜头怎么切了','哪位有全景，我找找'],
      [(''+Tide.byRole.lin.name+'的直拍什么时候发'),'想听一条没切过的现场','求个固定机位吧'],
      ['都最后一期了，多给两秒呗','直播间来的，在这等她呢','练了这么久想看个全身']
    ],
    scandal:[
      ['热帖里那个047就是她吗','老听她唱歌，今天有点懵','本来是来看跳舞的唉'],
      [('想听'+Tide.byRole.lin.name+'自己说说'),'唱得好也得把事说清楚','先别急着拿舞台转移话题'],
      ['刷了一晚上，全在说这事','直播间老粉也在等个说法','我都没顾上看她怎么跳的'],
      ['这回我的票先留着','追她这么久，真挺失望的','想看练舞，评论区又吵起来了'],
      ['都到决赛了我还在犹豫','点过好多歌，这回没投','舞台看完了，票还捏着']
    ]
  };
  // 另外两件行李留下的细节，只有跟过直播的老观众知道。
  const regulars={
    keys:{
      hot:['开头这四下，是你那把小琴！','停那半拍我跟着憋气了','谁听出来她把前奏改了','这旋律去年在直播间哼过','好多人跟你一起打拍子啊'],
      fair:['熟悉的开播提示音哈哈哈','这回数拍子没出声了','刚猜到前奏她就唱了','小琴没白带上岛','这几下跟直播间里一样'],
      quiet:['前奏都放完了，047呢','刚才谁在打拍子来着','就那一下停顿有印象','想听听她自己编的版本','决赛那句能再放一次吗'],
      scandal:['琴声认出来了，事没看懂','今晚还会弹琴吗','旋律记得，人有点看不懂','我想先听她怎么说','这次没跟着打拍子']
    },
    book:{
      hot:['她看镜头了啊啊啊','谁截到最后那个眼神了','这回终于找对镜头了！','这个近景给我循环一下','她是不是在找我们啊'],
      fair:['以前只知道低头看弹幕','感觉她这回看我了','镜头一来，抬头了诶','那一眼我记住了','她走到镜头前面来了'],
      quiet:['本来想截个图的，没赶上','没看清，等直拍吧','拜托给个正脸吧','切走的时候她刚抬头','就这一个近景吗'],
      scandal:['看过那段视频再看她有点怪','她今天都没怎么看镜头','不知道怎么面对这个眼神','还在等她的解释','看完直拍还是没投']
    }
  };
  function feed(idx,kind,bag){
    const row=comments[kind][idx];
    return [row[0],regulars[bag]?.[kind]?.[idx]??row[bag==='shoes'?2:1]];
  }
  // 录播时的旁白和阶段复盘，根据已算好的表演与播出数据选句。
  function feedback(p,t,x){
    let note,reason;
    if(t.scandal===2)note='争议片段被反复转发，舞台反而没多少人提起。';
    else if(t.scandal===1)note='正片里的一个小插曲分走了不少注意力。';
    else if(x.surge)note='你的舞台片段被转出了粉丝圈，评论里都在问名字。';
    else if(t.story===2)note='看过练习花絮的观众，特意回来找你的舞台。';
    else if(t.story===1)note='节目多放了一段你的备采，弹幕开始有人认得你。';
    else if(t.timing<.32)note='伴奏已经进了下一拍，你才跟上。回放里听得很清楚。';
    else if(x.chemistry>=3)note='你和队友的那次对视，被剪进了舞台回放。';
    else if(t.center)note='镜头从全组推到你面前，开场的几拍看得很清楚。';
    else if(x.edit<-2.3)note='导播在副歌切了全景，你只留下几个近景。';
    else if(x.edit>2.3)note='导播多留了一段侧拍，台下的回应也收进了正片。';
    else if(x.seconds<13)note='正片里一闪而过，弹幕还没来得及认清你的名牌。';
    else if(x.skill<40)note='几次特写里，你还在偷偷数拍子。';
    else if(t.stage==='dance')note='转身落在鼓点上，正片保留了你的整段动作。';
    else if(t.stage==='vocal')note='最后一个长音留了下来，镜头跟着你唱到了句尾。';
    else note='唱跳段落播完，有观众开始翻你之前的片段。';

    const wrong=t.stage==='dance'&&p.vocal>p.dance+10||t.stage==='vocal'&&p.dance>p.vocal+10;
    if(t.scandal)reason='争议带来围观，愿意投票的人却少了。';
    else if(t.timing<.32)reason='有几次进拍没跟上，现场表现打了折扣。';
    else if(wrong)reason='这次的主打段落避开了你最擅长的部分。';
    else if(p.camera<29&&x.skill>=43)reason='实力有了，面对镜头还不够自然。可以多拍直拍。';
    else if(x.skill<43)reason='舞台还不够稳，下一次先练好主打段落。';
    else if(x.chemistry>=3)reason='合练的默契让你们多拿到了同框镜头。';
    else if(t.timing>.8)reason='关键拍都踩准了，现场表现给你拉到不少票。';
    else if(t.center)reason='站在中心位，镜头多留了三秒。';
    else if(t.story)reason='舞台之外的好印象变成了支持票。';
    else if(x.surge)reason='短视频里的新观众也参加了投票。';
    else if(p.camera>=45)reason='机位找得准，特写让更多观众记住了你。';
    else reason='稳定的发挥留住了一批愿意继续投票的观众。';
    return {note,reason};
  }
  const rush={
    tea:['齐舞联排','露天彩排','整队走位','决赛走台'],
    bar:['连夜改舞','加录花絮','通宵编曲','决赛加练'],
    mint:['副歌试唱','和声分组','原创录音','直播试麦']
  };
  return {arrival,firstMeet,retake,errand,homecoming,firstNight,dining,table,rehearsal,practice,chat,events,ending,feed,feedback,rush};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LinLines;

;
/* All field time is in game minutes. Rendering, menus and save/load never pay a cost.
   Elapsed field seconds drive the clock. Only fatigue depends on the path. */
'use strict';
const CampTime=(()=>{
  const START=8*60+10, END=22*60;
  // 报到单、引导、训练与移动都读取相同的基础值。
  const rules=Object.freeze({initialEnergy:60,sleepGain:50,sleepMin:20,healthPenalty:1,jointCost:29,walkMeters:12,runMeters:8,
    strainMeters:12,shortRest:6,benchRest:20,restLimit:30,runSpeed:2.858,sprintCutoff:2.07,secondsPerMinute:10,clubOpen:18*60,missedMeal:10,healthyDays:3,healthGain:5});
  const durations={guidance:120,vocal:210,dance:240,camera:120,bed:105,replay:55,bench:45,water:20,sea:100,
    pier:35,wish:10,food:50,chicken:50,beef:50,voice:60,radio:100,riff:125,thanks:65,xu:180,tang:180,chen:125,zhou:95,p090:155,p001:150,breather:45,
    melody:125,footwork:125,together:165,cameraBag:75,trade:5,tea:10,bar:10,breakfast:10,snack:15,unload:60,table:30,verse:90,hook:90,ending:90,treadmill:60,stretch:40,host:60,arcade:30};
  const periods=[
    [0,'day','早晨'],[660,'noon','午间'],[825,'noon','下午'],[950,'amber','斜阳'],
    [1065,'sunset','日落'],[1150,'blue','夜晚']
  ];
  const stamp=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
  function span(n){return (n>=60?Math.floor(n/60)+'小时':'')+(n%60?n%60+'分钟':'')}
  function period(m){
    for(let i=periods.length-1;i>=0;i--)if(m>=periods[i][0])return periods[i];
    return periods[0];
  }
  function fresh(minute=START){return {minute,fraction:0,meters:0,debt:0,strain:0,spent:0,started:minute}}
  function restore(s){
    if(!s.clock){
      // Only old saves lack a clock. Keep their original energy and awards.
      let elapsed=0;
      for(const [id,n] of Object.entries(s.today||{}))elapsed+=(durations[id]||0)*n;
      s.clock=fresh(Math.min(END,START+elapsed));
    }
    const q=s.clock;
    if(q&&q.strain===undefined)q.strain=0;
    return !!q&&Number.isFinite(q.strain)&&q.strain>=0&&q.strain<=rules.strainMeters&&(!q.strain||!s.energy)&&Number.isInteger(q.minute)&&q.minute>=START&&q.minute<=END&&
      [q.fraction,q.meters,q.debt,q.spent].every(n=>Number.isFinite(n)&&n>=0)&&q.debt<1&&q.fraction<1;
  }
  function collapsed(s){return s.energy===0&&s.clock.strain>=rules.strainMeters}
  function safeMeters(s){return Math.max(0,Math.ceil(rules.strainMeters-s.clock.strain))}
  function walk(s,meters,dt,sprint=meters>dt*rules.sprintCutoff){
    const q=s.clock;
    if(s.phase!=='field'||s.activeEvent||s.night||collapsed(s)||q.minute>=END||!Number.isFinite(meters)||meters<0||!Number.isFinite(dt)||dt<0)return;
    // Fractional distance costs survive doors, mode changes and reloads.
    q.meters+=meters;
    const unit=sprint?rules.runMeters:rules.walkMeters;
    // Only travel *after* the last point was paid counts. A pause, wall or door
    // can't consume this buffer. Crossing zero mid-frame works at any frame rate.
    const extra=s.energy?Math.max(0,meters-(s.energy-q.debt)*unit):meters;
    const debt=q.debt+meters/unit,whole=Math.floor(debt+1e-9);
    q.debt=Math.max(0,debt-whole);
    if(whole){
      const paid=Math.min(whole,s.energy);
      s.energy-=paid;q.spent+=paid;
    }
    if(!s.energy){
      const strain=q.strain+extra;
      q.strain=strain>=rules.strainMeters-1e-8?rules.strainMeters:strain;
    }
    const f=q.fraction+dt/rules.secondsPerMinute,m=Math.floor(f+1e-9);
    q.fraction=Math.max(0,f-m);q.minute=Math.min(END,q.minute+m);
  }
  function quote(s,id){
    const from=s.clock.minute,minutes=durations[id]||0,to=from+minutes;
    return {from,minutes,to,fits:minutes>0&&to<=END};
  }
  function finish(s,a){
    if(a.from!==s.clock.minute||a.to>END||a.to<=a.from)return false;
    s.clock.minute=a.to;
    return true;
  }
  function remaining(s){return Math.max(0,END-s.clock.minute)}
  return {START,END,rules,stamp,period,span,fresh,restore,collapsed,safeMeters,walk,quote,finish,remaining,durations};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampTime;

;
// Generated by Scripts/opening.py. World x y w h, then atlas x y w h.
const CaseSheet={"width":2204,"height":1730,"tiles":{"towel":[704,496,312,308,1852,524,312,308],"card":[848,188,216,140,1988,938,216,140],"wash":[724,472,288,120,472,1602,288,120],"thermos":[364,604,260,260,0,938,260,260],"shoes":[1456,488,280,340,1568,524,280,340],"keys":[184,180,524,168,460,1418,524,168],"book":[1396,308,256,200,1286,1202,256,200],"basics":[636,414,388,410,1808,0,388,410],"in_thermos":[1024,414,388,410,0,524,388,410],"in_shoes":[1024,414,388,410,392,524,388,410],"in_keys":[1024,414,388,410,784,524,388,410],"in_book":[1024,414,388,410,1176,524,388,410],"in_shirt":[723,535,274,212,0,1202,274,212],"in_flare":[723,535,274,212,278,1202,274,212],"in_leather":[723,535,274,212,556,1202,274,212],"cover":[612,-48,912,520,0,0,912,520],"shut1":[664,-8,832,456,688,938,416,228],"shut2":[656,-8,840,456,264,938,420,228],"shut3":[648,0,864,448,1108,938,432,224],"shut4":[640,16,880,432,1544,938,440,216],"shut5":[632,40,896,408,834,1202,448,204],"shut6":[624,80,912,368,1546,1202,456,184],"shut7":[616,128,928,320,988,1418,464,160],"shut8":[616,192,936,256,0,1602,468,128],"shut9":[608,272,944,176,1236,1602,472,88],"shut10":[616,312,936,208,764,1602,468,104],"shut11":[616,328,928,288,1456,1418,464,144],"shut12":[624,336,912,360,0,1418,456,180],"shut13":[632,352,888,416,916,0,888,416]}};

;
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

;
/* One offline post. The phone reuses the opening artwork, with no network requests to social apps. */
'use strict';
function openMoments(root,scene,bio,next){
  const me=bio.lin.name,friend=bio.zhou.name;
  const likes=scene.likes.map(name=>`<b>${name}、</b>`).join('');
  const comments=scene.comments.map(([name,text])=>`<p><b>${name}</b>：${text}</p>`).join('');
  const heart='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21C8 17.6 2 13.8 2 8.1 2 2.7 8.9 1.3 12 6c3.1-4.7 10-3.3 10 2.1 0 5.7-6 9.5-10 12.9Z"/></svg>';
  const photoNames=['下播后的麦克风','海盐505 的入营信','刚打开的行李箱'];
  const image=i=>`<span class="snap snap${i}" role="img" aria-label="${photoNames[i]}"></span>`;
  root.innerHTML=`<div class="momentStack">
    <article class="momentPost" aria-label="朋友圈">
      <header class="momentTop">
        <time>${scene.when}</time><strong>朋友圈</strong>
        <svg aria-hidden="true" viewBox="0 0 64 16">
          <path fill="currentColor" stroke="none" d="M1 11h2v4H1zm4-3h2v7H5zm4-3h2v10H9zm4-3h2v13h-2z"/>
          <path d="M20 5q7.5-6.5 15 0m-12 3.5q4.5-4.2 9 0m-6 3.3q1.5-1.2 3 0"/>
          <rect x="41" y="2.2" width="19" height="11.5" rx="2" stroke-width="1.4"/>
          <rect x="43" y="4.2" width="13" height="7.5" rx="1" fill="currentColor" stroke="none"/><path d="M63 6.5v3"/>
        </svg>
      </header>
      <div class="momentBody">
        <div class="portraitLin" aria-hidden="true"></div>
        <div class="momentText">
          <strong>${me}</strong>
          <p class="narration">${scene.lines[0]}</p>
          <div class="snapshots">${photoNames.map((name,i)=>`<button type="button" aria-label="查看照片，${name}" data-snap="${i}">${image(i)}</button>`).join('')}</div>
          <div class="postMeta">
            <span>刚刚</span>
            <button type="button" class="postMore" aria-label="点赞或评论" aria-expanded="false" aria-controls="momentTools"><i></i></button>
            <div class="momentTools" id="momentTools" hidden>
              <button type="button" data-social="like" aria-pressed="false">${heart}<span>赞</span></button>
              <button type="button" data-social="reply"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v13H10l-5 4v-4H3z"/></svg>评论</button>
            </div>
          </div>
        </div>
        <div class="comments">
          <div class="likes" role="group" aria-label="点赞名单">
            ${heart}<div>${likes}<b aria-label="${scene.where}">${friend}</b><b class="selfLike" hidden>、${me}</b></div>
          </div>
          <div class="messages">${comments}</div>
          <p class="voice"><b>${friend}</b>：${scene.quote}</p>
          <p class="sentComment" hidden><b>${me}</b><i>回复</i><b>${friend}</b>：<span></span></p>
        </div>
      </div>
    </article>
    <div class="exchange" role="group" aria-label="回复${friend}">
      <div><small id="seatGain">${scene.seatHint}</small></div>
      <div><button type="button" id="pastRival" aria-describedby="rivalGain">${scene.rival}</button><small id="rivalGain">${scene.rivalHint}</small></div>
    </div>
  </div>
  <aside class="oldFriend">
    <div class="when"><b>${friend}</b><i></i>${scene.relation}</div>
    <p>${scene.lines[1].replace(scene.agency,agency=>`<span>${agency}</span>`)}</p>
  </aside>
  <dialog class="momentZoom" aria-label="查看朋友圈照片">
    <button type="button" aria-label="上一张" data-shift="-1"><svg viewBox="0 0 24 24"><path d="m16 4-8 8 8 8"/></svg></button>
    <button type="button" aria-label="关闭照片" class="closePhoto">${image(0)}<i aria-hidden="true">×</i></button>
    <button type="button" aria-label="下一张" data-shift="1"><svg viewBox="0 0 24 24"><path d="m8 4 8 8-8 8"/></svg></button>
  </dialog>`;
  const find=s=>root.querySelector(s),stack=find('.momentStack'),zoom=find('.momentZoom');
  const choices=find('.exchange'),more=find('.postMore'),tools=find('.momentTools');
  const sent=find('.sentComment');
  choices.firstElementChild.prepend(next);
  next.setAttribute('aria-describedby','seatGain');
  const preview=find('.closePhoto');
  let at=0,touch=null;
  function photo(i){
    at=(i+photoNames.length)%photoNames.length;
    window.IslandGame?.audio?.cue('tap',.37);
    // Keep the original pointer target alive until the browser delivers touchend.
    const slide=preview.firstElementChild;
    slide.className='snap snap'+at;slide.setAttribute('aria-label',photoNames[at]);
  }
  function menu(show){
    tools.hidden=!show;more.setAttribute('aria-expanded',String(show));
  }
  stack.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(btn===more){menu(tools.hidden);return}
    menu(false);
    if(!btn||!sent.hidden)return;
    if(btn.hasAttribute('data-snap')){
      photo(+btn.dataset.snap);zoom.showModal();
    }else if(btn.dataset.social==='like'){
      const self=find('.selfLike');
      self.hidden=!self.hidden;
      btn.lastElementChild.textContent=self.hidden?'赞':'取消';
      btn.setAttribute('aria-pressed',String(!self.hidden));
      find('.likes').classList.toggle('liked',!self.hidden);
      more.focus({preventScroll:true});
    }else if(btn.dataset.social==='reply'){
      next.focus({preventScroll:true});
      choices.classList.remove('highlight');void choices.offsetWidth;
      choices.classList.add('highlight');
    }
  });
  // Mobile browsers can suppress the click immediately following a swipe.
  // Handle both taps and swipes on finger release, and cancel the synthetic click.
  function activate(target){
    const shift=target.closest('[data-shift]');
    if(shift)photo(at+Number(shift.dataset.shift));
    else zoom.close();
  }
  zoom.addEventListener('touchstart',e=>{
    touch=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  zoom.addEventListener('touchcancel',()=>{touch=null});
  zoom.addEventListener('touchend',e=>{
    if(!touch||e.changedTouches[0].identifier!==touch.identifier)return;
    if(e.cancelable)e.preventDefault();
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(Math.abs(dx)>=Math.max(32,preview.clientWidth*.12)&&Math.abs(dx)>Math.abs(dy)){
      photo(at+(dx<0?1:-1));
    }else if(Math.hypot(dx,dy)<16)activate(e.target);
  },{passive:false});
  zoom.addEventListener('click',e=>activate(e.target));
  return {
    dismiss(){menu(false)},
    key(k){
      if(zoom.open){
        if(k==='ArrowLeft'||k==='ArrowRight')photo(at+(k==='ArrowLeft'?-1:1));
        return true;
      }
      if(!tools.hidden&&k==='Escape'){menu(false);more.focus({preventScroll:true});return true}
      return false;
    },
    publish(text){
      menu(false);
      sent.querySelector('span').textContent=text;
      sent.hidden=false;
      stack.classList.add('sent');
      stack.querySelectorAll('button').forEach(b=>b.disabled=true);
    },
    close(){
      if(zoom.open)zoom.close();
      next.disabled=false;next.removeAttribute('aria-describedby');
    }
  };
}
