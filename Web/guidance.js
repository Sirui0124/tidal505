/* Only the next optional destination. The mission and the player's choices stay authoritative. */
'use strict';
const CampGuidance=(()=>{
  const S=typeof IslandSeason==='undefined'?require('./season.js'):IslandSeason;
  const T=typeof CampTime==='undefined'?require('./timetable.js'):CampTime;
  const E=typeof CampErrand==='undefined'?require('./errand.js'):CampErrand;
  const Chat=typeof CampStories==='undefined'?require('./conversations.js'):CampStories;
  const margin=6; // Minutes reserved for walking between rooms.
  function nearby(s,goal,{room,spots,position}){
    // Measure the walk to an actual interaction point in the current scene.
    let best=null,distance=room==='island'?10:5;
    for(const q of spots){
      const id=q.guest||q.id;
      if(q.hide||id===goal.person||!s.league.people[id]?.active)continue;
      if(!q.guest&&!q.story&&!['roommate','meet'].includes(q.visitor)&&
         !(room==='island'&&id==='chen'&&E.atDesk(s)))continue;
      if(q.peer?.rig.visible===false)continue;
      // A new topic or an interrupted conversation is welcome. Don't keep
      // sending the player back to someone they just finished talking to.
      if(!Chat.unfinished(s,id)&&(s.chats?.[id]?.length||s.song?.tastes?.[id]!=null||
        s.preTalk?.[id]!=null||s.tableTalk?.[id]!=null||s.roommates?.[id]?.pick!=null))continue;
      const d=Math.hypot(position.x-q.x,position.y-q.y);
      if(d>=distance)continue;
      distance=d;best={key:'chat-'+id,person:id,spot:q.id,icon:'chat',title:'和'+S.names(s,id)+'聊聊'};
    }
    return best;
  }
  function alternative(s,goal,scene){
    if(s.phase!=='field'||s.activeEvent||s.night||scene.target||s.energy<8||
      T.remaining(s)<=30||E.pending(s)||s.pack?.crate===1)return null;
    if(goal.kind!=='find'&&goal.kind!=='song')return null;
    const room=scene.room,day=S.day(s);
    if(day===1&&s.arrival&&s.arrival!=='met'){
      return s.arrival==='explore'&&room==='island'?nearby(s,goal,scene):null;
    }
    // A meal and a break are distinct trips. Entering 603 never advances the day.
    const canDo=id=>T.remaining(s)>=T.durations[id]+margin&&S.describe(s,id).go;
    const dorm=()=>room!=='dorm'&&goal.spot!=='dorm'&&canDo('bed')
      ?{key:'dorm',spot:'dorm',title:'回 603 宿舍',icon:'home'}:null;
    if(goal.spot==='meal')return room==='meal'?null:dorm();
    if(room!=='meal'&&!s.today.food&&s.clock.minute>=660&&canDo('food'))
      return {key:'meal',spot:'meal',title:'去食堂吃饭',icon:'meal'};
    // 两间教室相通。初舞台自练时可以去找老师，到了面前再选是否上课。
    if(room==='studio'&&day<=3&&!s.idx&&!s.theme?.active&&s.song?.id&&
      goal.kind==='find'&&goal.spot===goal.person&&['vocal','dance'].includes(goal.spot)&&
      scene.spots.some(q=>q.id==='coach'&&!q.hide)){
      const training=S.coachLessons(s)[0];
      if(training?.go)return {key:'coach',spot:'coach',title:'找方老师',icon:'coach',training};
    }
    if(s.steps&&s.energy<40)return dorm();
    if(day>3||s.energy<T.rules.restLimit||goal.spot==='dorm')return null;
    return nearby(s,goal,scene);
  }
  return {alternative};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampGuidance;
