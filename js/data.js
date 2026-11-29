/* ==========================================================================
   data.js — 시대·도시·장소·인물·역사 이벤트
   ========================================================================== */

const ERAS = [
  {
    id:'joseon', name:'조선 후기', from:1864, to:1875, theme:'joseon',
    unit:'냥', living:4, glyph:'家',
    kicker:'高宗 元年', tagline:'쇄국의 시대, 그러나 바람은 이미 불고 있었다',
    desc:'대원군이 경복궁을 다시 세우고 서양의 배를 밀어내던 때. 양반의 격은 흔들리고, 장시에는 상평통보가 쏟아진다. 한 사람의 몫은 아직 적다.',
    moneyLabel:'냥'
  },
  {
    id:'gae', name:'개화기', from:1876, to:1896, theme:'gae',
    unit:'원', living:12, glyph:'開',
    kicker:'丙子 · 開港', tagline:'강화도에서 문이 열리고, 세상의 값이 다시 매겨졌다',
    desc:'부산·인천·원산이 열리고 일본 상인이 들어온다. 신문과 증기선, 그리고 조선을 둘러싼 열강의 그림자. 배울 것과 팔 것, 지킬 것이 뒤섞인다.',
    moneyLabel:'원'
  },
  {
    id:'empire', name:'대한제국', from:1897, to:1909, theme:'gae',
    unit:'원', living:16, glyph:'帝',
    kicker:'光武', tagline:'황제의 나라, 그러나 국권은 이미 흔들리고 있었다',
    desc:'대한제국이 선포되고 전차와 전등이 들어온다. 러일전쟁과 을사늑약, 그리고 의병의 함성. 무엇을 지키고 무엇을 팔 것인가.',
    moneyLabel:'원'
  },
  {
    id:'colonial', name:'일제강점기', from:1910, to:1945, theme:'colonial',
    unit:'원', living:22, glyph:'弔',
    kicker:'庚戌國恥', tagline:'총독부의 조선, 그러나 사람들은 아직 살아 있었다',
    desc:'경성의 전차와 백화점, 그리고 헌병과 태형. 창씨개명과 징용, 물산장려와 독립운동. 살아남는 일과 지키는 일이 정면으로 부딪힌다.',
    moneyLabel:'원'
  },
  {
    id:'liberation', name:'해방과 전쟁', from:1946, to:1960, theme:'liberation',
    unit:'원', living:1200, glyph:'解',
    kicker:'光復', tagline:'해방의 환호, 그 뒤에 온 분단과 전화(戰火)',
    desc:'38선이 그어지고 좌우가 갈린다. 1950년 6월, 전선이 한반도를 삼킨다. 살아남은 자는 폐허 위에서 다시 시작해야 한다.',
    moneyLabel:'원'
  },
  {
    id:'industrial', name:'산업화', from:1961, to:1987, theme:'industrial',
    unit:'원', living:6000, glyph:'産',
    kicker:'漢江의 기적', tagline:'보릿고개를 넘어 수출의 시대, 그러나 독재의 그늘도',
    desc:'5·16과 유신, 그리고 경부고속도로. 공장 굴뚝이 하늘을 찌르고, 노동자는 밤을 새운다. 재벌과 노동자, 기회와 희생이 함께 자란다.',
    moneyLabel:'원'
  },
  {
    id:'modern', name:'민주화와 금융', from:1988, to:2007, theme:'modern',
    unit:'원', living:350000, glyph:'現',
    kicker:'서울 올림픽', tagline:'세계로 열린 나라, 그러나 환란은 늘 문 앞에 있었다',
    desc:'올림픽과 민주화, IMF와 외환위기. 부동산과 주식, 벤처와 구조조정. 가문의 부는 이제 숫자와 정보의 속도로 오간다.',
    moneyLabel:'원'
  },
  {
    id:'ai', name:'AI 시대', from:2008, to:2026, theme:'ai',
    unit:'원', living:2500000, glyph:'AI',
    kicker:'초연결', tagline:'반도체와 AI, 그리고 다시 오른 부동산',
    desc:'금융위기를 지나 반도체와 플랫폼, 인공지능의 시대. 정보는 넘치고 확신은 사라졌다. 가문의 마지막 페이지가 여기서 쓰인다.',
    moneyLabel:'원'
  }
];

const ERA_MAP = {};
ERAS.forEach(e=>ERA_MAP[e.id]=e);

function eraIndex(id){ return ERAS.findIndex(e=>e.id===id); }
function eraAt(year){
  for(let i=ERAS.length-1;i>=0;i--){ if(year>=ERAS[i].from) return ERAS[i]; }
  return ERAS[0];
}

/* ---------------- 출신 ---------------- */
const ORIGINS = {
  yangban:{
    id:'yangban', name:'몰락 양반', tag:'양반가의 마지막 자손',
    desc:'성씨는 있으나 전답은 없다. 글과 체면, 그리고 먼 친척의 이름이 유산의 전부다.',
    mods:{int:8, mar:2, trd:0, net:6, vit:-2},
    money:22, fame:22, honor:62, food:8,
    bonus:'서당·관아에서 지략과 인맥이 강하다. 상업에는 서툴다.'
  },
  jungin:{
    id:'jungin', name:'중인·역관', tag:'왜관과 역관의 집안',
    desc:'한문과 왜어, 청어를 섞어 배운 집안. 신분은 낮으나 귀에는 가깝다.',
    mods:{int:6, mar:0, trd:4, net:5, vit:0},
    money:28, fame:14, honor:50, food:9,
    bonus:'외국어와 실무에 밝아 개화기에 유리하다. 이중언어 보너스.'
  },
  sangmin:{
    id:'sangmin', name:'상민·보부상', tag:'보부상의 아들',
    desc:'등짐장수와 봇짐장수 사이에서 자랐다. 값과 길을 아는 것이 곧 재산이다.',
    mods:{int:0, mar:0, trd:9, net:3, vit:4},
    money:34, fame:8, honor:44, food:10,
    bonus:'상술이 뛰어나 장사와 협상에 강하다. 초기 자금이 넉넉하다.'
  },
  nobi:{
    id:'nobi', name:'천민·노비', tag:'종의 몸으로 태어나',
    desc:'주인의 집에서 태어났다. 이름은 불렸으나 족보에는 없다. 몸은 강하고, 잃을 것은 적다.',
    mods:{int:-2, mar:5, trd:2, net:-2, vit:9},
    money:16, fame:2, honor:40, food:6,
    bonus:'체력이 강하고 위기에서 쉽게 죽지 않는다. 신분 상승이 어렵다.'
  }
};

const TRAITS = [
  {id:'smart', name:'총명', desc:'지략 +4', stat:{int:4}},
  {id:'strong', name:'강골', desc:'체력 +4', stat:{vit:4}},
  {id:'silver', name:'재담', desc:'인맥 +4', stat:{net:4}},
  {id:'greedy', name:'욕심', desc:'상술 +4, 명예 -3', stat:{trd:4}, honor:-3},
  {id:'brave', name:'용맹', desc:'무예 +4, 지략 -1', stat:{mar:4,int:-1}},
  {id:'steady', name:'근면', desc:'체력 +2, 상술 +2', stat:{vit:2,trd:2}},
  {id:'noble', name:'의리', desc:'명예 +6', honor:6},
  {id:'cold', name:'냉혹', desc:'상술 +2, 명예 -5', stat:{trd:2}, honor:-5}
];

/* ---------------- 도시 ---------------- */
const CITIES = {
  hanseong:{ key:'hanseong', glyph:'京', region:'중부',
    names:{joseon:'한양',gae:'한성',empire:'한성',colonial:'경성',liberation:'서울',industrial:'서울',modern:'서울',ai:'서울'},
    desc:{joseon:'육조거리와 남대문, 그리고 종로의 저잣거리.',gae:'감리서와 신식 학교, 왜인 거류지가 뒤섞인 도성.',empire:'황제의 궁궐과 전차, 전등이 처음 켜진 거리.',colonial:'총독부와 본정, 종로의 백화점이 들어선 제국의 수도.',liberation:'미군정과 국회, 폐허 위에서 다시 세워진 수도.',industrial:'청계천 판자촌과 여의도, 빌딩이 솟는 수도.',modern:'한강과 강남, 금융과 권력이 모이는 도시.',ai:'반도체와 AI, 세계가 주목하는 수도.'},
    extra:{joseon:['port'],colonial:['factory'],industrial:['factory'],modern:['factory'],ai:['factory']}
  },
  gaeseong:{ key:'gaeseong', glyph:'松', region:'중부',
    names:{joseon:'송도(개성)',gae:'개성',empire:'개성',colonial:'개성',liberation:'개성',industrial:'개성',modern:'개성',ai:'개성'},
    desc:{joseon:'송상의 본고장. 인삼과 직물이 오가는 상업 도시.',gae:'인삼 밭과 상회, 개성 상인의 셈이 빠르다.',empire:'전국 상권을 쥔 개성상인의 근거지.',colonial:'인삼과 직물, 조용하지만 돈은 도는 도시.',liberation:'38선 가까운 분단의 도시.',industrial:'휴전선 너머, 갈 수 없는 고향이 되었다.',modern:'갈 수 없는 고향.',ai:'갈 수 없는 고향.'},
    extra:{colonial:['factory'],industrial:[]}, locked:{industrial:true,modern:true,ai:true}
  },
  busan:{ key:'busan', glyph:'港', region:'영남',
    names:{joseon:'부산포',gae:'부산',empire:'부산',colonial:'부산',liberation:'부산',industrial:'부산',modern:'부산',ai:'부산'},
    desc:{joseon:'왜관이 놓인 남쪽 항구. 밀무역과 소문이 함께 들어온다.',gae:'개항장. 일본 상관과 조선 상인이 부딪히는 최전선.',empire:'경부선의 끝, 사람과 물자가 오가는 항구.',colonial:'부산부와 일본인 거류지, 공장과 부두.',liberation:'피난민이 몰려든 임시 수도.',industrial:'수출의 관문, 부두와 공장.',modern:'컨테이너 부두와 해운, 영화의 도시.',ai:'항만 물류와 관광, 그리고 청년의 도시.'},
    extra:{joseon:['port'],gae:['port'],empire:['port'],colonial:['port','factory'],liberation:['port'],industrial:['port','factory'],modern:['port'],ai:['port']}
  },
  incheon:{ key:'incheon', glyph:'津', region:'중부',
    names:{joseon:'인천',gae:'인천',empire:'인천',colonial:'인천',liberation:'인천',industrial:'인천',modern:'인천',ai:'인천'},
    desc:{joseon:'한강 어귀의 작은 포구.',gae:'제물포 개항장. 청·일·서양의 배가 닿는다.',empire:'경인선의 출발점, 인천항과 각국 조계.',colonial:'공장과 부두, 경성으로 가는 관문.',liberation:'미군이 상륙한 항구.',industrial:'수출 공업단지와 항만.',modern:'공항과 항만, 수도권의 관문.',ai:'공항과 바이오, 수도권의 관문.'},
    extra:{joseon:['port'],gae:['port'],empire:['port'],colonial:['port','factory'],liberation:['port'],industrial:['port','factory'],modern:['port'],ai:['port']}
  },
  pyongyang:{ key:'pyongyang', glyph:'平', region:'서북',
    names:{joseon:'평양',gae:'평양',empire:'평양',colonial:'평양',liberation:'평양',industrial:'평양',modern:'평양',ai:'평양'},
    desc:{joseon:'대동강과 성, 서북의 군사·상업 거점.',gae:'감리교 선교사와 석탄, 신식 학교가 들어선 도시.',empire:'평양 감사와 상인, 기독교 세력이 강한 도시.',colonial:'석탄과 공업, 신사참배가 강요된 도시.',liberation:'북한의 치하.',industrial:'분단의 도시.',modern:'분단의 도시.',ai:'분단의 도시.'},
    extra:{colonial:['factory'],liberation:[]}, locked:{industrial:true,modern:true,ai:true}
  },
  shanghai:{ key:'shanghai', glyph:'滬', region:'해외',
    names:{joseon:'상해',gae:'상해',empire:'상해',colonial:'상해',liberation:'상해',industrial:'상해',modern:'상해',ai:'상해'},
    desc:{joseon:'—',gae:'—',empire:'—',colonial:'임시정부와 조선인 거류민, 그리고 정보의 도시.',liberation:'임시정부가 돌아온 뒤의 상해.',industrial:'—',modern:'—',ai:'—'},
    extra:{colonial:['secret','port'],liberation:['secret','port']},
    avail:{colonial:true,liberation:true}, foreign:true
  },
  manchuria:{ key:'manchuria', glyph:'滿', region:'해외',
    names:{joseon:'만주',gae:'만주',empire:'만주',colonial:'만주(신경)',liberation:'만주',industrial:'만주',modern:'만주',ai:'만주'},
    desc:{joseon:'—',gae:'—',empire:'—',colonial:'독립군과 토벌대, 벌판과 산맥의 땅.',liberation:'해방 직후의 혼란.',industrial:'—',modern:'—',ai:'—'},
    extra:{colonial:['secret','dojo'],liberation:['secret','dojo']},
    avail:{colonial:true,liberation:true}, foreign:true
  }
};

