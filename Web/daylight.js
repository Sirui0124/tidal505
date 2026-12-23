/* The same slice of the day drives sky, window light and the sea beyond the glass.
   Decode only the next sky while a rehearsal runs. Switching rooms reuses it. */
'use strict';
const CampLight=(()=>{
  const looks={
    day:    [0xffe3bd,1,   0xcfeaff,1,   0xfff4e5,.61,1,    0xffffff],
    noon:   [0xfff3d8,1.08,0xb4d9ff,1.08,0xfff6ed,.62,.92,  0xf7fcff],
    amber:  [0xffbf81,.82, 0xb0d0fd,.80, 0xffdeac,.67,1.08, 0xffd6ad],
    sunset: [0xff8661,.48, 0x91ace5,.68, 0xffdbbd,.76,1.23, 0xe68a76],
    blue:   [0x87adff,.25, 0x7b96de,.55, 0xffd9ad,.82,1.46, 0x4d629b]
  };
  function inside(V,key){
    const r=V.room;
    if(!r||r.key==='show'||r.look===key)return;
    const [sunColor,sunPower,skyColor,skyPower,fill,fillPower,practicals,sea]=looks[key];
    const {sun,sky,bounce,bulbs}=r.lamp,bed=r.key==='dorm';
    sun.color.setHex(sunColor);sun.intensity=(bed?1.51:3.29)*sunPower;
    sky.color.setHex(bed&&key==='day'?0xffdec7:skyColor);sky.intensity=(bed?1.18:1.42)*skyPower;
    bounce.color.setHex(fill);bounce.intensity=fillPower;
    bulbs.forEach((b,i)=>{b.intensity=(bed&&!i?4.4:14)*practicals});
    V.seaTint.setHex(sea);r.look=key;
  }
  function create(W,V){
    let staged=null,pending=null;
    function prepare(minute){
      const key=CampTime.period(minute)[1];
      if(staged&&staged.key!==key){
        staged.image.then(tex=>tex?.dispose());staged=null;
      }
      if(!staged&&key!==W.sky&&key!==pending?.key){
        staged={key,image:IslandStage.sky(key).catch(()=>null)};
      }
    }
    async function sync(minute){
      const key=CampTime.period(minute)[1];
      // Multiple transitions can wake up together. The first one may own a new
      // sky already, so every waiter rechecks before consuming the staged image.
      while(pending)await pending.work;
      if(W.sky!==key){
        prepare(minute);
        const {image}=staged;staged=null;
        const entry={key,work:image.then(tex=>W.skyTime(key,tex))};
        pending=entry;
        try{await entry.work}finally{if(pending===entry)pending=null}
      }
      inside(V,key);
    }
    return {prepare,sync};
  }
  return {create};
})();
