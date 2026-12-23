/* 《听得见吗》 初舞台现场。这里保存剪辑表、对白和只读分支，不执行计票。 */
'use strict';
const FirstEpisode=(()=>{
  const R=typeof IslandRatings==='undefined'?require('./ratings.js'):IslandRatings;
  const G=typeof CampSongs==='undefined'?require('./songs.js'):CampSongs;
  // 时间码统一使用整首音源中的秒数。「现场」和「全曲」共用一份原曲、歌词和镜头。
  const acts=[
    {
      title:'楼上楼下',agency:'潮声剧场',kind:'三人和声',genre:'校园放克',track:19,sec:229.11,tail:140,soloEnd:'口哨与吉他　 /　尾奏',
      members:['zhou','p002','p071'],colors:['#ffdb83','#25452d'],start:88.68,end:125.36,
      cover:'desk0',spot:'desk3',card:'给谁留的位子？',
      images:[[0,'desk0'],[90.62,'relay0','汪雪梨　低声部'],[95.02,'desk1',(''+Tide.byRole.zhou.name+'　领唱')],[100.24,'seats0',('选手席　'+Tide.byRole.lin.name+'')],[103.2,'desk2','三人和声'],[107.9,'desk3','卢真　接唱'],[112,'desk1'],[116.94,'desk2'],[122.75,'seats0']],
      notes:[[8.48,"铃响以前 你先敲两下"],[12.84,"我把答案 藏在鞋底下"],[17.48,"老师说最后一班车快开啦"],[21.56,"谁还在练 那句开场白"],[25.68,"我把书包 往旁边一挪"],[30.04,"你一屁股 坐回了从前"],[34.96,"风从窗缝里 吹进那年"],[42.32,"楼上楼下 留个位子给你来"],[46.92,"一人一只耳机 把夏天拆开"],[51.04,"你唱错的半拍 我到今天还没改"],[55.96,"窗外那棵树 快长到天台"],[69.56,"桌角的字 被橡皮擦坏"],[73.96,"谁的口哨 绕过了看台"],[78.56,"你说等你真有一回站上台"],[82.68,"我得装作 刚好路过来"],[90.88,"你往哪儿看"],[95.2,"我在这儿啊"],[103.36,"楼上楼下 留个位子给你来"],[108.04,"一人一只耳机 把夏天拆开"],[112.12,"你唱错的半拍 我到今天还没改"],[117.04,"这回换我 先为你喝彩"],[129.28,"楼上楼下"],[139.12,"我还在"]],
      question:'等一下。你们三个人，怎么只搬了两张课桌？',
      who:('022　'+Tide.byRole.zhou.name+''),answer:('另一张得留给搭档。她在后台敲桌子，敲走我三支笔。'+Tide.byRole.lin.name+'，还欠着呢！'),
      praise:'你把空位留给了搭档，唱到「你来」的时候，全场人都想坐下。',
      lesson:'递耳机的时候，你在看她。唱「你来」的时候，抬头看看后排。那儿也有人等着呢。',
      focus:(''+Tide.byRole.zhou.name+'递出的耳机'),hint:'对着一个人唱',aside:('以前我开播，屏幕上有几个人，我就想唱给几个人听。'+Tide.byRole.zhou.name+'把耳机递过来，我才想明白，先唱给一个人听也行。'),
      echo:(''+Tide.byRole.zhou.name+'把一边耳机递出去时，我真以为她能从台上递到我手里。')
    },{
      title:'开扇风来',agency:'边界文化',kind:'五人齐舞',genre:'电子舞曲',track:20,sec:226.12,tail:146,soloEnd:'五人齐舞　 /　器乐段',
      members:['tang','p015','chen','p036','p050'],colors:['#ffb263','#572d16'],start:51.48,end:82.12,
      cover:'line0',spot:'relay1',card:'谁让出了正中间？',
      images:[[0,'line0'],[52.72,'line3',(''+Tide.byRole.tang.name+'　领舞')],[57.3,'line2'],[61.29,'line0'],[65.12,'line1'],[67.05,'seats1',('选手席　'+Tide.byRole.lin.name+'')],[68.96,'line0','五人合唱'],[70.34,'line1'],[71.78,'relay1','贺遥　换位'],[77.2,'line2']],
      notes:[[7.12,"左脚 右脚 停"],[15,"最后一班地铁关了门"],[18.56,"黑玻璃里站了五个人"],[22.4,"谁把走廊借我当练习室"],[26.2,"鞋底先替我打了个响指"],[31,"你往左 我就往右闪"],[34.76,"借你半个肩 转个弯"],[38.6,"再快一点 能不能跟上"],[41.44,"看影子贴着影子往前赶"],[45.24,"红灯还要等几秒"],[52.84,"数到三 我们就倒着跑"],[61.44,"开扇风来 停"],[63.56,"心跳过了界"],[65.24,"开扇风来 停"],[67.64,"鞋尖差一点"],[69.05,"开扇风来　停！"],[71.92,"换你站在 我的正中央"],[78.88,"最后两拍 留给谁"],[106.4,"我往后退 你别退"],[114.8,"开扇风来 停"],[116.88,"心跳过了界"],[118.56,"开扇风来 停"],[120.76,"鞋尖差一点"],[122.38,"开扇风来　停！"],[125.52,"这条白线 现在是起跑线"],[139.04,"左脚 右脚 停"]],
      question:(''+Tide.byRole.tang.name+'，最后两拍你往后退了。怕踩线？'),
      who:'015　贺遥',answer:'排练那天我说，站中间到底是什么感觉啊？她把我拽过去，说，自己试。刚才是我第一次没往回躲。',
      praise:(''+Tide.byRole.tang.name+'，你收住了，后面那个人才冲得出来。这次五双鞋落地，我只听见一声。'),
      lesson:(''+Tide.byRole.tang.name+'，你退得很干脆。换位以后别回头找人。后面那两拍，你也得把眼神给出去。'),
      focus:(''+Tide.byRole.tang.name+'退后的两拍'),hint:'鼓停了也能站稳',aside:(''+Tide.byRole.tang.name+'往后一退，我才看清后面还站着谁。刚才问那句话的时候，我也想往后退半步，听听台下。'),
      echo:(''+Tide.byRole.tang.name+'让出中间那一步，比前面跳了一整段还抢眼。')
    },{
      title:'别挂',agency:'青梧音乐',kind:'个人独唱',genre:'钢琴 R&B',track:21,sec:116.1,
      members:['xu'],colors:['#d0dcff','#303852'],start:77.32,end:114.92,
      cover:'note0',spot:'relay2',card:'琴先停，人别停',
      images:[[0,'note0'],[78.22,'note1'],[81.76,'note3','顾瑛　独唱'],[85.72,'note0'],[88.2,'note2'],[92.08,'seats2',('选手席　'+Tide.byRole.lin.name+'')],[94.73,'note2'],[99.01,'note3'],[104.2,'note1'],[108.23,'note2']],
      notes:[[11.84,"琴房的钥匙 在第三块砖底下"],[18.32,"我总是最早到 最后一个回家"],[24.8,"替你把调子 从冬天降到盛夏"],[31.28,"轮到我开口 倒忘了唱哪一行"],[38.36,"习惯了在你呼吸的地方"],[42.04,"轻轻垫上一句话"],[47.6,"别挂 就一个音"],[50.08,"让我听见自己的声音"],[54.08,"你先别开口 先别着急"],[56.72,"我想一个人 把这句唱到底"],[60.92,"琴凳往右挪 给谁空出的位置"],[63.52,"门外的脚步声 停了又离去"],[66.64,"我把你的名字 从谱子上折起"],[69.84,"才看见我的名字 也在这里"],[78.44,"这一次 先别弹琴"],[85.88,"别挂 就一个音"],[88.24,"让我听见自己的声音"],[92.2,"你先别开口 先别着急"],[94.84,"我想一个人 把这句唱到底"],[99.04,"这次"],[108.4,"换你来听"]],
      question:'你每次开口前，右手都要去找那个音。站到琴旁边来，能不能再唱最后一句？',
      who:'008　顾瑛',answer:'这次……换你来听。\n刚才我手都抬起来了。琴隔这么远，幸好没够着。',
      praise:'没碰琴那一句，音准还在，字也松开了。以后轮到你唱，别老给别人让位置。',
      lesson:'站起来以后，第一口气晃了。最后那个「听」倒落得很稳。回去从这一个字往前练。',
      focus:'顾瑛悬着的手',hint:'别急着接下一句',aside:'顾瑛放下手以后，台下安静了好久。以前直播间一安静，我就赶紧说下一句。今天我想再多等一会儿。',
      echo:'顾瑛把手放下来的时候，台下一把椅子都没响。'
    },{
      title:'静音键',agency:'航迹文化',kind:'六人合唱',genre:'流行摇滚',track:22,sec:163.86,
      members:['p001','p090','p089','p019','p004','p052'],colors:['#f2d4ff','#453257'],start:108.05,end:143.7,
      cover:'eight0',spot:'relay3',card:'这回，她站在灯下',
      images:[[0,'eight0'],[109.14,'eight1','周岚　领唱'],[112.83,'eight2','罗沫　接唱'],[117.85,'eight0','六人合唱'],[121.25,'seats3',('选手席　'+Tide.byRole.lin.name+'')],[123.25,'eight1'],[127.4,'eight2'],[129.45,'eight3'],[135.3,'eight0'],[138.66,'eight3']],
      notes:[[11,"旧场馆 还在拆最后一排座位"],[16.6,"我绕到背面 看见了你"],[22.24,"你把黑色护腕 退到手心"],[27.12,"说刚才的烟火 沾了一点灰"],[34.12,"幕布外 那些人喊的是谁"],[39.72,"我站在暗处 数着呼吸"],[45.92,"一声 两声 还剩最后一句"],[51.12,"你转过身 把话筒递给我"],[58.4,"灯一盏一盏熄灭"],[64.16,"你一步一步往回"],[71.72,"静音键 谁还在听"],[77.16,"台下的人 已经走尽"],[83.28,"静音键 还有一句"],[89.08,"这次我想 唱出你的姓名"],[109.32,"听得见吗"],[112.96,"我在"],[118,"静音键 我还在听"],[123.44,"台下的风 吹过空椅"],[129.56,"静音键 还有一句"],[135.4,"这次我们 并肩唱到天明"],[149.2,"灯都熄了"],[153.52,"我在"]],
      question:'周岚，刚才你往后看了好几次。在等谁？',
      who:'001　周岚',answer:'等她。上个团散场那天，我突然唱不出声。最后八秒，替我唱完的人站在侧幕里。今天你们能看清了，她叫罗沫。',
      praise:'最后这句，从一个人到六个人，谁都没把那声「我在」盖掉。这就叫合唱。',
      lesson:'你们都在等她接那一句。等得太久，第一排空了。罗沫，下次敢不敢自己起头？',
      focus:'罗沫的那声「我在」',hint:'让台下也能回答',aside:('我在等「我在」那两个字。可'+Tide.byRole.zhou.name+'一喊「听得见」，我就笑了。她从来不按我的词儿接。'),
      echo:'她只唱了两个字。一屋子人都坐直了，我也跟着坐直了。'
    }
  ];
  TidalAudio.adapt(acts);
  const guests=acts.flatMap(a=>a.members);
  const companies=Object.fromEntries(acts.flatMap(a=>a.members.map(id=>[id,a.agency])).concat([['lin','夏姐工作室']]));
  const board=s=>R.guestGrades(s.league,guests);
  const first=s=>s.reports?.[0]?.idx===0&&s.reports[0].audience&&s.reports[0].song?.values?s.reports[0]:null;
  function appearance(s,id){
    if(!first(s))return '';
    if(id==='lin')return companies.lin+'　·　《'+first(s).song.title+'》';
    const act=acts.find(a=>a.members.includes(id));
    if(!act||!(s.episode?.seen&(1<<acts.indexOf(act))))return '';
    return act.agency+'　·　《'+act.title+'》';
  }
  // 先找本场最稳的声部，再说到掉拍的一处。多人的 F 不能被一句集体表扬盖过。
  const spotlight={
    zhou:(''+Tide.byRole.zhou.name+'，你看向空座的那一秒，后排都往前探了身。'),
    p002:'汪雪梨，有你托着，两个高声部才站得住。',
    p071:'卢真，你一接过耳机，三条声线就合上了。',
    tang:(''+Tide.byRole.tang.name+'，你让的半步刚好够身后的人站进来。'),
    p015:'贺遥，站到中间的两拍，你把我们的视线接住了。',
    chen:'林乃文，你一转身就找到了二号机。',
    p036:'孟舒白，换了三次队形，你都踩准了线。',
    p050:'钟云雀，最后那个落点，分毫不差。',
    p001:'周岚，你先收了声，我才听清后面那句。',
    p090:'罗沫，今天我听清了。下次，第一句就让我听见你。',
    p089:'麦嘉言，你唱得轻，和声却一直没掉下来。',
    p019:'段青禾，你往前那半步，连声音都跟着亮了。',
    p004:'贝可，你提前半拍换气，托住了这个长音。',
    p052:'盛乐言，低声部有你垫着，这个高音听起来才踏实。'
  };
  const detail={
    zhou:(''+Tide.byRole.zhou.name+'，递耳机时别把麦也带走，后半句全漏了。'),
    p002:'汪雪梨，别抢着跟高声部走，低音一松，下面就空了。',
    p071:'卢真，接过耳机的那一句，你晚进了半拍。',
    tang:(''+Tide.byRole.tang.name+'，退开以后也得在拍子上，别只顾着回头看。'),
    p015:'贺遥，到了正中间，别再低头找那条线。',
    chen:'林乃文，你找到了镜头，可肩膀比另外四个人先动了。',
    p036:'孟舒白，你一直在提醒两边的人，自己的拍子反倒丢了。',
    p050:'钟云雀，最后那一步踩准了，眼睛却还在看地板。',
    p001:'周岚，回头等人之前，先把自己那句唱完。',
    p090:'罗沫，你敢开口了。可再往后两句，我就听不见你了。',
    p089:'麦嘉言，长音还没到头，你先松了。',
    p019:'段青禾，你离话筒有点远，副歌进来我就找不到你了。',
    p004:'贝可，你的换气声有两次盖过了领唱。',
    p052:'盛乐言，唱到高处，低声部怎么也跟着跑了？'
  };
  const unsteady={
    19:'拿到 F 的几位，耳机刚递出去，和声就跟着断了。',
    20:'拿到 F 的几位，白线踩得准，换完位置却各走各的拍子。',
    22:'拿到 F 的几位，第一句一起进，到了长音却一口气全断在同一个字上。'
  };
  const together={
    19:'我记得这两张课桌。可摘下耳机以后，三个声部都在唱同一条旋律。先分开唱稳。',
    20:'白线可以揭了。回去关掉音乐，让五双鞋落地的时候只响一声。',
    22:'那声「我在」很动人。可轮到六个人一起唱，谁都没听旁边的人，最后一个音分成了三截。'
  };
  function verdict(act,grades){
    const ids=act.members,lead=grades[ids[0]];
    if(!lead)return '这一组，按每个人的现场表现分别给等级。';
    if(ids.length===1)return lead==='F'?'顾瑛，离了琴，最后一句我听清了。再往前呢？主歌里有三句，琴一响你就把自己藏起来了。':
      lead==='C'?act.lesson:act.praise;
    const lows=ids.filter(id=>grades[id]==='F');
    if(lows.length===ids.length)return together[act.track];
    const best=['A','B','C'].map(g=>ids.find(id=>grades[id]===g)).find(Boolean);
    const high=best&&grades[best]!=='C'?spotlight[best]:'';
    if(lows.length)return high+(lows.length===1?detail[lows[0]]:unsteady[act.track]);
    return !high?act.lesson:best===ids[0]?act.praise:high;
  }
  // 选手席听到的是录制当天的等级。回看、备采和延后相遇不会重掷。
  function aside(s,i,grades){
    const id=['zhou','p015','xu','p090'][i],p=s.league.people[id],g=grades[id];
    const moments=[
      {
        AB:s.reply==='rival'?'耳机分你一只。刚才我唱完了。你不是说要跟我比吗？下一首我可要听仔细了。':'我找了半天，认出你那一刻差点笑场。来，这回换你唱，我当同桌。',
        C:'听出来了？我递耳机的时候晚了半拍。以后我敲两下，你就替我数回来，行不行？',
        F:'先别安慰我。你听听这段，三个人唱着唱着，怎么只剩我自己的声音了？',
        unseen:'这边给你。我还是习惯一人一只耳机。'
      },{
        AB:('站过去那一下，我还在想，要不要给'+Tide.byRole.tang.name+'让回去。结果她在我背后说，往前，再往前。'),
        C:('真站在中间，我才知道前头连个数拍的人都没有。'+Tide.byRole.tang.name+'说下次换我数给她听。'),
        F:('我先看到那张 F，又低头去找白线。'+Tide.byRole.tang.name+'拿鞋尖碰了我一下，说，抬头，方老师还在说呢。'),
        unseen:'我坐下来了，脚还在抖。再来一次，我还想站过去。'
      },{
        AB:'唱完我去摸琴键，才发现我离钢琴还有三步。你看，我这只手还停在半空呢。',
        C:'我刚才伸手找琴，没够着。奇怪，最后一个字倒没抖。你听，刚好是这个音。',
        F:'以前伴奏的时候，别人忘词了我就多弹一遍。轮到我自己，最怕琴声一停，没人往下唱。',
        unseen:'我在膝盖上按了个音。台下那么安静，我总得给手找点事情做。'
      },{
        AB:grades.p001==='F'?'我想把她拉到前面，她却松了手，说，罗沫，你自己走过去。那一下比上台还紧张。':'我还在等她把麦递给我。她指指我手上。你看，我自己有一支了。',
        C:'上回那八秒，我闭着眼就唱完了。今天一睁眼，台下好多人在看我。我还真得练练怎么站。',
        F:'她们明明听见我了，怎么还是 F？周岚让我把后面两句唱一遍。唱到第二句，我又往她身后退了。',
        unseen:'以前下台，我得等最后一个人走了才收线。今天她给我掀开幕，说，你先。'
      }
    ];
    const take=moments[i];
    return {by:p.no+'　'+p.name,line:take[g]||(['A','B'].includes(g)?take.AB:take.unseen),
      meta:['一只白耳机落在我手心里。',(''+Tide.byRole.tang.name+'把自己的鞋尖挪到贺遥脚边。'),'她在膝盖上弹了一小段没有声音的前奏。','幕布只开了一条缝。罗沫先迈了出去。'][i]};
  }
  function seat(s){
    return s.reply==='rival'?'说好了比一场啊。等我唱完，别光顾着给我鼓掌，留点劲儿跟我比。':
      s.reply==='seat'?'靠窗的座儿给你留了。你还真往墙上找啊？一会儿看台上。':
      '你坐这儿。待会儿你要是听见一段特别耳熟的，先别笑，等我唱完。';
  }
  function introduction(s,i){
    const q=s.song?.tastes||{};
    if(i===0)return q.p071===1?'那晚直播只剩三个听众。我朝卢真比了个「三」，她笑了。':
      q.p002!=null?'汪雪梨在桌子底下打了个响指。原来那天让我挑的两种起拍，她自己留了一种。':
      ('两张旧课桌，中间一道刻歪的线。'+Tide.byRole.zhou.name+'伸出两根手指，在桌面上敲了两下。');
    if(i===1)return q.p015!=null?'贺遥冲这边点了点自己的鞋。我知道，她还记得小剧场演出音响断掉的那一回。':
      s.debut?.mentor==='tang'?(''+Tide.byRole.tang.name+'把鞋尖挪到白线后面。我也把脚收了回来。报到那天，她纠正过我这个动作。'):
      (''+Tide.byRole.tang.name+'在地板上贴了一条白线。场务想帮她揭掉，五个人一起扑了过去。');
    if(i===2)return s.debut?.mentor==='xu'?'我刚想替顾瑛起个调，又把嘴闭上了。这回，她的琴凳旁边没给我留位置。':
      '顾瑛往右挪了挪，给旁边的人让出半张琴凳。过了一会儿，她才笑着往中间坐。';
    return '这组报了六个人。前五个都到位了，银头发的又折回侧幕，拉着最后一个人走到了灯下。';
  }
  const solo={
    window:{shot:0,extra:23,hook:'「天台的门得往上提」',need:'把「看台」唱慢半拍',live:'唱到「看台」，我听见有人在台下接了后半句。以前我得凑到手机跟前，才看得清大家回了什么。',
      missed:'我想把「看台」拖长一点。一抬头，下一句的字幕已经亮了。',retry:'我能再唱一句吗？这次，我等「看台」落下来再接。',reply:'我把手机架在两本歌谱上那年，真没想到，有一天这两本歌谱也能上台。',call:'你那两本歌谱还在吗？有个动作我也会。垫好手机，等后半首。'},
    tide:{shot:1,extra:24,hook:'鼓停的那个转身',need:'再做一次不带音乐的急停',live:('鼓一停，鞋底擦过地面的声音特别清楚。上次小剧场演出音响断了，我只听得见'+Tide.byRole.zhou.name+'在喊拍子。'),
      missed:'鼓声已经收住了。我往前多走了半步，正好站在蓝十字外面。',retry:'老师，音响先别开。我想让您再听一回我的脚步。',reply:('这回音响没坏。我想让'+Tide.byRole.zhou.name+'坐在台下，好好看完，不用替我数拍子。'),call:'上回你跳到一半，音响断了。这回我把手机调成静音，你照样能让我数出拍子。'},
    lamp:{shot:2,extra:25,hook:'熄灯前的「晚安」',need:'对着红灯再说一次晚安',live:'唱最后一句的时候，机位上那盏小红灯正对着我。我突然想起来，那个走夜路的人，该到家了。',
      missed:'钢琴还没收完，我就转身了。那句晚安，我是背对着镜头唱的。',retry:'最后那句，我想转过来，正对着她们再说一遍。',reply:'有一回直播间只剩三个人，有个人说想听到家。我一直想知道，她那天走到哪一级台阶了。',call:'刚在楼下听完。上次你问走夜路的那位到家没，她说今天也到了。'}
  };
  function waitForMe(s){
    const aim=acts[s.episode?.aim],a=solo[s.song.id];
    if(aim)return aim.echo+' 场务在喊，四十七号，到你了。';
    if(s.debut?.together){
      const hint={xu:'顾瑛哼了一个音。和报到那天一样，我刚好能从这里起。',tang:(''+Tide.byRole.tang.name+'在地上指了个十字。我抬脚站上去，她才把手收回来。'),zhou:(''+Tide.byRole.zhou.name+'指了指我，再指指自己，悄悄数到四。'),chen:'林乃文用两根手指比了个取景框，然后往上抬了一点。'};
      if(hint[s.debut.mentor])return hint[s.debut.mentor];
    }
    return '袖口蹭到话筒，返听里轰了一声。场务问我准备好了吗。我只在脑子里过了一遍'+a.hook+'。';
  }
  function story(s){
    const r=first(s),q=r.song,a=solo[q.id],g=r.grade,chart=G.songs.find(t=>t.id===q.id);
    const strong=q.parts[q.focus]>=60,matched=q.values.fit>=70,steady=q.values.ability>=80;
    const min=Math.min(...q.parts),low=chart.parts[q.parts.indexOf(min)];
    const aim=acts[s.episode?.aim],retry=s.episode?.reply==='again',lead=r.audience.cuts[q.focus].seconds;
    const plus=g==='A'||g==='B';
    const moment=strong?a.live:a.missed;
    const assess=!matched?q.advice[0]:!strong?q.advice[1]:!steady?q.advice[2]:min<60?q.advice[3]:q.advice[1];
    const question=!matched?'如果只有开头十秒，你还会这样上场吗？':!strong?'要是乐队已经走了，你还想再试一次吗？':
      !steady?'先把气喘匀。我看你一直在找台下的人，找谁呢？':min<60?'你最熟的地方我听见了。剩下那句呢？':'我看你唱完了还没走。是不是还想说点什么？';
    const praise={
      window:'这次开口之前，我连你吸的那口气都听见了。「看台」两个字，慢这半拍正好。',
      tide:'最后那一下，鞋底蹭着地板响了。你一收，全场都跟着停了。下回也这么稳。',
      lamp:'这声晚安，我知道是说给谁听的了。到最后一个字，你没再躲镜头。'
    };
    const tryAgain={
      window:'刚才你一唱到高处就抢。现在肯等半拍了，记住这口气，下一场带上它。',
      tide:'听见最后那一声了吗？就在蓝十字上。今天回去，关掉音乐，从这一步往前练。',
      lamp:'这一次我看见你的眼睛了。上台前，先想想你那位走夜路的听众。'
    };
    const response=retry?{pic:'encore'+a.shot,by:'方老师',line:(plus?praise:tryAgain)[q.id]}:
      {pic:'judge3',by:('022　'+Tide.byRole.zhou.name+''),line:s.reply==='rival'?'听得见！比一场归比一场，我说好留座的。你再不回来，隔壁要挤过来了！':
        '听得见。还差一个「1」，是吧？以前你每晚八点问一遍，今天可算轮到我当面回了。'};
    const result={
      A:('方老师念完，后排站起来一片。我捂着号牌又问了一遍。她笑了，说，'+Tide.byRole.lin.name+'，没念错。'),
      B:min<100?'念到我的时候，我才松开攥着话筒的手。「'+low+'」那一段，明天得补上。':
        '三段我都练到了最后一遍。老师把那张卡朝我转过来，指了指评语里的「'+(!matched?'开场':!steady?'演绎':'记忆点')+'」。',
      C:retry?'我朝方老师鞠了个躬。她已经把等级牌放下了，还在替我打刚才那两拍。':'我把话筒举起来又放下。方老师没催我，等我把那句话问完，才示意下一组上来。',
      F:'我低头鞠了一躬。起身时，台口那盏灯还替我亮着。老师说，先把气喘匀，我们主题曲见。'
    }[g];
    const live=r.timing>=.92?'六拍都没落下。我在台上，头一次觉得副歌太短了。':
      r.timing>.43?'副歌进来的时候，我还在数。数着数着，台下有人跟我打起了拍子。':
      '音乐一响，我就顾不上数那六拍了。下次我想试试，能不能跟台下一起走完。';
    const answer=retry?(plus?'我一直想让她们听清'+a.hook+'。'+live:'我知道那一遍不算分。可刚才要是没再试，我今晚回去得一直想着'+a.hook+'。'):
      aim?aim.aside:a.reply;
    return {a,moment,assess,question,response,result,answer,live,plus,lead,strong,matched,low,
      shot:'solo'+a.shot,gradeShot:'grade'+'ABCF'.indexOf(g),weak:!strong||!matched||!steady,
      line:retry?a.retry:'我每晚开播都要先问一句。今天也想问问大家，听得见吗？'};
  }
  // 等级、保留时长、人气分别取已结算的数据。只根据本局播出的画面写观众的留言。
  function ending(s){
    const r=first(s),{a,lead,strong,plus}=story(s),q=r.song,air=r.audience;
    const shown=air.cuts.filter(c=>c.seconds).map(c=>G.labels[c.i]).join('、');
    const spoken=lead>=4&&strong;
    const name=q.id==='tide'?'那个转身':q.id==='lamp'?'那声晚安':'那句看台';
    const loud=air.popularity>=80||r.surge;
    const images={three:'closing2',missing:'closing2',waiting:'closing1',lights:'closing0',crowd:'afterair0',egg:'closing1',once:'afterair1'};
    const messages={three:'afterair1',missing:'closing1',waiting:'afterair1',lights:'afterair1',crowd:'closing0',egg:'afterair1',once:'closing1'};
    const fan={
      window:'我住她家楼下。以前她唱这首，整栋楼都听得见。今晚我特意借我一晚，替她唱了副歌。',
      tide:'我是她初中同学。小剧场演出那次音响坏了，她愣在台上。今天音乐一停，我比她还紧张。',
      lamp:'那年走夜路点歌的人是我。刚才到家了，我在楼下又站了一会儿，等她说完「晚安」。'
    }[q.id];
    // 没播到的部分由在场的人回忆，评论区只谈观众能看到的内容。
    const reactions={
      three:('我妈一听见我喊“'+Tide.byRole.lin.name+'出来了”，就从厨房跑过来。她围裙还没摘，已经到下一组了。'),
      missing:'看见评级我还以为自己漏看了。又倒回去一遍，确实就这么长。哪儿能看完整的？',
      waiting:'听说她以前唱过这首。谁有那次直播的回放？我想听听整首。',lights:fan,crowd:fan,egg:fan,
      once:'我家也是！我爸刚把车钥匙递给我，让我下楼试试，车里能不能放这首。'
    };
    const replay=q.id==='tide'?('我把椅子搬开，给手机找了个能拍到脚的位置。'+Tide.byRole.zhou.name+'把拖鞋踢到床底下。“我帮你数拍子，咱们小点声。”'):
      q.id==='lamp'?'我把手机靠在两本歌谱上，轻声唱完《等潮水写完》。说完“晚安”，屋里好几张床都回了一声。':
      ('我把手机垫高，推开窗。唱到第二句，上铺先接了。是'+Tide.byRole.zhou.name+'。她唱得比我还响。');
    const finish=(key,title,speaker,line)=>({key,title,pic:images[key],commentPic:messages[key],
      lastPic:q.id==='tide'?'afterair3':'closing3',speaker,line,shown,reaction:reactions[key],
      last:key==='three'?('我把手机架在窗边，按下录制。这次从头来。'+Tide.byRole.zhou.name+'搬了把椅子坐在旁边，真就听到了最后。'):
        key==='missing'||key==='waiting'?replay:
        s.episode?.reply==='again'?'我又录了一遍'+a.hook+('。在台上得举手问老师能不能再来，回寝室得先问'+Tide.byRole.zhou.name+'困不困。'):
        s.episode?.aim===3?'我按下录制，先问了句“听得见吗？”上铺有人答了声“听得见”。这次我没再低头看屏幕。':
        s.reply==='rival'?(''+Tide.byRole.zhou.name+'说主题曲还得跟我比。我把手机往后挪了挪，给她也腾了个位置。'):replay});
    if(r.seconds<=3)return finish('three','三秒以后',('022　'+Tide.byRole.zhou.name+''),('我刚喊她们过来看你，怎么就换人了？'+Tide.byRole.lin.name+'，先别关。我陪你从头再找一遍。'));
    if(!lead)return plus?finish('missing','留在现场的那一句',('022　'+Tide.byRole.zhou.name+''),'老师给了你 '+r.grade+'，这个播了。可我等到片尾也没等到'+name+'。我还跟她们夸了半天呢。'):
      finish('waiting','没播完的后半首','加个蛋　·　老观众','头一回听你唱歌，你妈喊你去吃面。三年了，今晚好不容易等到你上电视，怎么还得追着你要完整版啊？');
    if(spoken&&r.grade==='A'&&air.cuts.every(c=>c.seconds))return finish('lights','那天，整间寝室都醒了',('022　'+Tide.byRole.zhou.name+''),'你妈让我录一段咱们看节目的样子。电视里刚念到 A，这帮人就开始拍床板了。你听听，还听得见老师说话吗？');
    if(spoken&&loud)return finish('crowd','妈妈的新头像','夏姐　·　语音消息',(''+Tide.byRole.lin.name+'，你三年前那条视频又火了。你猜评论区问得最多的是什么？“她妈妈知道她上电视了吗？”'));
    if(spoken)return finish('egg','给你加个蛋','加个蛋　·　老观众','今晚我妈煮了两碗面，非要坐下来跟我一块儿看。她说，想看看当年那个不肯吃饭的小孩长多高了。');
    return finish('once','还有人按了回放','加个蛋　·　老观众','平常我爸一到八点就要换台。今天倒好，我去盛了碗面，她把你那段看了三遍。');
  }
  return {acts,guests,companies,board,first,appearance,verdict,aside,seat,introduction,solo,waitForMe,story,ending};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FirstEpisode;
