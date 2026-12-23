// Change a recording only after the source/season.json lyric, duration and hash checks.
// Keep these slot keys stable for imports, practice history, full-track and replay IDs.
// Line indices below refer to the seven-line broadcast edit. They are not singer credits.
const TideProgram=Object.freeze({
  slots:[
    {key:'window', master:'song_010_solo', scene:'初舞台 · 吉他'},
    {key:'first', master:'song_004_solo', scene:'一公', ensemble:'firstGroup'},
    {key:'lamp', master:'song_002_solo', scene:'二公 / 初舞台 · 钢琴'},
    {key:'tide', master:'song_003_lead', scene:'三公 / 初舞台 · 舞曲'},
    {key:'final', master:'song_005_solo', scene:'决赛', ensemble:'finalGroup'},
    {key:'theme', master:'song_001_solo', scene:'主题曲', ensemble:'themeGroup'},
    {key:'firstGroup', master:'song_004_group', scene:'一公 · 合唱'},
    {key:'finalGroup', master:'song_005_group', scene:'决赛 · 合唱'},
    {key:'themeGroup', master:'song_001_group', scene:'主题曲 · 合唱'}
  ],
  guests:['song_008_group','song_007_group','song_009_solo','song_006_group'],
  // Each slot may replace the cut, parts and hits. When cueLine is omitted use the first chorus.
  defaults:{beforeHook:2,partLines:[0,2,5],parts:['主歌','副歌','收尾'],hitLines:[1,2,3,4,5,6]}
})
