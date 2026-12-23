/* 共用一台播放器。切歌、试听和拖进度均不改变通告、体力和练习次数。 */
'use strict';
const CampPlayer=(()=>{
  const {icon}=CampHUD;
  const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const empty='<div class="recordDeck"></div>';
  const colors={0:['#235791','#ffa978'],3:['#07344d','#05bea9'],2:['#242144','#995e82']};
  // 同一张封面在选曲列表和播放页各出现一次。图案取自这一首的歌词。
  function cover(key){
    if(!colors[key])return '';
    const [ink,light]=colors[key],id='paper'+key;
    const art={
      0:`<circle cx="68" cy="36" r="14" fill="#fff2ac"/>
        <path fill="#f9e6cc" opacity=".62" d="m0 41 23-2 10 2 19 1H0m62 6 19-3 19 2v1z"/>
        <path fill="#964e58" d="M0 65h11V55l19 5v15h13V65h13v9h24V63l20-5v42H0"/>
        <path fill="#2c3459" d="M0 0h100v5H0zM0 0l25 12v65L0 95zm4 9v73l16-9V16zM100 0 87 13v61l13 12zM0 82h100v18H0z" fill-rule="evenodd"/>
        <path fill="#ffdaa1" d="M33 77h34v4H33zM40 71h29v5H40z"/><path fill="#c55a45" d="M37 65h29v5H37z"/>
        <path d="M22 26Q61 50 88 26" stroke="#122843" stroke-width="1" fill="none"/>
        <path fill="#fffbdf" d="m34 32 4 1 2 3 4-1 5 2-1 5-3-1-1 9-10-2 2-9-4-1z"/>`,
      3:`<circle cx="34" cy="36" r="24" fill="#ff6c42"/><path fill="#0a3153" d="M0 73Q12 67 30 73Q57 79 62 50Q70 20 100 13V100H0"/>
        <path fill="#4dd6c0" d="M6 71Q44 82 48 50Q53 15 94 15Q67 24 67 49Q66 89 6 71"/>
        <path fill="#e4fff3" d="M28 76Q52 68 53 42Q55 16 90 12Q74 18 66 33L67 24Q55 33 55 47Q52 68 28 76"/>
        <path d="M0 84Q62 99 72 61T108 35M0 89Q49 103 78 71L106 50M11 66Q42 63 41 39" fill="none" stroke="#29aba9" stroke-width="2.4"/>
        <path d="m19 34 5-9 4 18 6-26 5 26 4-9h7" fill="none" stroke="#fff6b4" stroke-width="2"/>`,
      2:`<path d="M0 0h27v59h12v13h18V40h8V20h35v80H0Z" fill="#151934"/>
        <path fill="#ffce7c" d="M72 28h7v11h-7zM81 28h7v11h-7zM14 15h4v8h-4zM9 15h3v8H9z"/>
        <path d="M38 76 62 76 98 100H4Z" fill="#502f50"/>
        <path fill="#dd8366" d="M52 87h16l27 13H26z" opacity=".7"/>
        <path d="M68 95V56Q68 45 57 45" stroke="#080f21" stroke-width="2" fill="none"/>
        <path fill="#ffcd73" opacity=".5" d="M56 47h4l16 42H29z"/>
        <path fill="#ffed96" d="M50 50q8-15 15 0z"/><circle cx="57" cy="51" r="2.2" fill="#fffbd9"/>
        <path d="M16 82h8m16 8h26M12 95h10m50 1h11" stroke="#ffcf87" stroke-width="1"/>`
    };
    return `<svg aria-hidden="true" class="recordCover" viewBox="0 0 100 100"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${ink}"/><stop offset=".8" stop-color="${light}"/></linearGradient></defs>
      <rect width="100" height="100" fill="url(#${id})"/><g stroke="none">${art[key]}</g>
      <g fill="#fff6cd"><circle cx="46" cy="13" r="1.2"/><circle cx="37" cy="20" r=".74"/><circle cx="60" cy="7" r=".8"/></g></svg>`;
  }
  const play='<path fill="currentColor" stroke="none" d="M7 4.7 19.7 12 7 19.3Z"/>';
  const pause='<path stroke="none" fill="currentColor" d="M6 5h4v14H6zm8 0h4v14h-4z"/>';
  const glyph=path=>`<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  function create(P){
    const {audio}=P;
    let root,disc,swap,on=false,drag=false,stopped=false,prev='',last=-1;
    const field=cls=>root.querySelector('.'+cls);
    const available=()=>root&&root.isConnected&&P.mode==='dialog';
    function close(){
      root?.classList.remove('spinning');
      if(on&&audio.name===disc.idx)audio.track('home',.268,0,true);
      root=null;on=false;swap=null;drag=false;
    }
    function mount(track,auto=false,change=null,offset=0){
      root=document.querySelector('#prompt .recordDeck');
      if(!root)return;
      disc=CampAudio.album(track);swap=change;prev='';last=-1;on=false;stopped=false;drag=false;
      root.classList.toggle('expanded',auto);
      const step=(key,title)=>`<button data-click="listen:${key}" class="switchSong ${key}" title="${title}" aria-label="${title}">${icon('right')}</button>`;
      root.innerHTML=`${auto?cover(track):''}<div class="playFace">
        <div class="discRow">${change?step('prev','上一首'):''}<button class="discPlay" aria-label="听全曲" data-click="listen:play">${glyph(play)}听全曲</button>${change?step('next','下一首'):''}
        <time class="readHead">0:00</time><span class="slash">/</span><time>${time(Math.round(disc.sec))}</time></div>
        <div class="groove"><input type="range" class="playHead" min="0" max="${disc.sec}" step="0.1" value="0" aria-label="${disc.title} 试听进度"></div>
        <div class="wordsNow"></div>
        <div class="jumpCuts">${['前奏','主歌','副歌','尾声'].map((t,i)=>`<button data-click="listen:${i}">${t}</button>`).join('')}</div></div>`;
      const bar=field('playHead');
      bar.onpointerdown=()=>{drag=true};
      bar.onlostpointercapture=bar.onpointerup=bar.onpointercancel=()=>{drag=false;update(true)};
      bar.oninput=()=>{jump(Number(bar.value))};
      if(auto)begin(offset);else update(true);
    }
    function begin(at){
      on=true;stopped=false;root.classList.add('expanded');
      audio.track(disc.idx,.55,at,false);update(true);
    }
    function jump(t){
      const at=Math.min(disc.sec-.005,Math.max(0,t));
      if(!on){begin(at);return}
      audio.seek(at);
      if(stopped){stopped=false;audio.hold(false)}
      update(true);
    }
    function command(key){
      if(!available())return;
      if(key==='prev'||key==='next'){swap?.(key==='prev'?-1:1);return}
      if(!audio.enabled){audio.start(true);P.ui.bar();if(on&&key==='play'&&!stopped){audio.hold(false);update(true);return}}
      if(key==='play'){
        if(!on||stopped||audio.listenState().error)begin(0);
        else{audio.hold(!audio.listenState().held);update(true)}
      }else if(/^[0-3]$/.test(key)){
        const t=key==='0'?0:key==='3'?disc.lines.at(-2)[0]-.5:disc.cuts[+key-1][0][0];
        jump(t);
      }
    }
    function update(force=false){
      if(!available()||!force&&(!on||last>P.time-.06))return;
      last=P.time;
      const state=on?audio.listenState():{at:0,held:true};
      // Real recordings can run past the rounded display time. Only the capture clock omits ended.
      const finished=state.ended??(state.at>=disc.sec);
      if(on&&!stopped&&finished){stopped=true;audio.hold(true)}
      root.classList.toggle('spinning',!!state.running&&!stopped&&audio.name===disc.idx);
      const at=stopped?disc.sec:Math.min(disc.sec,state.at);
      const label=!on?'听全曲':state.error?'重试':!audio.enabled?'开启声音':stopped?'重播':state.held?'继续':'暂停';
      if(prev!==label){
        prev=label;
        const main=field('discPlay');
        main.innerHTML=glyph(label==='暂停'?pause:play)+label;
        main.setAttribute('aria-label',label+'《'+disc.title+'》');
      }
      const bar=field('playHead');
      if(!drag)bar.value=at;
      bar.style.setProperty('--at',at/disc.sec*100+'%');
      bar.setAttribute('aria-valuetext',time(at)+' / '+time(disc.sec));
      field('readHead').textContent=time(stopped?Math.round(disc.sec):at);
      const line=disc.lines.findLast(q=>q[0]<=at+.085);
      const lyric=state.error?'音频加载失败，点重试':stopped?'全曲结束':state.loading?'正在载入…':
        !line?'前奏　·　'+disc.title:at-line[0]>7?line===disc.lines.at(-1)?'尾奏':'间奏':line[1];
      const words=field('wordsNow');
      if(words.textContent!==lyric)words.textContent=lyric;
    }
    return {mount,close,command,update,get active(){return on&&available()}};
  }
  return {create,empty,cover,time};
})();
