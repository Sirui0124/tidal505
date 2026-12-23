/* Original line pictograms; explicit accessible names live on the control. */
(() => {
  const shapes={
    arrow:'M4 12h16m-7-7 7 7-7 7',back:'M19 12H4m7-7-7 7 7 7',close:'M5 5l14 14M19 5 5 19',
    again:'M3 4v6h6M4 10a8.5 8.5 0 1 1 0 6',check:'m4 12 5 5L20 6',
    volume:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
    mute:'M3 9h4l6-5v16l-6-5H3zm13 0 6 6m-6 0 6-6',
    settings:'M4 6h6m4 0h6M4 12h10m4 0h2M4 18h2m4 0h10M10 4v4m6 2v4M8 16v4',
    book:'M5 21V5q0-2 2-2h12v15H7q-2 0-2 2t2 2h12M9 7h6m-6 4h4',
    bag:'M4 20V9a8 7 0 0 1 16 0v11q0 2-2 2H6q-2 0-2-2zM7 21v-5q0-2 2-2h6q2 0 2 2v5m-8-4h6M10 8h4',
    meal:'M3 12h18q-1 8-9 8t-9-8zm6 10h6M6 8q-2-2 .3-5m5 5q-2-3 1-6m5 6q-2-3 1-5',
    sleep:'M20 15a9 9 0 1 1-10-12 9 9 0 0 0 10 12zM15 5h5l-5 5h5',
    song:'M9 17V5l11-2v12M9 9l11-2M9 17a3.5 2.6 0 1 1-7 0 3.5 2.6 0 1 1 7 0zm11-2a3.5 2.6 0 1 1-7 0 3.5 2.6 0 1 1 7 0z',
    mic:'M8 6a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0zM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-4 0h8M8 7h3m-3 3h3',
    listen:'M3 15v-3a9 9 0 0 1 18 0v4M3 13h4v8H5a2 2 0 0 1-2-2zm18 0h-4v8h2q2 0 2-2z',
    chat:'M4 18 3 22l5-3h8q6 0 6-7v-2q0-7-7-7H9Q2 3 2 10v2q0 4 2 6zm3-7h.2m4.7 0h.2m4.7 0h.2',
    pin:'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0zm-4 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0z',
    play:'M6 4l14 8-14 8Z',pause:'M6 4h4v16H6zm8 0h4v16h-4z',next:'M5 5l11 7-11 7ZM19 5v14',
    home:'M2 11l10-8 10 8M5 9v12h5v-6h4v6h5V9',
    rank:'M3 19V9h6v10m0 0V4h6v15m0 0v-6h6v6M2 20h20',
    ticket:'M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6zM14 6v3m0 3v1m0 3v2',
    cup:'M6 4h12v5a6 6 0 1 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v6m-5 0h10',
    heart:'M12 21 3 12C-2 6 6-1 12 6c6-7 14 0 9 6Z',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM12 6v6l4 2',
    arrowDown:'m4 8 8 8 8-8',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'
  }
  function icon(key){
    return '<svg class="fb-icon" aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="'+shapes[key]+'"/></svg>'
  }
  const meter=()=>'<span class="fb-meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const time=n=>[Math.floor(n/60),Math.floor(n%60)].map(n=>String(n).padStart(2,'0')).join(':')
  window.FifthBeatGraphics={icon,meter,safe,time}
})()
