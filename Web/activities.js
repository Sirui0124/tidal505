/* 通告、饭卡、兼职和偶遇，全部从结算规则读取时间和报酬。 */
'use strict';
const CampActivities=(()=>{
  const S=IslandSeason,T=CampTime,C=CampCampus,M=CampMarket,G=CampSongs;
  const open=T.stamp(T.rules.clubOpen),end=T.stamp(T.END);
  function create(P,{ask,field,task,go,enter,opt,back,team,chatMore}){
    const {audio,ui,dir}=P;
    const leave=()=>back(()=>field(),'先走了');
    const wallet=s=>'现在 '+T.stamp(s.clock.minute)+'　体力 '+s.energy+'　身上 ¥'+s.money;
    function route(spot){
      if(P.mode==='dialog')field();
      if(spot==='team')team();
      else if(G.lesson(spot))go(spot==='vocal'?'vocal':'dance',spot);
      else go(spot);
    }
    function morning(done){
      const s=P.s,q=S.foodQuote(s,'breakfast');
      const choose=take=>{
        if(!(take?S.eatNow(s,'breakfast'):S.skipBreakfast(s)))return;
        if(take)audio.cue('plus');
        done();
      };
      const last=s.lastMeal;
      const notice=last?.change<0?'上次没吃正餐，健康 −'+(-last.change)+'。':last?.change>0?'连续按时吃饭，健康 +'+last.change+'。':'';
      ask({style:'panel canteen',tag:'第 '+S.day(s)+' 天　·　603 寝室　·　'+T.stamp(q.from),title:'早餐送到了',
        text:'“047，'+q.title+'。要一份吗？”',
        caption:notice+'健康 '+s.health+'，睡眠最多恢复 '+S.sleepGain(s.health)+' 点。<br>现在体力 '+s.energy+'　·　余额 ¥'+s.money+'<br>不吃早餐不扣健康，食堂正餐另算。',
        options:[opt('吃早餐　¥'+q.price,()=>choose(true),q.ok?T.span(q.minutes)+'　体力 '+s.energy+' → '+(s.energy+q.gain)+'　余 ¥'+(s.money-q.price):q.why,!q.ok),
          back(()=>choose(false),'今天不吃早餐')]});
    }
    function snacks(){
      const s=P.s,[item]=S.cartMenu(s);
      if(!item||P.room!=='island')return;
      const early=s.clock.minute<S.cartOpen;
      if(P.talk?.id!=='vendor')dir.blend(.37);
      P.talk={id:'vendor',base:P.time};
      const leaveCart=()=>{dir.contact('vendor')?.play.clear();P.W.show=true;field()};
      const buy=()=>{
        const q=S.eatNow(s,item.id);
        if(!q)return snacks();
        P.daylight.sync(q.to).catch(P.fail);
        audio.cue('plus');
        // Save the completed purchase before playing. The encore never charges the player.
        const dance=CampSnackCart.encore(P,()=>s.clock.minute>=T.END?leaveCart():snacks());
        P.talk={id:'vendor',base:P.time,dance};
        ask({style:'snackDance',tag:'许遥的小吃摊',text:'烤肠 −¥'+q.price+'　体力 +'+q.gain,
          options:[back(()=>dance.skip(),'跳过')]});
      };
      const offer=S.foodQuote(s,item.id),again=!!s.today.sausages;
      const tip=offer.ok?T.span(offer.minutes)+'　体力 '+s.energy+' → '+(s.energy+offer.gain):offer.why;
      const order=opt(item.title+'　¥'+item.price,buy,tip,!offer.ok);
      order.cover=CampSnackCart.icon;
      ask({style:'snackOrder',tag:'食堂门口　·　'+CampSnackCart.name+'的小吃摊',
        text:early?'“烤肠还没好，十一点再来吧。”':!offer.ok?'“下回路过，记得来找我！”':again?'“还想看？再来一根？”':'“刚烤好，来根烤肠？”',
        caption:'现买现吃，不算正餐。每买一根，许遥跳一段。',
        options:[order,back(leaveCart,early||!offer.ok?'回头见':again?'吃好了，走吧':'今天先不吃')]});
    }
    function meals(){
      const s=P.s;
      dir.counter();
      let last=-1;
      const plan=S.nightPlan(s,true);
      ask({style:'panel canteen',title:'今天吃点什么？',tag:'学员食堂　·　一人一份',text:LinLines.dining(s,S.day(s),T.remaining(s)<T.durations.food),
        caption:wallet(s)+'<br>正餐 '+T.span(T.durations.food)+(s.today.food?'　今天已用餐':T.remaining(s)<T.durations.food?'　赶不上饭了':plan.change?'　按时吃饭，今晚健康 +'+plan.change:'　今天不吃，健康 −'+Math.min(T.rules.missedMeal,s.health)),
        options:[...S.meals.map(id=>{
          const a=S.describe(s,id);
          const after=s.energy+a.plus.energy;
          const tip=a.go?'体力 '+s.energy+' → '+after+(last===after?'　便宜的也能吃满':'　最多 +'+a.energy):a.why;
          last=after;
          return opt(a.title+'　'+(a.price?'¥'+a.price:'免费'),()=>task(id),tip,!a.go);
        }),back(()=>{field();dir.release()},s.today.food?'吃饱了，走吧':'晚点再来')]});
    }
    function audition(done=()=>field()){
      const s=P.s,H=CampTheme,track=H.song.track;
      if(!H.canAudition(s))return;
      const tag='主题曲片头试音　·　'+H.auditionDates;
      function listen(i){
        const part=['主歌','副歌'][i],disc=CampAudio.album(track);
        const [at,,line]=disc.cuts[i][0];
        ask({style:'panel musicPanel planSong',tag,title:'《'+H.song.title+'》'+part,
          text:'“'+disc.lines[line][1]+'”',extra:CampPlayer.empty,
          options:[opt('提交'+part+'试音',()=>{
            if(!H.submit(s,part))return;
            P.save();audio.cue('ping');done();
            if(s.phase==='field')ui.note('音乐组收到了你的'+part+'试音。');
          }),opt(i?'再听听主歌':'再听听副歌',()=>listen(1-i)),back(done,'先不交')]});
        P.player.mount(track,true,null,at);
      }
      ask({speaker:'音乐组',tag,text:'《'+H.song.title+'》的片头想用一段独唱。你听听这两段，挑一段交给我吧。',
        caption:'考核开拍前可以交一次，不计入考核成绩。',
        options:[opt('听听主歌',()=>listen(0)),opt('听听副歌',()=>listen(1)),back(done,'先不参加')]});
    }
    function radio(){
      const s=P.s,a=S.describe(s,'voice'),b=S.describe(s,'radio');
      ask({tag:'潮汐岛电台　·　海边直播台',text:'“帮忙录句台呼吧。就那句，晚风吹到哪儿，歌就唱到哪儿。能再垫一轨和声的话，多给二十。”',
        footer:wallet(s),options:[CampTheme.canAudition(s)&&opt('参加主题曲片头试音',()=>audition()),opt(a.title,()=>task(a.id),S.hint(s,a)+(a.go&&s.stats.vocal<S.acts.voice.bar?'　声乐 50 另加 ¥20':''),!a.go),
        opt(b.title,()=>task(b.id),S.hint(s,b),!b.go),leave()]});
    }
    function host(){
      const s=P.s,a=S.describe(s,'host');
      ask({tag:'娱乐室　·　晚场缺人',text:'“最后一首你顶一下？一小时六十，唱完就给。能顺便帮我拍条预告，再给二十。”',
        footer:wallet(s),options:[opt(a.pay>60?'连预告一起拍':'我来唱',()=>task('host'),S.hint(s,a)+(a.go&&a.pay===60?'　镜头感 45 另加 ¥20':''),!a.go),leave()]});
    }
    function door(id,partner){
      const s=P.s,now=s.clock.minute;
      if(S.day(s)<3){ui.note('第 3 天起，'+open+' 开门');return}
      if(now>=T.END){ui.note(end+' 熄灯，回 603 了');return}
      if(now>=T.rules.clubOpen)return enter(id,partner);
      ask({tag:'演播厅　·　'+C.points[id].title,text:'“'+open+' 才开门。你要等的话，把闹钟定好，晚上十点查寝。”',
        footer:'现在 '+T.stamp(now)+'　·　等待不耗体力',options:[
          opt('等到开门',()=>{
            if(!S.waitForNight(s))return field();
            P.save();enter(id,partner);
          },'时间过去 '+T.span(T.rules.clubOpen-now)),back(()=>field(),'还有时间，去别处转转')]});
    }
    function roommate(id){
      const s=P.s,m=CampRoommates.scene(s,id);if(!m)return;
      const who={speaker:S.names(s,id),number:s.league.people[id].no,tag:m.tag};
      dir.visit(id);
      if(!m.choices.length)return chatMore.more(id,who,{text:m.text,revisit:true});
      ask({...who,text:m.text,options:[...m.choices.map((c,i)=>opt(c.label,()=>{
        const r=CampRoommates.answer(s,id,i);if(!r)return field();
        P.save();audio.cue('friend');
        const tip=CampSongTalk.tip(s,id);
        const caption=tip&&s.roommates[id].follow!=null?'选曲笔记 · 查寝前的练习时间':id==='p071'&&tip?'选曲笔记 · 上课和自练':tip;
        chatMore.more(id,who,{text:r.line,caption,footer:r.gain});
      },c.tip)),leave()]});
    }
    function meet(id){
      const s=P.s,a=C.advice(s,id),echo=id==='p071'?'':CampRoommates.echo(s,id);
      dir.visit(id);
      const who={speaker:S.names(s,id),number:s.league.people[id].no,tag:'路上碰见'};
      if(a.answers){
        const chat=a.answers.map(([label],i)=>opt(label,()=>{
          const reply=CampSongTalk.answer(s,id,i);
          if(!reply)return field();
          const recap=()=>ask({...who,text:reply,caption:'记进选曲笔记了。三首都还能选。',
            options:[chatMore.offer(id,['接着聊选曲',()=>meet(id)]),opt('换个想法',()=>meet(id)),P.life.music.noteButton(recap),back(()=>field(),'我记住了')]});
          recap();
        }));
        ask({...who,text:(echo?echo+'<br>':'')+a.text,caption:'聊聊初舞台，先不定歌。',options:[...chat,leave()]});
        return;
      }
      ask({...who,text:(echo?echo+'<br>':'')+a.text,
        caption:id!=='p071'&&!s.idx&&!s.theme?.active&&G.current(s)?CampSongTalk.plan(s):'',
        options:[opt(a.label,()=>route(a.spot)),chatMore.offer(id,['刚才说去哪儿？',()=>meet(id)]),back(()=>field(),'谢啦，我再转转')]});
    }
    function board(){
      const s=P.s,d=S.day(s),ep=S.ep(s),goal=S.mission(s),song=G.current(s),now=s.clock.minute;
      const job=(id,where,spot)=>{
        const a=S.describe(s,id),late=now+a.minutes>T.END,closed=a.club&&now<T.rules.clubOpen;
        const tip=a.seen?'今日已结账':late?'已收工':closed?'18:00 开门':!a.go?a.why:'可接单';
        return [spot,where+' · '+a.title,tip+'　'+T.span(a.minutes)+'　−'+a.cost+' 体力','+¥'+a.pay];
      };
      const dining=['meal','学员食堂',s.today.food?'已吃过正餐':T.remaining(s)<T.durations.food?'今天赶不上正餐了':('盒饭免费 · '+T.stamp(T.END-T.durations.food)+' 前到'),'¥0–50'];
      const entries=d<3?[
        dining,
        ['dorm','603 寝室','回寝午休，每天一次','+'+S.acts.bed.energy+' 体力'],
        ['waterTap','鲜椰水摊',M.supplies(s)?'现喝或买盒装椰水、能量棒':'每杯 +'+S.acts.water.energy+' 体力，可多次买','¥'+M.coconutPrice]
      ]:[job('voice','海边电台','radio'),job('host','娱乐室','lounge'),
        ['gym','健身房 · 演播厅左门',open+' 开门　跑步或拉伸','免费'],
        dining];
      const [snack]=S.cartMenu(s);
      if(snack)entries.push(['cart','食堂门口 · '+CampSnackCart.name+'的小吃摊',
        T.stamp(S.cartOpen)+' 出摊　'+snack.title,'¥'+snack.price]);
      if(CampErrand.offer(s))entries.unshift(['errand','林乃文 · 取镜头包',
        (CampErrand.atDesk(s)?'报到处':'练习室')+'找林乃文 · 也可换一次直拍','+¥'+CampErrand.pay]);
      if(!s.idx&&(!s.arrival||d>1||s.arrival==='met')){
        const lesson=S.coachLessons(s)[0];
        const tip=!song?'练习室 · 试听三首初舞台备选曲':lesson?.go?'练习室 · '+S.hint(s,lesson):'练习室 · 镜子左边，音箱旁';
        entries.unshift(['coach','找方老师',tip,'带路']);
      }
      const planTip=goal.training?S.hint(s,goal.training):goal.purpose;
      const fresh=CampClassmates.newcomer(s),page=CampClassmates.byId[fresh];
      const count=S.roster(s).length;
      const album=`<button data-click="call:mates"><span>岛上同学录${fresh?'<small>新同学 · '+page.name+'　'+page.role+'</small>':''}</span><b>${count} 位同学　›</b></button>`;
      const line=([spot,title,tip,tail])=>`<button data-click="go:${spot}"><span>${title}<small>${tip}</small></span><b>${tail}　›</b></button>`;
      ui.list(`<article class="callSheet"><header><b>潮汐505　/　录制组</b><time>第 ${d} 天　${T.stamp(now)}</time></header>
        <h2>今日通告 <small>录制日餐补 ¥${M.dayFee}</small></h2>
        <p>第 ${ep.event} 天　${ep.title}${!s.idx&&song?'《'+song.title+'》':''}录制　·　还有 ${ep.event-d} 天<br>仅在录制结束时发放。训练日不发，兼职另结。</p>
        <button class="planNow" data-click="call:goal"><span>${goal.title}${planTip?'<small>'+planTip+'</small>':''}</span><b>${goal.kind==='find'?'带路':goal.kind==='wrap'?'收工':'查看'}　›</b></button>
        ${CampTheme.canAudition(s)?`<button data-click="call:audition"><span>主题曲片头试音<small>《${CampTheme.song.title}》 · 第 ${CampTheme.edition.event} 天考核前截止</small></span><b>去试音　›</b></button>`:''}
        ${fresh?album:''}
        ${FirstEpisode.first(s)?'<button data-click="call:episode"><span>初舞台回看<small>同场表演、全曲和个人结局</small></span><b>节目单　›</b></button>':''}
        ${entries.map(line).join('')}
        <button data-click="call:rules"><span>比赛公告板</span><b>六个舞台　›</b></button>
        ${fresh?'':album}
        <footer>健康 ${s.health}　${s.today.food?'今天已用餐':'没吃正餐，收工时健康 −'+Math.min(T.rules.missedMeal,s.health)}。<br>${d===1?'第 3 天开放兼职和晚间活动。':''}${end} 熄灯查寝，没回 603 的由值班老师带回。<br>点地点带路，到了再决定。看通告不花时间。</footer></article>`);
    }
    return {board,door,morning,snacks,meals,radio,audition,host,roommate,meet,album:()=>CampClassmates.album(P)};
  }
  return {create};
})();
