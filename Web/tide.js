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