const ERA_LOCS = {
  joseon:['gov','market','school','tavern','clinic','dojo','estate','black','church'],
  gae:['gov','market','school','tavern','clinic','news','estate','black','church','secret'],
  empire:['gov','market','school','tavern','clinic','news','exchange','estate','black','church','secret'],
  colonial:['gov','market','school','tavern','clinic','factory','news','exchange','estate','black','church','secret'],
  liberation:['gov','market','school','tavern','clinic','factory','news','estate','black','church'],
  industrial:['gov','market','school','tavern','clinic','factory','news','exchange','estate'],
  modern:['gov','market','school','tavern','clinic','news','exchange','estate','factory'],
  ai:['gov','market','school','tavern','clinic','news','exchange','estate','factory']
};

const LOC_TYPES = {
  gov:{glyph:'官', names:{joseon:'관아',gae:'관청',empire:'관청',colonial:'총독부·경찰서',liberation:'시청·경찰서',industrial:'시청·경찰서',modern:'시청·구청',ai:'시청·구청'},
    desc:{joseon:'수령과 이방, 세금과 송사가 오가는 곳.',gae:'새 제도와 옛 권력이 뒤섞인 관청.',empire:'황제의 명을 받은 관리들이 앉아 있다.',colonial:'총독의 명령과 조선인 순사, 그리고 취조실.',liberation:'새 나라의 행정과 치안.',industrial:'행정과 인허가, 공무원의 책상.',modern:'민원과 인허가, 그리고 각종 지원 사업.',ai:'디지털 민원과 정책, 스타트업 지원.'}},
  market:{glyph:'市', names:{joseon:'장시',gae:'시전·상점',empire:'시장',colonial:'시장',liberation:'시장',industrial:'시장',modern:'마트·백화점',ai:'마트·백화점'},
    desc:{joseon:'닷새마다 서는 장. 곡식과 무명, 소문이 함께 거래된다.',gae:'일본 상회와 조선 상점이 나란히 선 거리.',empire:'값이 오르내리고, 사람이 모인다.',colonial:'배급과 암거래, 삶의 값이 매겨지는 곳.',liberation:'텅 빈 진열대와 눈치 보는 흥정.',industrial:'새벽 시장과 도매상, 그리고 첫 월급.',modern:'카트와 세일, 소비의 시대.',ai:'새벽배송과 가격비교, 소비의 최전선.'}},
  school:{glyph:'學', names:{joseon:'서당',gae:'신식 학교',empire:'학교',colonial:'보통학교',liberation:'학교',industrial:'학교·대학',modern:'대학·학원',ai:'대학·학원'},
    desc:{joseon:'천자문과 사서, 그리고 과거의 꿈.',gae:'영어와 산술, 지구본이 걸린 교실.',empire:'신학문과 구학문이 다투는 교실.',colonial:'조선어 대신 일본어, 그러나 배움은 멈추지 않는다.',liberation:'폐허 속의 교실, 교과서는 다시 쓰인다.',industrial:'입시와 기술, 인재를 만드는 곳.',modern:'학점과 스펙, 그리고 인맥의 시작.',ai:'AI와 코딩, 다시 배우는 어른들.'}},
  tavern:{glyph:'酒', names:{joseon:'주막',gae:'주막·다방',empire:'다방',colonial:'다방·술집',liberation:'주막·다방',industrial:'다방·호프',modern:'카페·술집',ai:'카페·바'},
    desc:{joseon:'탁주 한 사발에 세상 돌아가는 이야기가 오간다.',gae:'커피와 술, 신문이 놓인 탁자.',empire:'은밀한 거래와 연애가 시작되는 자리.',colonial:'문학과 독립, 그리고 밀정이 섞여 앉는다.',liberation:'귀환자와 피난민이 만나는 자리.',industrial:'다방 아가씨와 사장님, 정보와 로비.',modern:'커피값보다 사람값이 비싼 시대.',ai:'노트북과 와이파이, 새로운 계약의 자리.'}},
  clinic:{glyph:'醫', names:{joseon:'약방',gae:'의원',empire:'의원',colonial:'병원',liberation:'병원',industrial:'병원',modern:'병원',ai:'병원'},
    desc:{joseon:'한약과 침, 그리고 턱없이 비싼 명약.',gae:'서양 의술과 청진기.',empire:'의사와 약값, 목숨의 값.',colonial:'조선인 병동과 일본인 병동이 나뉜 병원.',liberation:'약이 귀하고 의사가 귀한 시대.',industrial:'산업재해와 건강검진.',modern:'건강보험과 진료 예약.',ai:'정밀검진과 원격진료.'}},
  dojo:{glyph:'武', names:{joseon:'활터',gae:'훈련장',empire:'무관학교',colonial:'권투관',liberation:'권투관',industrial:'체육관',modern:'헬스장',ai:'헬스장·격투장'},
    desc:{joseon:'활과 창, 그리고 몸을 쓰는 법.',gae:'신식 군대의 훈련과 체조.',empire:'장교의 꿈과 군인의 길.',colonial:'주먹과 체력, 그리고 싸움의 기술.',liberation:'분노를 몸으로 푸는 곳.',industrial:'체력과 기술, 군대의 기억.',modern:'근육과 체력, 자기관리.',ai:'러닝머신과 스파링.'}},
  black:{glyph:'暗', names:{joseon:'야시',gae:'암시장',empire:'암시장',colonial:'암시장',liberation:'암시장',industrial:'암시장',modern:'지하경제',ai:'지하경제'},
    desc:{joseon:'남대문 밖 야시. 금지된 물건과 금지된 소문.',gae:'면세와 밀수, 감시의 눈을 피해.',empire:'총과 서류, 그리고 몸값.',colonial:'쌀과 약, 총과 위조품.',liberation:'미군 물자와 배급표.',industrial:'외제품과 달러, 그리고 사채.',modern:'불법 대출과 코인, 그리고 뒷돈.',ai:'가상자산과 개인정보, 보이지 않는 시장.'}},
  estate:{glyph:'宅', names:{joseon:'가문 저택',gae:'가문 저택',empire:'가문 저택',colonial:'가문 저택',liberation:'가문 저택',industrial:'가문 저택',modern:'가문 저택',ai:'가문 저택'},
    desc:{joseon:'기와와 마당, 그리고 대를 잇는 일.',gae:'개화한 집안의 사랑채.',empire:'초상화가 걸린 대청.',colonial:'창씨개명을 해야 하는 집안의 문패.',liberation:'피난살이의 판잣집.',industrial:'양옥과 마당, 그리고 텔레비전.',modern:'아파트와 강남, 그리고 상속.',ai:'고층 아파트와 오래된 가족사진.'}},
  port:{glyph:'港', names:{joseon:'나루',gae:'항구',empire:'항구',colonial:'부두',liberation:'부두',industrial:'부두',modern:'무역항',ai:'무역항'},
    desc:{joseon:'한강 나루와 포구, 배와 뱃사공.',gae:'증기선과 하역부, 밀항의 통로.',empire:'경인선과 인천항, 사람과 짐.',colonial:'부두 노동과 밀항, 그리고 감시.',liberation:'미군 화물과 피난민.',industrial:'수출 컨테이너와 하역 노동.',modern:'컨테이너와 물류, 세계와 연결.',ai:'자동화 항만과 물류 AI.'}},
  news:{glyph:'報', names:{joseon:'—',gae:'신문사',empire:'신문사',colonial:'신문사',liberation:'신문사',industrial:'신문사',modern:'신문사·방송',ai:'언론·플랫폼'},
    desc:{joseon:'—',gae:'활자와 윤전기, 여론의 시작.',empire:'황성신문과 매일신보, 논조의 싸움.',colonial:'검열과 삭제, 그 사이의 진실.',liberation:'호외와 논설, 새 나라의 목소리.',industrial:'조간과 석간, 권력의 나팔.',modern:'방송과 포털, 여론의 속도.',ai:'플랫폼과 알고리즘, 여론의 재편.'}},
  factory:{glyph:'工', names:{joseon:'—',gae:'공장',empire:'공장',colonial:'공장',liberation:'공장',industrial:'공장',modern:'공장·오피스',ai:'공장·오피스'},
    desc:{joseon:'—',gae:'방직과 제분, 기계가 처음 돌아간다.',empire:'경인선 연변의 공장 굴뚝.',colonial:'군수와 섬유, 조선인 노동자의 손.',liberation:'폐허에서 다시 돌아간 기계.',industrial:'수출과 섬유, 밤샘 노동.',modern:'반도체와 자동차, 기술의 현장.',ai:'스마트팩토리와 데이터센터.'}},
  exchange:{glyph:'財', names:{joseon:'—',gae:'—',empire:'증권취인소',colonial:'증권취인소',liberation:'거래소',industrial:'증권사',modern:'증권사·부동산',ai:'증권사·부동산'},
    desc:{joseon:'—',gae:'—',empire:'주식과 채권, 처음 생긴 판.',colonial:'주식과 채권, 그리고 식민지 자본.',liberation:'거래소의 재개, 그리고 투기.',industrial:'증권과 사채, 부동산의 씨앗.',modern:'주식과 아파트, 부의 속도.',ai:'AI 반도체와 코인, 다시 오른 집값.'}},
  secret:{glyph:'秘', names:{joseon:'—',gae:'비밀 결사',empire:'비밀 결사',colonial:'비밀 거점',liberation:'비밀 거점',industrial:'—',modern:'—',ai:'—'},
    desc:{joseon:'—',gae:'독립과 개화, 은밀한 모임.',empire:'의병과 특사, 목숨을 건 연락.',colonial:'임시정부와 독립군, 그리고 밀정.',liberation:'혼란한 서울의 은밀한 방.',industrial:'—',modern:'—',ai:'—'}},
  church:{glyph:'敎', names:{joseon:'성당',gae:'성당·교회',empire:'성당·교회',colonial:'교회',liberation:'교회',industrial:'교회',modern:'교회',ai:'교회'},
    desc:{joseon:'박해의 기억과 위안, 그리고 서학.',gae:'선교사와 학교, 신문물의 통로.',empire:'신앙과 교육, 그리고 독립의 씨앗.',colonial:'신사참배를 거부하는 목소리.',liberation:'피난민의 위안과 구호.',industrial:'새벽 기도와 인맥.',modern:'조용한 위안과 공동체.',ai:'조용한 위안과 공동체.'}}
};

