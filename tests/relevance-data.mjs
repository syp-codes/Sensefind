// Development set v1. Original research briefs, sources and scope in docs/mvp-02a-7.md.
// Passage IDs are zero-based DOM positions, including filtered units. Each intent
// lists direct IDs, supporting IDs, then parallel EN, KO and mixed prompts.
// Unlisted IDs have grade 0. Empty arrays on both axes mean no answer on this page.
export const pages = [
  {
    id:'orbit', lang:'en',
    units:[
      ['nav','Mission archive'],
      ['h1','Tracking Dimorphos after the DART collision'],
      ['p','The small asteroid circles Didymos. Researchers studied how this motion changed following a spacecraft strike.'],
      ['h2','Measurement channels'],
      ['p','DART photographed its target on approach. The Deep Space Network relayed these pictures to Earth.'],
      ['p','Goldstone radar used reflected radio waves from both bodies to measure their relative position and velocity after the collision.'],
      ['p','The times of dips in the brightness record let scientists infer the geometry of the orbit and the shape of the smaller body.'],
      ['h2','Evolution of the orbital period'],
      ['p','Initially the time for one circuit fell by 32 minutes and 42 seconds. The average separation also decreased.'],
      ['p','Continued loss of rocky debris accompanied further shortening over the next few weeks.'],
      ['p','Once stable, a revolution took 11 hours, 22 minutes and 3 seconds, a net reduction of 33 minutes and 15 seconds.']
    ],
    tasks:[
      [[5],[],'Which technique tracked relative speed after the strike?','충돌 후 두 천체의 상대 속도는 어떤 방법으로 측정했나?','충돌 뒤 relative velocity는 뭘로 측정했어?'],
      [[6],[],'What did the timing of dimming events reveal?','밝기가 떨어진 시점들을 보면 무엇을 추론할 수 있나?','밝기 변화 timing으로 뭘 알아냈어?'],
      [[10],[8,9],'How much shorter was a full circuit once the system settled?','안정된 뒤 한 바퀴 도는 시간은 총 얼마나 줄었나?','최종 orbital period 감소량은 얼마야?'],
      [[9],[8,10],'What material was shed while the period kept shrinking?','주기가 계속 짧아지는 동안 어떤 물질이 떨어져 나갔나?','공전 시간이 계속 줄 때 어떤 debris가 빠져나갔어?'],
      [[],[],'How massive was the spacecraft at impact?','충돌 당시 우주선 질량은 얼마였나?','충돌 시 spacecraft 질량은 몇 kg야?'],
      [[],[],'What temperature was recorded on the surface?','표면에서 측정된 온도는 얼마인가?','표면 temperature 측정값이 얼마야?']
    ]
  },
  {
    id:'valley', lang:'ko',
    units:[
      ['nav','자료실'],
      ['h1','캘리포니아 수로와 지반 침하'],
      ['p','연구진은 수로의 추가 피해를 줄이기 위해 샌호아킨 계곡 서부에서 145킬로미터 구간 주변을 조사했다.'],
      ['h2','관측 방법'],
      ['p','2003년부터 2010년까지 지반 변형을 조사하는 데 위성 레이더 간섭계, 위성 위치 측량, 수준 측량과 관측정 자료를 활용했다.'],
      ['p','지표 고도, 지하 변형과 수위의 연속 기록을 합치면 지하수를 퍼 올릴 때 대수층이 어떻게 반응하는지 분석할 수 있다.'],
      ['p','해안 산맥에 가까운 일부 지역은 계절에 따라 땅이 가라앉고 다시 올라와 장기적인 고도 손실이 거의 없었다.'],
      ['h2','2008년부터 2010년까지의 지역별 차이'],
      ['p','침하량이 25밀리미터 이상인 지역의 총면적은 약 1만 2천 제곱킬로미터였다.'],
      ['p','엘니도 남쪽 마데라 카운티에서는 최대 540밀리미터를 기록했다.'],
      ['p','픽슬리 서쪽 툴레어 카운티의 최댓값은 345밀리미터였다.']
    ],
    tasks:[
      [[2],[],'How long was the section investigated to prevent more damage?','추가 피해를 막으려 조사한 수로 구간은 몇 킬로미터인가?','피해 방지를 위해 조사한 aqueduct 구간 길이는?'],
      [[5],[4],'Which continuous observations show how the aquifer responds to pumping?','양수에 대한 대수층의 반응을 보려면 어떤 연속 자료를 합치는가?','pumping에 대한 대수층 반응을 볼 때 어떤 연속 관측치를 합쳐?'],
      [[6],[],'Why was little elevation lost over time near the coastal mountains?','해안 산맥 근처에서 장기적인 높이 변화가 작았던 이유는?','해안 산맥 근처에선 왜 장기 elevation 변화가 작았어?'],
      [[10],[7,9],'What was the maximum sinking west of Pixley?','픽슬리 서쪽의 최대 침하량은 얼마였나?','Pixley 서쪽 최대 subsidence는 몇 밀리미터야?'],
      [[],[],'What did it cost to repair the canal?','수로 보수에 든 비용은 얼마인가?','수로 repair 비용이 얼마야?'],
      [[],[],'How many wells were sampled?','조사한 관측정은 총 몇 개인가?','샘플링한 well은 총 몇 개야?']
    ]
  },
  {
    id:'clock', lang:'en',
    units:[
      ['nav','Browse physics'],
      ['h1','Gravity across a cloud of strontium'],
      ['p','At lower elevations a clock runs more slowly. The corresponding radiation shifts to lower frequency.'],
      ['p','A 2010 experiment compared independent clocks with a vertical separation of 33 centimeters.'],
      ['h2','A smaller comparison at JILA'],
      ['p','The new comparison used two regions of a single atom cloud in place of independent clocks.'],
      ['p','Their vertical separation was just one millimeter.'],
      ['p','Microscopic imaging mapped how frequency varied across the sample.'],
      ['h2','Precision'],
      ['p','After 90 hours of observations the comparison was 50 times as precise as earlier clock comparisons.'],
      ['p','These experiments may help researchers examine how gravity and quantum mechanics interact.'],
      ['footer','JILA is operated jointly by NIST and the University of Colorado Boulder.']
    ],
    tasks:[
      [[2],[],'Which clock runs slower when their heights differ?','높이가 다른 두 시계 중 어느 쪽이 더 느리게 가나?','높이가 다르면 어느 clock이 더 느려?'],
      [[6],[5,3],'How far apart were the regions in the newer experiment?','새 실험에서 비교한 두 영역 사이 거리는 얼마인가?','새 실험의 두 region 간격이 얼마야?'],
      [[9],[8],'How long did the team collect data for the precision comparison?','정밀도 비교를 위해 얼마 동안 관측했나?','precision 비교할 때 몇 시간 데이터를 모았어?'],
      [[11],[],'Which institutions jointly operate the laboratory?','연구소를 공동으로 운영하는 기관은 어디인가?','어느 기관들이 이 lab을 공동 운영해?'],
      [[],[],'What was the exact number of trapped atoms?','가둔 원자의 정확한 개수는?','포획된 atom 개수는 정확히 몇 개야?'],
      [[],[],'How much electricity did the equipment consume?','장비의 전력 소비량은 얼마인가?','실험 장비 power consumption은 얼마야?']
    ]
  },
  {
    id:'ozone', lang:'ko',
    units:[
      ['nav','기상 자료 검색'],
      ['h1','2023년 남극 오존 구멍 관측'],
      ['p','미국 항공우주국과 해양대기청은 인공위성과 기구로 오존층 상태를 관측했다.'],
      ['h2','하루 최대 면적'],
      ['p','9월 21일에 약 2천6백만 제곱킬로미터까지 넓어졌다.'],
      ['h2','감소가 심한 기간의 평균'],
      ['p','9월 7일부터 10월 13일까지 평균 면적은 약 2천310만 제곱킬로미터였다.'],
      ['p','이 평균값은 북아메리카의 넓이와 비슷했다.'],
      ['h2','남극점의 관측 장비'],
      ['p','기상 관측 기구에는 오존존데를 실어 띄웠고 지상에서는 돕슨 분광광도계를 사용했다.'],
      ['p','성층권의 일부 높이에서 오존 농도가 영이 되더라도 대기 기둥 전체의 오존이 사라진 것은 아니다.']
    ],
    tasks:[
      [[4],[3],'When did the Antarctic hole reach its greatest extent?','남극 오존 구멍이 가장 넓었던 날은 언제인가?','남극 ozone hole이 최대였던 날짜는?'],
      [[6],[5,7],'What was the mean area over the peak season?','오존 감소가 심한 기간에 평균 면적은 얼마였나?','peak season 동안 평균 면적은 얼마였어?'],
      [[9],[8,2],'Which instrument remained on the ground?','지상에서 사용한 측정 기기는 무엇인가?','지상에서 쓴 instrument 이름이 뭐야?'],
      [[10],[],'Does zero at one altitude imply no ozone in the entire column?','특정 고도에서 오존이 없으면 대기 전체에도 없는가?','한 고도에서 0이면 total column에도 오존이 없어?'],
      [[],[],'How many balloons were released that year?','그해 관측 기구를 몇 개나 띄웠나?','그해 weather balloon 몇 개를 날렸어?'],
      [[],[],'When did the hole completely close?','오존 구멍이 완전히 닫힌 날짜는?','ozone hole이 완전히 닫힌 게 언제야?']
    ]
  }
]

export const languages=['en','ko','mixed']
export function queries(doc){
  return doc.tasks.flatMap(([direct,support,...texts],i)=>texts.map((text,j)=>({
    id:doc.id+'-'+(i+1)+'-'+languages[j],lang:languages[j],text,
    grades:doc.units.map((_,k)=>direct.includes(k)?2:support.includes(k)?1:0)
  })))
}
