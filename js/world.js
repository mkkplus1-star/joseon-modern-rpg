/* ==========================================================================
   world.js — 역사 인물 · 국가 정세(HOI 패널) · 돌발/사회 변화 이벤트
   data.js 뒤, engine.js 앞에서 읽힌다.
   ========================================================================== */

/* ---------------- 핵심 메뉴(허브) ----------------
   시대마다 이름만 조금씩 달라진다. 행동은 engine.js의 hubActions()가 만든다.
------------------------------------------------ */
const HUBS = [
  {id:'work', glyph:'職', name:{default:'생업'}, desc:'일하고 벌고 불린다'},
  {id:'train', glyph:'修', name:{default:'수련', modern:'자기계발', ai:'역량'}, desc:'몸과 머리를 기른다'},
  {id:'social', glyph:'交', name:{default:'교류'}, desc:'사람과 인연을 만든다'},
  {id:'state', glyph:'勢', name:{default:'정세'}, desc:'시대의 흐름에 손을 댄다'},
  {id:'family', glyph:'家', name:{default:'가문'}, desc:'집안을 돌본다'}
];
const HUB_MAP = {};
HUBS.forEach(h=>HUB_MAP[h.id]=h);
function hubName(h){ const d=HUB_MAP[h]; if(!d) return h; return d.name[G.state.era] || d.name.default; }