/* ---------------- 직업 ---------------- */
const JOBS = [
  {id:'scholar', name:'훈장', era:['joseon','gae','empire'], pay:1.4, stat:'int', req:26, place:'school', desc:'서당을 열어 아이들을 가르친다.'},
  {id:'clerk', name:'관청 이속', era:['joseon'], pay:1.1, stat:'net', req:22, place:'gov', desc:'관아의 서류와 셈을 맡는다.'},
  {id:'peddler', name:'보부상', era:['joseon','gae'], pay:1.2, stat:'trd', req:20, place:'market', desc:'등짐을 지고 장과 장을 잇는다.'},
  {id:'servant', name:'머슴', era:['joseon'], pay:0.7, stat:'vit', req:12, place:'estate', desc:'남의 집 일을 해 먹고산다.'},
  {id:'interpreter', name:'역관', era:['gae','empire'], pay:2.2, stat:'int', req:34, place:'gov', desc:'왜어와 청어로 통역하고 거래한다.'},
  {id:'merchant', name:'상회 점원', era:['gae','empire','colonial'], pay:1.6, stat:'trd', req:24, place:'market', desc:'상회의 셈과 거래를 맡는다.'},
  {id:'reporter', name:'신문 기자', era:['gae','empire','colonial','liberation','industrial','modern'], pay:1.9, stat:'int', req:32, place:'news', desc:'세상의 소식을 글로 옮긴다.'},
  {id:'teacher', name:'교사', era:['empire','colonial','liberation','industrial','modern','ai'], pay:1.7, stat:'int', req:30, place:'school', desc:'아이들을 가르쳐 월급을 받는다.'},
  {id:'factory', name:'공장 노동자', era:['colonial','liberation','industrial'], pay:1.2, stat:'vit', req:20, place:'factory', desc:'기계 앞에서 몸을 쓴다.'},
  {id:'officer', name:'군인', era:['empire','liberation','industrial','modern'], pay:1.8, stat:'mar', req:30, place:'gov', desc:'제복을 입고 나라의 일을 맡는다.'},
  {id:'company', name:'회사원', era:['industrial','modern','ai'], pay:2.6, stat:'int', req:30, place:'factory', desc:'조직의 한 자리에서 일한다.'},
  {id:'engineer', name:'기술자', era:['industrial','modern','ai'], pay:3.4, stat:'int', req:44, place:'factory', desc:'기술로 값을 만든다.'},
  {id:'developer', name:'개발자', era:['modern','ai'], pay:6.5, stat:'int', req:52, place:'factory', desc:'코드로 제품을 만든다.'},
  {id:'executive', name:'임원', era:['modern','ai'], pay:12, stat:'net', req:58, place:'factory', desc:'회사의 큰 결정에 참여한다.'},
  {id:'civil', name:'공무원', era:['empire','colonial','liberation','industrial','modern','ai'], pay:1.9, stat:'net', req:28, place:'gov', desc:'행정의 한 자리를 지킨다.'}
];

/* ---------------- 이름 ---------------- */
const NAMES = {
  surname:['이','김','박','최','정','강','조','윤','장','임','한','오','서','신','권','황','안','송','류','홍','전','고','문','손','배'],
  maleOld:['창수','영수','상현','정식','만복','덕수','기영','재호','병철','두식','석구','동주','재만','태식','광수','의진','학수','봉수','성근','원섭','창규','진태','길상','수철'],
  femaleOld:['순임','말자','영숙','정순','옥분','금례','복순','춘자','명숙','미란','은주','혜숙','정자','화순','연이','덕분','기순','양순','춘월','분이'],
  maleModern:['민준','서준','도윤','예준','시우','하준','지호','준우','건우','현우','우진','선우','지훈','태윤','연우','정우','승민','윤재','지환','재현'],
  femaleModern:['서연','서윤','지유','하윤','민서','지우','수아','지아','다은','채원','예은','소율','유진','혜원','지민','서영','나윤','가은','아린','하은'],
  traits:['온순','강직','야심','교활','다정','냉정','쾌활','과묵','호탕','탐욕','지혜','경솔']
};

/* ---------------- 전투 설정 ---------------- */
const BATTLES = {
  byeongin:{ title:'병인양요 · 강화도', enemy:'프랑스 함대', power:38, rounds:3, reward:{fame:10,honor:10,money:2}, desc:'프랑스군이 강화도를 불태우고 있다. 관군과 의병이 모인다.' },
  sinmi:{ title:'신미양요 · 광성보', enemy:'미국 함대', power:46, rounds:3, reward:{fame:9,honor:9,money:1}, desc:'미국 군함이 강화 해협을 거슬러 올라온다.' },
  donghak:{ title:'동학 농민군', enemy:'관군·일본군', power:34, rounds:3, reward:{fame:8,honor:6,money:1}, desc:'죽창을 든 농민과 총을 든 관군이 마주친다.' },
  uibyeong:{ title:'정미의병', enemy:'일본 헌병', power:52, rounds:3, reward:{fame:11,honor:12}, desc:'군대가 해산되었지만 총은 남아 있다.' },
  manchu:{ title:'청산리 전투', enemy:'일본 토벌대', power:62, rounds:4, reward:{fame:14,honor:14}, desc:'만주의 벌판, 독립군과 토벌대가 조우한다.' },
  colonialraid:{ title:'비밀 거점 습격', enemy:'일본 경찰대', power:48, rounds:3, reward:{fame:8,honor:8}, desc:'연락망이 노출되었다. 문을 부수는 소리가 들린다.' },
  war50:{ title:'6·25 전쟁', enemy:'인민군', power:44, rounds:4, reward:{fame:9,honor:8,money:2}, desc:'전선이 무너지고 있다. 총을 들 사람이 필요하다.' },
  war51:{ title:'1·4 후퇴', enemy:'중국군', power:62, rounds:4, reward:{fame:10,honor:9}, desc:'혹한 속에서 후퇴한다. 버티는 자만이 산다.' },
  vietnam:{ title:'베트남 파병', enemy:'베트콩', power:55, rounds:4, reward:{money:4,fame:6,honor:4}, desc:'정글의 열기, 그리고 낯선 적.' },
  gang:{ title:'조직과의 충돌', enemy:'사채업자 무리', power:40, rounds:3, reward:{money:3,fame:3}, desc:'뒷골목의 셈이 틀어졌다.' },
  rival:{ title:'경쟁사와의 결전', enemy:'경쟁 기업', power:52, rounds:3, reward:{money:6,fame:5}, desc:'시장을 둘러싼 마지막 협상 테이블.' }
};

