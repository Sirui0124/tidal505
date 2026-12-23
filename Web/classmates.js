/* 岛上同学录。按入营号查本季名单，不改变分组、票数、能力及淘汰顺序。 */
'use strict';
const CampClassmates=(()=>{
  const C=typeof CampProfiles==='undefined'?require('./profiles.js'):CampProfiles;
  const Pre=typeof CampPrestage==='undefined'?require('./prestage.js'):CampPrestage;
  const S=typeof IslandSeason==='undefined'?require('./season.js'):IslandSeason;
  const Roster=typeof CampRoster==='undefined'?require('./roster.js'):CampRoster;
  const groups=['同一首歌','靠窗的座位','最后两拍','镜头以外','合声部','散场以后'];
  const people=[];
  function add(n,role,story,scene,link,ask,a,answer,b,other){
    const no=String(n).padStart(3,'0'),name=C.names[n-1],id=C.cast[name]?.[0]||'p'+no;
    people.push({id,no,name,role,story,scene,link,ask,choices:[[a,answer],[b,other]],group:groups[Math.floor(people.length/4)]});
  }
  add(47,'直播间的翻唱主播',('十五岁发第一条翻唱。每晚八点开播，'+Tide.byRole.lin.name+'总等弹幕里飘过一串「1」才敢开口。补位电话打来时，最后 211 位观众刚下线。'),('第一次试排，台下一片静。她习惯性地问了声「听得见吗」，'+Tide.byRole.zhou.name+'举起了一根手指。'),22,
    '以前我一问听不听得见，满屏都是 1。你们倒是出个声啊。','举起一根手指。','行，老观众，今天你点歌。','给她起个调。','等会儿，这调也太高了吧！');
  add(1,'卸任的女团队长','解散演唱会最后八秒，周岚突然失声。全场喊她的名字，唱完高音的是侧幕里的罗沫。半年后，她带着这首歌来面试。','导演叫门外的伴舞进来试唱。周岚第一次把麦递给罗沫时，主持人还在报自己的名字。她拦住人，重新报了一遍。',90,
    '明天那首歌，我想请罗沫唱第一句。她一看我递麦就往后退。','你问过她想唱哪句吗？','还真没问过。我给人分词分惯了。等我一下，我去问。','你先坐到台下去。','好。三年了，我还没正对着她听过一首歌。');
  add(90,'第一次领唱的伴舞','给周岚伴舞三年，只有解散夜那八秒碰过话筒。陪她去面试那天，罗沫在门外又接了那句高音。导演开门，请她也进来试唱。','上岛后，罗沫总往周岚身后让半步。轮到自己选段，她把那句高音让了回去，在开头空白处写下「罗沫」。',1,
    '你能听我唱一遍开头吗？她们一见我，就点最后那八秒。','好。第一句，从你开始。','那你别给我起调啊。我想试试一个人开口。','我给你数四拍？','行！这回我站前面，你站我后面数。');
  add(2,'给哥哥写歌的妹妹','汪雪梨跟哥哥合唱的短视频火了。哥哥回去接手家里的修车铺，汪雪梨一个人带着两支话筒来了。','她抢着唱周岚空出来的高音，进棚才发现自己一直在等低声部。顾瑛听完，把耳机分了她一边。',8,
    '我哥刚发来一段语音，后面全是电钻。偏偏就这版和声最好听。','把电钻声留在前奏里。','我得先问问他，那车修好没。','我替他试试低声部。','你坐这边。他以前总坐我左手边。');
  add(22,(''+Tide.byRole.lin.name+'的剧场搭档'),('十五岁签进潮声剧场，练了三年。'+Tide.byRole.zhou.name+'记得'+Tide.byRole.lin.name+'的第一条翻唱，也记得自己有两回差点出道。以前替她占座，现在睡她上铺。'),(''+Tide.byRole.zhou.name+'每次都把靠窗的位置留给'+Tide.byRole.lin.name+'。第一次两人都想唱同一句，她把饭卡往桌上一扣，约'+Tide.byRole.lin.name+'当场各唱一遍。'),47,
    '给你占座的饭卡都让人送失物招领了。你怎么跟初中一样慢？','下回换我给你占。','行。靠窗第二张，别坐到风口去。','下回比谁先到。',('输的洗两双筷子。说好了，不能让'+Tide.byRole.tang.name+'代跑。'));
  add(15,'603 的上铺','贺遥在家跟楼下的广场舞队学扒动作。上岛头一晚，她在寝室跳了八拍，楼下拿晾衣竿敲了半首。','她改用两根手指在桌上排换位。一次全队临时少了个人，她把筷套剪成小人，第一次给大家讲完一整段走位。',69,
    ('左手这两根是我，右手这两根是'+Tide.byRole.tang.name+'。你帮我看看，怎么又撞了？'),'你俩换个方向转。','通了！手指没撞，筷子倒让我扫下去了。','我来当第三个人。','好，你这根食指从中间钻过去。别踩我啊！');
  add(71,'爱串门的邻居','卢真常去 603 串门，隔着门能把一屋人逗笑。可一看镜头，她打完招呼又要说一遍「大家好」。',(''+Tide.byRole.lin.name+'让她只看一个人。试镜那天她对着摄影师喊了声「'+Tide.byRole.lin.name+'好」，没忍住笑，导演把这条留了下来。'),47,
    '哎，上次下播，你晚关了两秒镜头。','拍到什么了？','后脑勺。挺圆。','你怎么不提醒我？','我刚打完「别转身」，你就下了。');
  add(12,'带着闹钟的舍长','叶小岚在艺校管了三年早功。闹钟一响，她先挨个叫醒别人，常常错过自己的开嗓时间。','第一次有人替她点名，她关掉六个闹钟，坐到顾瑛的琴边。那天早课，整层楼的人头一次听见她唱歌。',8,
    '我手机里六个闹钟。刚才响的是谁的来着？','留一个给你自己。','那就七点十分。那会儿琴房还空着。','明早我来叫人。','好，先叫我。我还没吃过头一锅生煎。');
  add(69,'盯紧地标的主舞',(''+Tide.byRole.tang.name+'用鞋尖找镜子里的蓝十字。她在街舞队领过齐舞，最怕收尾时身旁空一个位置，换搭档总要对最后两拍。'),('罗沫让出半步，'+Tide.byRole.tang.name+'也让，两个人都没站上中心。她撕下地标剪成两半，把另一半贴到罗沫脚下。'),90,
    '你数到七就收肩，八才抬头。刚才你是不是偷看我了？','你把拍子拍在桌沿上。','听好。哒、哒、空一下。对，就这一下，别填满。','我闭眼，你喊停。','停！看，你这次两边肩膀一样高。');
  add(36,'舞社的替补队长','孟舒白记得舞社每个人的走位，缺了谁都能补。每回录练习视频，她都站在镜头外面喊数。','第一次自己编舞，她给每个人都排了独舞，唯独漏了自己。贺遥把最后一双筷子挪到桌子正中。',15,
    '奇怪，七个人，纸上怎么就六个圈？','你把自己画哪儿了？','噢。就说我怎么从头到尾都不挡人。','拿我这枚瓶盖占个位。','就这儿吧。瓶盖朝上是正面，你别给我翻过去。');
  add(50,'从武行转来的群演','钟云雀拍戏时专演挨打倒地，落点一次不差。拍直拍却总在副歌最亮的地方低头，让出主角的脸。','林乃文把取景框转给她看，画面里只剩一截衣领。第二遍，钟云雀迎着镜头，一步也没退。',32,
    '你们那个回头，转过来以后眼睛看哪儿？我每次都先找落地垫。','看我手里这只筷子。','别晃啊，你一晃我就想躲。','看窗玻璃里的自己。','头一回看清我转过来什么样。再来一次。');
  add(63,'学戏出身的鼓手','金慧真小时候在戏班跟着父亲敲小锣。别人从一数到八，她总等一句锣鼓点才肯迈脚。',(''+Tide.byRole.tang.name+'老嫌她抢半拍。两人把鞋底和筷子敲到一起，才发现一个数起手，一个数落脚。'),69,
    '刚才师傅敲锅边那两下，听着像不像催场？','你敲开头，我接后两拍。','对咯！我爹在台下就这么催我上去。','换你来数一二三四。','一、二、锵……再给我一次。');
  add(32,'扛着相机的酒店接班人','林乃文家里开连锁酒店，寄一只镜头包也有司机代办。她舍得给人拍一百条，一轮到自己就低头调焦。','她把直拍交给钟云雀。镜头有些抖，却拍到她在等开机时偷偷唱的两句。她拦下了正要删片的手。',50,
    '我爸要看见这窗景，准得把食堂改成海景套房。来，坐窗边，我给你拍一张。','换我给你拍一张？','行啊。等等，头发是不是塌了？哎，你怎么就拍完了！','咱俩对着玻璃拍张合照。','你倒是等我把碗放下啊。拍得跟我给你送餐似的。');
  add(19,'剪自己直拍的站姐','段青禾给周岚拍过十几场巡演。解散夜的最后八秒，她镜头里只有周岚紧紧攥住麦克风的手。','剪初舞台花絮时，她认出了罗沫的声音。导出前，她先把两副耳机分别递给两位当事人。',1,
    '我以前剪视频，手一抖就把镜头切给队长。现在我自己也在队里了。','这次多留你自己两秒。','两秒够吗？我光找镜头就得三秒。','把全景留着吧。','对，左边那个人刚笑出来，我还挺想留的。');
  add(52,'配过童声的录音棚常客','盛乐言从小给动画配音。报到那天，大家认出了她的声音，没人能把声音和她的脸对上。','她替卢真录了三条开场白，最后两个人把台本翻过来，照着背面的外卖单聊了整整一分钟。',71,
    '我刚说了句「加份饭」，后面一桌都回头找那只会说话的猫。','用你平时的声音再说一次。','刚才就是。那只猫照着我配的。','那你点了什么？','鱼。你可别笑，我是真想吃。');
  add(70,'旧照相馆的学徒','童素宁在父母的照相馆帮忙，总能把客人逗笑。自己的入营照却绷着脸，因为父亲按快门前说了句「这回像个大人」。','林乃文架好自拍倒计时。她第一次没给别人摆姿势，赶在最后一秒挤进了画面。',32,
    '你一看镜头，嘴角就往左跑。是不是有颗牙还没长齐？','你笑一个，给我看看。','别拍！我右边也缺一颗。','来拍张不许笑的。','谁先笑谁去拿纸巾。你等等，我已经输了。');
  add(8,'在琴房等人的和声','顾瑛开口前总先按一个琴键。给合唱团伴奏太久，她习惯了等别人起头，试排群里却第一个发出了邀请。',('合练时'+Tide.byRole.lin.name+'忽然停下，顾瑛把后半句唱完。第二遍她自己数了四拍，把琴凳让给了汪雪梨。'),2,
    '你刚才哼的那句，最后一个字能不能拖长一点？我想试个音。','我拖住，你往上走。','就是这个！再唱一遍，我怕一会儿忘了。','这遍你先唱。','那我……好。别等琴了，听我吸气。');
  add(4,'把气口画进歌词的人','贝可给小剧场跑过字幕，每次换气都在词页上画斜线。她能帮一队人顺过难句，自己一紧张却连名字都一口气说完。','主题曲试排，她把自己的词页也交给顾瑛。对方只画了一刀，断在她的姓和名之间。',8,
    '我说慢点儿，你听听我在哪个字开始没气的。','先把名字慢慢说完。','邵，禹枝。还真能多喘一口。','你念，我在桌上划线。','等等，你划的是我的鸡蛋羹！');
  add(14,'船上唱歌的吉他手','喻知秋在渡轮上唱过两年。海风一大她就改调，进录音棚戴上隔音耳机，反倒找不着开头。','她拜托温蔓录一段开船的汽笛。最后进棚那遍，她摘下一边耳机，听队友踢了两下地板。',20,
    '坐这儿看得见船。你猜它靠岸之前，我还能把副歌唱几遍？','我给你计时。','别按表，看船尾那道白线就行。','这遍换我唱给你听。','行，我今天也买张靠窗的票。');
  add(38,'坚持唱低音的领唱','姚云屏变声前是童声合唱团的领唱。多年后再碰见旧同伴盛乐言，她还是先清了清嗓子，才敢叫人。','排到末尾，大家都去抢高音。她把谱子往下移了一行，给那句悬着的旋律添了一个低音。',52,
    '我一唱低声部，她们都说没听见。要不你站近点？','唱两遍，第二遍先别进。','听出差别了吧？第二遍下面空了一块。','我坐你对面听。','手放桌上。等下这个音，桌面会跟着振。');
  add(20,'拿录音笔跑岛的人','温蔓在县城电台剪过天气预报。上岛后收了半盘海浪、风扇和饭勺声，轮到自己报台名却录了十七次。','喻知秋来借汽笛，她把录音笔交了出去。回听才发现，最自然的一声「潮汐岛」录在她给人指路的时候。',14,
    '听，这声像不像开船？猜猜我在哪儿录的。','打饭师傅掀锅盖？','猜中了。锅盖后面是你在要汤。','录段真的海浪对比一下。','成。你替我挡挡风，别让话筒吃一嘴沙。');
  add(58,'婚礼上的救场歌手','何月弯跑过上百场婚礼，新郎一忘词，她立刻接歌。有次队友故意空了两拍，她一个人连副歌也包圆了。','排双人段时，她把麦克风背到身后，等到对方自己找回那句。散场后，罗沫约她再排一次。',90,
    '你要是忘词就抬一下眉毛。我接得特别快。','我挑眉的时候你等两拍。','好险。刚才那个「爱」都到我嘴边了。','你忘了词怎么办？','还真没人问过。那我把两边眉毛都抬起来。');
  add(74,'给夜班写歌的店员','崔月白值便利店夜班时在小票背面写词。纸放久了会褪色，她把最喜欢的四句夹在透明饭卡套里。','三公写歌前，她发现卡套里只剩最后一行。常来买热牛奶的麦嘉言倒背出了前三句。',89,
    '给我一个押「ang」的字，别又说什么远方、梦想。','食堂。','行。下一句就写你拿走我最后一颗鱼丸。','冰箱。','好，我值夜班听了一宿的就是它。');
  add(89,'散场后收线的人','麦嘉言做过巡演场务，习惯最后一个走。解散夜她在侧幕递出备用麦，记得接过去的那只手戴着黑色护腕。','罗沫又来帮她收线。麦嘉言把一卷胶带塞回箱子，指着台口催她快走。那边有人在等她开场。',90,
    '你们吃完都爱把耳机线拧成一团。下次上台前可有得解。','教我绕一下。','一圈顺，一圈反。学会了？那这副归你收。','这回我收，你先走。','头一次有人跟我说这话。行，台口见。');
  const byId=Object.fromEntries(people.map(p=>[p.id,p]));
  // 能翻到的档案与当日场景用同一张表。历史对话在独立的回忆页保留。
  function recalled(s,id){
    return !!(s.chats?.[id]?.length||s.preTalk?.[id]!=null||s.tableTalk?.[id]!=null||
      s.song?.tastes?.[id]!=null||s.roommates?.[id]?.pick!=null||s.song?.asked?.[id]);
  }
  function pages(s){
    const rows=S.roster(s);
    return [[1,'lin'],...rows].map(([day,id])=>({...byId[id],day,group:Roster.group(day)}));
  }
  const archived=s=>people.filter(p=>p.id!=='lin'&&!S.known(s,p.id)&&recalled(s,p.id));
  function newcomer(s){
    const d=S.day(s);
    if(s.phase!=='field'||s.night||d===1)return;
    return S.roster(s).find(([when,k])=>when===d&&S.here(s,k))?.[1];
  }
  // 靠窗留给刚认识的人。没有新人时，轮到另一位在营同学。
  function guest(s,day,occupied=[]){
    const list=S.roster(s).map(([,id])=>id);
    const repeat={10:'p090',12:'p001',13:'p089',21:'p019',67:'p001',70:'p090'};
    const picks=[newcomer(s),day===1?'p071':repeat[day],...list.slice(day%list.length),...list.slice(0,day%list.length)];
    return picks.find(id=>id&&list.includes(id)&&!occupied.includes(id)&&S.here(s,id));
  }
  function seating(s){
    const day=S.day(s),front=Pre.visitors(s,'meal')[0]?.id;
    const friend=s.unit.find(id=>S.known(s,id)&&S.available(s,id))||['xu','tang','chen','zhou'][day%4];
    const ids=[...new Set([front,friend,'zhou','p015','p071','xu','tang','chen'])].filter(id=>id&&S.available(s,id));
    const window=guest(s,day,ids.slice(0,1));
    return {window,seats:ids.filter(id=>id!==window).slice(0,3)};
  }
  function location(s,id){
    if(s.phase!=='field'||s.night||!S.known(s,id)||!S.here(s,id))return;
    const waiting=S.day(s)===1&&s.arrival&&s.arrival!=='met';
    if(S.guest[id]&&S.available(s,id)&&!waiting){
      const entry=S.guest[id].at,room=entry==='camera'?'dance':entry;
      return {room,spot:id,title:({vocal:'声乐室',dance:'练习室',dorm:'603 寝室'})[room]};
    }
    if(id==='p015'||id==='p071')return {room:'dorm',spot:id,title:'603 寝室'};
    for(const place of ['studio','dorm']){
      const seat=Pre.visitors(s,place).find(q=>q.id===id);
      if(seat)return {room:place==='dorm'?'dorm':seat.key==='piano'?'vocal':'dance',spot:id,title:seat.key==='piano'?'声乐室':'603 寝室'};
    }
    const {window,seats}=seating(s);
    if(window===id||seats[0]===id)return {room:'meal',spot:window===id?'windowChat':'lunchChat',title:'食堂 · 窗边桌'};
  }
  function prompt(s,id){
    const p=byId[id];
    if(!p||id==='lin'||!S.known(s,id)||!s.league.people[id]?.active)return null;
    const pick=s.tableTalk?.[id];
    if(pick===0||pick===1)return {...p,ask:p.choices[pick][1],choices:[]};
    const line=Pre.table(s,id);
    if(line)return {...p,ask:line};
    if(id==='p001'&&s.tableTalk?.p090===0)return {...p,ask:'罗沫说你听了她唱的开头。刚才我把词页给她，她把最后一句上的圈划掉了。'};
    if(id==='p001'&&s.tableTalk?.p090===1)return {...p,ask:'你给罗沫数的那四拍，她今天练了半小时。我给她留的最后八秒，她一遍都没碰。'};
    return p;
  }
  function reply(s,id,pick){
    const row=prompt(s,id);
    if(!row||![0,1].includes(pick)||!row.choices.length)return false;
    if(!s.tableTalk||typeof s.tableTalk!=='object'||Array.isArray(s.tableTalk))s.tableTalk={};
    s.tableTalk[id]=pick;
    return true;
  }
  const photo=r=>r.id==='lin'?C.bio.lin.image:StarWelcome.photo(r.no)||'Web/Album/'+r.no+'.webp';
  const avatar=r=>`<span class="portrait"><img src="${photo(r)}" alt=""></span>`;
  function album(P,selected='',history=false){
    const today=S.day(P.s),past=archived(P.s);
    const rows=history?past.map(p=>({...p,group:'往期聊天'})):pages(P.s);
    const sectionNames=[...new Set(rows.map(p=>p.group))];
    const fresh=newcomer(P.s);
    const met=r=>recalled(P.s,r.id);
    const active=rows.find(p=>p.id===selected)||rows.find(p=>p.id===fresh)||rows[0];
    const arrow=CampHUD.icon('right');
    P.ui.list(`<section id="mates" aria-label="岛上同学录">
      <aside>
        <h2><img src="Web/mark.svg" alt="">${history?'往期回忆':'岛上同学录'} <small>${history?rows.length:rows.length-1} 位</small></h2>
        <nav class="roster" aria-label="学员名单">${sectionNames.map(name=>`
          <h3>${name}</h3>${rows.filter(r=>r.group===name).map(r=>`
            <button data-no="${r.no}" tabindex="-1" ${!P.s.league.people[r.id].active?'data-left':''} ${met(r)?'data-chat aria-description="有聊天回忆"':''}>${avatar(r)}<span>${r.name}</span><i>${r.id==='lin'?'我':r.id===fresh?'<em>新</em>':r.no}</i></button>`).join('')}`).join('')}
          ${past.length?'<button class="archiveSwitch">'+(history?'返回本季同学录':'查看往期回忆')+'　›</button>':''}
        </nav>
      </aside>
      <article aria-live="polite"></article>
    </section>`);
    const box=document.getElementById('mates'),bio=box.querySelector('article');
    const list=[...box.querySelectorAll('.roster button[data-no]')];
    function selectTab(tab){
      for(const b of bio.querySelectorAll('[role=tab]')){
        const active=b===tab;
        b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;
        document.getElementById(b.getAttribute('aria-controls')).hidden=!active;
      }
      tab.focus({preventScroll:true});
    }
    function open(r){
      const other=rows.find(x=>Number(x.no)===r.link),p=P.s.league.people[r.id];
      const here=!history&&location(P.s,r.id);
      const where=here?'今天在'+here.title+'，点这里找她':'';
      const text=r.id==='p090'&&!S.known(P.s,'p001')&&!history?
        '她在后排伴舞三年，解散夜替队长唱了最后八秒。陪队长去面试那天，导演听到了门外的歌声，打开门，请她也进来试唱。':
        r.id==='p038'&&!S.known(P.s,'p052')&&!history?
        '姚云屏变声前是童声合唱团的领唱。别人都去试高音，她把谱子往下移了一行，给那句悬着的旋律添了一个低音。':r.story;
      const known=line=>!people.some(q=>line.includes(q.name)&&!rows.some(v=>v.id===q.id));
      const scene=at=>at&&known(r.scene)?r.scene:'';
      const title=history?'往期聊天':r.id==='lin'?'我的档案':today===r.day&&r.day>1?'今天登场':'第 '+r.day+' 天登场';
      const stage=history||typeof FirstEpisode==='undefined'?'':FirstEpisode.appearance(P.s,r.id);
      const mood=P.s.bond?.[r.id];
      const still=StarWelcome.still(r.no)||photo(r);
      const memory=Pre.recalled(P.s,r.id),talks=CampStories.memories(P.s,r.id);
      const atTable=r.choices[P.s.tableTalk?.[r.id]];
      const pair=([question,line])=>`<div class="exchange">
        <p class="mine"><b>${Tide.byRole.lin.name}</b><span>${question}</span>${avatar(byId.lin)}</p>
        <p><b>${r.name}</b>${avatar(r)}<span>${line}</span></p></div>`;
      const street=CampSongTalk.notes(P.s).find(x=>x.id===r.id);
      const dorm=CampRoommates.memories(P.s,r.id);
      const tip=street?.reply?[street.reply,street.text]:P.s.song?.asked?.[r.id]&&street?['你觉得我先练什么？',street.text]:null;
      const messages=(tip?pair(tip):'')+dorm.map(pair).join('')+talks.map(t=>pair([t.question,t.line])+(t.reply?pair(t.reply):'')).join('')+
        (memory?pair(memory):'')+(atTable?pair(atTable):'');
      for(const b of list){
        const on=b.dataset.no===r.no;
        b.setAttribute('aria-pressed',String(on));b.tabIndex=on?0:-1;
      }
      const tabs=!!messages;
      bio.innerHTML=`<figure data-id="${r.id}">
          <img class="still" src="${still}" alt="${r.name}">
          <figcaption>
            <div class="rank"><i>Nº ${r.no}</i> 初始粉丝排名</div>
            <h2>${r.name}</h2>
            <div class="info">${p.age} 岁<span>${p.active?'在营':'已离营'}</span>${mood!=null&&!history?'<span>♥ '+mood+'</span>':''}</div>
          </figcaption>
        </figure>
        <div class="pages">
          <header ${tabs?'role="tablist" aria-label="档案内容"':''}>
            ${tabs?`<button id="bioTab" role="tab" aria-controls="bioStory" aria-selected="true">人物故事</button>
              <button id="chatTab" role="tab" aria-controls="bioChat" aria-selected="false" tabindex="-1">聊天回忆</button>`:'<h3>人物故事</h3>'}
          </header>
          <section id="bioStory" ${tabs?'role="tabpanel" aria-labelledby="bioTab"':'aria-label="人物故事"'}>
            <div class="pagescroll" tabindex="0">
              <div class="when">${title}${!history&&here?'　·　'+here.title:''}</div>
              <h4>${r.role}</h4>
              ${stage?`<div class="when">初舞台　${stage}</div>`:''}
              <p>${text}</p>
              ${scene(atTable)?`<p class="after">${r.scene}</p>`:known(r.ask)?`<blockquote>${r.ask}</blockquote>`:''}
            </div>
            <div class="mateActions">
              ${other?`<button class="linked" data-no="${other.no}">${avatar(other)}<span>翻到 <b>${other.name}</b> 那一页</span>${arrow}</button>`:''}
              ${here?`<button class="findMate" data-find="${r.id}" aria-label="${where}">去找她 ${arrow}</button>`:''}
            </div>
          </section>
          ${tabs?`<section id="bioChat" class="pagescroll" role="tabpanel" aria-labelledby="chatTab" hidden tabindex="0">${messages}</section>`:''}
        </div>`;
      const chosen=box.querySelector('.roster [aria-pressed=true]');
      chosen.focus({preventScroll:true});
      chosen.scrollIntoView({block:'nearest'});
    }
    // Keep keyboard navigation inside the active roster and tab strip.
    box.onkeydown=e=>{
      const index=list.indexOf(e.target);
      if(index>=0&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
        e.preventDefault();
        const n=e.key==='Home'?0:e.key==='End'?list.length-1:index+(e.key==='ArrowDown'?1:-1);
        open(rows[Math.max(0,Math.min(list.length-1,n))]);
      }else if(e.target.matches('[role=tab]')&&['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();selectTab(bio.querySelector('[aria-selected=false]'));
      }
    };
    box.onclick=e=>{
      if(e.target.closest('.archiveSwitch'))return album(P,'',!history);
      const find=e.target.closest('[data-find]');
      if(find&&!history){
        const target=location(P.s,find.dataset.find);
        if(target){P.ui.close();P.life.go(target.room,target.spot)}
        return;
      }
      const tab=e.target.closest('[role=tab]');if(tab)return selectTab(tab);
      const button=e.target.closest('[data-no]');
      const next=button&&rows.find(r=>r.no===button.dataset.no);
      if(next)open(next);
    };
    open(active);
  }
  return {groups,people,byId,avatar,pages,archived,newcomer,guest,seating,location,prompt,reply,album};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampClassmates;