/* ---------------- 역사 인물 ----------------
   bond: [지인, 친한 사이, 동지, 각별한 인연] 문구
   support.amount: 자금 지원(생활비 개월 단위)
   opportunity.kind: job | people | asset | flag | fame
------------------------------------------------ */
const FIGURES = [
  {
    id:'heungseon', name:'흥선대원군', title:'대원군', glyph:'院', field:'정치',
    eras:['joseon'], y:[1864,1873], cities:['hanseong'], amount:8,
    intro:'경복궁을 다시 세우고 서양의 배를 밀어낸 사람. 마주 서면 방 안의 공기가 무거워진다.',
    like:'질서와 강한 조선',
    lines:[
      '나라를 다시 세우려면 쇠와 사람이 필요하다. 네가 어느 쪽이겠나.',
      '서양 물건은 흉내만 내고 알맹이는 버리면 안 되네.',
      '네 집안 이야기는 들었다. 오늘은 네 이야기를 해 보게.'
    ],
    giftLine:'선물을 사양하는 체하면서도 눈은 떼지 않았다.',
    jointLine:'대원군의 명으로 관청 창고를 열어 곡식을 옮겼다.',
    bond:[
      '대원군이 네 이름을 한 번 외웠다. 그것만으로도 관청의 문이 조금 열린다.',
      '운현궁의 하인이 너를 알아본다. 사람을 보낼 때면 네 이름이 먼저 나온다.',
      '대원군이 너를 ‘우리 집 사람’이라 부른다. 위험한 자리지만 힘도 그만큼 세다.',
      '대원군의 서찰이 네 집안 금고에 보관되어 있다. 그 한 장이 가문의 운명을 바꿨다.'
    ],
    support:{amount:8, text:'대원군의 서찰 한 장이 관청 창고를 열었다.'},
    opportunity:{kind:'job', name:'관청 이속', text:'대원군의 소개로 관청의 자리를 얻었다.'},
    event:{title:'운현궁의 밤', glyph:'夜',
      text:'밤중에 운현궁에서 사람이 왔다. 조용히 다녀가라는 말만 남기고 갔다. 대원군이 너를 시험하려는 것 같다.',
      choices:[
        {label:'밤에 운현궁으로 간다', hint:'호감·신뢰 +, 자금 +, 수배 +4',
         effects:{fig:{aff:8,trust:12}, honor:2, wanted:4, money:3},
         outcome:'대원군은 아무 말 없이 차 한 잔을 내왔다. 그 침묵이 신뢰였다.'},
        {label:'가지 않고 사양한다', hint:'호감 -, 안전',
         effects:{fig:{aff:-6,trust:-4}, honor:1, health:2},
         outcome:'사자를 돌려보냈다. 다음 날 관청의 서류가 유난히 늦게 돌아왔다.'}
      ]},
    ending:{id:'regent', title:'왕실의 가문', text:'이 가문은 왕실의 그늘에서 자랐다. 나라가 흔들릴 때마다 이름이 불렸고, 그 이름은 오래도록 지워지지 않았다.'},
    perk:'관청 일자리·관직 기회, 자금 지원, 운현궁 전용 사건'
  },
  {
    id:'choesihyeong', name:'최시형', title:'동학 2세 교주', glyph:'東', field:'종교',
    eras:['joseon','gae'], y:[1864,1899], cities:['hanseong','busan'], amount:6,
    intro:'관의 눈을 피해 사람들을 모으는 동학의 어른. 말투는 낮고 느리지만, 듣고 나면 마음이 무거워진다.',
    like:'사람을 살리는 뜻',
    lines:[
      '사람이 곧 하늘이오. 그 하늘을 굶기는 법은 없지.',
      '지금은 외치지 말고 모아야 할 때요. 씨앗은 땅속에서 자란다오.',
      '네가 가진 것이 적어도 나눌 손은 있지 않소.'
    ],
    giftLine:'받은 것을 곧 옆 사람에게 나누어 주었다.',
    jointLine:'동학의 접주들과 함께 굶주린 마을에 곡식을 나눴다.',
    bond:[
      '동학의 사람들이 네 이름을 기억하기 시작했다.',
      '접주들이 너를 형제라 부른다. 마을 사람들이 너를 찾아온다.',
      '최시형이 너에게 사람을 맡긴다. 그 무게가 가문을 바꾼다.',
      '그의 마지막 편지에 네 이름이 적혀 있었다. 사람을 살린 이름은 오래 남는다.'
    ],
    support:{amount:6, text:'동학의 사람들이 곡식과 돈을 모아 보내왔다.'},
    opportunity:{kind:'people', name:'민중의 신뢰', text:'동학의 접주들이 네 편이 되었다.'},
    event:{title:'동학의 밤', glyph:'燭',
      text:'산기슭의 초가에 사람들이 모였다. 최시형이 너를 앉히고 조용히 물었다. “이 마을에 관이 올 것이다. 어떻게 할 것인가.”',
      choices:[
        {label:'사람들을 피신시킨다', hint:'신뢰 +, 명예 +4, 자금 -2',
         effects:{fig:{aff:4,trust:12}, honor:4, money:-2, rel:{people:5}},
         outcome:'밤새 사람들을 산 너머로 옮겼다. 관군은 빈 마을만 만났다.'},
        {label:'관과 담판한다', hint:'인맥 판정, 성공 시 큰 신뢰',
         effects:{check:{stat:'net',diff:30},success:{fig:{aff:5,trust:10},fame:3},fail:{fig:{trust:-4},wanted:8},
           successText:'군수를 만나 물러가게 했다. 사람들이 너를 다르게 보았다.',failText:'군수는 웃기만 했다. 밤에 순사들이 들이닥쳤다.'}}
      ]},
    ending:{id:'donghak', title:'민중의 가문', text:'이 가문은 늘 사람들이 모이는 자리에 있었다. 권력의 이름은 바뀌었지만, 사람들의 기억 속 이름은 그대로였다.'},
    perk:'민중 관계, 곡식·자금 지원, 민중 전용 사건'
  },
  {
    id:'kimokgyun', name:'김옥균', title:'개화파의 칼', glyph:'開', field:'정치',
    eras:['gae','empire'], y:[1876,1894], cities:['hanseong'], amount:10,
    intro:'일본과 서양을 다녀온 젊은 개화파. 말이 빠르고 눈이 반짝인다. 그의 계획은 늘 위험하다.',
    like:'개화와 결단',
    lines:[
      '조선이 살 길은 문을 여는 것뿐이오. 닫으면 썩소이다.',
      '나는 삼일을 말하오. 그 삼일이 이 나라의 백 년을 바꿀 것이오.',
      '겁이 나면 지금이라도 돌아가시오. 그러나 역사는 기억하지 않소.'
    ],
    giftLine:'선물을 받고 웃었다. “이런 것은 처음 받아 보오.”',
    jointLine:'김옥균과 함께 신식 학교와 상회를 돌아보았다.',
    bond:[
      '김옥균이 너를 개화파의 이름 없는 동무로 기억한다.',
      '그의 집에서 밤늦게 이야기를 나눴다. 책상엔 조선 지도와 일본 신문이 널려 있었다.',
      '그가 너에게 사람과 돈을 맡긴다. 실패하면 함께 죽는 자리다.',
      '갑신의 그 밤, 그가 마지막으로 찾은 사람이 너였다. 이름은 오래 기억될 것이다.'
    ],
    support:{amount:10, text:'개화파의 자금 창고에서 돈이 나왔다.'},
    opportunity:{kind:'job', name:'개화 관청 실무', text:'개화파의 소개로 신설 관청의 실무를 맡았다.'},
    event:{title:'갑신정변의 전야', glyph:'變',
      text:'김옥균이 너를 부른다. “모레 밤이오. 우정총국에 사람을 보내겠소. 함께하겠소?” 창밖에는 비가 내린다.',
      choices:[
        {label:'함께한다', hint:'위험 · 명예 +, 신뢰 +',
         effects:{risk:{p:.4,health:-22,wanted:24,text:'정변이 무너졌다. 거리에서 쫓기다 겨우 몸을 숨겼다.'},
           fig:{aff:10,trust:16}, fame:5, honor:4, flags:{reform:1}},
         outcome:'우정총국의 문을 두드렸다. 세상이 뒤집히는 소리를 들었다.'},
        {label:'거절하고 정보만 준다', hint:'자금 +3, 신뢰 소폭',
         effects:{fig:{aff:-2,trust:2}, money:3, honor:1},
         outcome:'돈과 소문을 건넸다. 그는 고개를 숙이고 비 속으로 사라졌다.'}
      ]},
    ending:{id:'reform', title:'개화의 가문', text:'이 가문은 문을 연 사람들의 편에 섰다. 이긴 자리도, 진 자리도 있었지만 이름은 새 시대의 기록에 남았다.'},
    perk:'개화 관청 자리, 자금 지원, 개화 전용 사건'
  },
  {
    id:'seojaepil', name:'서재필', title:'독립협회의 목소리', glyph:'論', field:'언론',
    eras:['gae','empire'], y:[1885,1898], cities:['hanseong'], amount:9,
    intro:'미국에서 돌아온 의사이자 언론인. 말할 때 손을 크게 젓고, 신문 한 장으로 세상을 바꾸려 한다.',
    like:'말과 공론',
    lines:[
      '백성이 읽을 수 있어야 나라가 됩니다. 신문부터 만들어야 합니다.',
      '만민이 평등하다는 말은 귀에 거슬리는 사람이 많지요. 그래서 더 크게 말해야 합니다.',
      '당신의 집안은 말을 아끼는 편입니까. 이 시대엔 아끼면 죽습니다.'
    ],
    giftLine:'선물을 받고는 곧 신문사 기자들에게 돌렸다.',
    jointLine:'독립협회의 신문에 실을 원고를 함께 다듬었다.',
    bond:[
      '서재필이 너의 이름을 신문 광고란에 올렸다.',
      '그의 강연 자리에 너를 앉혔다. 사람들 앞에서 손을 잡고 일어섰다.',
      '독립협회의 사무실 열쇠를 맡겼다. 이것은 신뢰의 표시다.',
      '그가 떠나는 날, 마지막 인사를 너에게만 했다. 그 목소리는 지금도 남아 있다.'
    ],
    support:{amount:9, text:'독립협회의 후원금에서 몫이 나왔다.'},
    opportunity:{kind:'fame', name:'신문의 이름', text:'신문 지면에 네 이름이 실렸다.'},
    event:{title:'만민공동회의 연단', glyph:'民',
      text:'독립협회가 광무대 앞에서 만민공동회를 연다. 서재필이 너를 연단에 세우려 한다. “한 마디만 하시오.”',
      choices:[
        {label:'연단에 오른다', hint:'명성·명예 +, 수배 +6',
         effects:{fig:{aff:6,trust:10}, fame:6, honor:4, wanted:6, rel:{people:5}},
         outcome:'떨리는 목소리로 백성의 권리를 외쳤다. 갈채가 길게 이어졌다.'},
        {label:'원고만 써 준다', hint:'지략 판정, 안전',
         effects:{fig:{aff:2,trust:6}, check:{stat:'int',diff:28}, success:{fame:3}, fail:{fame:-1}},
         outcome:'연설문을 대신 썼다. 무대에 오른 사람이 그 글을 읽었다.'}
      ]},
    ending:{id:'tongnip', title:'공론의 가문', text:'이 가문은 말을 아끼지 않았다. 신문이 사라진 시대에도 그 문장은 사람들 사이에서 필사되었다.'},
    perk:'명성·언론 기회, 자금 지원'
  },
  {
    id:'jeonbongjun', name:'전봉준', title:'동학 농민군의 장수', glyph:'義', field:'민중',
    eras:['empire'], y:[1893,1895], cities:['hanseong','busan'], amount:8,
    intro:'작은 키에 큰 눈. 죽창을 든 농민들의 장수. 말할 때마다 사람들이 조용해진다.',
    like:'백성을 굶기지 않는 세상',
    lines:[
      '나라가 잘못하면 백성이 일어나는 법이오. 우리는 일어난 것이 아니라 밀려난 것이오.',
      '곡식 한 가마가 사람 하나의 목숨이오. 그걸 아는 자가 벼슬을 해야 하오.',
      '당신은 글을 아는 사람 같소. 글을 아는 사람이 편을 골라야 하오.'
    ],
    giftLine:'받은 것을 군사들에게 나눠 주었다.',
    jointLine:'농민군의 진영에서 함께 밥을 지어 나눴다.',
    bond:[
      '농민군의 사람들이 너를 ‘선비’라 부른다.',
      '전봉준이 너에게 편지를 보냈다. 봉투에 피 묻은 손자국이 있었다.',
      '그가 너를 군량 담당으로 삼았다. 사람들의 목숨이 네 셈에 달렸다.',
      '패배의 날, 그는 너에게 사람들을 맡겼다. 그 부탁은 가문의 유훈이 되었다.'
    ],
    support:{amount:8, text:'농민군의 군량 창고에서 곡식과 돈이 나왔다.'},
    opportunity:{kind:'people', name:'농민의 신뢰', text:'농민들이 너를 믿고 따르기 시작했다.'},
    event:{title:'전주성의 밤', glyph:'城',
      text:'전주성에 들어선 농민군이 조정과 화약을 맺으려 한다. 전봉준이 너를 찾았다. “이 화약, 받아야 하겠소?”',
      choices:[
        {label:'받아들이라고 한다', hint:'안정 · 자금 +, 명예 -2',
         effects:{fig:{aff:4,trust:8}, money:4, health:3, honor:-2},
         outcome:'군사들이 성을 나왔다. 사람들은 살았지만, 봉기는 절반만 남았다.'},
        {label:'끝까지 싸우라고 한다', hint:'명예 +, 수배 +, 신뢰 +',
         effects:{fig:{aff:8,trust:12}, honor:6, wanted:10, flags:{people:2}, risk:{p:.3,health:-16,text:'관군의 총에 맞아 피를 흘렸다.'}},
         outcome:'그는 오래 너를 보다가 고개를 끄덕였다. 성문은 닫히지 않았다.'}
      ]},
    ending:{id:'nongmin', title:'백성의 가문', text:'이 가문은 늘 굶주린 사람들 곁에 있었다. 역사책에는 한 줄로 남았지만, 마을의 노래에는 이름이 남았다.'},
    perk:'민중 관계와 농민 사건, 자금 지원'
  },
  {
    id:'ahnjunghan', name:'안중근', title:'의사', glyph:'義', field:'독립',
    eras:['empire'], y:[1905,1909], cities:['hanseong','shanghai'], amount:9,
    intro:'손에 굳은살이 있고 눈빛이 조용한 청년. 총을 들기 전에는 교육과 신문에 뜻을 두었다.',
    like:'나라와 의리',
    lines:[
      '사람을 가르치는 일과 나라를 지키는 일, 둘 다 해야 합니다.',
      '나는 오늘도 총을 닦았습니다. 쓸 날이 오면 후회하지 않으려고요.',
      '당신 집안의 아이들에게 조선의 역사를 가르쳐 주시오. 그것이 오래 남습니다.'
    ],
    giftLine:'선물을 받고 조용히 절했다.',
    jointLine:'안중근과 함께 학교를 세울 자리를 돌아보았다.',
    bond:[
      '안중근이 너에게 아이들을 맡겼다. 가르침이 곧 무기라 했다.',
      '그의 어머니가 너를 집에 들였다. 국 한 그릇에 눈물이 섞였다.',
      '그가 너에게 편지를 남겼다. “내 몸은 하나이나, 뜻은 여럿이오.”',
      '하얼빈의 총성 뒤에 그의 이름이 남았다. 그 이름 곁에 너의 이름도 있다.'
    ],
    support:{amount:9, text:'의병과 학교에 모인 돈에서 몫이 나왔다.'},
    opportunity:{kind:'flag', name:'독립의 길', text:'독립운동의 연락망에 네 이름이 올랐다.'},
    event:{title:'하얼빈으로 가는 길', glyph:'銃',
      text:'안중근이 너를 만나 조용히 말한다. “곧 먼 길을 갑니다. 사람과 돈을 맡아 주시겠소.”',
      choices:[
        {label:'맡겠다고 한다', hint:'신뢰 +, 명예 +, 수배 +8',
         effects:{fig:{aff:8,trust:14}, honor:8, wanted:8, flags:{independence:2}, money:-2},
         outcome:'그는 웃으며 손을 잡았다. 그 손은 오래도록 차가웠다.'},
        {label:'위험하다고 만류한다', hint:'호감 -, 안전',
         effects:{fig:{aff:-2,trust:2}, honor:2, health:2},
         outcome:'그는 고개를 저었다. “살아서 하는 일도 있습니다.”'}
      ]},
    ending:{id:'uisa', title:'의사의 가문', text:'이 가문은 총보다 이름을 남겼다. 후손은 그 이름을 팔지 않고, 조용히 이어 왔다.'},
    perk:'독립운동 연락망, 자금 지원, 명예 상승'
  },
  {
    id:'yugwansun', name:'유관순', title:'만세의 소녀', glyph:'萬', field:'독립',
    eras:['colonial'], y:[1919,1920], cities:['hanseong'], amount:5,
    intro:'이화학당의 교복을 입은 소녀. 손에 태극기를 들고 거리로 나가려 한다.',
    like:'만세와 자유',
    lines:[
      '어른들이 무서워서 못 한다면, 우리가 하면 됩니다.',
      '제가 아는 노래가 있어요. 같이 부르시겠어요?',
      '감옥에 가도 제 이름은 조선 사람입니다.'
    ],
    giftLine:'받은 과자를 옆 아이들에게 나눠 주었다.',
    jointLine:'유관순과 함께 태극기를 접어 사람들에게 나눠 주었다.',
    bond:[
      '유관순이 너를 ‘선생님’이라 부른다.',
      '그녀가 만세 시위의 연락을 너에게 맡겼다.',
      '그녀가 끌려가기 전날 너에게 말했다. “봄이 오면 다시 만나요.”',
      '서대문 감옥의 이름들이 사람들의 기억에 남았다. 그중 한 줄이 너와 이어져 있다.'
    ],
    support:{amount:5, text:'만세 시위에 모인 성금에서 몫이 나왔다.'},
    opportunity:{kind:'people', name:'만세의 기억', text:'거리의 사람들이 너를 기억한다.'},
    event:{title:'3월의 거리', glyph:'萬',
      text:'태화관 앞에 사람이 모인다. 유관순이 너를 보고 고개를 끄덕인다. 곧 만세가 터질 것이다.',
      choices:[
        {label:'함께 만세를 부른다', hint:'명성·명예 +, 수배 +14',
         effects:{fig:{aff:10,trust:10}, fame:8, honor:8, wanted:14, flags:{independence:2}, risk:{p:.3,health:-18,text:'순사의 곤봉에 맞아 피를 흘렸다.'}},
         outcome:'“대한독립 만세!” 목이 찢어질 때까지 소리쳤다.'},
        {label:'뒤에서 사람들을 피신시킨다', hint:'신뢰 +, 안전',
         effects:{fig:{aff:4,trust:8}, honor:4, rel:{people:4}, wanted:4},
         outcome:'골목으로 사람들을 빼냈다. 거리에는 총성이 울렸다.'}
      ]},
    ending:{id:'manse', title:'만세의 가문', text:'이 가문은 가장 어린 목소리와 함께 거리에 섰다. 그 목소리는 백 년이 지나도 가문의 노래로 남았다.'},
    perk:'민중 관계, 명예, 만세 사건'
  },
  {
    id:'shinchaeho', name:'신채호', title:'민족의 역사가', glyph:'史', field:'언론',
    eras:['colonial'], y:[1910,1936], cities:['hanseong','shanghai'], amount:8,
    intro:'역사를 쓰는 사람. 손때 묻은 책과 담배 냄새. 말할 때는 늘 옛 사람들을 데려온다.',
    like:'역사와 정신',
    lines:[
      '역사를 잊은 민족에게는 미래가 없소. 그래서 나는 지금 옛것을 쓰고 있소.',
      '당신 집안에도 자랑할 만한 사람이 있을 것이오. 찾아보시오.',
      '이 글을 읽는 사람이 한 명이라도 남으면, 내 일은 끝난 것이오.'
    ],
    giftLine:'책을 선물받고 밤새 읽었다.',
    jointLine:'신채호와 함께 옛 문헌을 뒤져 집안의 기록을 찾았다.',
    bond:[
      '신채호가 너를 ‘기록하는 사람’이라 불렀다.',
      '그가 너에게 집안의 옛 문서를 보여 달라 했다. 두 사람이 밤을 새웠다.',
      '그의 원고 일부를 너에게 맡겼다. 불에 타지 않게 하라는 말과 함께.',
      '그의 이름 곁에 너의 기록이 남았다. 역사는 그렇게 이어진다.'
    ],
    support:{amount:8, text:'역사 책을 팔아 모은 돈에서 몫이 나왔다.'},
    opportunity:{kind:'fame', name:'기록자로서의 이름', text:'너의 기록이 책에 실렸다.'},
    event:{title:'불탄 책', glyph:'冊',
      text:'검열의 손이 신채호의 원고에 닿았다. 그가 너에게 원고 한 보따리를 맡긴다. “태우지 말아 주시오.”',
      choices:[
        {label:'맡아서 숨긴다', hint:'신뢰 +, 수배 +8, 명예 +4',
         effects:{fig:{aff:8,trust:14}, wanted:8, honor:4, flags:{independence:1}},
         outcome:'원고를 마루 밑에 묻었다. 순사가 세 번이나 다녀갔다.'},
        {label:'돈을 주고 넘긴다', hint:'안전, 자금 -3',
         effects:{fig:{aff:-4,trust:-2}, money:-3, wanted:-4},
         outcome:'원고는 사라졌다. 그는 아무 말도 하지 않았다.'}
      ]},
    ending:{id:'history', title:'기록의 가문', text:'이 가문은 재산보다 기록을 남겼다. 이름이 적힌 종이 한 장이 백 년의 세월을 건넜다.'},
    perk:'명성, 기록 사건, 자금 지원'
  },
  {
    id:'kimgul', name:'김구', title:'임시정부의 어른', glyph:'國', field:'독립',
    eras:['colonial','liberation'], y:[1919,1949], cities:['shanghai','hanseong'], amount:12,
    intro:'조용한 목소리와 깊은 눈. 말보다 사람을 오래 보는 사람. 그의 이름 앞에는 늘 나라가 있다.',
    like:'통합과 독립',
    lines:[
      '우리가 원하는 것은 나라를 되찾는 것 하나요. 나머지는 그 뒤에 생각합시다.',
      '사람을 미워하면 일을 그르칩니다. 미워해도 할 일은 해야 하오.',
      '당신의 집안이 지금 무엇을 할 수 있는지 말해 보시오.'
    ],
    giftLine:'선물을 받고는 임시정부 사람들에게 보냈다.',
    jointLine:'김구와 함께 임시정부의 연락망을 정리했다.',
    bond:[
      '김구가 너의 이름과 집 주소를 기억한다.',
      '그가 너에게 편지를 보냈다. “어려울 때 함께한 사람을 잊지 않겠소.”',
      '임시정부의 자금과 사람을 너에게 맡겼다. 배신하면 목숨이 걸린 자리다.',
      '해방 뒤, 그가 너의 집에 들렀다. 마루에 앉아 오래 옛날 이야기를 했다.'
    ],
    support:{amount:12, text:'임시정부의 자금에서 몫이 나왔다.'},
    opportunity:{kind:'flag', name:'독립의 길', text:'임시정부의 명단에 네 이름이 올랐다.'},
    event:{title:'상해의 겨울', glyph:'冬',
      text:'상해의 임시정부 사무실에 추위가 들어왔다. 김구가 너에게 조용히 말한다. “곧 큰일이 있소. 집 한 채를 팔아야 하오.”',
      choices:[
        {label:'집을 팔아 돈을 댄다', hint:'신뢰 +, 자금 -, 명예 +',
         effects:{fig:{aff:10,trust:16}, money:-6, honor:8, flags:{independence:2}},
         outcome:'집 문서에 도장을 찍었다. 그 겨울, 임시정부가 살아남았다.'},
        {label:'사람을 모아 돈을 만든다', hint:'인맥 판정',
         effects:{check:{stat:'net',diff:32},success:{fig:{aff:6,trust:10},money:2,rel:{people:5}},fail:{fig:{trust:-2},money:-2},
           successText:'교민들을 모아 성금을 만들었다.',failText:'모인 돈이 적어 미안한 얼굴이 되었다.'}}
      ]},
    ending:{id:'jeongbu', title:'임시정부의 가문', text:'이 가문은 나라가 없던 시절에도 나라의 이름을 지켰다. 해방의 거리에서 그 이름이 가장 먼저 불렸다.'},
    perk:'독립운동 자금·기회, 임시정부 사건, 엔딩 분기'
  },
  {
    id:'yunbonggil', name:'윤봉길', title:'훙커우의 의사', glyph:'烈', field:'독립',
    eras:['colonial'], y:[1930,1932], cities:['shanghai'], amount:7,
    intro:'농촌에서 아이들을 가르치던 청년. 손에 지도를 들고 상해의 거리를 걷는다.',
    like:'결행과 희생',
    lines:[
      '아이들에게 조선의 강산을 가르쳤습니다. 이제 그 강산을 되찾을 차례입니다.',
      '겁이 나지 않는다고 하면 거짓말입니다. 그래도 해야 합니다.',
      '제 몸 하나로 무엇이 달라지겠습니까. 그러나 아무것도 하지 않으면 아무것도 달라지지 않습니다.'
    ],
    giftLine:'받은 것을 아이들의 학용품으로 바꿨다.',
    jointLine:'윤봉길과 함께 도시락과 폭탄을 나눠 들었다.',
    bond:[
      '윤봉길이 너에게 아이들의 이름을 하나씩 일러 주었다.',
      '그가 너에게 편지를 맡겼다. 부치지 말고, 닿으면 태우라고 했다.',
      '그의 계획을 너만 알고 있다. 무겁고 조용한 밤이었다.',
      '훙커우의 폭음 뒤, 그의 이름이 세상에 알려졌다. 너는 그 이름을 지켰다.'
    ],
    support:{amount:7, text:'독립운동 자금에서 몫이 나왔다.'},
    opportunity:{kind:'flag', name:'결행의 길', text:'독립운동의 명단에 네 이름이 올랐다.'},
    event:{title:'도시락 두 개', glyph:'彈',
      text:'윤봉길이 너를 만나 도시락 두 개를 건넨다. “하나는 제 것이고, 하나는 당신 것입니다. 오늘은 멀리 가 계시오.”',
      choices:[
        {label:'그를 말리지 않고 배웅한다', hint:'신뢰 +, 명예 +, 수배 +10',
         effects:{fig:{aff:10,trust:16}, honor:8, wanted:10, flags:{independence:2}},
         outcome:'그는 고개를 숙여 인사하고 사람들 속으로 사라졌다.'},
        {label:'사람들에게 알린다', hint:'수배 -, 신뢰 -',
         effects:{fig:{aff:-8,trust:-4}, wanted:-8, honor:-2, money:2},
         outcome:'거사는 무산되었다. 그는 아무 말 없이 짐을 쌌다.'}
      ]},
    ending:{id:'hwalyeol', title:'결행의 가문', text:'이 가문은 조용히 살지 않았다. 한 번의 폭음이 백 년의 기억이 되었고, 그 기억이 가문을 지켰다.'},
    perk:'독립 자금, 명예, 결행 사건'
  },
  {
    id:'rheesyngman', name:'이승만', title:'초대 대통령', glyph:'總', field:'정치',
    eras:['liberation'], y:[1945,1960], cities:['hanseong'], amount:14,
    intro:'영어를 유창하게 하고, 손을 높이 들어 사람들을 부른다. 지지자에게는 아버지 같고, 반대자에게는 벽 같다.',
    like:'질서와 반공',
    lines:[
      '새 나라에는 질서가 필요하오. 질서 없이는 자유도 없소.',
      '미국을 알아야 합니다. 내가 그들을 압니다.',
      '당신 같은 사람이 지방에서 조직을 맡아 주시오.'
    ],
    giftLine:'선물을 받고 비서에게 넘겼다.',
    jointLine:'이승만의 지지자들과 함께 지역 조직을 만들었다.',
    bond:[
      '대통령의 비서가 너의 이름을 기억한다.',
      '경무대의 저녁에 너를 부른 적이 있다. 긴 식탁에서 두 마디를 나눴다.',
      '그가 너에게 지역의 일을 맡겼다. 권력의 냄새가 가까워졌다.',
      '그의 마지막 연설 초안에 너의 문장이 섞여 있었다. 역사는 그것을 기억하지 않지만, 너는 기억한다.'
    ],
    support:{amount:14, text:'여당의 조직 자금에서 몫이 나왔다.'},
    opportunity:{kind:'job', name:'정부의 자리', text:'정부의 지역 조직에서 자리를 얻었다.'},
    event:{title:'경무대의 저녁', glyph:'官',
      text:'경무대에서 저녁 초대가 왔다. 대통령은 반대파를 어떻게 할 것인지 묻는다.',
      choices:[
        {label:'강경하게 처리하자고 한다', hint:'자금 +, 명예 -6, 조정 관계 +',
         effects:{fig:{aff:8,trust:10}, money:6, honor:-6, rel:{court:6}, flags:{right:2}},
         outcome:'대통령이 고개를 끄덕였다. 다음 날 경찰이 움직였다.'},
        {label:'대화로 풀자고 한다', hint:'명예 +, 호감 -',
         effects:{fig:{aff:-6,trust:-2}, honor:4, rel:{people:4}},
         outcome:'식탁이 조용해졌다. 그는 화제를 돌렸다.'}
      ]},
    ending:{id:'daetongryeong', title:'권력의 가문', text:'이 가문은 권력 가까이에 서서 나라를 세웠다. 공과 과가 함께 남았고, 그 둘 다 지워지지 않았다.'},
    perk:'정부 자리, 조직 자금, 정치 사건'
  },
  {
    id:'parkchunghee', name:'박정희', title:'군사정부의 지도자', glyph:'革', field:'정치',
    eras:['industrial'], y:[1961,1979], cities:['hanseong','busan'], amount:16,
    intro:'각이 진 안경과 단호한 말투. “하면 된다”는 말을 자주 하고, 실제로 밀어붙인다.',
    like:'산업과 질서',
    lines:[
      '이 나라는 아직 가난합니다. 가난을 이기는 데는 시간이 없습니다.',
      '공장을 세우시오. 길을 내시오. 그러면 나라가 삽니다.',
      '반대하는 사람도 필요합니다. 그러나 지금은 짓는 사람이 필요합니다.'
    ],
    giftLine:'선물을 받고는 현장에 보내라고 했다.',
    jointLine:'박정희와 함께 공단 예정지를 돌아보았다.',
    bond:[
      '경제기획원의 서류에 너의 이름이 눈에 띄었다.',
      '그가 너의 사업 계획서에 직접 서명했다. 파란 펜 글씨였다.',
      '청와대의 작은 회의에 너를 불렀다. 술은 없었고 도면만 있었다.',
      '그의 마지막 해, 너는 그의 옆자리에 있었다. 무거운 자리였다.'
    ],
    support:{amount:16, text:'정책 자금이 너의 사업으로 흘러들었다.'},
    opportunity:{kind:'asset', name:'공단의 땅', text:'공단 배후의 땅을 싸게 샀다.'},
    event:{title:'공단의 새벽', glyph:'工',
      text:'새벽에 공단 예정지에 불이 켜졌다. 박정희가 너를 부른다. “이 땅을 지금 사겠소? 나라가 함께 갚겠소.”',
      choices:[
        {label:'땅을 산다', hint:'자금 -, 자산 +, 조정 관계 +',
         effects:{fig:{aff:8,trust:10}, money:-6, asset:{type:'land',name:'공단 배후의 땅',value:12,rent:.3}, rel:{court:5}},
         outcome:'등기소의 문이 밤에 열렸다. 땅이 너의 것이 되었다.'},
        {label:'공장을 세우겠다고 한다', hint:'자금 -, 산업 +',
         effects:{fig:{aff:4,trust:8}, money:-5, asset:{type:'factory',name:'수출 봉제공장',value:9,rent:.45}, flags:{business:2}},
         outcome:'기계가 들어왔다. 밤새 돌아가는 소리가 골목을 채웠다.'}
      ]},
    ending:{id:'saeul', title:'산업의 가문', text:'이 가문은 폐허 위에 공장을 세웠다. 굴뚝이 하늘을 찌르던 시절, 가문의 이름도 함께 솟았다.'},
    perk:'공단 자산, 정책 자금, 산업 사건'
  },
  {
    id:'chungjuyung', name:'정주영', title:'현대의 창업자', glyph:'建', field:'사업',
    eras:['industrial','modern'], y:[1961,1997], cities:['busan','hanseong'], amount:18,
    intro:'말이 거칠고 웃음이 크다. 도면을 펴 놓고 “해 봅시다”로 시작하는 사람.',
    like:'뚝심과 건설',
    lines:[
      '해 보지도 않고 안 된다고 하면, 그게 진짜 안 되는 겁니다.',
      '돈은 쫓아가면 도망갑니다. 일을 잘하면 돈이 따라옵니다.',
      '당신 집안에 땅이 있으면 팔지 마시오. 길이 닿으면 값이 됩니다.'
    ],
    giftLine:'선물을 받고는 “이건 장부에 안 올리겠소” 하고 웃었다.',
    jointLine:'정주영과 함께 공사 현장을 돌며 자재값을 흥정했다.',
    bond:[
      '정주영이 너를 현장 사람으로 기억한다.',
      '그가 너에게 공사 하나를 맡겼다. 밤새 도면을 봤다.',
      '그의 회사 지분 일부가 너에게 넘어왔다. 종이 한 장이 큰돈이 되었다.',
      '그가 은퇴하던 날 너에게 말했다. “당신은 끝까지 해 본 사람이오.”'
    ],
    support:{amount:18, text:'정주영이 사업 자금을 선뜻 대 주었다.'},
    opportunity:{kind:'asset', name:'건설 현장의 지분', text:'건설 현장의 지분을 받았다.'},
    event:{title:'바다를 메우는 일', glyph:'海',
      text:'정주영이 바다 매립 계획을 펴 놓는다. “돈이 모자라오. 같이 하겠소? 대신 위험도 같이 집시다.”',
      choices:[
        {label:'투자한다', hint:'자금 -, 큰 자산, 위험',
         effects:{fig:{aff:8,trust:12}, money:-7, check:{stat:'trd',diff:36}, success:{asset:{type:'land',name:'매립지의 땅',value:20,rent:.25},fame:3}, fail:{money:-3}},
         outcome:'준설선이 바다로 나갔다. 몇 해 뒤 그 자리에 길이 생겼다.'},
        {label:'기술자만 보낸다', hint:'신뢰 +, 자금 +',
         effects:{fig:{aff:4,trust:6}, money:3, stat:{int:2}},
         outcome:'현장에 사람을 보냈다. 배운 것이 많았다.'}
      ]},
    ending:{id:'geonseol', title:'건설의 가문', text:'이 가문은 땅을 메우고 길을 냈다. 지도가 바뀐 자리마다 가문의 이름이 남았다.'},
    perk:'건설 자산, 사업 자금, 현장 사건'
  },
  {
    id:'leebyungchul', name:'이병철', title:'삼성의 창업자', glyph:'商', field:'사업',
    eras:['industrial','modern'], y:[1961,1987], cities:['hanseong','busan'], amount:18,
    intro:'얇은 안경 너머로 사람을 오래 본다. 말수는 적고 셈은 빠르다.',
    like:'정확한 셈과 인재',
    lines:[
      '사업은 사람이 하는 것입니다. 사람을 볼 줄 알아야 합니다.',
      '값을 깎는 것보다 품질을 올리는 것이 오래 남습니다.',
      '당신의 셈을 한번 보여 주시오. 나는 숫자로 사람을 판단합니다.'
    ],
    giftLine:'선물을 받고는 값과 쓰임을 물었다.',
    jointLine:'이병철과 함께 공장의 수율과 원가를 계산했다.',
    bond:[
      '이병철이 너의 장부를 한 번 넘겨 봤다.',
      '그가 너에게 “다음에 또 오시오”라고 했다. 사업가에게 그 말은 크다.',
      '그의 회의에 너를 앉혔다. 숫자만 오가는 자리였다.',
      '그의 유언장 초안을 본 사람은 많지 않다. 너는 그중 하나였다.'
    ],
    support:{amount:18, text:'이병철이 사업 자금을 대 주었다.'},
    opportunity:{kind:'asset', name:'공장 지분', text:'공장의 지분을 넘겨받았다.'},
    event:{title:'반도체의 씨앗', glyph:'半',
      text:'이병철이 너에게 말한다. “전자라는 것을 시작하려 하오. 사람들은 미쳤다고 합니다. 당신 생각은?”',
      choices:[
        {label:'함께 투자한다', hint:'자금 -, 큰 자산',
         effects:{fig:{aff:8,trust:12}, money:-7, check:{stat:'int',diff:36}, success:{asset:{type:'factory',name:'전자 공장 지분',value:22,rent:.35},fame:3}, fail:{money:-4}},
         outcome:'작은 라디오가 첫 제품이었다. 사람들은 웃었고, 몇 해 뒤 웃지 않았다.'},
        {label:'신중하게 보자고 한다', hint:'안전, 신뢰 소폭',
         effects:{fig:{aff:2,trust:4}, money:1, stat:{trd:1}},
         outcome:'그는 고개를 끄덕였다. “신중한 것도 능력이오.”'}
      ]},
    ending:{id:'gieop', title:'기업의 가문', text:'이 가문은 장부를 정확히 썼다. 숫자는 거짓말을 하지 않았고, 그 숫자가 가문의 이름을 세웠다.'},
    perk:'공장 지분, 사업 자금, 기업 사건'
  },
  {
    id:'jeontaegil', name:'전태일', title:'평화시장의 노동자', glyph:'勞', field:'노동',
    eras:['industrial'], y:[1968,1970], cities:['hanseong'], amount:5,
    intro:'스물두 살의 재단사. 손끝이 부르텄고, 주머니에 근로기준법 책이 있다.',
    like:'노동자의 권리',
    lines:[
      '우리는 기계가 아닙니다. 사람입니다.',
      '근로기준법을 지키라고 하면, 왜 다들 웃습니까?',
      '제 동생이 저보다 오래 일합니다. 열다섯 살인데요.'
    ],
    giftLine:'받은 돈으로 동료들에게 빵을 사 줬다.',
    jointLine:'전태일과 함께 평화시장의 노동자 명단을 만들었다.',
    bond:[
      '전태일이 너를 동료로 소개했다.',
      '그의 동생이 너를 찾아와 인사를 했다.',
      '그가 너에게 노동조합의 서류를 맡겼다. 손때가 묻은 종이였다.',
      '그의 장례 뒤에도 그의 이름은 시위의 첫 줄에 남았다. 너는 그 줄을 이어받았다.'
    ],
    support:{amount:5, text:'노동자들이 모은 성금에서 몫이 나왔다.'},
    opportunity:{kind:'people', name:'노동자의 신뢰', text:'공장의 노동자들이 너를 믿는다.'},
    event:{title:'평화시장의 밤', glyph:'燈',
      text:'전태일이 너를 재단실로 부른다. “내일 시위를 할 겁니다. 당신도 오시겠습니까.”',
      choices:[
        {label:'함께 나선다', hint:'명예 +, 수배 +, 인맥 +',
         effects:{fig:{aff:10,trust:14}, honor:8, wanted:10, rel:{people:6}, flags:{labor:2}, risk:{p:.2,health:-12,text:'경찰의 진압에 휘말려 다쳤다.'}},
         outcome:'재단실 사람들이 모두 나왔다. 목소리가 거리로 퍼졌다.'},
        {label:'변호사와 신문을 부른다', hint:'지략 판정',
         effects:{check:{stat:'int',diff:28},success:{fig:{aff:6,trust:10},fame:4,rel:{people:4}},fail:{fig:{trust:-2},wanted:6},
           successText:'기자가 현장에 왔다. 사장이 얼굴을 붉혔다.',failText:'아무도 오지 않았다. 밤이 길었다.'}}
      ]},
    ending:{id:'nodong', title:'노동의 가문', text:'이 가문은 기계 앞에서 사람을 잊지 않았다. 그 이름은 노래가 되었고, 노래는 오래 불렸다.'},
    perk:'노동자 신뢰, 민중 관계, 노동 사건'
  },
  {
    id:'kimdaejung', name:'김대중', title:'민주화의 정치인', glyph:'和', field:'정치',
    eras:['industrial','modern'], y:[1987,2009], cities:['hanseong'], amount:16,
    intro:'굵은 안경과 낮은 목소리. 감옥과 망명을 오갔지만 웃음을 잃지 않는다.',
    like:'민주주의와 화해',
    lines:[
      '민주주의는 하루에 오지 않습니다. 그러나 오지 않는 것도 아닙니다.',
      '적과도 대화해야 합니다. 대화를 끊으면 폭력이 옵니다.',
      '당신의 가문이 어느 편에 섰는지, 역사가 물을 것입니다.'
    ],
    giftLine:'선물을 받고는 “이런 것은 국민께 돌려야지요” 했다.',
    jointLine:'김대중과 함께 지역의 간담회를 열었다.',
    bond:[
      '김대중이 너의 이름을 기억했다.',
      '그가 너에게 연설 원고를 보여 주었다. 연필로 고친 자리가 많았다.',
      '그의 측근들이 너를 신뢰한다. 위험한 자리이기도 하다.',
      '그의 마지막 편지에 “함께해 주어 고맙습니다”라는 문장이 있었다.'
    ],
    support:{amount:16, text:'민주화 운동의 후원금에서 몫이 나왔다.'},
    opportunity:{kind:'fame', name:'민주화의 이름', text:'민주화 운동의 이름 있는 사람이 되었다.'},
    event:{title:'감옥의 편지', glyph:'獄',
      text:'수감 중인 김대중에게서 편지가 왔다. “밖에서 사람을 모아 주시오. 나는 여기서 버티겠소.”',
      choices:[
        {label:'사람을 모은다', hint:'명성 +, 수배 +12',
         effects:{fig:{aff:8,trust:12}, fame:6, wanted:12, rel:{people:5}, flags:{politics:2}},
         outcome:'작은 모임이 열 명이 되고, 백 명이 되었다.'},
        {label:'돈과 책만 보낸다', hint:'안전, 신뢰 소폭',
         effects:{fig:{aff:2,trust:6}, money:-3, honor:3},
         outcome:'책과 약을 보냈다. 답장은 짧았다. “고맙소.”'}
      ]},
    ending:{id:'minjujuui', title:'민주의 가문', text:'이 가문은 권력이 아니라 사람의 편에 섰다. 선거가 있을 때마다 그 이름이 조용히 회자되었다.'},
    perk:'민주화 기회, 후원금, 정치 사건'
  },
  {
    id:'rohmoohyun', name:'노무현', title:'노동자 출신 대통령', glyph:'民', field:'정치',
    eras:['modern'], y:[1988,2009], cities:['hanseong','busan'], amount:15,
    intro:'말이 빠르고 표정이 자주 바뀐다. 인권 변호사 출신, 서민의 편에 서려 한다.',
    like:'사람 사는 세상',
    lines:[
      '권력은 국민에게 있습니다. 잊지 마십시오.',
      '당신의 가문이 가진 것을 조금 내려놓으면, 누군가가 일어섭니다.',
      '지는 싸움도 있습니다. 그러나 싸우지 않으면 아무것도 남지 않습니다.'
    ],
    giftLine:'받은 것을 지역 아동센터로 보냈다.',
    jointLine:'노무현과 함께 지역의 인권 상담소를 열었다.',
    bond:[
      '노무현이 너를 상담소의 사람으로 기억한다.',
      '그가 너에게 사건 하나를 맡겼다. 힘든 사건이었다.',
      '그의 부인이 너를 집에 초대했다. 소박한 저녁이었다.',
      '퇴임 뒤, 그가 너에게 편지를 보냈다. “함께해서 좋았습니다.”'
    ],
    support:{amount:15, text:'후원회의 자금에서 몫이 나왔다.'},
    opportunity:{kind:'fame', name:'인권의 이름', text:'인권 변호사들과 함께 이름을 알렸다.'},
    event:{title:'상담소의 밤', glyph:'燈',
      text:'노무현이 해고 노동자의 사건을 맡아 달라고 한다. 상대는 지역의 큰 회사다.',
      choices:[
        {label:'맡는다', hint:'명예 +, 명성 +, 위험',
         effects:{fig:{aff:8,trust:14}, honor:6, fame:4, rel:{people:6}, risk:{p:.25,money:-3,text:'회사의 압박으로 거래처를 잃었다.'}},
         outcome:'법정에서 목소리가 떨렸다. 다음 날 신문에 작은 기사가 났다.'},
        {label:'돈으로 합의를 돕는다', hint:'자금 -, 안전',
         effects:{fig:{aff:-4,trust:-2}, money:-3, honor:1},
         outcome:'노동자는 돈을 받고 떠났다. 그는 오래 말이 없었다.'}
      ]},
    ending:{id:'ingwon', title:'인권의 가문', text:'이 가문은 이름 없는 사람들의 편에 섰다. 그 사람들의 자녀가 자라서 가문의 이름을 기억했다.'},
    perk:'인권·정치 기회, 후원금'
  },
  {
    id:'leegunhee', name:'이건희', title:'반도체의 총수', glyph:'半', field:'사업',
    eras:['modern','ai'], y:[1993,2020], cities:['hanseong'], amount:20,
    intro:'말이 느리고 인내심이 길다. 신문을 읽다가 한 줄에 오래 머문다.',
    like:'기술과 장기 투자',
    lines:[
      '지금은 싸우는 때가 아니라 준비하는 때입니다.',
      '실패한 사업에서 사람을 배우십시오. 그것이 자산입니다.',
      '당신의 회사가 십 년 뒤 무엇을 만들지 생각해 보시오.'
    ],
    giftLine:'선물을 받고는 “쓸모가 있군요”라고 했다.',
    jointLine:'이건희와 함께 반도체 라인의 투자 계획을 검토했다.',
    bond:[
      '이건희가 너의 회사 이름을 기억했다.',
      '그가 너에게 “위기를 어떻게 넘겼는지 들려주시오”라고 했다.',
      '그의 비서실이 너를 부른다. 큰 투자 자리가 걸려 있다.',
      '은퇴 뒤에도 그가 너에게 전화를 했다. “아직도 그 사업 하시오?”'
    ],
    support:{amount:20, text:'계열사의 투자 자금이 너에게 배정되었다.'},
    opportunity:{kind:'asset', name:'기술 지분', text:'기술 회사의 지분을 넘겨받았다.'},
    event:{title:'위기의 반도체', glyph:'波',
      text:'반도체 값이 폭락했다. 이건희가 너에게 묻는다. “지금 팔겠소, 아니면 더 넣겠소.”',
      choices:[
        {label:'더 넣는다', hint:'자금 -, 큰 자산, 위험',
         effects:{fig:{aff:8,trust:12}, money:-8, check:{stat:'int',diff:38}, success:{asset:{type:'factory',name:'반도체 라인 지분',value:26,rent:.4},fame:3}, fail:{money:-6}},
         outcome:'공장은 돌아갔고, 몇 해 뒤 값이 되돌아왔다.'},
        {label:'일부만 남기고 판다', hint:'안정, 자금 +',
         effects:{fig:{aff:2,trust:4}, money:4, health:1},
         outcome:'손실을 줄였다. 그는 “무난하군요”라고 했다.'}
      ]},
    ending:{id:'bando', title:'반도체의 가문', text:'이 가문은 보이지 않는 작은 칩에 걸었다. 그 칩이 세상을 바꿨고, 가문의 이름도 함께 남았다.'},
    perk:'기술 자산, 투자 자금, 반도체 사건'
  },
  {
    id:'leehaejin', name:'이해진', title:'플랫폼의 창업자', glyph:'網', field:'사업',
    eras:['ai'], y:[1999,2026], cities:['hanseong'], amount:18,
    intro:'후드티 차림에 말이 느리다. 컴퓨터 화면을 보며 세상의 연결을 생각한다.',
    like:'기술과 연결',
    lines:[
      '사람들이 무엇을 검색하는지 보면, 세상이 어디로 가는지 알 수 있습니다.',
      '처음엔 아무도 우리를 믿지 않았습니다. 그래서 우리가 먼저 만들었습니다.',
      '당신의 가게도 온라인에 올려야 합니다. 손님이 거기 있으니까요.'
    ],
    giftLine:'선물을 받고는 개발자들에게 나눠 줬다.',
    jointLine:'이해진과 함께 가업의 온라인 전환을 설계했다.',
    bond:[
      '이해진이 너의 가게를 검색 결과에 올려 주었다.',
      '그가 너에게 데이터를 보여 주었다. 숫자로 사람이 보였다.',
      '그의 회의에 너를 부른다. 플랫폼의 다음 수가 논의된다.',
      '은퇴 뒤, 그는 너에게 “당신은 끝까지 해 본 사람”이라 말했다.'
    ],
    support:{amount:18, text:'플랫폼의 파트너 지원금이 들어왔다.'},
    opportunity:{kind:'asset', name:'온라인 사업 지분', text:'온라인 사업의 지분을 얻었다.'},
    event:{title:'검색의 문', glyph:'網',
      text:'이해진이 너에게 말한다. “가업을 플랫폼에 올리겠소? 수수료와 검색 순위, 함께 정합시다.”',
      choices:[
        {label:'전면 전환한다', hint:'자금 -, 자산 +, 명성 +',
         effects:{fig:{aff:8,trust:12}, money:-4, check:{stat:'trd',diff:34}, success:{asset:{type:'shop',name:'온라인 상회',value:14,rent:.5},fame:3}, fail:{money:-2}},
         outcome:'첫 주문이 들어왔다. 밤새 포장을 했다.'},
        {label:'일부만 올린다', hint:'안정, 신뢰 소폭',
         effects:{fig:{aff:3,trust:6}, money:2, stat:{trd:1}},
         outcome:'절반만 올렸다. 그래도 매출이 늘었다.'}
      ]},
    ending:{id:'platform', title:'플랫폼의 가문', text:'이 가문은 연결 위에 섰다. 사람과 사람 사이의 길이 돈이 되던 시대, 그 길의 이름이 가문이었다.'},
    perk:'온라인 자산, 사업 자금, 플랫폼 사건'
  },
  {
    id:'bongjoonho', name:'봉준호', title:'영화의 감독', glyph:'映', field:'문화',
    eras:['ai'], y:[2019,2026], cities:['hanseong'], amount:10,
    intro:'안경 너머로 사람을 오래 본다. 농담을 좋아하고, 계단과 냄새 이야기를 자주 한다.',
    like:'이야기와 디테일',
    lines:[
      '이야기는 결국 사람입니다. 누가 어디에 서 있는지가 중요합니다.',
      '계단 하나에도 뜻이 있습니다. 올라가는 사람과 내려가는 사람.',
      '당신의 162년 이야기를 영화로 만들면 재미있을 것 같습니다.'
    ],
    giftLine:'선물을 받고는 “이건 영화에 써도 되겠네요” 했다.',
    jointLine:'봉준호와 함께 가문의 옛 사진을 뒤지며 이야기를 정리했다.',
    bond:[
      '봉준호가 너의 집안 이야기를 소재로 메모했다.',
      '그가 시사회에 너를 초대했다. 어둠 속에서 손을 잡았다.',
      '그의 새 영화에 가문의 이야기가 들어갔다. 이름은 바뀌었지만.',
      '그가 시상대에서 가문의 이야기를 언급했다. 그날 밤 세상이 이름을 알았다.'
    ],
    support:{amount:10, text:'제작사가 가문의 이야기에 값과 지원을 보냈다.'},
    opportunity:{kind:'fame', name:'이야기의 이름', text:'가문의 이야기가 사람들 입에 올랐다.'},
    event:{title:'계단 위의 대화', glyph:'映',
      text:'봉준호가 옛 사진을 보며 말한다. “이 이야기를 세상에 보여 주시겠소? 이름은 바꾸겠습니다.”',
      choices:[
        {label:'이야기를 넘긴다', hint:'명성 +, 자금 +',
         effects:{fig:{aff:10,trust:12}, fame:8, money:6, honor:2},
         outcome:'영화는 사람들의 기억에 남았다. 가문의 사진이 엔딩 크레딧에 흑백으로 흘렀다.'},
        {label:'조심스럽게 거절한다', hint:'안전, 신뢰 소폭',
         effects:{fig:{aff:2,trust:4}, honor:2, money:-1},
         outcome:'그는 아쉬워하면서도 고개를 끄덕였다. “언제든 바뀌면 말씀하시오.”'}
      ]},
    ending:{id:'yeonghwa', title:'이야기의 가문', text:'이 가문은 이름보다 이야기를 남겼다. 백 년의 사진과 편지가 스크린에 걸렸고, 사람들은 그 앞에서 울었다.'},
    perk:'명성, 이야기 사건, 자금 지원'},
  {
    id:'gyusu', name:'박규수', title:'개화의 스승', glyph:'學', field:'정치',
    eras:['joseon'], y:[1864,1875], cities:['hanseong'], amount:7,
    intro:'연행에서 서양의 책을 구해 온 늙은 관리. 제자들에게 개화를 말하지만 조정은 듣지 않는다.',
    like:'배움과 개화',
    lines:[
      '이 나라가 살려면 서양의 배와 총을 배워야 하오. 미워하는 것만으로는 살아남지 못하오.',
      '나는 늙었소. 남은 일은 젊은 사람들의 몫이오.',
      '책을 읽되 세상을 보시오. 책만 읽으면 어리석어집니다.'
    ],
    giftLine:'선물보다 서양 책을 더 반가워했다.',
    jointLine:'박규수와 함께 개화 청년들을 모아 책을 읽었다.',
    bond:[
      '박규수가 너를 제자로 기억한다.',
      '그의 집 사랑방에서 밤새 서양 책을 읽었다.',
      '그가 너에게 제자들을 맡겼다. 배움이 곧 무기라고 했다.',
      '그의 마지막 강의는 너를 보며 끝났다. 그 말은 가문의 가훈이 되었다.'
    ],
    support:{amount:7, text:'박규수가 책과 돈을 함께 보내왔다.'},
    opportunity:{kind:'job', name:'신식 관청 실무', text:'박규수의 소개로 신식 관청의 실무를 맡았다.'},
    event:{title:'연행의 책', glyph:'冊',
      text:'박규수가 청에서 가져온 책 한 권을 너에게 건넨다. “이 책을 베껴 퍼뜨리시오. 조정은 아직 모릅니다.”',
      choices:[
        {label:'베껴 퍼뜨린다', hint:'신뢰 +, 명성 +, 수배 +4',
         effects:{fig:{aff:8,trust:14}, fame:4, wanted:4, flags:{educated:1}, stat:{int:2}},
         outcome:'밤새 책을 베꼈다. 젊은 관리들이 몰래 돌려 읽었다.'},
        {label:'조정에 알린다', hint:'조정 관계 +, 신뢰 -',
         effects:{fig:{aff:-8,trust:-4}, rel:{court:5}, money:2},
         outcome:'조정은 책을 압수했다. 박규수는 아무 말도 하지 않았다.'}
      ]},
    ending:{id:'gyehwa', title:'개화의 스승 가문', text:'이 가문은 책을 베껴 세상을 바꾼 사람들의 편에 섰다. 그 필사본 한 권이 백 년의 씨앗이 되었다.'},
    perk:'신식 관청 자리, 지략, 개화 사건'
  },
  {
    id:'jihogo', name:'김정호', title:'지도의 제작자', glyph:'圖', field:'문화',
    eras:['joseon'], y:[1864,1866], cities:['hanseong'], amount:4,
    intro:'지도를 그리다 눈이 어두워진 사내. 전국을 걸으며 산과 강을 종이에 옮겼다.',
    like:'정확한 기록',
    lines:[
      '지도는 거짓말을 하면 안 됩니다. 길이 틀리면 사람이 죽습니다.',
      '한 장을 그리려면 산을 열 번 넘어야 합니다.',
      '당신의 집안이 어디 사는지 알려 주시오. 지도에 적어 두겠습니다.'
    ],
    giftLine:'받은 종이를 지도 초안으로 썼다.',
    jointLine:'김정호와 함께 마을의 길과 냇물을 재어 지도에 옮겼다.',
    bond:[
      '김정호가 너의 마을 이름을 지도에 적었다.',
      '그가 너에게 지도 한 장을 선물했다. 손으로 그린 것이다.',
      '그의 필사본 일부를 너에게 맡겼다. “태우지 마시오.”',
      '그의 지도가 세상에 알려졌다. 그 종이 위에 너의 마을도 있다.'
    ],
    support:{amount:4, text:'지도를 팔아 모은 돈에서 몫이 나왔다.'},
    opportunity:{kind:'fame', name:'기록자로서의 이름', text:'지도에 너의 이름이 기록되었다.'},
    event:{title:'지도의 마지막 장', glyph:'圖',
      text:'김정호가 지도 한 장을 너에게 맡긴다. “조정이 나를 찾고 있소. 이 지도만은 남겨 주시오.”',
      choices:[
        {label:'숨겨서 지킨다', hint:'신뢰 +, 수배 +6, 명예 +4',
         effects:{fig:{aff:10,trust:16}, wanted:6, honor:4, flags:{educated:1}},
         outcome:'지도를 마루 밑에 묻었다. 순사가 다녀갔지만 찾지 못했다.'},
        {label:'관에 바친다', hint:'자금 +, 신뢰 -',
         effects:{fig:{aff:-10,trust:-6}, money:3, rel:{court:3}},
         outcome:'지도는 관청 창고에 들어갔다. 그는 다시 오지 않았다.'}
      ]},
    ending:{id:'jido', title:'지도의 가문', text:'이 가문은 땅의 이름을 기록했다. 지도가 바뀌어도 그 종이 위의 이름은 사라지지 않았다.'},
    perk:'명성, 지도·기록 사건, 자금 지원'
  },
  {
    id:'anchangho', name:'안창호', title:'독립운동의 교육자', glyph:'德', field:'독립',
    eras:['colonial'], y:[1910,1938], cities:['hanseong','shanghai'], amount:10,
    intro:'말이 느리고 손이 크다. 인격을 말하고, 학교와 노동회를 세운다.',
    like:'교육과 인격',
    lines:[
      '독립은 총으로만 얻지 않습니다. 사람이 먼저 자라야 합니다.',
      '우리는 세상을 배워야 합니다. 배우지 않으면 이기지 못합니다.',
      '당신의 집안 아이들을 학교에 보내시오.'
    ],
    giftLine:'받은 돈을 학교 교재로 바꿨다.',
    jointLine:'안창호와 함께 야간학교를 열어 노동자들을 가르쳤다.',
    bond:[
      '안창호가 너의 이름을 학교 명단에 올렸다.',
      '그가 너에게 학생들을 맡겼다. 인격을 가르치라고 했다.',
      '흥사단의 모임에 너를 불렀다. 조용하고 무거운 자리였다.',
      '그가 떠나기 전 너에게 남긴 말은 “사람을 믿으시오”였다.'
    ],
    support:{amount:10, text:'흥사단의 자금에서 몫이 나왔다.'},
    opportunity:{kind:'people', name:'교육자의 신뢰', text:'학교와 노동자들이 너를 신뢰한다.'},
    event:{title:'흥사단의 밤', glyph:'德',
      text:'안창호가 너에게 말한다. “학교를 하나 더 세우려 하오. 돈과 사람이 필요하오. 함께하겠소?”',
      choices:[
        {label:'함께 세운다', hint:'자금 -, 신뢰 +, 명성 +',
         effects:{fig:{aff:10,trust:14}, money:-4, fame:4, honor:4, rel:{people:5}, flags:{independence:1}},
         outcome:'교실에 책상이 들어왔다. 아이들의 목소리가 골목을 채웠다.'},
        {label:'돈만 보낸다', hint:'안전, 신뢰 소폭',
         effects:{fig:{aff:3,trust:5}, money:-2, honor:2},
         outcome:'봉투를 건넸다. 그는 고개를 숙였다.'}
      ]},
    ending:{id:'gyoyuk', title:'교육의 가문', text:'이 가문은 사람을 가르치는 일을 가볍게 여기지 않았다. 그 교실에서 자란 아이들이 세상을 바꿨다.'},
    perk:'교육·민중 관계, 독립 자금, 학교 사건'
  },
  {
    id:'bangjunghwan', name:'방정환', title:'어린이의 친구', glyph:'童', field:'문화',
    eras:['colonial'], y:[1920,1931], cities:['hanseong'], amount:6,
    intro:'목소리가 밝고 말에 리듬이 있다. 어린이를 어린이라 부르자고 했다.',
    like:'아이들의 웃음',
    lines:[
      '어린이는 어린이입니다. 어른의 축소판이 아니지요.',
      '동화 한 편이 사람 하나를 살립니다.',
      '당신의 아이에게 책을 한 권 읽어 주시오.'
    ],
    giftLine:'받은 과자를 아이들에게 나눠 주었다.',
    jointLine:'방정환과 함께 잡지를 만들고 동화를 실었다.',
    bond:[
      '방정환이 너의 아이 이름을 기억한다.',
      '그가 너에게 동화 한 편을 들려주었다. 아이들이 웃었다.',
      '잡지의 다음 호에 너의 이야기가 실린다.',
      '어린이날 노래가 거리에 울렸다. 그 노래에 너의 집안 아이들도 섞여 있었다.'
    ],
    support:{amount:6, text:'잡지 원고료에서 몫이 나왔다.'},
    opportunity:{kind:'fame', name:'이야기꾼의 이름', text:'잡지에 너의 이름이 실렸다.'},
    event:{title:'어린이날', glyph:'童',
      text:'방정환이 너에게 말한다. “첫 어린이날 잔치를 열겠소. 아이들을 모아 주시겠소?”',
      choices:[
        {label:'아이들을 모은다', hint:'자금 -, 명예 +, 명성 +',
         effects:{fig:{aff:10,trust:12}, money:-1.5, honor:4, fame:4, childEdu:2},
         outcome:'마당에 아이들이 가득했다. 노래가 하늘로 올라갔다.'},
        {label:'돈만 대다', hint:'안전',
         effects:{fig:{aff:3,trust:5}, money:-1, honor:1},
         outcome:'잔치 비용을 보냈다. 아이들의 웃음소리가 들려오는 것 같았다.'}
      ]},
    ending:{id:'eorini', title:'아이들의 가문', text:'이 가문은 아이들의 웃음을 지켰다. 그 웃음이 자라서 가문의 이름을 이어 갔다.'},
    perk:'명성, 자녀 교육, 어린이 사건'
  },
];
const FIG_MAP = {};
FIGURES.forEach(f=>FIG_MAP[f.id]=f);

