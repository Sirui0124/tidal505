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
      history:'在潮声台附近录翻唱，习惯每晚八点和观众见面。唱第一首之前，我都得先问一句“听得见吗？”',
      wish:'想听台下的人当面回我一声。'},
    xu:{name:'顾瑛',habit:'唱前先按一个琴键',want:'找一个能把和声接住的人'},
    zhou:{name:names[21],history:'在小剧场认识的朋友，习惯用四拍把大家的呼吸凑齐。',habit:'敲着膝盖数拍子',want:'在转身前找到换气的空当'},
    tang:{name:names[68],habit:'用鞋尖点镜子里的地标',want:'想找个能跟上最后两拍的搭档'},
    chen:{name:'林乃文',history:'家里经营连锁酒店，出门有人接送。喜欢拍直拍，舍得花钱买镜头。',habit:'盯着回放找眼神',want:'想拍一条能让人记住名字的直拍'}
  };
  // 试穿不入账。启程时各计一件，节目分班后班服配色优先。
  const clothes={
    shirt:{title:'条纹衬衫',boost:{vocal:3},band:0x94bdee},
    flare:{title:'亮橙球衣',boost:{dance:3},band:0xff5b06},
    leather:{title:'短款皮衣',boost:{camera:3},band:0x27242b}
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
