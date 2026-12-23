/* 《潮汐505》试听图标。每个图形均为界面内的矢量路径，颜色和分数由当前歌曲与主题提供。 */
'use strict';
const CampAuditionArt=(()=>{
 const glint='M0 -8 Q.9 -1.1 6.5 0 Q1 1 0 8 Q-1 1 -6.5 0 Q-.9 -1.1 0 -8Z';
 function star(x,y,s=1){
  return '<path transform="translate('+x+' '+y+') scale('+s+')" fill="currentColor" stroke="none" d="'+glint+'"/>';
 }
 // 分数沿 270 度弧线读数，零分没有亮弧。下方留出唱片刻线的缺口。
 function dial(score){
  const at=(a,r)=>[80+Math.cos(a*Math.PI/180)*r,80+Math.sin(a*Math.PI/180)*r].map(v=>+v.toFixed(3));
  const mark=(a,r1,r2)=>'M'+at(a,r1)+'L'+at(a,r2);
  const [x,y]=at(135+score*2.7,66);
  const arc='M'+at(135,66)+'A66 66 0 1 1 '+at(405,66);
  const ticks=Array.from({length:61},(_,i)=>mark(135+i*4.5,i%6?71:70,i%6?73:76)).join('');
  return `<svg aria-hidden="true" class="trialDial stageArt" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="dialLight" x1="0" y1="1" x2="1" y2="0"><stop stop-color="var(--rail)"/><stop offset=".62" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--ink)"/></linearGradient>
      <radialGradient id="dialAura"><stop stop-color="var(--accent)" stop-opacity=".13"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="80" cy="80" r="68" fill="url(#dialAura)"/>
    <path d="${ticks}" stroke="currentColor" stroke-width="1.15" opacity=".55"/>
    <path d="${arc}" stroke="currentColor" stroke-width="2.4" opacity=".2"/>
    <path class="scoreArc" d="${arc}" stroke="url(#dialLight)" stroke-width="3.4" pathLength="100" stroke-dasharray="${score} 100" opacity="${score?1:0}"/>
    <path d="M42 126 A60 60 0 1 1 118 126" stroke="currentColor" opacity=".38" stroke-width=".85"/>
    <path d="M37 131 Q52 141 69 140 M91 140 Q108 141 123 131" stroke="currentColor" opacity=".65" stroke-width="1"/>
    ${star(80,140,1.05)}
    <circle class="signalLight" cx="${x}" cy="${y}" r="7" fill="var(--accent)" opacity=".20"/>
    <circle cx="${x}" cy="${y}" r="3.85" fill="var(--ink)" stroke="var(--accent)" stroke-width="1.3"/>
   </svg>`;
 }
 // 舞台聚光灯、流星、手持麦克风、机械节拍器。
 const drawings=[
  `<path fill="url(#rayFit)" d="M25 25L38 16 61 51Q52 62 22 56Z"/>
   <ellipse cx="41" cy="54" rx="18.7" ry="4.4" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.6"/>
   <path d="M5 9H37M19 9v8M8 21v6c0 5 4 8 10 8h5" stroke="currentColor" stroke-width="2.4"/>
   <g transform="rotate(37 23 21)">
    <path d="M9 15l6-3h16v18H15l-6-3Z" fill="url(#shine0)"/>
    <path d="M32 15l8-4v20l-8-4Z" fill="currentColor"/>
    <path d="M15 17v8m4-8v8" stroke="var(--bg)" opacity=".64" stroke-width="1.6"/>
   </g>
   ${star(43,42,.93)}${star(53,34,.44)}`,
  `<path d="M6 47C12 25 29 14 52 14 31 18 21 27 14 41Z" fill="currentColor" opacity=".42"/>
   <path d="M7 53Q13 27 37 23Q21 30 18 41Q15 49 7 53Z" fill="url(#shine1)"/>
   <path d="M13 56Q20 53 25 42" stroke="currentColor" stroke-width="2"/>
   <path d="M42 7 47.4 19.4 61 21 50.7 30.3 53.3 43 41.5 36.1 29.1 42.1 32.3 29.5 22.9 19.6 36.1 18.6Z" fill="url(#shine1)" stroke="currentColor" stroke-width="1"/>
   <path d="M42 13l3.9 9.2 9.2.7" stroke="var(--bg)" opacity=".42" stroke-width="1.5"/>
   ${star(43,52,.82)}${star(12,19,.55)}`,
  `<g transform="rotate(39 32 32)">
     <rect x="20.5" y="4" width="23" height="28" rx="11.5" fill="url(#shine2)"/>
     <path d="M24 12h6m-8.2 5H30m-8.1 5H30m4-10h6m-6 5h8m-8 5h8" stroke="var(--bg)" stroke-width="1.55" opacity=".72"/>
     <path d="M23.6 31.5Q32 36.9 40.4 31.5L36 55H28Z" fill="currentColor"/>
     <path d="M32 38v6" stroke="var(--bg)" opacity=".72" stroke-width="2.5"/>
     <path d="M30 58h4" stroke="currentColor" stroke-width="2.4"/>
    </g>
    <path d="M17 49C15 60 28 57 34 54s14-4 19 0M11 11l4 5m-8 5 6 1m8-16 .5 6" stroke="currentColor" stroke-width="2.1"/>
    ${star(52,38,.67)}`,
  `<path d="M26 8h12l13.5 46h-39Z" fill="currentColor" fill-opacity=".12" stroke="url(#shine3)" stroke-width="2.45"/>
    <path d="M27 9h10l1 5H26Z M16 42h32l3 12H13Z" fill="url(#shine3)"/>
    <path d="M31 19h2m-3 5h4m-5 5h6m-7 5h8" stroke="currentColor" opacity=".7" stroke-width="1.45"/>
    <path d="M32 45 49 13M12 58h40" stroke="currentColor" stroke-width="2.45"/>
    <path d="M39 20l8 4-3.5 7-8-4Z" fill="currentColor"/>
    <circle cx="32" cy="46.5" r="2.8" fill="var(--bg)" opacity=".85"/>
    <path d="M12 28A21 21 0 0 1 18 17m35 3q3 4 3.5 9" stroke="currentColor" stroke-width="1.7" opacity=".78"/>`
 ];
 function symbol(i){
  return `<svg aria-hidden="true" class="stageArt rubricGlyph" viewBox="0 0 64 64">
    <defs>
     <linearGradient id="shine${i}" x1="0" y1="0" x2=".76" y2="1"><stop stop-color="var(--ink)"/><stop offset=".48" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--rail)"/></linearGradient>
     ${i===0?'<linearGradient id="rayFit" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="var(--accent)" stop-opacity=".7"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".09"/></linearGradient>':''}
    </defs>
    ${drawings[i]}</svg>`;
 }
 const art={
  info:'<circle cx="12" cy="12" r="9.2"/><path d="M12 16.5v-5.7"/><circle cx="12" cy="7" r=".65" fill="currentColor"/>',
  back:'<path d="M8 5 1 12l7 7M2 12h13a6 6 0 0 1 0 12" transform="translate(1 -1) scale(.92)"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  note:'<path d="M8 17V6l12-3v11M8 10l12-3"/><ellipse cx="5" cy="18.4" rx="3" ry="2.7" fill="currentColor"/><ellipse cx="17" cy="15.4" rx="3" ry="2.7" fill="currentColor"/>',
  pulse:'<path d="M1 13h5l3-8 4 14 3-9 2 3h5"/>',
  start:'<path d="M3 19V5m5 1v12l12-6z" fill="currentColor"/>'
 };
 const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" class="cue '+name+'">'+art[name]+'</svg>';
const wave=`<svg aria-hidden="true" class="wave" viewBox="0 0 168 26">
 <g class="sail"><path d="M2 17C41 20 62 2 103 11S139 21 166 9M29 20C68 12 82 5 112 11"/><path d="M126 3l1.4 5.6L133 10l-5.6 1.4L126 17l-1.4-5.6L119 10l5.6-1.4Z" fill="currentColor" stroke="none"/></g>
 <g class="sun"><path d="M2 14h48m21 0h94M50 14a10 10 0 0 1 20 0"/><path d="M60 0v2M46 4l3 3m25-3-3 3M55 18h10m-8 4h6"/></g>
 <g class="radio"><path d="M0 13h21m6-3v6m6-10v14m6-9v4m6-13v22m6-18v14m6-10v6m6-9v12m6-8v4m6-2h91" stroke-width="2.1"/></g>
 <g class="halo"><path d="M3 16C42-10 106 39 166 6M18 11C58 38 128-5 158 13"/><path fill="currentColor" stroke="none" d="M108 1q.7 10 9 11-8 .5-9 11Q107 13 99 12q8-1 9-11Z"/></g>
</svg>`;
const arm=`<svg class="tonearm" aria-hidden="true" viewBox="0 0 78 224">
 <defs>
  <linearGradient id="steel" x2=".84" y2=".48"><stop stop-color="#a2aab5"/><stop offset=".2" stop-color="#fff"/><stop offset=".44" stop-color="#8b9db4"/><stop offset=".68" stop-color="#e7edf9"/><stop offset="1" stop-color="#708297"/></linearGradient>
  <radialGradient id="pivot"><stop stop-color="#fff"/><stop offset=".54" stop-color="#ccd6e5"/><stop offset=".68" stop-color="#8795ac"/><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#a5adc0"/></radialGradient>
 </defs>
 <circle cx="51" cy="26" r="23" fill="url(#pivot)" stroke="#fff"/>
 <path d="M51 26 35 151 15 192" stroke="#7a869b" stroke-width="8" fill="none"/>
 <path d="M50 25 34 151 14 192" stroke="#eff5fd" stroke-width="5" fill="none"/>
 <path d="M51 25 35 151 15 192" stroke="#b8c1cd" stroke-width="2.3" fill="none"/>
 <circle cx="51" cy="26" r="10" fill="url(#steel)" stroke="#f9ffff"/>
 <g transform="translate(19 186) rotate(25)"><rect x="-8" y="-10" width="16" height="32" rx="2" fill="url(#steel)" stroke="#fff"/><rect x="-4" y="-5" width="8" height="16" fill="#66718a"/><path d="M-4 25h8" stroke="#587398" stroke-width="4"/></g>
</svg>`;
function mountSleeve(deck,cover){
 const stage=document.createElement('div');
 stage.className='recordArt';stage.setAttribute('aria-hidden','true');
 stage.innerHTML='<div class="turntable"></div><div class="rim"><i class="discFace"></i></div><div class="sleeve"></div>'+arm+
  '<div class="rings"><i></i><i></i><i></i></div><div class="tape"><div class="strip"><i></i><em></em><i></i></div><b></b></div>';
 stage.querySelector('.sleeve').append(cover);
 deck.prepend(stage);
}
 return {dial,symbol,icon,wave,mountSleeve};
})();
