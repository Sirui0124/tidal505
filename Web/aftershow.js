/* 播出时的选看片段。只读已经发生的事，回看时不抽随机数、不重算顺位。 */
'use strict';
const CampAftershow=(()=>{
  const G=typeof CampSongs==='undefined'?require('./songs.js'):CampSongs;
  const lin=('047　'+Tide.byRole.lin.name+''),zhou=('022　'+Tide.byRole.zhou.name+''),egg='靠窗那位　·　老观众';
  const line=(pic,who,text)=>({pic,who,text});
  const scene=(label,title,...lines)=>({label,title,lines});
  // 初舞台随节目单一起回看。不能用后来的组队、好感或淘汰状态改写这一天。
  function debut(s,ending){
    const r=s.reports[0],song=r.song.id;
    if(ending.key==='three')return scene(('陪'+Tide.byRole.zhou.name+'再找一遍'),'倒回去十秒',
      line('closing2',zhou,'你看，这里闪了一下。还有这儿，最左边这只手，是你的吧？'),
      line('afterair1',lin,(''+Tide.byRole.zhou.name+'，那手上戴着你的表。再往前倒十秒，连你整个人都出来了。')),
      line('closing0',zhou,'……那不找了。你把手机给我，我给你录。三分钟也行，三十分钟也行。'));
    if(ending.key==='missing'||ending.key==='waiting'){
      if(s.errand?.state==='done'&&s.errand.deal==='shoot')return scene('看看林乃文拍的那条','那天换来的直拍',
        line('closing1','032　林乃文','哎，你第一天帮我拿包，我给你拍的那条还在。要看吗？'),
        line('afterair1',lin,'还好当时没拿你那两百。你能把整条都留给我吗？'),
        line('closing1','032　林乃文','早给你存了。想重拍也行，这回包我自己拎。'));
      return scene(('问'+Tide.byRole.zhou.name+'记不记得'),'没播的那段',
        line('closing2',lin,'要是没去现场，谁知道我还'+(song==='tide'?'跳了那个转身':'唱了那一句')+'啊？'),
        line('closing2',zhou,({tide:'我知道。你落地正好踩在那条白线上。',lamp:'我知道。你说完晚安，台下有人也回了你一句。',window:'我知道。唱到「看台」你还看了我一眼。'})[song]),
        line('closing1',zhou,'来，把手机给我。你再来一遍，咱俩给家里人录个完整版。'));
    }
    if(ending.key==='lights')return scene(('听听'+Tide.byRole.zhou.name+'录到了什么'),'发给妈妈的录音',
      line('closing0',lin,('妈，刚才那条太吵了，'+Tide.byRole.zhou.name+'说再给你录一条。')),
      line('closing1','妈妈　·　语音','不用啦。你先替我谢谢那几个拍床板的孩子。'),
      line('closing1','妈妈　·　语音','你走那天，我还怕你到了岛上，连个一起吃饭的人都找不着。'));
    if(ending.key==='crowd')return scene('问问夏姐','妈妈已经看过了',
      line('afterair0',lin,'我妈知道啊。我给她发了播出时间，她回了个大拇指。'),
      line('closing1','夏姐','你再看看你妈的头像。她把你站在台上的照片换上去了。'),
      line('afterair0',lin,'我点开大图。她连电视机一起拍进去了。屏幕上还能看见她举着手机的影子。'));
    if(ending.key==='once')return scene('问问叔叔爱听哪句','隔着一张饭桌',
      line('afterair1',egg,'我问了。我爸说他整首都会，还嫌你今天唱得快。'),
      line('closing1',lin,'叔叔也看我直播？你怎么从来没跟我说过？'),
      line('afterair1',egg,'我也刚知道啊！她说我天天吃饭拿手机外放，隔着一张桌子，听了三年了。'));
    return scene('看看下面的回复','老观众来了',
      line('afterair1',egg,('有人问我怎么认识'+Tide.byRole.lin.name+'的。说出来你别笑，当年我就是想知道，她怎么每次都挑靠窗那排坐。')),
      line('closing1',lin,'那儿有个倒影啊。我一抬头，就能看见有人跟着我小声唱。'),
      line('afterair1',egg,'那给我留个位置。等你下回开播，我还坐第一排。'));
  }
  function theme(t){
    const shot={
      前排:[('我还在最后一排找自己，'+Tide.byRole.zhou.name+'伸手挡住了屏幕最前面那个人。'),'找不着了吧？松手你就找着了。','你松开。好不容易站一回前排，我得看看我头发乱没乱。'],
      中排:['大伙儿挤在一块儿看考核录像。我刚找到自己，前排就把手举起来了。','看中间。唱到“海风”的时候，从两条胳膊中间探出来那个。','找着了。怪不得老师喊了三遍“手打开”，原来是在救我。'],
      后排:[('《第五拍》放完一遍，我还没找着自己。'+Tide.byRole.zhou.name+'把进度条往回拖了一点。'),'看最后一排，靠右。大家转过去，你就露出来了。','停！这张挺好。头发甩起来，我都快跟前排一样高了。']
    }[t.result.slot];
    return scene('一起看考核录像','你在哪一排？',
      line('closing1',lin,shot[0]),line('closing2',zhou,shot[1]),line('closing1',lin,shot[2]),
      line('closing0',zhou,t.submission?'你交的那段'+t.submission+'试音，我在隔壁都听会了。等片头出来，咱俩再听听有没有你。':'给你截好了。发给你妈的时候把第几排也写上，省得阿姨跟你一样，找完整首歌。'));
  }
  function group(s,r){
    const team=r.team||[],mate=team.find(id=>id==='chen')||team.find(id=>id!==r.lead)||team[0];
    const cast=s.league.people,name=id=>cast[id]?.name||'队友';
    const who=mate?name(mate):'队友';
    const chen=s.errand?.state==='done'&&s.errand.deal==='cash'?'上回两百块，你帮我把包拎来了。今天我再出两百，谁能找张咱仨都睁着眼的？':
      s.errand?.deal==='shoot'&&s.errand.state==='done'?'上回给你拍直拍，你一个人多好挑啊。现在得等三个人一块儿睁眼。':
      '我爸要拿咱仨的合照去酒店大堂放。谁截的这张？我还打着哈欠呢！';
    const quip={chen,zhou:'我就知道。初中拍毕业照你也这样，一说别眨眼，你就使劲眨。',tang:'脚都齐了，眼睛怎么就不能一块儿睁着？',
      xu:'我刚才听了三遍咱仨的和声。你俩一直在看谁闭眼了？',p001:'以前拍团照，我最怕摄影师说最后一张。那意思是还得来十张。',
      p090:'以前我跳伴舞，能截到半张脸就不错了。这回我得好好挑挑。'};
    const center=r.lead==='lin'?'我站在正中间，眼睛闭得严严实实。':
      r.lead?name(r.lead)+'站中间，笑得眼睛都没了。我在旁边，嘴还张着。':'画面里我刚好闭上眼，另外两个人倒是挺帅。';
    return scene('和队友看节目','三个人的合照',
      line('booth3',lin,'《借半边耳机》播到副歌，我们三个轮流按暂停，想截张合照。'+center),
      line('closing1',who,quip[mate]||'再往前倒两秒。咱仨都看着镜头，还没人来得及眨眼。'),
      line('closing1',lin,r.seconds<6?'正片里找不到第二张了。算了，看着挺好笑的，就这张吧。':'等我挑出一张都睁眼的，群头像已经换成了第一张。'),
      line('closing1',who,'照片给我也发一份吧。等公布完排名，还不知道咱仨能不能再站一块儿。'));
  }
  function windowSong(){
    return scene('听听楼下的录音','窗户开大点儿',
      line('closing1',lin,'《借我一晚》播完，妈妈发来一条语音。点开全是风声，过了一会儿，有人在底下喊我。'),
      line('afterair1','楼下的邻居','楼上的！你不在家，我还真不习惯。刚看完节目，又想喊你开窗了。'),
      line('closing1','妈妈','我让她上楼来录，非不肯。说她站楼下喊，你才知道她是谁。'),
      line('closing3',lin,'我把手机伸到窗外，冲楼下唱了一句。没等我唱完，底下先传来一句“哪间寝室的？要熄灯了！”'));
  }
  function second(song){
    if(song==='window')return windowSong();
    return scene('翻翻观众留言','那条路装灯了',
      line('closing1',lin,'《等潮水写完》播完，评论里多了一段十几秒的视频。镜头一直对着一条小巷。'),
      line('afterair2','观众留言',(''+Tide.byRole.lin.name+'，以前我下夜班不敢走这条路，在你直播间点过歌。给你看看，现在路灯修好了。')),
      line('afterair2','视频里的声音','妈，你站这儿干吗？灯都亮了。'),
      line('afterair2','观众的妈妈','我知道啊。今天早点下班，想跟你一块儿走。'),
      line('closing1',lin,'我把视频倒回去。镜头快到家门口时，地上的两道影子挨到了一块儿。'));
  }
  function third(s,r,song){
    if(s.idea&&r.stage==='both')return scene('听听那段浪声','录进去的那一嗓子',
      line('booth3',lin,'有人把三公的前奏放慢了四倍。还真听得见，浪声里夹着一句“往后站”。'),
      line('closing1',lin,'我戴上耳机，找出那天在栈桥录的原声。再往后放两秒，还有一句。'),
      line('booth2','栈桥录音　·　船工','姑娘，往后站！浪上来了！哎哟，这一鞋的水……'),
      line('booth1',lin,'我那天回去，拿吹风机吹了半小时的鞋。明早得去趟栈桥，告诉大叔他也上电视了。'));
    if(s.idea)return scene('听听没用上的录音','还有一个版本',
      line('booth3',lin,'节目组问我，去栈桥录了那么久，最后怎么没把浪声放进歌里？'),
      line('booth2',lin,r.stage==='vocal'?'我试过。浪一打过来，我第一句就听不清了。':'试排的时候，我老跟着海浪跳。浪可不管鼓点在哪儿。'),
      line('closing1',lin,'我把那段录音寄给了妈妈。她说，岛上晚上原来这么吵，你睡得着吗？'),
      line('closing1',lin,'我回她：“睡得着。我们寝室还有人说梦话呢，比这响多了。”'));
    if(song==='window')return windowSong();
    return scene('翻翻初中班群','谁还记得那次小剧场演出',
      line('closing1',lin,'《反向开场》刚播完，初中班群里就有人翻出了小剧场演出录像。那次音响坏了，台下乱成一团。'),
      line('afterair1','初中同学',(''+Tide.byRole.lin.name+'，当年你跳到一半怎么又接上了？我在最后一排，什么都没听见。')),
      line('closing1',lin,(''+Tide.byRole.zhou.name+'在底下给我数拍子。你把声音开大点，视频里喊得最响的就是她。')),
      line('closing1',(''+Tide.byRole.zhou.name+'　·　班群'),'各位，你们能不能也转一下今晚的？我同桌这回自己跳完了。'));
  }
  function final(s){
    const letter=s.moments?.find(m=>m.kind==='mail');
    const supper=letter?.index===0?'你欢迎过的那三根葱，今晚该下锅了。':letter?.index===1?'放心，葱早挪到厨房了。你的键盘好好的。':'你小时候嫌我切得粗，这回给你切细点儿。';
    return scene('看后台的那段视频','明天想吃什么',
      line('booth0',lin,s.finale?'《洗两张》唱完，导演叫住我。“你在许愿池给老观众录了段话，有人回你了。”':'《洗两张》唱完，导演把我叫到一边。“公布名单前，给你看段家里录的视频。”'),
      line('booth2',lin,'镜头晃了几下，正对着家里那口锅。我妈的声音从画面外头传来。'),
      line('booth2','妈妈　·　视频','我问你明天吃什么，你说还不知道明天在哪儿。那我先把面擀好，等你回来再煮。'),
      line('booth1','妈妈　·　视频',supper),
      line('booth1',lin,'外面催我回台上。我把手机还给导演，又折回去。“能帮我回一句吗？妈，我要两个蛋。”'));
  }
  // 原来的第二条弹幕会认出玩家的行李。第一条跟着本期实际播出的舞台走。
  function comments(s,r){
    if(!s.idx||r.scandal)return r.comments;
    let text;
    if(r.seconds<6)text=[null,'我才刚把中间那个人认出来，怎么就切走了？','刚才谁看到 047 了？能发个时间吗？',('蹲个'+Tide.byRole.lin.name+'的单人直拍，这几秒实在看不够。'),'最后一期了，再给她几秒吧。'][s.idx];
    else if(s.idx===1){
      const first=s.reports[0];
      text=first?.seconds<=3?'第一期我只见过她三秒，今天总算把脸跟名字对上了！':
        r.lead==='lin'?'上期还在找 047，今天站在正中间，一眼就看见了。':
        r.chemistry>=3?'副歌那儿她们仨互相看了一眼，我倒回去看了三遍。':
        r.stage==='dance'?'唱到“半步”，我跟着往前迈了一步，差点踢翻茶几。':'开头那句是谁唱的？声音好熟，我肯定在哪儿听过。';
    }else if(s.idx===2){
      text=G.track(s)===0?'听到“你接着唱”，我真对着电视唱了半句。':'下夜班的公交上听这首，今天刚好赶上末班车。';
    }else if(s.idx===3){
      text=s.idea&&r.stage==='both'?'等会儿，浪声里是不是有人在喊“往后站”？':G.track(s)===0?'她留的那一拍，我跟楼上邻居一块儿接了。':'音乐一停，我手里的筷子还在敲碗。';
    }else if(s.idx===4){
      text=s.finale?'许愿池那段话收到了。八点来点歌的老几位，今天都在呢。':'她发停播通知那天，我还以为第二天就能点歌了。一等就是九十天。';
    }
    return [text||r.comments[0],...r.comments.slice(1)];
  }
  function program(s){
    if(s.theme?.active)return theme(s.theme);
    if(!s.idx)return;
    const r=s.reports.at(-1),song=G.songs.find(q=>q.track===G.track(s))?.id;
    if(r.scandal)return scene('看看没读完的留言','被顶上来的那一句',
      line('booth2',lin,'节目刚播完，我翻了半天评论，没找到几条聊歌的。倒是有个头像，我一眼就认出来了。'),
      line('closing1','老观众',r.scandal===2?'那天连麦的女孩后来还唱歌吗？我问了好几次，你一直没回。':'道歉我看了。你说你以后会改，我还想再看看。'),
      line('booth2',lin,'她以前每晚八点都来点歌。有时候忙，打个“1”就走。我以为她今晚不会来了。'),
      line('booth2','老观众','我在听。投票的事，让我再想想。'));
    if(s.idx===1)return group(s,r);
    if(s.idx===2)return second(song);
    if(s.idx===3)return third(s,r,song);
    if(s.idx===4)return final(s);
  }
  return {debut,program,comments};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampAftershow;