/* ---------------- 국가 정세 (HOI 패널) ---------------- */
const NATIONS = {
  joseon:{
    name:'조선', ruler:'흥선대원군 섭정', flag:'朝鮮',
    base:{stability:52, defense:36, industry:20},
    powers:{'청':34,'일본':10,'서양':6},
    factions:[['조정',58],['개화',12],['민중',30]],
    drift:{stability:-0.12, defense:0.05, industry:0.25, powers:{}},
    focuses:[
      {id:'jb_gyeongbok', name:'경복궁 중건', desc:'대원군의 공사에 사람과 물자를 대고 이름을 올린다.',
       effects:{nation:{stability:6,industry:4}, pc:{fame:4,money:3}, faction:{'조정':4}}, perk:'명성 +4, 자금 +3, 안정도 +6'},
      {id:'jb_cheokhwa', name:'척화비를 세운다', desc:'서양을 막는 강경책에 힘을 싣는다.',
       effects:{nation:{defense:10,stability:3}, powers:{'서양':-3}, pc:{honor:5}, flag:'conservative'}, perk:'명예 +5, 국방 +10'},
      {id:'jb_market', name:'장시를 키운다', desc:'상업을 일으켜 재원을 만든다.',
       effects:{nation:{industry:8,stability:-2}, pc:{trd:3,money:4}, faction:{'개화':3}}, perk:'상술 +3, 자금 +4, 산업 +8'},
      {id:'jb_donghak', name:'민중의 뜻을 읽는다', desc:'동학과 농민의 움직임을 살핀다.',
       effects:{nation:{stability:-3}, pc:{net:3,honor:3}, faction:{'민중':8}, rel:{people:4}}, perk:'인맥 +3, 명예 +3, 민중 +8'}
    ]
  },
  gae:{
    name:'조선 · 개항', ruler:'고종 친정', flag:'開',
    base:{stability:44, defense:30, industry:26},
    powers:{'청':30,'일본':26,'러시아':8,'서양':10},
    factions:[['조정',45],['개화',25],['민중',30]],
    drift:{stability:-0.35, defense:0.1, industry:0.5, powers:{'일본':0.45,'청':-0.2}},
    focuses:[
      {id:'gh_tongsin', name:'통상 진흥', desc:'개항장의 상회와 무역을 키운다.',
       effects:{nation:{industry:9,stability:-2}, powers:{'일본':2}, pc:{trd:3,money:5}, flag:'business'}, perk:'상술 +3, 자금 +5, 산업 +9'},
      {id:'gh_school', name:'신식 학교 설립', desc:'영어와 산술을 가르치는 학교를 세운다.',
       effects:{nation:{industry:5,stability:2}, pc:{int:3,fame:3}, flag:'educated'}, perk:'지략 +3, 명성 +3'},
      {id:'gh_wijeong', name:'위정척사', desc:'서양과 일본을 배척하는 상소에 힘을 싣는다.',
       effects:{nation:{stability:4,defense:4}, powers:{'일본':-2,'서양':-2}, pc:{honor:5}, faction:{'민중':4}}, perk:'명예 +5, 안정 +4'},
      {id:'gh_army', name:'신식 군대 육성', desc:'별기군과 훈련을 지원한다.',
       effects:{nation:{defense:10,stability:-2}, pc:{mar:3,fame:2}}, perk:'무예 +3, 국방 +10'}
    ]
  },
  empire:{
    name:'대한제국', ruler:'고종 황제', flag:'帝',
    base:{stability:38, defense:32, industry:32},
    powers:{'일본':34,'러시아':18,'청':14,'서양':12},
    factions:[['황실',42],['개화',24],['의병',18],['민중',16]],
    drift:{stability:-0.5, defense:-0.1, industry:0.4, powers:{'일본':0.7,'러시아':-0.2}},
    focuses:[
      {id:'em_rail', name:'철도 부설', desc:'경부선과 경의선에 땅과 자본을 댄다.',
       effects:{nation:{industry:10,stability:1}, pc:{trd:3,money:4}, asset:{type:'land',name:'철도 연변의 땅',value:10,rent:.2}}, perk:'산업 +10, 자산 획득'},
      {id:'em_gwangmu', name:'광무개혁', desc:'황제의 개혁을 실무로 돕는다.',
       effects:{nation:{stability:6,industry:4}, pc:{int:2,fame:4}, rel:{court:5}}, perk:'명성 +4, 조정 관계 +5'},
      {id:'em_uibyeong', name:'의병을 돕는다', desc:'산중의 의병에 총과 곡식을 보낸다.',
       effects:{nation:{stability:-4,defense:6}, pc:{honor:7,wanted:6}, flag:'independence'}, perk:'명예 +7, 국방 +6, 수배 +6'},
      {id:'em_empire', name:'황실 사업', desc:'궁내부의 광산과 사업에 발을 들인다.',
       effects:{nation:{industry:6}, pc:{money:8,fame:2}}, perk:'자금 +8, 산업 +6'}
    ]
  },
  colonial:{
    name:'조선 · 총독부', ruler:'조선총독', flag:'弔',
    base:{stability:28, defense:18, industry:38},
    powers:{'일본':62,'서양':16,'청':6},
    factions:[['총독부',58],['민족',24],['노동',18]],
    drift:{stability:0.2, defense:0.1, industry:0.55, powers:{'일본':-0.3}},
    focuses:[
      {id:'cl_edu', name:'민족 교육', desc:'조선어와 역사를 가르치는 학교를 세운다.',
       effects:{nation:{stability:2,industry:3}, pc:{int:3,fame:4,honor:2}, flag:'educated'}, perk:'지략 +3, 명성 +4'},
      {id:'cl_indep', name:'독립 자금', desc:'임시정부와 독립군에 돈과 사람을 보낸다.',
       effects:{nation:{stability:-3}, pc:{honor:7,wanted:8}, flag:'independence', rel:{people:4}}, perk:'명예 +7, 수배 +8'},
      {id:'cl_industry', name:'산업 육성', desc:'공장을 세워 조선인 노동자를 고용한다.',
       effects:{nation:{industry:9}, pc:{trd:3,money:4}, asset:{type:'factory',name:'조선인 공장',value:12,rent:.4}}, perk:'산업 +9, 공장 자산'},
      {id:'cl_collab', name:'총독부에 협력', desc:'총독부의 행정에 이름을 올린다.',
       effects:{nation:{stability:4}, pc:{money:6,honor:-8}, flag:'proJapan'}, perk:'자금 +6, 명예 -8'}
    ]
  },
  liberation:{
    name:'대한민국 · 건국', ruler:'미군정 · 초대 정부', flag:'解',
    base:{stability:24, defense:34, industry:24},
    powers:{'미국':46,'소련':34,'중국':12},
    factions:[['우익',38],['좌익',30],['민중',32]],
    drift:{stability:0.35, defense:0.2, industry:0.7, powers:{'미국':0.3,'소련':-0.3}},
    focuses:[
      {id:'lb_build', name:'건국 준비', desc:'치안과 배급, 새 나라의 서류를 만든다.',
       effects:{nation:{stability:8}, pc:{fame:5,honor:2}, rel:{court:4}}, perk:'안정 +8, 명성 +5'},
      {id:'lb_relief', name:'피난민 구호', desc:'굶주린 사람들에게 곡식을 나눈다.',
       effects:{nation:{stability:4}, pc:{honor:6}, rel:{people:6}, money:-3}, perk:'명예 +6, 민중 +6'},
      {id:'lb_army', name:'군사 강화', desc:'국군의 창설과 훈련을 돕는다.',
       effects:{nation:{defense:12,stability:2}, pc:{mar:3,fame:3}}, perk:'국방 +12, 무예 +3'},
      {id:'lb_land', name:'농지 개혁', desc:'땅을 나누는 일에 참여한다.',
       effects:{nation:{stability:5,industry:2}, pc:{honor:4,money:2}, rel:{people:5}}, perk:'명예 +4, 민중 +5'}
    ]
  },
  industrial:{
    name:'대한민국 · 산업화', ruler:'군사정부 · 개발연대', flag:'産',
    base:{stability:40, defense:48, industry:52},
    powers:{'미국':40,'일본':18,'소련':10},
    factions:[['정부',46],['재벌',22],['노동',20],['민중',12]],
    drift:{stability:-0.15, defense:0.2, industry:1.1, powers:{'미국':-0.2,'일본':0.3}},
    focuses:[
      {id:'in_export', name:'수출 주도', desc:'수출 공장과 바이어를 연결한다.',
       effects:{nation:{industry:12}, pc:{trd:3,money:6}, flag:'business'}, perk:'산업 +12, 자금 +6'},
      {id:'in_heavy', name:'중화학 공업', desc:'포항과 거제의 공장에 투자한다.',
       effects:{nation:{industry:10,defense:4}, pc:{int:2,money:4}, asset:{type:'factory',name:'중화학 공장 지분',value:16,rent:.45}}, perk:'산업 +10, 공장 자산'},
      {id:'in_labor', name:'노동권 보장', desc:'노동조합과 근로기준법을 지지한다.',
       effects:{nation:{stability:-3,industry:2}, pc:{honor:6,wanted:6}, rel:{people:5}, flag:'labor'}, perk:'명예 +6, 민중 +5'},
      {id:'in_saeul', name:'새마을 운동', desc:'마을의 길과 집을 고친다.',
       effects:{nation:{stability:6,industry:4}, pc:{fame:4,honor:2}, rel:{court:4}}, perk:'안정 +6, 명성 +4'}
    ]
  },
  modern:{
    name:'대한민국 · 민주화', ruler:'민간 정부', flag:'現',
    base:{stability:56, defense:52, industry:74},
    powers:{'미국':35,'중국':20,'일본':18},
    factions:[['보수',34],['진보',32],['재벌',20],['시민',14]],
    drift:{stability:0.3, defense:0.1, industry:0.6, powers:{'중국':0.4,'미국':-0.1}},
    focuses:[
      {id:'md_democracy', name:'민주화', desc:'선거와 시민운동을 돕는다.',
       effects:{nation:{stability:5}, pc:{fame:5,honor:4}, rel:{people:5}, flag:'politics'}, perk:'명성 +5, 명예 +4'},
      {id:'md_finance', name:'금융 개방', desc:'외환과 증권 시장에 발을 들인다.',
       effects:{nation:{industry:8,stability:-2}, pc:{trd:3,money:6}, stocks:8}, perk:'산업 +8, 주식 +8'},
      {id:'md_property', name:'부동산 개발', desc:'신도시와 아파트에 투자한다.',
       effects:{nation:{industry:6}, pc:{money:3}, asset:{type:'land',name:'신도시의 아파트',value:18,rent:.3}}, perk:'자산 획득, 산업 +6'},
      {id:'md_it', name:'IT 육성', desc:'벤처와 정보통신에 투자한다.',
       effects:{nation:{industry:10}, pc:{int:3,fame:3}, flag:'innovation'}, perk:'산업 +10, 지략 +3'}
    ]
  },
  ai:{
    name:'대한민국 · AI 시대', ruler:'민간 정부', flag:'AI',
    base:{stability:60, defense:58, industry:90},
    powers:{'미국':34,'중국':32,'일본':12},
    factions:[['보수',28],['진보',28],['기업',30],['청년',14]],
    drift:{stability:0.1, defense:0.15, industry:0.8, powers:{'중국':0.3,'미국':0}},
    focuses:[
      {id:'ai_chip', name:'반도체 투자', desc:'AI 반도체 라인에 자본을 넣는다.',
       effects:{nation:{industry:10}, pc:{trd:3,money:6}, stocks:10}, perk:'산업 +10, 주식 +10'},
      {id:'ai_convert', name:'AI 전환', desc:'가업과 일자리를 AI로 바꾼다.',
       effects:{nation:{industry:8,stability:-2}, pc:{int:3,fame:3}, flag:'innovation'}, perk:'산업 +8, 지략 +3'},
      {id:'ai_welfare', name:'복지 확대', desc:'돌봄과 기본소득 실험을 지지한다.',
       effects:{nation:{stability:8}, pc:{honor:6}, rel:{people:5}}, perk:'안정 +8, 명예 +6'},
      {id:'ai_startup', name:'스타트업 생태계', desc:'청년 창업에 투자하고 멘토가 된다.',
       effects:{nation:{industry:6,stability:2}, pc:{net:3,fame:4}, money:-3}, perk:'인맥 +3, 명성 +4'}
    ]
  }
};

