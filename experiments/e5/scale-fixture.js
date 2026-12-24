// Stable IDs are one-based page positions. Each task has one gold paragraph.
export const tasks = [
  ['EN','How many volunteers completed the cedar trial?',1],
  ['EN','Where can museum guests leave backpacks?',2],
  ['EN','When does the island ferry stop running?',3],
  ['EN','Which file format is required for poster submissions?',4],
  ['KO','삼나무 실험을 끝낸 사람은 몇 명인가요?',1],
  ['KO','도서관에서 노트북을 며칠 빌릴 수 있나요?',5],
  ['KO','기숙사 보증금은 언제 돌려받나요?',6],
  ['KO','천문대 야간 관측이 취소되는 조건은?',7],
  ['MIX','박물관 backpack 보관 장소가 어디야?',2],
  ['MIX','API request limit은 분당 몇 건이야?',8],
  ['MIX','졸업식 livestream 어디서 봐?',9],
  ['MIX','campus shuttle 첫차는 몇 시야?',10]
]
export const absent = 'What is the emergency phone number for the dental clinic?'
const evidence = [
  'Of the volunteers enrolled in the cedar trial, forty two completed every visit including the final review.',
  'Museum visitors must leave backpacks in the free lockers beside the main entrance before entering the gallery.',
  'The last ferry to the island departs at nine each evening, including weekends and public holidays.',
  'Please submit your conference poster as a single PDF file with all fonts embedded before the review.',
  '도서관 노트북 대여 기간은 사흘이며 학생증이 필요합니다.',
  '기숙사 보증금은 퇴실 점검 후 일주일 안에 환급됩니다.',
  '천문대는 비가 오면 야간 관측을 취소하고 문자로 알립니다.',
  'The public API accepts up to sixty requests per minute for each registered developer account.',
  '졸업식 생중계는 학교 공식 영상 채널에서 시청할 수 있습니다.',
  'The first campus shuttle leaves the north gate at seven in the morning during the academic term.'
]
const subjects = [
  'cedar trial','museum gallery','island ferry','poster submission','library laptop',
  'dormitory deposit','observatory tour','public API','graduation ceremony','campus shuttle',
  'biology seminar','science fair','archive visit','research grant','student workshop',
  'concert hall','sports festival','housing office','design lab','language course'
]
const patterns = [
  'The # team invites new volunteers to attend a short safety briefing in room @ on Monday.',
  'For questions about # registration, please bring your printed confirmation to desk @ before noon.',
  'A revised map for the # project shows accessible routes from building @ to the central lawn.',
  'Students can review the # budget report in section @ of the annual finance handbook.',
  'The committee moved the # planning meeting to room @ because of repairs in the main building.',
  'To update your # contact preferences, open the settings menu and select option @ under notifications.',
  'Staff will collect feedback about the # experience at booth @ during the spring open house.',
  'A recorded interview with the # coordinator appears in episode @ of the student radio series.',
  'Please check page @ for the new # guidelines on photography and personal data protection.',
  'The # schedule for next year is still under review by the group assigned to district @.',
  'A translation of the # announcement is available at the information counter near gate @ today.',
  'The latest # survey received @ comments from local residents about access for people with disabilities.'
]
export function page(n) {
  const rows = [...evidence]
  for(let i=0;i<n-10;i++){
    const subject=subjects[i%20]
    const pattern=patterns[(Math.floor(i/20)+i%20)%12]
    rows.push(pattern.replace('#',subject).replace('@',String(10+i%80)))
  }
  return rows.map((text,i)=>'<p id="p'+(i+1)+'">'+text+'</p>').join('\n')
}
export function corpus(n){
  const rows=Array.from(page(n).matchAll(/<p id="p(\d+)">([^<]+)<\/p>/g),m=>m[2])
  if(rows.length!==n || new Set(rows).size!==n)throw Error('invalid fixture')
  return rows
}
