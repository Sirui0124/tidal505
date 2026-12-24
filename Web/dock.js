'use strict'
;(()=>{
 const bar=document.createElement('aside');bar.id='voyage'
 bar.innerHTML='<button type="button" id="tide-menu" aria-label="航程和存档" title="航程和存档">≡</button><div hidden><button id="tide-export">导出进度</button><button id="tide-roster">全员名册</button><button id="tide-home">回到首页</button></div>'
 const modal=document.createElement('dialog')
 modal.id='tide-list'
 document.body.append(bar,modal)
 const zone=bar.lastElementChild
 bar.firstElementChild.onclick=()=>{zone.hidden=!zone.hidden}
 document.getElementById('tide-export').onclick=()=>{
  const P=window.IslandGame
  if(!P?.s)return alert('到达报到广场后，即可导出这次行程。')
  P.save();Tide.export(P.s,IslandSeason.day(P.s));zone.hidden=true
 }
 document.getElementById('tide-home').onclick=()=>{
   const P=window.IslandGame
   if(P.s)P.save()
   Tide.leave()
 }
 document.getElementById('tide-roster').onclick=()=>{
   const s=window.IslandGame?.s,l=s?.league?.people
   const done=s?.rounds?.length===4
   modal.innerHTML='<header><b>海盐 505　/　'+(done?'成团名单与最终顺位':'入营名册')+'</b><button>关闭</button></header><p>入营 101 人　→　61　→　35　→　22　→　11 人成团。票数相同时依次比较本场支持票、专业分及入营签序。</p><input type="search" placeholder="姓名、号码或专长" aria-label="查找选手"><section></section>'
   const q=modal.querySelector('input'),list=modal.querySelector('section')
   q.oninput=()=>{
    list.replaceChildren()
    const entries=Tide.ordered.slice()
    if(s?.rounds?.length)entries.sort((a,b)=>l[a.role].rank-l[b.role].rank)
    for(const p of entries){
     const r=l?.[p.role],line=document.createElement('article')
     if(done&&r.active)line.className='graduates'
     const body=[p.no,p.name,p.title,p.specialty,r?(r.rank?'第 '+r.rank+' 名 · ':'')+(r.active?done?'成团':'在营':'离营')+' · '+r.votes+' 票':'待报到']
     if(!body.join(' ').includes(q.value.trim()))continue
     for(const value of body){const node=document.createElement('span');node.textContent=value;line.append(node)}
     list.append(line)
    }
   };q.oninput();modal.querySelector('button').onclick=()=>modal.close()
   zone.hidden=true;modal.showModal();q.focus()
 }
})()