/* ---------------- 역사 이벤트 ----------------
   effects: money(생활비 단위), food, health, fame, honor, wanted, stat{}, rel{}, flags{}, debt, asset{}
   risk: {p, ...effects, text}
   battle: BATTLES 키
------------------------------------------------ */
const HISTORY = [
  {id:'h1864_gung', y:1864, m:4, title:'경복궁 중건', glyph:'宮', era:'joseon',
   text:'대원군이 경복궁을 다시 짓는다며 전국의 백성을 끌어모은다. 당신의 마을에도 인부 모집 공고가 붙었다. 하루 품삯은 쌀 한 되. 몸을 쓰면 돈이 되지만, 몸은 하나뿐이다.',
   choices:[
    {label:'궁궐 공사에 나간다', hint:'체력 -6, 자금 +1.5, 명성 +1',
     effects:{health:-6, money:1.5, fame:1, flags:{labor:1}}, outcome:'흙과 돌을 나르는 두 달. 손에 물집이 잡혔지만 쌀을 받아 왔다.'},
    {label:'장시에서 장사나 한다', hint:'상술 판정, 자금 +2',
     effects:{check:{stat:'trd',diff:24}, success:{money:2.2,fame:1}, fail:{money:0.2,health:-2}, successText:'값이 오른 무명을 쥐고 있어 제값을 받았다.', failText:'값을 잘못 짚어 겨우 본전만 챘다.'}},
    {label:'집에서 글을 읽는다', hint:'지략 +2, 명예 +1',
     effects:{stat:{int:2}, honor:1}, outcome:'공사 소음 너머로 책을 읽었다. 세상이 시끄러울수록 글은 조용히 남는다.'}
   ]},
  {id:'h1866_sherman', y:1866, m:7, title:'제네럴 셔먼호 사건', glyph:'船', era:'joseon',
   text:'미국 상선이 대동강을 거슬러 올라와 약탈을 일삼다가 평양 관민에게 불탔다. 조정은 강경론으로 들끓고, 서양의 배가 다시 올 것이라는 소문이 돈다.',
   choices:[
    {label:'평양으로 가서 사정을 본다', hint:'자금 -1, 인맥 +2, 지략 +1',
     effects:{money:-1, rel:{people:3}, stat:{int:1}}, outcome:'불탄 배의 잔해와 사람들의 얼굴을 보았다. 이것이 시작이라는 예감이 들었다.'},
    {label:'조정의 강경책에 힘을 보탠다', hint:'명예 +3, 명성 +2',
     effects:{honor:3, fame:2, rel:{court:2}}, outcome:'척화의 상소에 이름을 올렸다. 조정에서 당신을 기억하게 되었다.'},
    {label:'서양 물건을 미리 사 모은다', hint:'상술 판정, 성공 시 자금 +3',
     effects:{check:{stat:'trd',diff:28}, success:{money:3}, fail:{money:-1,fame:-1}, successText:'서양 유리와 자물쇠를 싸게 사 두었다. 값이 뛰었다.', failText:'값을 잘못 짚어 창고만 채웠다.'}}
   ]},
  {id:'h1866_byeongin', y:1866, m:9, title:'병인양요', glyph:'亂', era:'joseon',
   text:'프랑스 함대가 강화도를 침공해 절과 관아를 불태우고 있다. 조정은 척화비를 세우라 명했고, 각지에서 의병이 일어난다. 강화로 가는 길에 사람들이 몰려간다.',
   choices:[
    {label:'의병에 몸을 담는다', hint:'전투 · 위험', effects:{battle:'byeongin', flags:{independence:1}}},
    {label:'관군을 따라 종군한다', hint:'전투 · 명예', effects:{battle:'byeongin', fame:1, rel:{court:2}}},
    {label:'피난길에 가족을 챙긴다', hint:'자금 -1, 건강 +4, 명예 -1',
     effects:{money:-1, health:4, honor:-1}, outcome:'강화의 사정은 알 길이 없었다. 가족을 데리고 남쪽으로 몸을 피했다.'},
    {label:'프랑스군에 통역으로 접근한다', hint:'지략 판정 · 위험 · 돈',
     effects:{check:{stat:'int',diff:34}, success:{money:4,wanted:8,flags:{proWest:1}}, fail:{health:-14,wanted:16}, successText:'그들의 말을 알아들어 물자 거래로 목돈을 만졌다. 조정은 아직 모른다.', failText:'통역으로 나섰다가 첩자로 몰려 붙잡혔다.'}}
   ]},
  {id:'h1871_sinmi', y:1871, m:5, title:'신미양요', glyph:'砲', era:'joseon',
   text:'미국 함대가 강화도 광성보를 공격했다. 어재연 장군이 죽고 수자기는 약탈당했다. 조정은 다시 척화를 외치지만, 배는 점점 더 자주 온다.',
   choices:[
    {label:'광성보로 달려간다', hint:'전투 · 명예', effects:{battle:'sinmi', honor:2}},
    {label:'무기와 화약을 팔아 돈을 번다', hint:'상술 판정 · 명예 -3',
     effects:{check:{stat:'trd',diff:26}, success:{money:4,honor:-3,fame:1}, fail:{money:-1,honor:-2}, successText:'전시의 값으로 화약을 넘겼다. 셈은 맞았지만 뒷말이 따랐다.', failText:'값을 부르다 관군에게 쫓겨났다.'}},
    {label:'사람들을 피해 산으로 들어간다', hint:'건강 +5, 명성 -1', effects:{health:5,fame:-1}, outcome:'산사의 스님과 두 달을 지냈다. 세상은 여전히 어지러웠다.'}
   ]},
  {id:'h1876_ganghwa', y:1876, m:2, title:'강화도조약', glyph:'約', era:'gae',
   text:'일본의 군함이 부산 앞바다에서 포를 쏘고, 조정은 강화도에서 조약을 맺었다. 부산과 인천이 열리고, 왜인 상인이 들어온다. 누군가에게는 재앙이고 누군가에게는 기회다.',
   choices:[
    {label:'개항장으로 가서 상업을 시작한다', hint:'자금 -2, 상술 +3, 상인 관계 +4',
     effects:{money:-2, stat:{trd:3}, rel:{merchant:4}, flags:{business:1}}, outcome:'부산의 왜관 앞에서 첫 거래를 맺었다. 숫자가 곧 말이 되는 세상이 왔다.'},
    {label:'조약 반대의 상소에 참여한다', hint:'명예 +6, 명성 +3, 수배 +4',
     effects:{honor:6, fame:3, wanted:4, flags:{independence:1}}, outcome:'만민공동회의 함성 속에 이름을 올렸다. 조정은 당신을 눈여겨보았다.'},
    {label:'통역과 실무를 배운다', hint:'자금 -1.5, 지략 +3',
     effects:{money:-1.5, stat:{int:3}}, outcome:'왜어와 셈을 익혔다. 문이 열린 시대에는 말이 무기가 된다.'}
   ]},
  {id:'h1882_imo', y:1882, m:6, title:'임오군란', glyph:'兵', era:'gae',
   text:'쌀을 못 받은 군인들이 도성에서 폭동을 일으키고 대원군이 다시 나선다. 일본 공사관이 불탄다. 거리마다 총성과 함성이 뒤섞인다.',
   choices:[
    {label:'군인들을 돕는다', hint:'무예 판정, 성공 시 명성 +5, 실패 시 수배',
     effects:{check:{stat:'mar',diff:28}, success:{fame:5,money:2,rel:{people:4}}, fail:{health:-10,wanted:8}, successText:'군인들과 함께 곡식 창고를 열었다. 백성들이 당신을 기억한다.', failText:'폭동에 휩쓸려 붙잡혔다가 겨우 빠져나왔다.'}},
    {label:'일본 공사관 쪽에 정보를 판다', hint:'자금 +4, 명예 -4, 친일 +1',
     effects:{money:4, honor:-4, flags:{proJapan:1}, rel:{colonial:2}}, outcome:'일본 공사관의 서기에게 사정을 알렸다. 은밀한 돈이 들어왔다.'},
    {label:'집을 지키고 문을 걸어 잠근다', hint:'건강 +3, 자금 -0.5', effects:{health:3, money:-0.5}, outcome:'사흘 밤낮을 문을 걸어 잠그고 지냈다. 세상은 또 바뀌어 있었다.'}
   ]},
  {id:'h1884_gapsin', y:1884, m:12, title:'갑신정변', glyph:'變', era:'gae',
   text:'김옥균과 개화파가 우정총국에서 정변을 일으켰다. 3일 만에 청군에 의해 진압되었지만, 세상은 개화 없이는 살 수 없다는 것을 배웠다.',
   choices:[
    {label:'개화파에 가담한다', hint:'위험 · 지략 +3, 명성 +4',
     effects:{risk:{p:.35, health:-18, wanted:20, text:'정변이 실패하고 거리에서 쫓겼다. 겨우 목숨을 건졌다.'}, stat:{int:3}, fame:4, flags:{reform:1}}},
    {label:'수구파의 편에 선다', hint:'명예 +3, 조정 관계 +3',
     effects:{honor:3, rel:{court:3}, flags:{conservative:1}}, outcome:'청군과 함께 정변을 진압했다. 조정의 신임을 얻었다.'},
    {label:'중립을 지키며 신문을 읽는다', hint:'지략 +2', effects:{stat:{int:2}}, outcome:'거리의 포성 너머로 신문을 읽었다. 어느 쪽이 이겨도 세상은 변한다.'}
   ]},
  {id:'h1894_donghak', y:1894, m:3, title:'동학 농민운동', glyph:'東', era:'empire',
   text:'고부에서 농민들이 봉기해 "보국안민"을 외친다. 죽창과 농기구를 든 사람들이 관아를 점령하고, 조정은 청군을 부른다. 이 땅의 모든 사람이 편을 골라야 한다.',
   choices:[
    {label:'동학군에 합류한다', hint:'전투 · 명예 +, 수배 +',
     effects:{battle:'donghak', flags:{people:1, independence:1}, rel:{people:6}, wanted:8}},
    {label:'관군을 따라 진압한다', hint:'전투 · 조정 관계 +',
     effects:{battle:'donghak', rel:{court:5}, honor:-2, flags:{conservative:1}}},
    {label:'곡식을 숨기고 피난한다', hint:'자금 +1, 건강 +2', effects:{money:1,health:2}, outcome:'식구들을 이끌고 산골로 피했다. 세상의 싸움은 멀리서 들렸다.'},
    {label:'일본군에 협조해 정보를 준다', hint:'자금 +5, 명예 -6, 친일 +2',
     effects:{money:5, honor:-6, flags:{proJapan:2}, rel:{colonial:4}}, outcome:'일본군의 통역으로 나섰다. 돈은 두둑했지만 마을 사람들의 눈빛이 달라졌다.'}
   ]},
  {id:'h1894_gabo', y:1894, m:7, title:'갑오개혁', glyph:'革', era:'empire',
   text:'새 정부가 신분제를 폐지하고 과거를 없앤다. 양반과 노비의 경계가 법으로 사라졌다. 누군가에게는 해방이고 누군가에게는 몰락이다.',
   choices:[
    {label:'개혁 관청에 참여한다', hint:'지략 판정 · 관료의 길',
     effects:{check:{stat:'int',diff:32}, success:{fame:4,money:3,flags:{official:1,reform:1},rel:{court:4}}, fail:{fame:-1}, successText:'개혁의 실무를 맡아 이름을 올렸다.', failText:'새 제도는 낯설기만 했다.'}},
    {label:'신분을 뛰어넘어 장사에 나선다', hint:'자금 +3, 상술 +2',
     effects:{money:3, stat:{trd:2}, flags:{business:1}}, outcome:'이제 누구도 장터에서 신분을 묻지 않는다.'},
    {label:'옛 질서를 지키려 한다', hint:'명예 +3, 조정 관계 -',
     effects:{honor:3, rel:{court:-3}, fame:1}, outcome:'옛 어른들과 함께 개혁에 반대했다. 세상은 이미 돌아섰다.'}
   ]},
  {id:'h1895_eulmi', y:1895, m:10, title:'을미사변', glyph:'刃', era:'empire',
   text:'일본 낭인들이 경복궁에 난입해 명성황후를 시해했다. 조정은 피로 물들었고, 각지에서 의병이 일어난다. 당신의 집에도 밤중에 사람이 찾아왔다.',
   choices:[
    {label:'의병에 참여한다', hint:'전투 · 명예 +12', effects:{battle:'uibyeong', flags:{independence:2}, honor:8}},
    {label:'서울을 떠나 피신한다', hint:'자금 -2, 건강 +3', effects:{money:-2, health:3}, outcome:'밤길을 걸어 남쪽으로 내려갔다. 등 뒤에서 도성이 불타는 냄새가 났다.'},
    {label:'일본 측에 협력한다', hint:'자금 +6, 명예 -8, 친일 +2',
     effects:{money:6, honor:-8, flags:{proJapan:2}, rel:{colonial:5}}, outcome:'새 권력의 서기로 앉았다. 사람들은 등을 돌렸지만 셈은 맞았다.'},
    {label:'외국 공사관에 도움을 청한다', hint:'인맥 판정, 명예 +4',
     effects:{check:{stat:'net',diff:32}, success:{honor:4,fame:3,rel:{court:3}}, fail:{wanted:8}, successText:'러시아 공사관의 서기와 연락이 닿았다. 조정에 이름이 알려졌다.', failText:'문전에서 쫓겨났고, 밀정으로 의심받았다.'}}
   ]},
  {id:'h1897_empire', y:1897, m:10, title:'대한제국 선포', glyph:'帝', era:'empire',
   text:'고종이 환구단에서 하늘에 제사를 지내고 황제의 자리에 올랐다. 나라는 이름을 바꾸고, 관청에는 새 이름이 붙는다. 기회와 허세가 함께 커진다.',
   choices:[
    {label:'관직에 응시한다', hint:'지략 판정, 성공 시 관료의 길',
     effects:{check:{stat:'int',diff:36}, success:{fame:6,honor:4,money:2,flags:{official:1},rel:{court:5}}, fail:{fame:-1}, successText:'시험에 합격해 황제의 신하가 되었다. 집안의 문패가 달라졌다.', failText:'낙방했다. 그래도 책은 남았다.'}},
    {label:'황실 사업에 투자한다', hint:'자금 -4, 성공 시 +8',
     effects:{check:{stat:'trd',diff:38}, success:{money:8,fame:2}, fail:{money:-4}, successText:'궁내부의 광산 사업에 발을 들여 큰돈을 만졌다.', failText:'황실의 사업은 결국 탕감되었다. 큰돈을 잃었다.'}},
    {label:'독립협회의 만민공동회에 나간다', hint:'명성 +4, 수배 +6',
     effects:{fame:4, wanted:6, flags:{independence:1}, rel:{people:3}}, outcome:'광무대 앞에서 만민이 평등하다 외쳤다. 목이 쉬었다.'}
   ]},
  {id:'h1900_rail', y:1900, m:7, title:'경인선 개통', glyph:'鐵', era:'empire',
   text:'인천과 한성을 잇는 기차가 처음 달렸다. 증기 기관차가 사람과 짐을 나르고, 역 앞에 새로운 장이 선다. 길이 바뀌면 돈의 길도 바뀐다.',
   choices:[
    {label:'역 앞에 가게를 낸다', hint:'자금 -3, 매달 수입',
     effects:{money:-3, asset:{type:'shop',name:'역전 상회',value:4,rent:.25}, flags:{business:1}}, outcome:'역전에 작은 상회를 열었다. 기차가 올 때마다 손님이 몰린다.'},
    {label:'철도 주식을 산다', hint:'자금 -2, 성공 시 +5',
     effects:{check:{stat:'trd',diff:34}, success:{money:5}, fail:{money:-2}, successText:'철도 회사의 주식이 두 배가 되었다.', failText:'주식은 휴지가 되었다.'}},
    {label:'기차를 타고 세상을 본다', hint:'자금 -1, 지략 +2, 인맥 +2',
     effects:{money:-1, stat:{int:2,net:2}}, outcome:'창밖으로 논과 강이 흘러갔다. 세상이 생각보다 넓다는 것을 알았다.'}
   ]},
  {id:'h1905_eulsa', y:1905, m:11, title:'을사늑약', glyph:'奪', era:'empire',
   text:'일본이 외교권을 빼앗았다. 통감부가 들어서고, 신문들은 통곡한다. 거리에서는 자결하는 사람과, 벼슬을 받아드는 사람이 함께 보인다.',
   choices:[
    {label:'의병에 합류한다', hint:'전투 · 명예 +12, 수배 +12',
     effects:{battle:'uibyeong', honor:10, wanted:12, flags:{independence:2}}},
    {label:'통감부의 관리가 된다', hint:'자금 +6, 명예 -8, 친일 +2',
     effects:{money:6, honor:-8, flags:{proJapan:2}, rel:{colonial:5}, stat:{net:2}}, outcome:'새 권력의 명단에 이름을 올렸다. 집안은 부유해졌지만 형제가 등을 돌렸다.'},
    {label:'신문에 항의 논설을 쓴다', hint:'지략 판정, 명성 +5, 수배 +8',
     effects:{check:{stat:'int',diff:36}, success:{fame:5,wanted:8,flags:{independence:1}}, fail:{wanted:14,health:-6}, successText:'논설이 사람들 사이에 필사되었다. 검열의 눈이 따라붙었다.', failText:'원고가 압수되고 취조를 받았다.'}},
    {label:'장사에 집중한다', hint:'자금 +3, 명예 -2', effects:{money:3,honor:-2}, outcome:'세상이 뒤집혀도 쌀은 팔린다. 당신은 저울만 붙잡았다.'}
   ]},
  {id:'h1907_army', y:1907, m:8, title:'군대 해산', glyph:'軍', era:'empire',
   text:'대한제국의 군대가 해산되었다. 무기를 내려놓은 군인들이 의병에 합류하고, 시위대 앞에서 군인과 시민이 함께 울었다. 남은 총은 산으로 간다.',
   choices:[
    {label:'군인들과 함께 의병이 된다', hint:'전투 · 무예 +3',
     effects:{battle:'uibyeong', stat:{mar:3}, flags:{independence:2}, wanted:10}},
    {label:'해산 군인의 총을 사 모은다', hint:'자금 -2, 위험 · 이익',
     effects:{check:{stat:'trd',diff:32}, success:{money:5,wanted:6}, fail:{wanted:12}, successText:'총을 사서 산중의 의병에게 넘겼다. 웃돈이 붙었다.', failText:'총을 숨기다 순사에게 들켰다.'}},
    {label:'일본군에 지원해 순사가 된다', hint:'자금 +4, 명예 -6, 친일 +2',
     effects:{money:4, honor:-6, flags:{proJapan:2}, rel:{colonial:6}, wanted:4}, outcome:'제복을 입고 거리에 섰다. 동네 사람들이 고개를 숙였다.'}
   ]},
  {id:'h1910_annex', y:1910, m:8, title:'국권 피탈', glyph:'恥', era:'colonial',
   text:'조선총독부가 들어섰다. 나라가 없어졌다는 사실이 신문 한 줄로 끝났다. 관청의 서류는 그대로인데, 서명하는 사람만 바뀌었다.',
   choices:[
    {label:'총독부 관리로 남는다', hint:'자금 +7, 친일 +2, 명예 -10',
     effects:{money:7, honor:-10, flags:{proJapan:2}, rel:{colonial:6}, stat:{net:2}}, outcome:'새 체제의 서류를 정리했다. 집안은 넉넉해졌고, 아버지는 말을 잃었다.'},
    {label:'독립운동에 몸을 담는다', hint:'명예 +12, 수배 +15',
     effects:{honor:12, wanted:15, flags:{independence:2}, rel:{people:5}, health:-6}, outcome:'밤마다 사람을 만나고 문서를 옮겼다. 이름 대신 암호를 썼다.'},
    {label:'신분을 숨기고 상업에 전념한다', hint:'자금 +3, 명성 -2',
     effects:{money:3, fame:-2, flags:{business:1}}, outcome:'조용히 가게를 열었다. 세상이 미쳐도 쌀은 필요하다.'},
    {label:'만주로 떠난다', hint:'자금 -4, 만주 해금', effects:{money:-4, flags:{exile:1}, unlock:'manchuria'}, outcome:'기차와 배를 갈아타고 만주로 갔다. 벌판 위에 새로운 삶을 세웠다.'}
   ]},
  {id:'h1919_samil', y:1919, m:3, title:'3·1 운동', glyph:'萬', era:'colonial',
   text:'민족대표가 태화관에서 독립선언서를 낭독하고, 학생과 시민이 거리로 나왔다. "대한독립 만세"가 경성을 뒤덮는다. 총독부는 총을 꺼냈다.',
   choices:[
    {label:'만세 시위에 나선다', hint:'명성 +8, 수배 +20, 위험',
     effects:{fame:8, wanted:20, honor:8, flags:{independence:2}, risk:{p:.25, health:-20, wanted:15, text:'일본 순사의 곤봉에 맞아 피를 흘렸다. 그래도 만세는 멈추지 않았다.'}}},
    {label:'독립자금을 모아 전달한다', hint:'자금 -3, 인맥 +4, 명예 +5',
     effects:{money:-3, honor:5, rel:{people:4}, flags:{independence:1}, wanted:6}, outcome:'은밀히 모은 돈을 임시정부 연락책에게 건넸다.'},
    {label:'시위를 밀고한다', hint:'자금 +5, 명예 -10, 친일 +2',
     effects:{money:5, honor:-10, flags:{proJapan:2}, rel:{colonial:6}, wanted:-4}, outcome:'순사에게 명단을 넘겼다. 거리에서 아는 얼굴이 끌려갔다.'},
    {label:'아이들을 데리고 숨는다', hint:'건강 +3, 명예 -2', effects:{health:3, honor:-2}, outcome:'문을 잠그고 아이들의 입을 막았다. 밖에서 총성이 들렸다.'}
   ]},
  {id:'h1920_manchu', y:1920, m:10, title:'청산리 전투', glyph:'戰', era:'colonial',
   text:'만주 벌판에서 독립군과 일본 토벌대가 격돌했다. 김좌진의 북로군정서가 큰 승리를 거두었지만, 그 뒤로 마을은 불탔다.',
   choices:[
    {label:'독립군에 합류한다', hint:'전투 · 명예 +14',
     effects:{battle:'manchu', honor:10, flags:{independence:2}, wanted:14}},
    {label:'식량과 약을 보낸다', hint:'자금 -4, 명예 +6, 인맥 +3',
     effects:{money:-4, honor:6, rel:{people:4}, flags:{independence:1}}, outcome:'소와 쌀을 몰래 산중으로 보냈다. 돌아오는 길에 눈물이 났다.'},
    {label:'신문에 전투 소식을 쓴다', hint:'지략 판정, 명성 +5, 수배 +8',
     effects:{check:{stat:'int',diff:34}, success:{fame:5,wanted:8}, fail:{wanted:14}, successText:'삭제된 지면에 실린 기사가 사람들 사이에 돌았다.', failText:'기사가 압수되고 신문사가 조사받았다.'}}
   ]},
  {id:'h1923_kanto', y:1923, m:9, title:'관동대지진', glyph:'震', era:'colonial',
   text:'일본 관동에서 큰 지진이 났고, 조선인들이 우물에 독을 넣었다는 헛소문이 퍼졌다. 수많은 조선인이 학살되었다. 경성의 신문은 침묵한다.',
   choices:[
    {label:'진상 규명에 나선다', hint:'명예 +6, 수배 +10',
     effects:{honor:6, wanted:10, rel:{people:4}, flags:{independence:1}}, outcome:'학살의 증언을 모아 기록했다. 위험했지만 잊히게 둘 수 없었다.'},
    {label:'조선인 구호금을 낸다', hint:'자금 -2, 명예 +3, 인맥 +2',
     effects:{money:-2, honor:3, rel:{people:3}}, outcome:'작은 돈이지만 유학생들에게 보냈다.'},
    {label:'조용히 지나간다', hint:'건강 +2, 명예 -1', effects:{health:2,honor:-1}, outcome:'신문을 접었다. 세상의 잔혹함을 견디는 방법은 외면이었다.'}
   ]},
  {id:'h1929_crash', y:1929, m:11, title:'세계 대공황', glyph:'落', era:'colonial',
   text:'미국 주식시장이 무너지고 세계 경제가 얼어붙었다. 조선의 쌀값도 폭락해 농민이 땅을 잃는다. 누군가는 파산하고 누군가는 싸게 산다.',
   choices:[
    {label:'싼 땅과 공장을 사들인다', hint:'자금 -6, 성공 시 큰 이익',
     effects:{check:{stat:'trd',diff:40}, success:{money:10,asset:{type:'land',name:'경성 외곽의 땅',value:12,rent:.1}}, fail:{money:-6}, successText:'값이 바닥난 땅을 사들였다. 십 년 뒤 이 판단이 가문을 바꾼다.', failText:'싸다고 산 물건이 더 싸졌다.'}},
    {label:'농민에게 곡식을 나눠준다', hint:'자금 -2, 명예 +6, 인맥 +4',
     effects:{money:-2, honor:6, rel:{people:5}, fame:3}, outcome:'창고를 열었다. 굶주린 사람들이 절을 했다.'},
    {label:'현금을 쥐고 버틴다', hint:'자금 +1, 건강 +2', effects:{money:1, health:2}, outcome:'아무것도 사지 않았다. 버티는 것도 전략이다.'}
   ]},
  {id:'h1937_war', y:1937, m:7, title:'중일전쟁과 수탈', glyph:'徵', era:'colonial',
   text:'중일전쟁이 터지자 총독부는 쌀과 쇠, 사람을 모두 끌어간다. 지원병 모집과 징용 공고가 마을마다 붙는다. 피할 수 있는 길은 돈이나 이름뿐이다.',
   choices:[
    {label:'징용을 피해 산으로 숨는다', hint:'수배 +12, 건강 -8, 명예 +8',
     effects:{wanted:12, health:-8, honor:8, flags:{independence:1}}, outcome:'산속 움막에서 두 해를 지냈다. 굶주렸지만 총독부의 명단에는 없었다.'},
    {label:'돈을 내고 면제받는다', hint:'자금 -6, 명예 -3',
     effects:{money:-6, honor:-3}, outcome:'관리의 손에 돈이 오갔다. 명단에서 이름이 빠졌다.'},
    {label:'지원병에 자원한다', hint:'전투 · 친일 +2, 명성 +',
     effects:{battle:'manchu', flags:{proJapan:2}, fame:3, honor:-4, money:3}},
    {label:'총독부의 협력자로 일한다', hint:'자금 +6, 친일 +3, 명예 -8',
     effects:{money:6, honor:-8, flags:{proJapan:3}, rel:{colonial:7}, stat:{net:2}}, outcome:'징용 명단을 정리하는 자리에 앉았다. 마을 사람들이 당신의 이름을 부르지 않았다.'}
   ]},
  {id:'h1940_changssi', y:1940, m:2, title:'창씨개명', glyph:'姓', era:'colonial',
   text:'총독부가 조선인의 성과 이름을 일본식으로 바꾸라고 명했다. 족보를 태우라는 것과 같다는 말이 돈다. 마감은 두 달 뒤다.',
   choices:[
    {label:'창씨개명을 거부한다', hint:'수배 +14, 명예 +10, 자금 -2',
     effects:{wanted:14, honor:10, money:-2, flags:{independence:1}}, outcome:'호적을 내지 않았다. 순사가 몇 번이나 문을 두드렸다.'},
    {label:'창씨개명을 한다', hint:'수배 -10, 명예 -8, 자금 +2',
     effects:{wanted:-10, honor:-8, money:2, flags:{proJapan:1}}, outcome:'문패에 낯선 이름이 걸렸다. 아버지는 그날 저녁을 먹지 않았다.'},
    {label:'돈을 써서 호적을 미룬다', hint:'자금 -3, 지략 판정',
     effects:{money:-3, check:{stat:'net',diff:30}, success:{wanted:-6,honor:2}, fail:{wanted:10,honor:4}, successText:'호적계의 서기와 손을 잡아 기한을 넘겼다.', failText:'돈만 쓰고 명단에 올랐다.'}},
    {label:'아이만 먼저 바꾸고 자신은 버틴다', hint:'명예 -3, 수배 +4',
     effects:{honor:-3, wanted:4}, outcome:'아이의 학교를 위해 굽혔다. 어른의 자존심은 뒤로 미뤘다.'}
   ]},
  {id:'h1941_draft', y:1941, m:12, title:'태평양전쟁과 징용', glyph:'役', era:'colonial',
   text:'진주만이 불탔고, 조선의 젊은이들이 공장과 광산, 전장으로 끌려간다. 총독부는 지원병과 징용, 그리고 헌금을 요구한다.',
   choices:[
    {label:'징용을 피해 만주로 도망친다', hint:'자금 -4, 만주 해금, 수배 +12',
     effects:{money:-4, wanted:12, unlock:'manchuria', flags:{exile:1}}, outcome:'밤기차를 타고 국경을 넘었다. 뒤돌아본 고향은 이미 멀었다.'},
    {label:'전시 헌금을 크게 낸다', hint:'자금 -7, 친일 +2, 수배 -10',
     effects:{money:-7, flags:{proJapan:2}, wanted:-10, rel:{colonial:5}}, outcome:'거액의 헌금으로 이름이 신문에 났다. 총독의 표창장이 걸렸다.'},
    {label:'공장에 끌려가 일한다', hint:'건강 -10, 자금 +4, 무예 +2',
     effects:{health:-10, money:4, stat:{vit:2}}, outcome:'밤낮없이 기계를 돌렸다. 손가락 하나를 잃었지만 살아남았다.'},
    {label:'비밀리에 연락망을 유지한다', hint:'명예 +8, 수배 +16, 위험',
     effects:{honor:8, wanted:16, flags:{independence:2}, risk:{p:.3, health:-26, text:'연락망이 노출되어 헌병대에 끌려갔다. 취조 끝에 겨우 풀려났다.'}}}
   ]},
  {id:'h1945_liberation', y:1945, m:8, title:'해방', glyph:'光', era:'liberation',
   text:'8월 15일, 라디오에서 천황의 목소리가 흘러나왔고 거리는 만세로 뒤덮였다. 태극기가 다시 걸린다. 그러나 38선이 그어진다는 소식도 함께 온다.',
   choices:[
    {label:'건국 준비 위원회에 참여한다', hint:'명성 +6, 인맥 +4, 정치',
     effects:{fame:6, rel:{people:4}, flags:{politics:1}}, outcome:'동네의 치안과 배급을 맡았다. 새 나라의 첫 서류를 썼다.'},
    {label:'친일 청산을 요구한다', hint:'명예 +10, 적을 만든다',
     effects:{honor:10, wanted:4, rel:{people:6}, flags:{independence:2}}, outcome:'친일파 명단을 만들어 붙였다. 축하와 원한이 함께 돌아왔다.'},
    {label:'돈이 될 것을 먼저 챙긴다', hint:'자금 +6, 명예 -4',
     effects:{money:6, honor:-4, flags:{business:1}}, outcome:'일본인이 버린 창고와 공장을 먼저 차지했다. 세상이 바뀔 때는 손이 빨라야 한다.'},
    {label:'가족을 찾아 고향으로 간다', hint:'건강 +4, 인맥 +2', effects:{health:4, rel:{people:2}}, outcome:'기차와 걸음을 번갈아 고향에 닿았다. 살아 있는 얼굴들을 보았다.'}
   ]},
  {id:'h1946_military', y:1946, m:5, title:'미군정과 좌우 대립', glyph:'分', era:'liberation',
   text:'미군이 들어오고 좌익과 우익이 거리에서 맞선다. 미군정은 일본인 자산을 관리하고, 사람들은 해방의 열기 속에서 다시 편을 가른다.',
   choices:[
    {label:'미군정의 통역으로 일한다', hint:'자금 +5, 인맥 +3, 지략 +2',
     effects:{money:5, stat:{int:2,net:2}, rel:{colonial:2}}, outcome:'영어를 익혀 미군 통역이 되었다. 값이 오르는 시대였다.'},
    {label:'좌익 운동에 가담한다', hint:'위험 · 인맥 +, 수배 +',
     effects:{rel:{people:5}, wanted:12, flags:{left:1}, risk:{p:.25, health:-18, text:'야간 검문에 걸려 며칠 갇혔다.'}}},
    {label:'우익 단체를 돕는다', hint:'자금 -2, 조정 관계 +4',
     effects:{money:-2, rel:{court:4}, flags:{right:1}}, outcome:'청년단에 식량을 대었다. 거리에서 이름이 알려졌다.'},
    {label:'장사를 다시 시작한다', hint:'자금 +4, 사업', effects:{money:4, flags:{business:1}}, outcome:'미군 물자를 사다 팔았다. 해방은 곧 시장이었다.'}
   ]},
  {id:'h1948_gov', y:1948, m:8, title:'대한민국 정부 수립', glyph:'國', era:'liberation',
   text:'남쪽에 정부가 섰다. 이승만이 대통령이 되고, 북쪽에는 다른 정권이 섰다. 통일은 멀어지고 총소리는 가까워진다.',
   choices:[
    {label:'정부에 협력한다', hint:'조정 관계 +5, 자금 +2',
     effects:{rel:{court:5}, money:2, flags:{official:1}}, outcome:'새 정부의 지역 조직에 참여했다.'},
    {label:'반대 세력과 함께한다', hint:'수배 +8, 인맥 +3',
     effects:{wanted:8, rel:{people:3}, flags:{left:1}}, outcome:'선거 반대 시위에 나섰다. 경찰의 명단에 이름이 올랐다.'},
    {label:'아이를 학교에 보낸다', hint:'자금 -2, 자녀 교육',
     effects:{money:-2, childEdu:2, honor:2}, outcome:'아이의 손에 교과서를 쥐여주었다. 세상은 어른보다 아이에게 물려줄 것이다.'}
   ]},
  {id:'h1949_land', y:1949, m:6, title:'농지개혁', glyph:'田', era:'liberation',
   text:'농지개혁으로 땅을 가진 자는 내놓고, 농민은 값을 치르고 땅을 받는다. 가문의 땅이 흔들린다. 누군가에게는 몰락이고 누군가에게는 시작이다.',
   choices:[
    {label:'땅을 내놓고 대신 돈을 챙긴다', hint:'자금 +6, 명예 -2',
     effects:{money:6, honor:-2}, outcome:'문서에 도장을 찍고 보상금을 받았다. 땅은 떠나고 돈이 남았다.'},
    {label:'땅을 지키려 한다', hint:'위험, 성공 시 자산 유지',
     effects:{check:{stat:'net',diff:34}, success:{asset:{type:'land',name:'고향의 논',value:8,rent:.15},honor:3}, fail:{money:-4,honor:-4}, successText:'서류의 허점을 찾아 일부 땅을 지켰다. 피로 얼룩진 땅이었다.', failText:'소송에 졌다. 땅도 돈도 잃었다.'}},
    {label:'농민이 되어 새 땅을 받는다', hint:'자금 -1, 안정',
     effects:{money:-1, asset:{type:'land',name:'분배받은 논',value:3,rent:.2}}, outcome:'분배받은 논에서 첫 모를 심었다.'}
   ]},
  {id:'h1945_banmin', y:1945, m:11, cond:s=>(s.flags.proJapan||0)>=2, title:'반민족행위처벌법', glyph:'問', era:'liberation',
   text:'해방 뒤, 친일 행적을 묻는 조사가 시작되었다. 당신의 이름이 명단에 올랐다는 소식이 들린다. 재산과 명예, 그리고 가족의 앞날이 걸려 있다.',
   choices:[
    {label:'조사에 성실히 임한다', hint:'자금 -3, 명예 +4, 재산 일부 몰수',
     effects:{money:-3, honor:4, asset:null}, outcome:'장부를 내놓고 사실대로 말했다. 재산은 줄었지만 이름을 숨기지 않았다.'},
    {label:'돈으로 입을 막는다', hint:'자금 -5, 위험', effects:{check:{stat:'net',diff:38}, success:{money:-5,honor:-2}, fail:{money:-6,honor:-8,wanted:10}, successText:'서류가 조용히 사라졌다.', failText:'뇌물이 드러나 신문에 이름이 났다.'}},
    {label:'가족을 남기고 이름을 바꾼다', hint:'명예 -6, 수배 +6', effects:{honor:-6, wanted:6, money:2}, outcome:'이름을 바꿔 조용히 살았다. 아이들은 아버지의 과거를 묻지 않았다.'}
   ]},
  {id:'h1945_honor', y:1945, m:12, cond:s=>(s.flags.independence||0)>=2, title:'건국훈장', glyph:'勳', era:'liberation',
   text:'해방 뒤, 독립운동의 공적이 정리되고 있다. 당신의 이름이 포상 명단에 오를 수 있다는 연락이 왔다. 가난하지만 이름은 남는다.',
   choices:[
    {label:'훈장을 받는다', hint:'명예 +10, 명성 +6',
     effects:{honor:10, fame:6, rel:{people:4}}, outcome:'훈장과 함께 가문의 이름이 신문에 실렸다.'},
    {label:'훈장을 사양하고 조용히 산다', hint:'명예 +6, 건강 +3',
     effects:{honor:6, health:3}, outcome:'이름보다 사람이 남는 법이라며 사양했다.'},
    {label:'훈장을 팔아 사업 자금을 만든다', hint:'자금 +4, 명예 -4',
     effects:{money:4, honor:-4}, outcome:'훈장을 감정사에게 넘겼다. 배고픈 시대에는 그렇게 하는 사람도 있었다.'}
   ]},
  {id:'h1950_war', y:1950, m:6, title:'6·25 전쟁', glyph:'戰', era:'liberation',
   text:'6월 25일 새벽, 북쪽에서 포성이 들린다. 사흘 만에 서울이 함락되고, 한강 다리가 끊긴다. 모든 것이 총과 다리, 그리고 선택의 문제가 된다.',
   choices:[
    {label:'국군에 자원한다', hint:'전투 · 명예 +12, 사망 위험',
     effects:{battle:'war50', honor:10, flags:{military:1}, fame:4}},
    {label:'가족을 이끌고 남쪽으로 피난한다', hint:'자금 -3, 건강 -8, 안전',
     effects:{money:-3, health:-8, honor:2}, outcome:'보따리 하나로 부산까지 걸었다. 발이 부르텄고, 살아남았다.'},
    {label:'부산에서 장사를 시작한다', hint:'자금 +3, 사업',
     effects:{money:3, flags:{business:1}, stat:{trd:2}}, outcome:'피난민의 손에는 돈이 있었다. 국수와 담요를 팔아 목돈을 만들었다.'},
    {label:'서울에 남아 집을 지킨다', hint:'위험 · 자산 보호',
     effects:{risk:{p:.35, health:-24, money:-2, text:'밤중에 집이 불탔다. 겨우 몸만 피했다.'}, money:2, honor:2, asset:{type:'house',name:'서울의 집',value:4,rent:0}}}
   ]},
  {id:'h1951_retreat', y:1951, m:1, title:'1·4 후퇴', glyph:'寒', era:'liberation',
   text:'중국군이 밀려오자 서울을 다시 버린다. 피난민의 행렬이 얼어붙은 강을 건넌다. 이번에는 무엇도 가져갈 수 없다.',
   choices:[
    {label:'끝까지 버틴다', hint:'전투 · 위험', effects:{battle:'war51', honor:6}},
    {label:'짐을 버리고 피난한다', hint:'건강 -6, 자금 -2', effects:{health:-6, money:-2}, outcome:'짐을 버리고 걸었다. 살아서 강을 건넜다.'},
    {label:'부산에서 판자를 쳐서 집을 짓는다', hint:'자금 -2, 자산',
     effects:{money:-2, asset:{type:'house',name:'부산의 판잣집',value:2,rent:0}, health:-3}, outcome:'산비탈에 판잣집을 올렸다. 비가 새도 내 집이었다.'}
   ]},
  {id:'h1953_armistice', y:1953, m:7, title:'정전협정', glyph:'停', era:'liberation',
   text:'판문점에서 정전협정이 조인되었다. 총소리는 멎었지만 나라는 둘로 갈린 채다. 폐허 위에서 다시 살아야 한다.',
   choices:[
    {label:'공장을 세운다', hint:'자금 -4, 사업 시작',
     effects:{money:-4, asset:{type:'factory',name:'작은 제분소',value:6,rent:.35}, flags:{business:1}}, outcome:'폐허의 벽돌로 작은 제분소를 세웠다.'},
    {label:'학교로 돌아간다', hint:'지략 +3, 명성 +1', effects:{stat:{int:3}, fame:1}, outcome:'전쟁에서 배운 것은 많지만, 책이 필요했다.'},
    {label:'미군 부대에서 일한다', hint:'자금 +4, 인맥 +2',
     effects:{money:4, stat:{int:1,net:2}}, outcome:'미군 기지의 통역과 창고 일을 맡았다. 달러를 처음 만졌다.'}
   ]},
  {id:'h1960_april', y:1960, m:4, title:'4·19 혁명', glyph:'民', era:'liberation',
   text:'부정선거에 분노한 학생과 시민이 거리로 나왔다. 마산의 시위는 전국으로 번졌고, 경찰이 총을 쏘았다. 이승만은 물러났다.',
   choices:[
    {label:'시위에 나선다', hint:'명성 +6, 수배 +6',
     effects:{fame:6, wanted:6, rel:{people:4}, flags:{politics:1}}, outcome:'대학생들과 함께 대통령 관저 앞까지 걸었다. 목청이 쉬었다.'},
    {label:'시위대에 물과 밥을 대접한다', hint:'자금 -1, 명예 +4',
     effects:{money:-1, honor:4, rel:{people:3}}, outcome:'주먹밥을 싸 들고 거리에 나갔다.'},
    {label:'혼란을 틈타 장사한다', hint:'자금 +2, 명예 -2',
     effects:{money:2, honor:-2}, outcome:'상점 문을 열었다. 세상이 뒤집혀도 배는 고팠다.'}
   ]},
  {id:'h1961_coup', y:1961, m:5, title:'5·16 군사정변', glyph:'銃', era:'industrial',
   text:'군인들이 탱크를 앞세워 정권을 잡았다. 새 정부는 경제 개발을 외친다. 기회는 늘 권력 옆에 있었다.',
   choices:[
    {label:'군사정부에 협력한다', hint:'자금 +5, 조정 관계 +5',
     effects:{money:5, rel:{court:5}, flags:{militaryState:1, official:1}}, outcome:'새 정부의 지역 위원으로 이름을 올렸다.'},
    {label:'반대 시위에 나선다', hint:'수배 +10, 명예 +4',
     effects:{wanted:10, honor:4, rel:{people:3}}, outcome:'탱크 앞에 서서 항의했다. 체포되었다가 풀려났다.'},
    {label:'조용히 사업에 집중한다', hint:'자금 +3, 사업',
     effects:{money:3, flags:{business:1}}, outcome:'권력이 바뀌어도 공장은 돌아간다.'}
   ]},
  {id:'h1965_vietnam', y:1965, m:9, title:'베트남 파병', glyph:'越', era:'industrial',
   text:'정부가 베트남에 전투부대를 보냈다. 파병은 달러를 가져왔고, 젊은이들은 정글에 갔다. 선택은 가문의 몫이다.',
   choices:[
    {label:'자원입대한다', hint:'전투 · 돈 +, 위험',
     effects:{battle:'vietnam', money:3, fame:4, flags:{military:1}}},
    {label:'파병 특수를 노린다', hint:'자금 -3, 성공 시 +7',
     effects:{check:{stat:'trd',diff:38}, success:{money:7,fame:2}, fail:{money:-3}, successText:'베트남으로 가는 물자를 대어 큰돈을 벌었다.', failText:'물량을 잘못 잡아 창고에 썩혔다.'}},
    {label:'반전 시위에 나선다', hint:'명성 +3, 수배 +6',
     effects:{fame:3, wanted:6, rel:{people:2}}, outcome:'파병 반대의 피켓을 들었다. 신문에 얼굴이 실렸다.'}
   ]},
  {id:'h1967_highway', y:1967, m:4, title:'경부고속도로 착공', glyph:'道', era:'industrial',
   text:'서울과 부산을 잇는 고속도로가 착공되었다. 노무자와 장비가 몰려들고, 길이 닿는 곳마다 땅값이 오른다.',
   choices:[
    {label:'공사 현장에 투자한다', hint:'자금 -5, 성공 시 +10',
     effects:{check:{stat:'trd',diff:38}, success:{money:10, asset:{type:'land',name:'고속도로 나들목의 땅',value:8,rent:.1}}, fail:{money:-5}, successText:'나들목이 들어설 자리를 미리 샀다. 값이 치솟았다.', failText:'공사가 계획과 달라져 땅만 남았다.'}},
    {label:'현장에서 일한다', hint:'건강 -8, 자금 +3, 무예 +2',
     effects:{health:-8, money:3, stat:{vit:2}}, outcome:'삽과 곡괭이로 두 달을 버텼다. 길이 눈앞에서 생겨났다.'},
    {label:'길가에 식당을 연다', hint:'자금 -2, 자산',
     effects:{money:-2, asset:{type:'shop',name:'국밥집',value:4,rent:.3}, flags:{business:1}}, outcome:'공사장 인부들이 몰려와 국밥집이 붐볐다.'}
   ]},
  {id:'h1970_newtown', y:1970, m:5, title:'새마을운동과 전태일', glyph:'勞', era:'industrial',
   text:'정부는 새마을운동을 외치고, 청계천 평화시장에서는 전태일이 "근로기준법을 준수하라"며 몸을 불태웠다. 산업화의 두 얼굴이 같은 해에 있다.',
   choices:[
    {label:'노동자 권익에 앞장선다', hint:'명예 +6, 수배 +10, 인맥 +',
     effects:{honor:6, wanted:10, rel:{people:5}, flags:{labor:2}}, outcome:'공장 앞에서 시위를 조직했다. 신문에 이름이 실렸다.'},
    {label:'새마을 사업에 참여한다', hint:'자금 +3, 명성 +3',
     effects:{money:3, fame:3, rel:{court:3}}, outcome:'마을 회관과 길을 닦았다. 표창장을 받았다.'},
    {label:'공장을 사서 키운다', hint:'자금 -5, 사업',
     effects:{money:-5, asset:{type:'factory',name:'봉제공장',value:8,rent:.5}, flags:{business:2}}, outcome:'봉제공장을 인수했다. 밤샘 작업이 시작됐다.'}
   ]},
  {id:'h1972_yushin', y:1972, m:10, title:'유신 헌법', glyph:'法', era:'industrial',
   text:'대통령이 국회를 해산하고 유신헌법을 선포했다. 비상계엄과 함께 대학은 휴교했다. 권력은 영원해지려 한다.',
   choices:[
    {label:'민주화 운동에 나선다', hint:'수배 +14, 명예 +8',
     effects:{wanted:14, honor:8, rel:{people:4}, flags:{politics:1}, risk:{p:.3, health:-14, text:'시위 도중 경찰에 끌려가 며칠 갇혔다.'}}},
    {label:'체제에 협력한다', hint:'자금 +5, 조정 관계 +5',
     effects:{money:5, rel:{court:5}, flags:{militaryState:1}}, outcome:'관변 단체의 간부가 되었다. 사업의 문이 넓어졌다.'},
    {label:'해외로 눈을 돌린다', hint:'자금 -2, 상술 +2', effects:{money:-2, stat:{trd:2,int:1}}, outcome:'수출 바이어를 만나러 일본과 동남아를 다녔다.'}
   ]},
  {id:'h1973_heavy', y:1973, m:6, title:'중화학공업 선언', glyph:'鐵', era:'industrial',
   text:'정부가 포항제철과 중화학공업을 세우겠다고 선언했다. 외자와 기술, 그리고 밤샘 노동이 뒤섞인다. 공장의 굴뚝이 하늘을 찌른다.',
   choices:[
    {label:'공장 부지와 자재에 투자한다', hint:'자금 -5, 성공 시 큰 이익',
     effects:{check:{stat:'trd',diff:38}, success:{money:-5,asset:{type:'factory',name:'중화학 공장 지분',value:12,rent:.45},fame:2}, fail:{money:-6}, successText:'공단이 들어설 자리를 미리 잡았다. 땅값이 치솟았다.', failText:'자재값이 폭등해 손해를 봤다.'}},
    {label:'기술자가 되어 공장에 들어간다', hint:'지략 +3, 자금 +2',
     effects:{stat:{int:3}, money:2, flags:{skilled:1}}, outcome:'도면과 기계를 익혔다. 기술은 사라지지 않는다.'},
    {label:'노동자의 권리를 위해 나선다', hint:'명예 +6, 수배 +6',
     effects:{honor:6, wanted:6, rel:{people:4}, flags:{labor:1}}, outcome:'공장 앞에서 노동조합을 만들었다. 명단이 경찰에 넘어갔다.'}
   ]},
  {id:'h1987_june', y:1987, m:6, title:'6월 민주항쟁', glyph:'民', era:'industrial',
   text:'박종철의 죽음과 4·13 호헌에 분노한 시민들이 거리로 나왔다. 대통령 직선제가 받아들여졌다. 거리의 함성이 제도를 바꿨다.',
   choices:[
    {label:'시위에 나선다', hint:'명성 +5, 수배 +8',
     effects:{fame:5, wanted:8, honor:4, rel:{people:4}, flags:{politics:1}, risk:{p:0.2, health:-12, text:'최루탄에 맞아 눈이 따가웠다.'}}},
    {label:'회사와 가정을 지킨다', hint:'자금 +2, 건강 +2', effects:{money:2, health:2}, outcome:'뉴스를 보며 마음을 졸였다. 세상은 바뀌고 있었다.'},
    {label:'언론에 글을 쓴다', hint:'지략 판정 · 명성', effects:{check:{stat:'int',diff:36}, success:{fame:5,honor:3}, fail:{fame:-1}}, successText:'글이 신문 지면에 실렸다.', failText:'원고가 반려되었다.'}
   ]},
  {id:'h1979_oct', y:1979, m:10, title:'10·26 사건', glyph:'刺', era:'industrial',
   text:'대통령이 궁정동에서 암살되었다. 계엄령이 내려지고, 서울의 밤은 다시 긴장으로 덮였다. 권력의 빈자리를 누가 차지할 것인가.',
   choices:[
    {label:'정치의 흐름을 지켜본다', hint:'지략 +2, 안정', effects:{stat:{int:2}}, outcome:'신문을 모아 두었다. 역사가 바뀌는 순간을 기록했다.'},
    {label:'혼란 속에서 사업 기회를 잡는다', hint:'상술 판정, 자금 +4',
     effects:{check:{stat:'trd',diff:34}, success:{money:4}, fail:{money:-2}, successText:'혼란에 값이 떨어진 물건을 사들였다.', failText:'욕심을 부리다 손해를 봤다.'}},
    {label:'군부와 손을 잡는다', hint:'조정 관계 +4, 명예 -4',
     effects:{rel:{military:5,militaryState:1}, honor:-4, money:3}, outcome:'새 권력의 인사들을 만났다. 위험하지만 유리한 자리였다.'}
   ]},
  {id:'h1980_gwangju', y:1980, m:5, title:'5·18 광주', glyph:'光', era:'industrial',
   text:'광주에서 계엄군에 맞선 시민들이 총에 쓰러졌다. 신문은 침묵하고, 소문만 퍼진다. 당신은 무엇을 할 수 있는가.',
   choices:[
    {label:'광주로 가서 돕는다', hint:'명예 +12, 수배 +16, 위험',
     effects:{honor:12, wanted:16, rel:{people:6}, flags:{politics:2}, risk:{p:.3, health:-22, text:'계엄군의 진압에 휘말려 크게 다쳤다.'}}},
    {label:'구호금을 보낸다', hint:'자금 -3, 명예 +5',
     effects:{money:-3, honor:5, rel:{people:3}}, outcome:'성금을 모아 몰래 보냈다.'},
    {label:'외신에 제보한다', hint:'지략 판정, 명성 +5, 수배 +12',
     effects:{check:{stat:'int',diff:36}, success:{fame:5,wanted:12,honor:4}, fail:{wanted:16,health:-8}, successText:'외신 기자에게 사진을 넘겼다. 세상이 알게 되었다.', failText:'제보가 발각되어 조사를 받았다.'}},
    {label:'침묵한다', hint:'건강 +2, 명예 -2', effects:{health:2,honor:-2}, outcome:'라디오를 껐다. 그 밤은 길었다.'}
   ]},
  {id:'h1988_olympiad', y:1988, m:9, title:'서울 올림픽', glyph:'五', era:'modern',
   text:'서울 올림픽이 열리고 세계가 한국을 본다. 강남에는 빌딩이 솟고, 부동산과 주식이 들썩인다. 새로운 부의 시대가 시작된다.',
   choices:[
    {label:'강남의 땅을 산다', hint:'자금 -8, 큰 자산',
     effects:{check:{stat:'trd',diff:44}, success:{money:-8, asset:{type:'land',name:'강남의 땅',value:24,rent:.15}, fame:3}, fail:{money:-8}, successText:'강남의 논밭을 샀다. 십 년 뒤 그 땅은 금이 되었다.', failText:'값이 너무 올라 외곽을 샀는데, 오르지 않았다.'}},
    {label:'주식을 산다', hint:'자금 -4, 성공 시 +9',
     effects:{check:{stat:'int',diff:38}, success:{money:-4, stocks:9}, fail:{money:-4}, successText:'증시의 흐름을 읽고 큰 수익을 냈다.', failText:'고점에 사서 물렸다.'}},
    {label:'올림픽 특수로 장사를 한다', hint:'자금 +4, 사업',
     effects:{money:4, flags:{business:1}, fame:2}, outcome:'외국인 관광객을 상대로 기념품을 팔았다.'}
   ]},
  {id:'h1993_realname', y:1993, m:8, title:'금융실명제', glyph:'名', era:'modern',
   text:'모든 금융거래에 실명을 쓰게 되었다. 차명 계좌와 비자금이 드러난다. 숨겨 둔 돈이 문제가 될 수도, 기회가 될 수도 있다.',
   choices:[
    {label:'정직하게 신고한다', hint:'명예 +4, 자금 -2',
     effects:{honor:4, money:-2}, outcome:'장부를 정리하고 세금을 냈다. 마음이 가벼워졌다.'},
    {label:'비자금을 숨긴다', hint:'위험 · 자금 유지',
     effects:{risk:{p:.35, money:-6, wanted:10, text:'차명 계좌가 적발되어 벌금을 물었다.'}, money:2, honor:-5}},
    {label:'부동산으로 옮긴다', hint:'자금 -5, 자산',
     effects:{money:-5, asset:{type:'land',name:'분당의 아파트',value:8,rent:.3}}, outcome:'현금을 아파트로 바꿨다. 신고할 필요는 없었다.'}
   ]},
  {id:'h1997_imf', y:1997, m:11, title:'IMF 외환위기', glyph:'危', era:'modern',
   text:'국가가 IMF에 구제금융을 요청했다. 기업이 쓰러지고, 금리가 치솟고, 아버지들이 명예퇴직한다. 가문의 부도 시험대에 선다.',
   choices:[
    {label:'싼 자산을 사들인다', hint:'자금 -6, 성공 시 큰 이익',
     effects:{check:{stat:'trd',diff:42}, success:{money:-6, asset:{type:'land',name:'IMF가 남긴 상가',value:16,rent:.25}}, fail:{money:-8}, successText:'부도 난 회사의 건물을 헐값에 샀다. 위기가 곧 기회였다.', failText:'유동성이 마르며 자산을 급히 처분했다.'}},
    {label:'현금을 지키고 구조조정한다', hint:'자금 +2, 명예 -2',
     effects:{money:2, honor:-2, rel:{people:-2}}, outcome:'직원을 내보내고 회사를 지켰다. 살아남는 것이 먼저였다.'},
    {label:'직원들의 월급을 지킨다', hint:'자금 -5, 명예 +8',
     effects:{money:-5, honor:8, rel:{people:5}, fame:3}, outcome:'사재를 털어 월급을 주었다. 직원들이 끝까지 남았다.'},
    {label:'가족과 함께 버틴다', hint:'건강 +2, 인맥 +2',
     effects:{health:2, rel:{people:2}, honor:1}, outcome:'식구들과 힘을 합쳐 식비를 줄였다. 버텼다.'}
   ]},
  {id:'h2002_worldcup', y:2002, m:6, title:'월드컵 4강', glyph:'球', era:'modern',
   text:'온 국민이 붉은 옷을 입고 거리로 나왔다. 한국이 4강에 올랐다. 외환위기의 상처 위에서 이상한 자신감이 피어났다.',
   choices:[
    {label:'거리 응원에 나간다', hint:'건강 +3, 인맥 +3, 명성 +2',
     effects:{health:3, stat:{net:2}, fame:2}, outcome:'광화문에서 붉은 물결과 함께 소리쳤다.'},
    {label:'월드컵 특수로 장사한다', hint:'자금 +2, 사업',
     effects:{money:2, flags:{business:1}}, outcome:'붉은 티셔츠를 팔아 짭짤한 수익을 냈다.'},
    {label:'아이와 함께 본다', hint:'가족, 명예 +2',
     effects:{honor:2, childEdu:1, health:2}, outcome:'아이를 무릎에 앉히고 경기를 봤다. 함성이 집을 채웠다.'}
   ]},
  {id:'h2008_crisis', y:2008, m:10, title:'글로벌 금융위기', glyph:'波', era:'ai',
   text:'리먼 브라더스가 무너지고 세계 금융이 얼어붙었다. 환율이 치솟고 부동산이 흔들린다. 가문의 자산도 예외가 아니다.',
   choices:[
    {label:'주식을 손절한다', hint:'손실 확정, 안정',
     effects:{money:-4, health:2}, outcome:'손실을 인정하고 팔았다. 더 큰 하락은 피했다.'},
    {label:'바닥에서 사들인다', hint:'자금 -5, 지략 판정',
     effects:{check:{stat:'int',diff:44}, success:{stocks:12, money:-5}, fail:{money:-7}, successText:'공포에 팔린 우량주를 사들였다. 2년 뒤 두 배가 되었다.', failText:'바닥이라고 생각했는데 더 내려갔다.'}},
    {label:'현금과 금을 쥔다', hint:'안정, 자금 +1', effects:{money:1, health:1}, outcome:'현금을 쥐고 뉴스만 봤다. 버티는 것이 답이었다.'}
   ]},
  {id:'h2016_candle', y:2016, m:11, title:'촛불 집회', glyph:'燭', era:'ai',
   text:'광화문 광장에 수백만의 촛불이 모였다. 대통령의 탄핵을 요구하는 목소리가 밤을 밝힌다. 가문의 사람도 그 자리에 서야 할까.',
   choices:[
    {label:'촛불을 든다', hint:'명성 +4, 인맥 +3',
     effects:{fame:4, rel:{people:4}, flags:{politics:1}}, outcome:'아이와 함께 광장에 나갔다. 촛불이 바람에 흔들렸다.'},
    {label:'회사 일에 집중한다', hint:'자금 +2', effects:{money:2}, outcome:'뉴스를 끄고 회의에 들어갔다.'},
    {label:'언론에 글을 쓴다', hint:'지략 판정, 명성 +5',
     effects:{check:{stat:'int',diff:40}, success:{fame:5}, fail:{fame:-1}, successText:'칼럼이 화제가 되었다.', failText:'반응이 없었다.'}}
   ]},
  {id:'h2020_covid', y:2020, m:3, title:'코로나19', glyph:'疫', era:'ai',
   text:'전 세계가 멈췄다. 거리에는 마스크와 사회적 거리두기, 그리고 배달이 남았다. 가게는 문을 닫고, 플랫폼은 커진다.',
   choices:[
    {label:'온라인 사업으로 전환한다', hint:'자금 -3, 성공 시 +6',
     effects:{check:{stat:'trd',diff:40}, success:{money:6,fame:2}, fail:{money:-3}, successText:'온라인 판매로 전환해 오히려 매출이 늘었다.', failText:'전환이 늦어 손실만 봤다.'}},
    {label:'마스크와 의료물자를 기부한다', hint:'자금 -3, 명예 +6',
     effects:{money:-3, honor:6, rel:{people:4}, fame:3}, outcome:'병원에 마스크를 보냈다. 이름 없이 했다.'},
    {label:'건강을 챙기며 버틴다', hint:'건강 +6', effects:{health:6, honor:1}, outcome:'집에서 운동하고 책을 읽었다.'}
   ]},
  {id:'h2022_ai', y:2022, m:11, title:'AI 혁명과 금리', glyph:'AI', era:'ai',
   text:'챗GPT가 세상을 바꾸고, 금리가 치솟아 부동산이 흔들린다. 반도체는 호황, 스타트업은 구조조정. 무엇이 다음 시대의 돈이 될까.',
   choices:[
    {label:'AI·반도체에 투자한다', hint:'자금 -6, 지략 판정',
     effects:{check:{stat:'int',diff:46}, success:{stocks:14, money:-6, fame:2}, fail:{money:-8}, successText:'엔비디아와 반도체주가 폭등했다. 판단이 맞았다.', failText:'고점에 들어가 손실을 봤다.'}},
    {label:'AI로 가업을 혁신한다', hint:'자금 -3, 명성 +4',
     effects:{money:-3, fame:4, honor:2, flags:{innovation:1}}, outcome:'가업에 AI를 도입해 생산성을 끌어올렸다.'},
    {label:'현금을 쥐고 지켜본다', hint:'안정', effects:{money:1, health:1}, outcome:'관망했다. 세상이 빨라질수록 천천히 가는 것도 방법이다.'}
   ]},
  {id:'h2026_end', y:2026, m:12, title:'2026년, 가문의 현재', glyph:'終', era:'ai',
   text:'2026년의 겨울. 당신의 가문은 160년을 건너왔다. 조선의 마을에서 시작한 이름이 지금 어디에 서 있는가. 이제 마지막 장을 쓸 시간이다.',
   choices:[
    {label:'가문의 기록을 남긴다', hint:'연대기 마무리', effects:{honor:4, fame:2}, outcome:'족보와 사진, 서류를 정리했다. 다음 세대에게 남길 것이다.'}
   ]}
];

