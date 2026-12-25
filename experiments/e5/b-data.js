// EXP-02B v1. Each row defines a distinct intent, sufficient passage(s),
// a confusable negative and three paired queries. Pipe separates fields.
const dev = `
number|Of 410 volunteers screened, 284 completed the sleep trial.|The pilot sleep trial enrolled 284 but only 90 completed follow-up.|How many completed the sleep trial?|수면 실험을 끝낸 사람은 몇 명인가요?|sleep trial 끝까지 참여한 인원은?
identifier|Course CS-407 requires a signed supervisor waiver before registration.|CS-470 requires a supervisor meeting after registration.|CS-407|CS-407 등록 조건이 뭐죠?|CS-407 waiver가 필요해?
paraphrase|To restore a deleted board, open the trash within seven days.|Deleting a workspace permanently removes all its boards.|Can I get my erased board back?|지운 보드를 되살릴 수 있나요?|삭제한 board 복구 방법
multi|The client retries after 30 seconds.~The client abandons a request after four attempts.|The legacy agent makes four attempts every ten minutes.|Client retry delay and attempt limit|클라이언트 재시도 간격과 횟수 제한|client retry 주기랑 최대 횟수 알려줘
ambiguous|Returns of winter coats fell by twelve percent after the sizing update.|Portfolio returns rose twelve percent after restructuring.|coat returns|코트 반품 추이|coat 반품 trend
paraphrase|The analyst vacancy accepts an equivalent apprenticeship in place of a degree.|The senior analyst internship requires current degree enrollment.|Can an analyst applicant substitute training for college?|분석가 지원 시 학위를 대체할 경력이 있나요?|analyst 지원할 때 degree 대신 직업 훈련 가능?
identifier|The lab archived interview transcripts under REF-8291 in a restricted vault.|REF-8297 covers survey responses in a public archive.|REF-8291|면접 기록 REF-8291 보관 장소|REF-8291 transcript 어디 있어?
number|Off-campus students may borrow a laptop for 21 days.|Faculty laptop loans run for 21 weeks.|off-campus laptop loan duration|통학생의 노트북 대여 기간|통학생 laptop 몇 일 빌려?
multi|The travel pass covers buses in zone B.~Riders must activate the travel pass before boarding.|Zone A buses accept paper tickets on boarding.|Which buses take the travel pass and when do I activate it?|교통권 버스 적용 구역과 활성화 시점|travel pass 버스 zone이랑 activation 시점
paraphrase|An expired certificate interrupts synchronization until the trust store is refreshed.|Synchronization continues while the password is refreshed.|How do I resume syncing after certificate expiry?|인증서 만료로 중단된 동기화를 재개하려면?|인증서 만료 후 sync 다시 켜는 법
number|The northern warehouse wrote off 630 damaged units during March.|The southern warehouse shipped 630 repaired units in March.|March inventory losses in the north|북부 창고 삼월 폐기 수량|북쪽 warehouse 3월 손실 몇 개야?
identifier|Vacancy OPS-18 involves overnight dispatch shifts in Denver.|Vacancy OPS-81 schedules daytime dispatch shifts in Denver.|OPS-18|OPS-18 근무 시간대|OPS-18 shift 언제야?
paraphrase|The survey excluded minors because guardian consent was unavailable.|The interview study admitted minors with written permission.|Why were children omitted from the survey?|설문에서 미성년자를 뺀 이유|survey에 미성년자 왜 빠짐?
ambiguous|Academic appeals must reach the dean within five working days of grading.|Parking appeals go to campus security within five days.|grade challenge window|성적 이의 신청 기한|grade appeal 기한
number|A family subscription supports six independent profiles.|Business subscriptions include six guest seats.|How many family profiles can I create?|가족 요금제 사용자 수|family plan 프로필 몇 개?
identifier|Error DB_502 indicates exhaustion of pooled database connections.|HTTP 502 reports an upstream gateway fault.|DB_502|DB_502 원인이 뭐야?|DB_502 error 이유
multi|Retail expansion shifted to coastal towns.~The expansion budget comes from closing two inland stores.|The coastal marketing budget includes two radio campaigns.|Retail expansion location and financing|매장 확장 지역과 자금 출처|retail 확장 어디로 하고 funding은?
paraphrase|Field technicians must be able to lift equipment weighing 25 kilograms.|Office technicians receive a lifting safety manual.|Physical demands for field service staff|현장 기술직 체력 요건|field technician 힘 얼마나 필요해?
number|The drought model was trained on observations spanning 1984 through 2012.|The flood model was evaluated on observations from 2012 onward.|Training period for drought predictions|가뭄 예측 학습 자료 연도|drought model 학습 기간
ambiguous|Students changing residence halls must surrender old keys to reception.|Students changing encryption keys should contact IT.|dorm key handover|기숙사 열쇠 반납처|기숙사 key 어디에 내?
`
const test = `
identifier|Protocol XR-916 blinded the outcome assessors to treatment allocation.|XR-961 blinded participants but disclosed allocation to assessors.|XR-916|XR-916에서 배정 정보를 모르는 사람|XR-916 blinding 대상 누구야?
multi|Visiting scholars can enter the library on weekends.~A visiting scholar must present a passport at the library entrance.|Local alumni need a membership card for weekday library entry.|Visitor scholar library days and ID|방문 학자 도서관 입장 요일과 신분증|visiting scholar 도서관 언제 되고 ID는?
number|A single audio upload may contain at most 45 minutes of speech.|Video uploads accept 45 megabytes per file.|Maximum duration for an audio upload|음성 파일 업로드 시간 제한|audio upload 몇 분까지 돼?
paraphrase|Rotate the signing secret by publishing a second key before retiring the original.|Retiring a password disables interactive logins immediately.|How do I replace a signing key without downtime?|서명 키를 중단 없이 교체하는 순서|signing key 바꿀 때 순서 좀
ambiguous|Operating margin narrowed because freight expenses doubled.|Page margin increased to fit shipping labels.|margin pressure from shipping|배송비로 인한 수익성 변화|운송비가 margin에 준 영향
paraphrase|Applicants for the editor position must provide two published writing samples.|Editorial assistants review two unpublished drafts daily.|What portfolio should a prospective editor submit?|편집자 지원 작품 제출 조건|editor 지원 portfolio 뭐 내야 해?
number|The magnetic sensor drifted by 0.8 degrees after heating.|The optical sensor drifted by 0.8 degrees during cooling.|Magnetic drift following heat exposure|가열 후 자기 센서 편차|magnetic sensor 가열 후 drift 얼마?
identifier|Form HN-32 authorizes a temporary meal exemption for medical reasons.|Form HN-23 requests extra meal credits for athletes.|HN-32|HN-32 신청 용도|HN-32 form 용도 뭐야?
paraphrase|Enable quiet hours to suppress alerts while keeping incoming messages.|Airplane mode stops incoming messages and alerts.|Can I silence notifications without losing messages?|메시지는 받되 알림만 끄려면?|message 유지하고 알림 mute 가능?
multi|The export endpoint emits comma-separated records.~Every export response uses UTF-8 encoding.|The import endpoint accepts UTF-16 tab-separated records.|Export delimiter and character encoding|내보내기 구분자와 문자 인코딩|export delimiter랑 인코딩
number|Renewable power accounted for 38 percent of factory electricity in April.|Renewables supplied 38 percent of office power in May.|April clean energy share at factories|사월 공장 재생 에너지 비율|4월 factory 재생 전력 비중
identifier|Posting QA-604 requires a current maritime safety credential.|QA-640 lists a maritime credential as optional.|QA-604|QA-604 필수 자격증|QA-604 필수 certificate
paraphrase|The authors caution that recruiting only urban clinics limits applicability to rural patients.|Rural clinics helped design the recruitment materials.|Why might the clinical findings fail to generalize outside cities?|도시 밖 환자에게 결과를 적용하기 힘든 이유|연구 limitation 중 rural 환자 얘기
ambiguous|Course withdrawal after midterm leaves a W on the transcript.|Cash withdrawal after midnight triggers an account alert.|late course withdrawal mark|중간고사 후 수강 철회 표시|midterm 후 withdrawal 표시
number|The portable speaker lasts 14 hours at half volume.|Charging the speaker takes 14 minutes in boost mode.|Battery life at fifty percent volume|절반 음량에서 스피커 사용 시간|volume 반으로 하면 battery 몇 시간?
identifier|Status CACHE-17 means the replica index is stale.|Status CACHE-71 means the replica is unreachable.|CACHE-17|CACHE-17 의미|CACHE-17 status 뭐야?
multi|The merger combines the packaging and transport divisions.~The merger takes effect on the first Monday in June.|The transport division holds its annual meeting in June.|Which units merge and when is it effective?|합병 부서와 발효 날짜|merger 대상 팀이랑 시행일
paraphrase|The design role permits working from home except on studio review days.|Studio interns may observe design reviews from home.|When must the designer be onsite?|디자이너가 출근해야 하는 날|designer 재택 안 되는 날?
number|Water samples were frozen within 90 minutes of collection.|Soil samples were thawed for 90 minutes.|Time from water collection to freezing|물 채취 후 냉동까지 걸린 시간|water sample 몇 분 안에 냉동해?
ambiguous|Campus clubs may reserve rehearsal rooms through the arts council.|Athletic teams reserve locker rooms with the coach.|club rehearsal booking|동아리 연습실 예약처|club 연습실 booking 어디서?
`
const missing=[
 ['sleep lab address','CS-407 tuition','board color themes','client license fee','coat warranty'],
 ['XR-916 funding agency','library wifi password','audio transcription price','key vendor address','freight carrier name']
]
const negatives=[
 ['수면 연구비 총액','강의실 층수','보드 저장 용량','클라이언트 개발사','코트 제조국'],
 ['임상 시험 책임자 전화번호','도서관 좌석 수','음성 녹음 기기','서명 담당자 이름','화물 보험 금액']
]
const mixed=[
 ['sleep trial 참가비','CS-407 textbook 이름','board 공유 link 기한','client 지원 OS','coat 세탁 방법'],
 ['XR-916 종료일','library 프린터 요금','audio codec 종류','signing key 길이','freight 계약 만료일']
]
export function dataset(split){
 const s=Number(split==='test'), rows=(s?test:dev).trim().split('\n')
 const docs=[],queries=[],near=[]
 const add=text=>docs.push(text)
 rows.forEach((row,i)=>{
   const [type,gold,negative,...variants]=row.split('|')
   const ids=gold.split('~').map(add)
   variants.forEach((text,j)=>queries.push({id:split+i+'-'+j,type,lang:['en','ko','mix'][j],text,ids}))
   near.push(negative)
 })
 near.forEach(add)
 ;[missing,negatives,mixed].forEach((group,j)=>group[s].forEach((text,i)=>queries.push({id:split+'N'+j+i,type:'absent',lang:['en','ko','mix'][j],text,ids:[]})))
 const groups=s?['clinical sites','scholar services','media tools','replication systems','freight operations','design openings']:['laboratory studies','student services','workspace tools','client systems','regional sales','technical roles']
 const actions=s?['approved a revision to','reopened discussion of','postponed publication of','requested details on','changed the format of']:['reviewed','requested a summary of','revised','published','drafted an amendment to']
 const topics=s?['assessment criteria','room access','upload limits','key renewal','logistics costs','portfolio reviews','sensor calibration','notification settings','export formats','energy demand']:['survey methods','registration rules','storage policy','connection pools','warehouse losses','staffing plans','consent procedures','appeal forms','damaged goods','training records']
 for(let i=0;docs.length<1000;i++){
   const a=(i*173+11)%997
   const detail=['',' The committee retained the prior schedule pending consultation with regional offices.',' Staff must submit supporting records to the departmental coordinator. The coordinator reviews incomplete submissions at the next monthly meeting and returns them with written comments.',' The first draft circulated among department leads for comment before publication. Staff raised concerns about inconsistent records across locations and asked for a separate audit. The final report will list resolved discrepancies and explain how the review panel reconciled conflicting entries.'][a%4]
   add('In '+(2010+a%16)+', the team responsible for '+groups[a%6]+' '+actions[Math.floor(a/6)%5]+' '+topics[Math.floor(a/30)%10]+' in district '+(a%37+1)+'.'+detail)
 }
 return {docs,queries}
}
export const sizes=[10,50,100,250,500,1000]