/* ---------------- 돌발 이벤트 (선택형) ---------------- */
const FLASH_EVENTS = [
  {id:'f_rice_price', eras:['joseon','gae','empire'], glyph:'價',
   text:'장시의 쌀값이 하루아침에 올랐다. 상인들이 창고 문을 닫고 값을 부르고 있다.',
   choices:[
     {label:'지금 사 둔다', hint:'자금 -, 식량 +', effects:{money:-1.2, food:3}, outcome:'쌀가마를 지고 돌아왔다. 값은 더 올랐다.'},
     {label:'기다려 본다', hint:'그냥 넘어간다', effects:{}, outcome:'며칠 뒤 값이 조금 내렸다. 셈은 본전이었다.'}
   ]},
  {id:'f_letter', eras:['joseon','gae','empire','colonial','liberation'], glyph:'書',
   text:'먼 곳에서 편지가 왔다. 봉투에는 처음 보는 이름이 적혀 있다.',
   choices:[
     {label:'뜯어 본다', hint:'지략 또는 인맥', effects:{check:{stat:'int',diff:26}, success:{fame:1,stat:{int:1},rel:{court:2}}, fail:{fame:-1}}, outcome:'낯선 이름의 부탁이 적혀 있었다.'},
     {label:'태운다', hint:'안전', effects:{honor:1, health:1}, outcome:'봉투를 아궁이에 넣었다. 연기가 잠깐 올라갔다.'}
   ]},
  {id:'f_robber', eras:['joseon','gae','empire','colonial','liberation','industrial'], glyph:'賊',
   text:'골목에서 건달들이 길을 막았다. 주머니를 내놓으라고 한다.',
   choices:[
     {label:'맞서 싸운다', hint:'무예 판정 · 위험', effects:{check:{stat:'mar',diff:26}, success:{fame:2,money:0.5}, fail:{health:-10,money:-1.2}, successText:'한 방에 몰아내고 동네 사람들의 박수를 받았다.', failText:'얻어맞고 지갑을 잃었다.'}},
     {label:'돈을 준다', hint:'자금 -', effects:{money:-1, honor:-1, health:1}, outcome:'돈을 주고 빠져나왔다. 자존심이 조금 상했다.'}
   ]},
  {id:'f_fire', eras:['joseon','gae','empire','colonial','liberation','industrial'], glyph:'火',
   text:'이웃집에서 불이 났다. 바람이 이쪽으로 분다.',
   choices:[
     {label:'물을 길어 끈다', hint:'건강 -, 명예 +', effects:{health:-6, honor:4, rel:{people:3}, fame:1}, outcome:'양동이를 나르다 옷이 탔다. 그래도 집을 살렸다.'},
     {label:'짐부터 챙긴다', hint:'안전, 자금 -', effects:{money:-1, health:1, honor:-1}, outcome:'값나가는 것만 챙겨 나왔다. 불은 이웃집에서 멈췄다.'}
   ]},
  {id:'f_sick_child', eras:['joseon','gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'病',
   text:'아이가 밤새 열이 났다. 약값이 만만치 않다.',
   choices:[
     {label:'약을 지어 먹인다', hint:'자금 -, 건강 +', effects:{money:-1.2, childHealth:12, honor:1}, outcome:'새벽에 약을 먹이고 아이를 안고 잤다.'},
     {label:'이틀만 더 지켜본다', hint:'위험', effects:{risk:{p:.4, childHealth:-20, text:'아이의 열이 더 올랐다. 뒤늦게 약을 구했다.'}, money:0.5}, outcome:'다행히 열이 내렸다. 가슴을 쓸어내렸다.'}
   ]},
  {id:'f_news', eras:['gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'報',
   text:'신문사에서 사람을 찾는다. 세상 돌아가는 이야기를 아는 사람이 필요하다고 한다.',
   choices:[
     {label:'찾아간다', hint:'지략 판정, 명성', effects:{check:{stat:'int',diff:28}, success:{fame:3,money:1}, fail:{fame:-1}}, outcome:'편집국의 책상에 앉아 기사를 썼다.'},
     {label:'소문만 전한다', hint:'자금 +, 안전', effects:{money:0.8, rel:{media:3}}, outcome:'술자리에서 들은 이야기를 전하고 돈을 받았다.'}
   ]},
  {id:'f_soldier', eras:['empire','colonial','liberation','industrial'], glyph:'軍',
   text:'거리에서 징용·징병 공고를 붙이고 있다. 사람들이 명단 앞에 몰렸다.',
   choices:[
     {label:'명단에 오른 사람을 돕는다', hint:'명예 +, 수배 +', effects:{honor:4, wanted:6, rel:{people:4}}, outcome:'도망칠 길과 돈을 알려 주었다. 순사가 너를 보았다.'},
     {label:'모른 척 지나간다', hint:'안전', effects:{health:1, honor:-1}, outcome:'고개를 숙이고 지나갔다. 등 뒤에서 이름이 불렸다.'}
   ]},
  {id:'f_business', eras:['gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'商',
   text:'지인이 급하다며 돈을 빌려 달라고 한다. 이자를 주겠다고 한다.',
   choices:[
     {label:'빌려준다', hint:'자금 -, 회수 위험', effects:{risk:{p:.45, money:-1.5, fame:-1, text:'그는 잠적했다. 돈은 돌아오지 않았다.'}, money:2.5, honor:1}, outcome:'약속 어음을 받고 돈을 건넸다.'},
     {label:'거절한다', hint:'안전', effects:{fame:-1, honor:1}, outcome:'미안하다고 말했다. 그는 고개를 숙이고 갔다.'}
   ]},
  {id:'f_protest', eras:['colonial','liberation','industrial','modern','ai'], glyph:'民',
   text:'거리에서 시위가 열린다. 사람들이 너를 부른다.',
   choices:[
     {label:'나간다', hint:'명성 +, 수배 +', effects:{fame:3, wanted:5, rel:{people:4}, honor:2, risk:{p:.2, health:-10, text:'진압에 휘말려 며칠 앓았다.'}}, outcome:'사람들 사이에 섰다. 목소리가 커졌다.'},
     {label:'집에 남는다', hint:'안전', effects:{health:2, honor:-1}, outcome:'창문 너머로 함성을 들었다.'}
   ]},
  {id:'f_deal', eras:['industrial','modern','ai'], glyph:'契',
   text:'거래처가 급히 물량을 넘기겠다고 한다. 값은 싸지만 대금을 먼저 달라고 한다.',
   choices:[
     {label:'먼저 준다', hint:'상술 판정, 위험', effects:{check:{stat:'trd',diff:30}, success:{money:4}, fail:{money:-3}, successText:'물량이 제때 들어와 값을 남겼다.', failText:'연락이 끊겼다. 돈만 잃었다.'}},
     {label:'절반만 준다', hint:'안전', effects:{money:1, stat:{trd:1}}, outcome:'절반만 주고 나머지는 물건을 보고 주기로 했다.'}
   ]},
  {id:'f_landlord', eras:['industrial','modern','ai'], glyph:'宅',
   text:'집주인이 갑자기 보증금을 올리겠다고 한다. 계약서를 들고 왔다.',
   choices:[
     {label:'협상한다', hint:'인맥 판정', effects:{check:{stat:'net',diff:30}, success:{money:1, honor:1}, fail:{money:-1.5}, successText:'집주인을 설득해 1년 유예를 받았다.', failText:'결국 올려 주었다.'}},
     {label:'그냥 받아들인다', hint:'자금 -', effects:{money:-1.2, health:1}, outcome:'도장을 찍었다. 마음은 무거웠다.'}
   ]},
  {id:'f_virus', eras:['modern','ai'], glyph:'疫',
   text:'거리에 마스크를 쓴 사람이 늘었다. 가게 손님이 뚝 끊겼다.',
   choices:[
     {label:'온라인으로 돌린다', hint:'상술 판정', effects:{check:{stat:'trd',diff:32}, success:{money:2,fame:1}, fail:{money:-1.5}, successText:'배달 주문이 들어왔다. 밤새 포장했다.', failText:'주문이 없어 재료만 남았다.'}},
     {label:'문을 닫고 쉰다', hint:'건강 +', effects:{health:4, money:-1}, outcome:'셔터를 내리고 가족과 시간을 보냈다.'}
   ]},
  {id:'f_offer_job', eras:['modern','ai'], glyph:'職',
   text:'큰 회사에서 사람을 찾는다는 연락이 왔다. 급여는 좋지만 자리가 불안하다.',
   choices:[
     {label:'지원한다', hint:'지략 판정', effects:{check:{stat:'int',diff:34}, success:{money:3,fame:2}, fail:{fame:-1}, successText:'면접에 붙어 자리를 얻었다.', failText:'면접에서 떨어졌다. 경쟁자가 많았다.'}},
     {label:'지금 하는 일을 지킨다', hint:'안전', effects:{money:1, stat:{trd:1}}, outcome:'지금 자리에서 더 잘해 보기로 했다.'}
   ]},
  {id:'f_rumor', eras:['joseon','gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'言',
   text:'너에 대한 소문이 돌고 있다. 누군가 일부러 퍼뜨린 것 같다.',
   choices:[
     {label:'사람들을 만나 밝힌다', hint:'인맥 판정', effects:{check:{stat:'net',diff:28}, success:{fame:2,honor:1}, fail:{fame:-2}}, outcome:'술자리를 돌며 사정을 이야기했다.'},
     {label:'무시한다', hint:'조용히 넘어간다', effects:{health:1, fame:-1}, outcome:'시간이 지나자 소문은 잦아들었다.'}
   ]},
  {id:'f_orphan', eras:['liberation','industrial'], glyph:'孤',
   text:'전쟁고아가 가게 앞에 서 있다. 손에 빵 한 조각이 있다.',
   choices:[
     {label:'밥을 먹인다', hint:'자금 -, 명예 +', effects:{money:-0.8, honor:4, rel:{people:3}, childEdu:0}, outcome:'국 한 그릇을 말아 주었다. 아이는 고개를 숙였다.'},
     {label:'돈만 준다', hint:'자금 -', effects:{money:-0.5, honor:1}, outcome:'동전을 쥐여 주었다. 아이는 달려갔다.'}
   ]}
];

/* ---------------- 사회 변화 (자동 소식) ---------------- */
const SOCIAL_EVENTS = {
  joseon:[
    {text:'동학의 사람들이 마을마다 모임을 열고 있다.', effects:{rel:{people:1}}},
    {text:'경복궁 공사장에서 인부들이 쉬지 않고 일한다. 마을의 젊은이가 줄었다.', effects:{}},
    {text:'서양 배가 남쪽 바다에 나타났다는 소문이 돈다.', effects:{wanted:0}},
    {text:'장시에 일본 상인의 물건이 처음 들어왔다. 값이 싸 사람들이 몰린다.', effects:{trd:1}}
  ],
  gae:[
    {text:'부산에 신식 학교가 문을 열었다. 아이들의 책값이 올랐다.', effects:{int:1}},
    {text:'증기선이 부산과 인천을 오간다. 짐값이 싸졌다.', effects:{trd:1}},
    {text:'신문이 처음으로 활자를 찍어 냈다. 사람들이 지면을 돌려 본다.', effects:{fame:1}},
    {text:'왜인 거류지에 상회가 늘었다. 조선 상인의 셈이 바빠졌다.', effects:{}}
  ],
  empire:[
    {text:'전차가 종로에 들어왔다. 사람들이 구경하러 나왔다.', effects:{}},
    {text:'경인선 기차가 사람과 짐을 실어 나른다. 역 앞에 장이 섰다.', effects:{money:0.5}},
    {text:'의병이 산중에서 움직인다는 소식이 들린다. 순사가 늘었다.', effects:{wanted:1}},
    {text:'황실이 광산 사업을 벌인다며 사람을 모은다.', effects:{}}
  ],
  colonial:[
    {text:'총독부가 창씨개명을 권고하는 벽보를 붙였다.', effects:{}},
    {text:'경성에 백화점이 문을 열었다. 유리 진열장에 사람이 몰린다.', effects:{trd:1}},
    {text:'라디오 방송이 시작되었다. 이웃집에 사람이 모인다.', effects:{fame:1}},
    {text:'공장에 징용 공고가 붙었다. 젊은이들이 숨는다.', effects:{wanted:0}}
  ],
  liberation:[
    {text:'미군정이 배급표를 나눠 준다. 줄이 길다.', effects:{food:1}},
    {text:'38선에서 총소리가 들린다는 소문이 돈다.', effects:{}},
    {text:'피난민이 남쪽으로 내려온다. 시장 값이 올랐다.', effects:{}},
    {text:'학교가 다시 문을 열었다. 아이들의 웃음소리가 들린다.', effects:{honor:1}}
  ],
  industrial:[
    {text:'공장 굴뚝이 늘었다. 밤에도 불이 꺼지지 않는다.', effects:{}},
    {text:'경부고속도로 공사가 마을 근처를 지난다. 인부들이 몰려왔다.', effects:{money:0.8}},
    {text:'다방에 텔레비전이 들어왔다. 사람들이 모여 본다.', effects:{fame:1}},
    {text:'노동조합을 만들었다는 소식에 경찰이 움직인다.', effects:{wanted:1}}
  ],
  modern:[
    {text:'아파트 분양 광고가 신문을 채웠다. 사람들이 줄을 선다.', effects:{}},
    {text:'증시가 사상 최고치를 찍었다는 뉴스가 나온다.', effects:{stocks:1}},
    {text:'IMF 이후 처음으로 거리에서 일자리 광고가 늘었다.', effects:{money:0.5}},
    {text:'인터넷 카페가 생겼다. 젊은이들이 밤새 모니터를 본다.', effects:{int:1}}
  ],
  ai:[
    {text:'AI가 사람의 일을 대신한다는 뉴스가 매일 나온다.', effects:{}},
    {text:'반도체 수출이 사상 최대라고 한다. 동네에도 온기가 돈다.', effects:{money:0.8}},
    {text:'부동산 값이 다시 오른다. 집주인들의 표정이 밝다.', effects:{}},
    {text:'플랫폼 기업이 새 서비스를 내놓았다. 사람들이 휴대폰을 본다.', effects:{fame:1}}
  ]
};

/* ---------------- 인연 등급 ---------------- */
const BOND_TIERS = [
  {min:0, name:'모르는 사이'},
  {min:1, name:'면식'},
  {min:25, name:'지인'},
  {min:45, name:'친한 사이'},
  {min:65, name:'동지'},
  {min:85, name:'각별한 인연'}
];

/* ---------------- 돌발 이벤트 추가분 ---------------- */
FLASH_EVENTS.push(
  {id:'f_exam', eras:['joseon','gae','empire'], glyph:'科',
   text:'관청에서 사람을 뽑는다는 방이 붙었다. 응시하려면 준비가 필요하다.',
   choices:[
     {label:'응시한다', hint:'지략 판정', effects:{check:{stat:'int',diff:30}, success:{fame:4,money:1,flags:{educated:1}}, fail:{fame:-1,health:-2}, successText:'이름이 합격자 명단에 올랐다.', failText:'낙방했다. 다음 기회를 기약했다.'}},
     {label:'지나간다', hint:'안전', effects:{health:1}, outcome:'방을 한 번 더 읽고 지나갔다.'}
   ]},
  {id:'f_land_sale', eras:['joseon','gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'田',
   text:'이웃이 급하다며 땅을 싸게 넘기겠다고 한다. 값은 시세의 절반이다.',
   choices:[
     {label:'산다', hint:'자금 -, 자산', effects:{money:-3, asset:{type:'land',name:'이웃의 땅',value:8,rent:.16}, honor:-1}, outcome:'문서에 도장을 찍었다. 이웃은 고개를 숙였다.'},
     {label:'권하지 않는다', hint:'안전', effects:{honor:2, rel:{people:2}}, outcome:'값을 잘 받아 팔라고 일러 주었다.'}
   ]},
  {id:'f_flood', eras:['joseon','gae','empire','liberation','industrial'], glyph:'水',
   text:'큰비로 냇물이 넘쳤다. 마을 아래쪽 집들이 물에 잠겼다.',
   choices:[
     {label:'사람들을 돕는다', hint:'건강 -, 명예 +', effects:{health:-6, honor:4, rel:{people:4}, money:-1}, outcome:'밤새 짐을 옮겼다. 마을 사람들이 이름을 외웠다.'},
     {label:'집을 지킨다', hint:'안전', effects:{money:-0.5, honor:-1}, outcome:'마당에 물이 들어왔다. 겨우 막았다.'}
   ]},
  {id:'f_tax', eras:['joseon','gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'稅',
   text:'세금 고지서가 왔다. 예년보다 액수가 늘었다.',
   choices:[
     {label:'정직하게 낸다', hint:'자금 -, 명예 +', effects:{money:-1.2, honor:2}, outcome:'창구에서 영수증을 받았다.'},
     {label:'이의를 제기한다', hint:'인맥 판정', effects:{check:{stat:'net',diff:28}, success:{money:-0.4,honor:1}, fail:{money:-1.6,wanted:4}, successText:'담당자를 만나 액수를 줄였다.', failText:'이의가 받아들여지지 않고 벌금이 붙었다.'}}
   ]},
  {id:'f_wedding', eras:['joseon','gae','empire','colonial','liberation','industrial'], glyph:'禮',
   text:'먼 친척의 혼례 초대가 왔다. 축의금과 예복이 필요하다.',
   choices:[
     {label:'정성껏 간다', hint:'자금 -, 명예 +', effects:{money:-1, honor:3, rel:{people:2}, fame:1}, outcome:'혼례에서 이름이 소개되었다. 인연이 늘었다.'},
     {label:'돈만 보낸다', hint:'자금 -', effects:{money:-0.5, honor:1}, outcome:'봉투만 보냈다. 다음에 얼굴을 보면 어색할 것이다.'}
   ]},
  {id:'f_draft_notice', eras:['empire','colonial','liberation','industrial'], glyph:'徵',
   text:'징용·징병 통지서가 왔다. 이름과 날짜가 또렷하다.',
   choices:[
     {label:'피신한다', hint:'수배 +, 건강 -', effects:{wanted:10, health:-6, honor:3}, outcome:'산속에 몸을 숨겼다. 가족이 대신 곤란을 겪었다.'},
     {label:'응한다', hint:'건강 -, 자금 +', effects:{health:-8, money:2, honor:-1}, outcome:'기차에 실려 낯선 공장으로 갔다.'}
   ]},
  {id:'f_strike', eras:['colonial','industrial','modern'], glyph:'罷',
   text:'공장 앞에서 노동자들이 멈춰 섰다. 사장이 사람을 찾는다.',
   choices:[
     {label:'노동자 편에 선다', hint:'명예 +, 수배 +', effects:{honor:5, wanted:6, rel:{people:5}, money:-0.5}, outcome:'팻말을 함께 들었다. 신문에 작은 기사가 났다.'},
     {label:'중재에 나선다', hint:'인맥 판정', effects:{check:{stat:'net',diff:30}, success:{fame:3,money:1,rel:{people:3}}, fail:{fame:-1,wanted:4}, successText:'양쪽을 앉혀 임금을 올렸다.', failText:'양쪽 모두에게 미움을 샀다.'}}
   ]},
  {id:'f_ipo', eras:['ai'], glyph:'株',
   text:'아는 창업가가 상장을 앞두고 지분을 넘긴다고 한다. 대신 돈이 급하다.',
   choices:[
     {label:'투자한다', hint:'자금 -, 지략 판정', effects:{money:-4, check:{stat:'int',diff:36}, success:{stocks:9,fame:2}, fail:{money:-2}}, outcome:'계약서에 서명했다. 상장일을 기다린다.'},
     {label:'거절한다', hint:'안전', effects:{money:1, stat:{trd:1}}, outcome:'고맙다고 말했다. 그 돈은 다른 곳에 쓰기로 했다.'}
   ]},
  {id:'f_rent', eras:['modern','ai'], glyph:'家',
   text:'건물주가 임대료를 올리겠다고 통보했다. 계약이 얼마 남지 않았다.',
   choices:[
     {label:'협상한다', hint:'인맥 판정', effects:{check:{stat:'net',diff:32}, success:{money:1,honor:1}, fail:{money:-1.5}, successText:'재계약을 유리하게 맺었다.', failText:'결국 올려 주었다.'}},
     {label:'옮긴다', hint:'자금 -, 새 자리', effects:{money:-1.8, fame:-1, health:1}, outcome:'짐을 싸서 골목 끝으로 옮겼다. 손님이 줄었다.'}
   ]},
  {id:'f_rumor_fig', eras:['joseon','gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'言',
   text:'어느 인물에 대한 소문이 돌고 있다. 사실인지 알 수 없다.',
   choices:[
     {label:'확인하러 간다', hint:'인맥 판정', effects:{check:{stat:'net',diff:26}, success:{fame:2,rel:{people:2},stat:{net:1}}, fail:{fame:-1}}, outcome:'소문의 출처를 찾아갔다.'},
     {label:'퍼뜨린다', hint:'명성 +, 명예 -', effects:{fame:3, honor:-2, wanted:2}, outcome:'술자리에서 이야기를 꺼냈다. 사람들이 몰려들었다.'}
   ]},
  {id:'f_funeral', eras:['joseon','gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'喪',
   text:'오랜 지인의 부고가 왔다. 장지가 멀다.',
   choices:[
     {label:'찾아가 조문한다', hint:'자금 -, 명예 +', effects:{money:-0.8, honor:3, rel:{people:3}, health:-2}, outcome:'먼 길을 다녀왔다. 유족이 손을 잡았다.'},
     {label:'조의금만 보낸다', hint:'자금 -', effects:{money:-0.4, honor:1}, outcome:'봉투에 이름을 적어 보냈다.'}
   ]},
  {id:'f_fire_shop', eras:['joseon','gae','empire','colonial','liberation','industrial','modern','ai'], glyph:'火',
   text:'시장 골목의 가게에 불이 났다. 바람이 세다.',
   choices:[
     {label:'불을 끄러 간다', hint:'건강 -, 명예 +', effects:{health:-8, honor:4, rel:{people:3}, money:-1}, outcome:'양동이를 나르다 옷이 탔다. 가게 하나를 살렸다.'},
     {label:'사람만 대피시킨다', hint:'안전', effects:{honor:2, health:1}, outcome:'사람들을 골목 밖으로 이끌었다. 불은 번지지 않았다.'}
   ]}
);