/* ---------------- 무작위 사건 ---------------- */
const RANDOM_EVENTS = [
  {id:'r_thief', w:8, text:'밤사이 누군가 창고에 들었다. 곡식 자루 두 개가 사라졌다.', effects:{food:-2, health:-2}},
  {id:'r_thief2', w:5, text:'장에서 소매치기를 당했다. 지갑이 가벼워졌다.', effects:{money:-0.8}},
  {id:'r_ill', w:7, text:'몸살이 났다. 며칠 앓아누웠다.', effects:{health:-8}},
  {id:'r_fever', w:3, text:'고열이 심해 약을 지어 먹였다. 약값이 만만치 않았다.', effects:{health:-12, money:-1}},
  {id:'r_gift', w:5, text:'먼 친척이 찾아와 쌀 한 자루를 두고 갔다.', effects:{food:2, honor:1}},
  {id:'r_luck', w:4, text:'길에서 돈주머니를 주웠다. 주인을 찾아주자 사례금을 주었다.', effects:{money:1.5, honor:2}},
  {id:'r_rumor', w:5, text:'당신에 대한 소문이 돌았다. 나쁜 소문은 아니었다.', effects:{fame:2}},
  {id:'r_gossip', w:4, text:'누군가 당신의 험담을 퍼뜨렸다.', effects:{fame:-2}},
  {id:'r_harvest', w:5, text:'올해는 풍년이 들어 곡식 값이 내렸다.', effects:{food:3}},
  {id:'r_rain', w:4, text:'장마가 길어 집이 습하고 몸이 무거웠다.', effects:{health:-4}},
  {id:'r_deal', w:5, text:'낯선 상인이 값싼 물건을 넘기고 갔다. 되팔면 남을 것 같다.', effects:{money:1.2}},
  {id:'r_debt', w:3, text:'보증을 섰던 사람이 사라졌다. 빚이 당신에게 넘어왔다.', effects:{debt:3, fame:-1}},
  {id:'r_child', w:3, text:'아이가 열이 났다. 밤새 약을 먹였다.', effects:{health:-4, money:-1, childHealth:-8}},
  {id:'r_friend', w:4, text:'오랜 친구가 찾아와 술을 사겠다고 했다. 이야기가 길어졌다.', effects:{health:-2, stat:{net:1}}},
  {id:'r_letter', w:3, text:'멀리서 편지가 왔다. 오랜 인연이 아직 살아 있었다.', effects:{stat:{net:1}, honor:1}},
  {id:'r_fire', w:2, text:'이웃집에 불이 났다. 바람이 세지 않아 다행이었다.', effects:{money:-1, health:-3}},
  {id:'r_boon', w:3, text:'거래처가 값을 올려 주었다. 셈이 조금 남았다.', effects:{money:2}},
  {id:'r_bully', w:3, text:'건달들이 시비를 걸었다. 주먹다짐 끝에 쫓아냈다.', effects:{health:-6, fame:1}},
  {id:'r_bless', w:2, text:'절에 다녀왔다. 마음이 조금 가벼워졌다.', effects:{health:3, honor:1}},
  {id:'r_offer', w:3, text:'지인이 사업을 같이 하자고 제안했다. 작게 시작해 보기로 했다.', effects:{money:-1, stat:{trd:1}}}
];

/* ---------------- 엔딩 문구 ---------------- */
const EPILOGUE = {
  honorHigh:{title:'명예의 가문', text:'이 가문은 총과 돈 앞에서도 고개를 숙이지 않았다. 이름은 기록에 남고, 후손은 그 이름을 자랑스러워한다.'},
  rich:{title:'부의 가문', text:'이 가문은 시대의 값을 정확히 읽었다. 재산은 숫자로 남았고, 그 숫자가 다음 세대의 선택지를 넓혔다.'},
  proJapan:{title:'그늘진 번영', text:'이 가문은 권력 옆에서 부를 쌓았다. 넉넉했지만, 어떤 이름은 지금도 조용히 불린다.'},
  independence:{title:'독립의 후예', text:'이 가문은 목숨을 걸고 나라를 지켰다. 가난했지만, 후손의 이름 앞에는 자부심이 붙는다.'},
  normal:{title:'평범한 세월', text:'거대한 역사의 파도 속에서 이 가문은 조용히 살아남았다. 그것도 쉽지 않은 일이었다.'}
};
