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
