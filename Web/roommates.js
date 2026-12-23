/* 603 的两段小事。沿用本季学员表，离营后不再出现。 */
'use strict';
const CampRoommates=(()=>{
  const T=typeof CampTime==='undefined'?require('./timetable.js'):CampTime;
  const profiles={
    p015:{no:'015',name:'贺遥',height:1.037,width:1.106,jaw:1.184,eye:.975,chin:1.093,hair:[3.92,1.88,1.16],skin:[.94,.814,.758],band:0xc6364f,cover:'sport'},
    p071:{no:'071',name:'卢真',height:.974,width:.946,jaw:.936,eye:1.056,chin:1.02,hair:[1.36,1.47,1.91],skin:[1.032,.98,.954],band:0x304579,cover:'bucket'}
  };
  // x,y 为学员位置，px,py 为对面可走到的空地。让开床梯、书桌和门口。
  const spots=[
    {id:'p015',x:-1.61,y:.02,yaw:2.12,px:-.7,py:-.54},
    {id:'p071',x:1.42,y:-.95,yaw:-1.93,px:.56,py:-1.27}
  ];
  const skillNames={camera:'镜头感',dance:'舞蹈',vocal:'声乐'};
  const stories={
    p015:{
      tag:'603 · 里头那张上铺',
      text:'听，楼下又敲天花板了。我才跳了八拍，她拿晾衣竿敲了半首歌。还差个转身，怎么练啊？',
      first:[
        {label:'坐床边，拿手指当腿。',skill:'dance',line:'看我这两根手指。左、右、转……哎，你那是顺拐！',
          echo:'别伸那两根手指了，我一看就想笑。',next:'楼下那姐妹儿来道歉，正好碰上我用手指练舞。她也想学，我怎么教啊？'},
        {label:'脚别动，咱俩先练回头。',skill:'camera',line:'我给你喊拍子。五、六、七，看我！对，这儿停一下，脸就拍全了。',
          echo:'回头那下多停半拍。别光给人看后脑勺。',next:'楼下那姐妹儿看我对着窗户练回头，问我脖子怎么了。我一说是练舞，她也想学。'}
      ],
      later:[
        {label:'下次叫上她一块儿练。',line:'行，我跟她说好，练习室见。谁也别带晾衣竿。',echo:'楼下刚跟我打招呼了。这回用嘴喊的。'},
        {label:'你教她，我去给你俩数拍子。',line:'那你小点声。上回数到七，隔壁替你喊了个八。',echo:'师傅来了。今天只动手，不动脚啊。'}
      ]
    },
    p071:{
      tag:'隔壁寝室 · 过来串门',
      text:'大家好，我是……大家好。哎，我又说了两遍？',
      first:[
        {label:'看着我，再说一遍。',skill:'camera',line:(''+Tide.byRole.lin.name+'好，我是卢真。……笑什么？'),
          echo:(''+Tide.byRole.lin.name+'好！这回就一遍。'),next:('今天试镜，我喊了声「'+Tide.byRole.lin.name+'好」。摄影师居然答应了。')},
        {label:'先唱一句，我给你和声。',skill:'vocal',line:'行。等我唱完再报名字。',
          echo:'刚才那句和声，再来一遍？',next:('我唱完还没报名字，底下有人喊「'+Tide.byRole.lin.name+'」！')}
      ],
      later:[
        {label:'咱俩换个名牌？',line:'行。等会儿你替我点到。',echo:'哟，卢真。'},
        {label:'卢真！',line:'到！……你点我名干吗？',echo:(''+Tide.byRole.lin.name+'！该你答到了。')}
      ]
    }
  };
  const visit=s=>(s.theme?.active?'theme':s.idx)+'.'+s.date;
  function present(s,id){
    return !!(Object.hasOwn(stories,id)&&s?.phase==='field'&&!s.night&&s.league?.people?.[id]?.active);
  }
  function list(s){return spots.filter(q=>present(s,q.id)).map(q=>({...q}))}
  function echo(s,id){
    const m=s?.roommates?.[id];
    if(!m||!present(s,id))return '';
    const q=stories[id];
    return (q.later[m.follow]||q.first[m.pick])?.echo||'';
  }
  function step(s,id){
    if(!present(s,id)||s.activeEvent||T.collapsed(s)||s.clock.minute>=T.END)return null;
    const q=stories[id],m=s.roommates?.[id];
    if(!m)return {tag:q.tag,text:q.text,options:q.first};
    if(m.follow==null&&m.visit!==visit(s)&&q.first[m.pick])
      return {tag:q.tag,text:q.first[m.pick].next,options:q.later};
    return {tag:q.tag,text:echo(s,id),options:[]};
  }
  function tip(s,skill){
    if(!skill||s.stats[skill]>=100)return '';
    return skillNames[skill]+' +1';
  }
  function scene(s,id){
    const q=step(s,id);
    if(!q)return null;
    return {tag:q.tag,text:q.text,choices:q.options.map(a=>({label:a.label,tip:tip(s,a.skill)}))};
  }
  function answer(s,id,index){
    if(!Number.isInteger(index))return null;
    const a=step(s,id)?.options[index];
    if(!a)return null;
    const gain=tip(s,a.skill);
    if(gain)s.stats[a.skill]++;
    if(!s.roommates)s.roommates={};
    if(!s.roommates[id])s.roommates[id]={pick:index,visit:visit(s)};
    else s.roommates[id].follow=index;
    return {line:a.line,gain};
  }
  function memories(s,id){
    const m=s.roommates?.[id],q=stories[id];
    if(!m||!Object.hasOwn(stories,id))return [];
    return [q.first[m.pick],q.later[m.follow]].filter(Boolean).map(a=>[a.label,a.line]);
  }
  return {profiles,list,scene,answer,echo,memories};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampRoommates;
