/* 地点以米为单位。x/y 是实物，px/py 是人物在通道里的落脚点。 */
'use strict';
const CampCampus=(()=>{
  const T=typeof CampTime==='undefined'?require('./timetable.js'):CampTime;
  const S=typeof IslandSeason==='undefined'?require('./season.js'):IslandSeason;
  const G=typeof CampSongs==='undefined'?require('./songs.js'):CampSongs;
  const Chat=typeof CampSongTalk==='undefined'?require('./song-talk.js'):CampSongTalk;
  const pi=Math.PI;
  const points={
    gym:{title:'健身房',x:-3.147,y:30.95},lounge:{title:'娱乐室',x:3.147,y:30.95},
    cart:{title:'路边小吃摊',x:23.5,y:.4},radio:{title:'海边电台',x:-34,y:-22.25},note:{title:'今日通告',x:-22.413,y:.71}
  };
  const seats={
    island:[[7.4,-9.11],[-16.31,-8.78],[23.4,-8.79],[-22.1,-21.52],[15.3,-21.53],
      [-13.66,-1.84],[12.64,-1.88],[36.1,-13.34],[29.8,30]].map(([x,y],i)=>({
        x,y,yaw:i<5?pi:0,z:i?.004:.024,px:x,py:y+(i<5?-.78:.78),id:i?'seat'+i:'bench',title:'长椅'
      })),
    dorm:[-1.911,.158,2.319].map((y,i)=>({
      x:2.321,y,yaw:pi-1.314-.152*y,z:0,px:1.59,py:y+(i===1?.58:0),id:'chair'+i,title:'书桌椅'
    })),
    gym:[{x:4.37,y:-1.68,yaw:-pi/2,px:3.51,py:-1.68,z:.018,id:'gymSeat',title:'换鞋凳'}],
    lounge:[{x:4.23,y:-1.68,yaw:-pi/2,px:3.36,py:-1.68,z:0,id:'sofa',title:'沙发'}]
  };
  const clubs={
    gym:{left:'treadmill',right:'stretch',intro:'跑步机还空着。旁边有垫子，累了就去松松腿。'},
    lounge:{left:'host',right:'arcade',intro:'今晚缺个人唱末场，唱完现结。过去问问吧。'}
  };
  const facilities={
    treadmill:{x:-2,y:.7,py:2.1,z:1.72,pose:[-2,2.13,0,.195],eye:[.55,1.43,1.5],hint:'跑步机',line:'两步吸，两步呼。别抢拍。'},
    stretch:{x:2.16,y:.85,z:.54,pose:[2.16,.85,pi],eye:[.65,-2.55,1.48],hint:'拉伸垫',line:'肩膀放松，慢慢来。'},
    host:{x:-1.95,y:1.4,py:2.25,z:2.04,pose:[-1.95,2.54,pi,.18],eye:[-.35,-.45,1.55],hint:'晚场驻唱',line:'这首送给今晚还在加练的人。'},
    arcade:{x:2.55,y:1.95,py:2.68,z:2.1,pose:[2.55,2.28,0],eye:[.88,-.58,1.62],hint:'节奏机',line:'左、右，踩亮的那格！'}
  };
  // 两个路上的熟面孔，路线随档案和日程变化，读档不会把人刷走。
  const street=[
    [-3.72,-7.61,1.83,-2.57,-7.92],[4.26,-5.47,-1.82,3.15,-5.79],
    [-12.96,-19.51,1.37,-11.76,-19.28],[10.22,-22.21,-1.41,9.08,-22.02],
    [-20.86,-3.57,1.67,-19.71,-3.7],[20.64,-4.72,-1.73,19.44,-4.93]
  ];
  function encounters(s){
    const d=S.day(s),roll=(s.seed^Math.imul(d,2654435761))>>>0;
    const ids=['p015','p071','p002','p004'].filter(k=>S.here(s,k)&&S.known(s,k)),out=[];
    for(let i=0;i<2&&ids.length;i++){
      const [x,y,yaw,px,py]=street[i?2+((roll>>>7)%4):roll%2];
      const [id]=ids.splice((roll>>>i*8)%ids.length,1);
      out.push({id,x,y,yaw,px,py});
    }
    return out;
  }
  // 路线看当前日程。先顾体力，再按每个人平时练的东西给建议。
  function advice(s,id){
    const route=(text,label,spot)=>({text,label,spot}),left=T.remaining(s);
    const say=(a,b,c,d)=>({p015:a,p071:b,p002:c,p004:d})[id]||a;
    const quick=(a,b,c,d,label,spot)=>route(say(a,b,c,d),label,spot);
    const preference=Chat.question(s,id);
    if(preference)return preference;
    if(left<60)return quick('上回我踩着点进楼，值班老师让我站门口帮她数人。走吧。','你听广播没？十点挨间查寝呢，咱一块儿走。','我可不想被老师从练习室拎出来。你也回吧？','楼下都开始收麦了，留点嗓子明早用。','回 603','dorm');
    if(S.describe(s,'bench').go)return quick('你腿都在抖。坐会儿？我替你喊拍。','椅子还空着，你坐。我帮你看着时间。','我今天在楼下坐过一回，没得歇了。你去坐吧。','咱俩坐着把词顺一遍，省点力气。','找最近的椅子','bench');
    if(s.energy<28&&S.describe(s,'food').go)return quick('我刚吃了双拼，下午能再跳三遍。去食堂？','食堂的鸡饭还给颗卤蛋。我花了二十。','饭卡带了没？盒饭刷一下就行。','空着肚子哪有气唱高音？先去吃点东西。','去食堂','meal');
    if(s.energy<25&&S.describe(s,'water').go)return quick('我跳完一身汗，一口气喝了两杯。你也去买一杯？','水摊就在前面，一杯十五。我这杯快见底了。','再撑就该腿软了。椰子水一杯十五，去不去？','嗓子干了吧？前边那家椰子水我刚喝过。','去水摊','waterTap');
    if(s.energy<24)return quick('腿酸就别加练了。回去我教你怎么躺着记动作。','我顺路回楼里拿东西，跟我走吧。','留点劲儿，咱们得走回去呢。','困了吧？明早再开嗓也来得及。','回寝室','dorm');
    if(s.idx===1&&s.unit.length<2)return quick('你先跟人跳一遍。踩不踩脚，一遍就知道。','先问问谁想站中间。选 C 位那天，队友手上都有一票。','你想找的人要是也想拉你入队，趁早答应，省得跑两趟。','我会找个能接我高音的。先对一遍副歌，听听合不合。','看看谁有空','team');
    if(S.describe(s,'host').go)return quick('娱乐室那边还缺个人唱。你唱最后一首，我在台下给你跳。','晚场还缺人。会拍预告能多挣二十，你要不要去试试？','演播厅右手那扇门，唱一场六十。还赶得上。','我今天嗓子哑了，晚场能替我唱吗？唱完就结账。','去娱乐室','lounge');
    if(s.money<45&&S.describe(s,'voice').go)return quick('我给电台录台呼，挣了两杯椰子水。你也去呗。','沙滩边那支红麦，录一句就有钱拿。今天还没收摊。','我看电台还缺人，录一小时，四十块。','电台在收台呼。能自己垫和声，还多给二十。','去海边电台','radio');
    if(!s.idx){
      if(!G.current(s))return route('方老师在练习室里，去问问她？','去练习室','dance');
      const rows=G.rows(s).sort((a,b)=>a.value-b.value),song=G.current(s);
      const skill=say('dance','camera','dance','vocal');
      const r=id==='p071'&&!s.theme?.active?Chat.practiceTarget(s):rows.find(o=>o.key===skill&&o.value<85)||rows[0];
      const where=r.key==='camera'&&!S.available(s,'chen')?'dance':r.key;
      if(r.value===100)return route(id==='p071'?'这首你都能倒着唱了。回吧？':'《'+song.title+'》你已经能倒着唱了吧？我去楼里拿件衣服。','回 603','dorm');
      const pre=say('刚才我替你数了拍子。','','我记得你那段'+r.name+'。','你唱《'+song.title+'》啊。');
      if(s.theme?.active&&s.stats[r.key]<45&&S.describe(s,r.key).go)
        return route(pre+'方老师在教'+S.labels[r.key]+'。'+(id==='p071'?'去吗？':'先把底子打好，'+r.name+'这段就学得快了。'),'去上'+(r.key==='camera'?'镜头':S.labels[r.key])+'课',where);
      if(S.describe(s,r.id).go)return route(id==='p071'?r.name+'再来一遍？我帮你看。':pre+r.cue+'要不单排一遍'+r.name+'？','去排'+r.name,where);
    }
    if(s.idx===3&&!s.idea)return quick('听听栈桥下边，浪拍上来的时候像不像鼓？','你把海浪录进去，以后一听就知道在哪儿写的。','栈桥底下那声咚，正好落在第一拍。','我刚在栈桥试了句和声，海浪都在给我打拍子。','去栈桥采样','pier');
    if(s.idx===4&&!s.finale)return quick('我打算在池边给楼下那姐妹儿录句谢谢。你呢？','还记得第一个给你点赞的人吗？给她留句话呗。','这一路谁帮你最多？去许愿池念念她的名字。','开播头一天就听你唱歌的那几个，还在看吧？','去许愿池','fountain');
    if(id==='p004')return route('别从头唱到尾。挑最容易断气的那一句，跟着琴慢慢接上。','去声乐室','vocal');
    if(id==='p071')return route('最后两拍，看我这儿。','去练习室','dance');
    if(id==='p015')return route('肩膀放下来。你看我，脚停了，上身还能再走半拍。','去练习室','dance');
    return route('我把伴奏调慢了练，一听才发现，第二个八拍我总抢。','去练习室','dance');
  }
  return {points,seats,clubs,facilities,encounters,advice};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampCampus;
