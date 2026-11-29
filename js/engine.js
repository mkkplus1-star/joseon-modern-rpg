/* ==========================================================================
   engine.js — 게임 상태 · 경제 · 행동 · 사건 · 전투 · 가족 · 계승
   ========================================================================== */

const STAT_LABELS = {int:'지략', mar:'무예', trd:'상술', net:'인맥', vit:'체력'};
const TRAIT_MODS = {
  '온순':{net:1}, '강직':{honor:2}, '야심':{trd:1}, '교활':{int:1,honor:-1},
  '다정':{net:2}, '냉정':{trd:1,net:-1}, '쾌활':{net:1,health:2}, '과묵':{int:1},
  '호탕':{mar:2}, '탐욕':{trd:2,honor:-2}, '지혜':{int:2}, '경솔':{mar:1,int:-1}
};
const REL_LABELS = {court:'조정·관료', merchant:'상단·자본', people:'민중', colonial:'식민권력', military:'군부', media:'언론'};
const STAT_ORDER = ['int','mar','trd','net','vit'];

const G = {
  state:null,
  battle:null,
  pendingEvent:null,
  pendingDeath:null,
  pendingBattle:null,
  eraNotice:null,
  lastTick:null,
  debug:false
};

/* ---------------- 유틸 ---------------- */
function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }
function ri(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }
function rf(min,max){ return Math.random()*(max-min)+min; }
function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function chance(p){ return Math.random() < p; }
function era(){ return ERA_MAP[G.state.era]; }
function L(){ return era().living; }
function px(units){ return units * L(); }

function fmtNum(n){
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function fmtWon(v){
  const neg = v < 0 ? '-' : '';
  const a = Math.abs(v);
  if(a >= 100000000){
    const eok = Math.floor(a/100000000);
    const man = Math.round((a%100000000)/10000);
    return neg + eok + '억' + (man? ' ' + fmtNum(man) + '만' : '') + '원';
  }
  if(a >= 10000) return neg + fmtNum(Math.round(a/10000)) + '만원';
  return neg + fmtNum(Math.round(a)) + '원';
}
function moneyText(units){
  const v = px(units);
  const u = era().moneyLabel;
  if(u === '냥'){
    const s = Math.round(v*10)/10;
    return (s<0?'-':'') + fmtNum(Math.abs(s)) + '냥';
  }
  return fmtWon(v);
}
function moneyCompact(units){
  const v = px(units);
  const a = Math.abs(v), sign = v<0?'-':'';
  if(a >= 100000000){
    const eok = a/100000000;
    return sign + (eok >= 100 ? Math.round(eok) : Math.round(eok*10)/10) + '억';
  }
  if(a >= 10000) return sign + Math.round(a/10000) + '만';
  return sign + fmtNum(Math.round(a)) + (era().moneyLabel==='냥'?'냥':'원');
}
function moneyShort(units){
  const v = px(units);
  if(Math.abs(v) >= 10000) return moneyText(units);
  return moneyText(units);
}
function dateText(){ return `${G.state.year}년 ${G.state.month}월`; }
function eraDesc(){
  const e = era();
  return e.desc;
}
function childAge(c){ return G.state.year - c.birthYear; }
function household(){
  const s = G.state;
  let n = 1;
  if(s.family.spouse) n++;
  s.family.children.forEach(c=>{ if(c.alive && childAge(c) >= 0) n++; });
  return n;
}

/* ---------------- 게임 생성 ---------------- */
function newGame(cfg){
  const origin = ORIGINS[cfg.origin] || ORIGINS.sangmin;
  const stats = {};
  STAT_ORDER.forEach(k=>{
    stats[k] = clamp((cfg.stats && cfg.stats[k] !== undefined ? cfg.stats[k] : 16) + (origin.mods[k]||0), 1, 100);
  });
  const birthYear = 1864 - (cfg.age || 22);
  const traitList = cfg.traits || [];
  traitList.forEach(t=>{
    const m = TRAIT_MODS[t]; if(m) Object.keys(m).forEach(k=>{ if(stats[k]!==undefined) stats[k]=clamp(stats[k]+m[k],1,100); });
  });
  const state = {
    v:1,
    year:1864, month:3, turn:0, era:'joseon',
    generation:1,
    pc:{
      surname:cfg.surname || '이',
      given:cfg.given || '무명',
      name:(cfg.surname||'이') + (cfg.given||'무명'),
      gender:cfg.gender || 'm',
      birthYear, age:cfg.age || 22,
      stats, health:82 + ri(-4,6),
      fame:origin.fame, honor:origin.honor,
      job:null, traits:traitList
    },
    money:origin.money, food:origin.food,
    debt:0, wanted:0,
    city:'hanseong', ap:3, apMax:3,
    family:{ spouse:null, children:[] },
    contacts:[],
    rel:{ court:0, merchant:0, people:0, colonial:0, military:0, media:0 },
    flags:{},
    assets:[],
    stocks:0,
    seen:[],
    log:[],
    chronicle:[],
    unlocked:{},
    ended:false,
    ending:null,
    startedAt:Date.now(),
    statsLife:{battlesWon:0, battlesLost:0, children:0, events:0, peakWealth:origin.money}
  };
  state.chronicle.push({gen:1, name:state.pc.name, birthYear, deathYear:null, origin:origin.name, summary:'조선 후기, '+origin.tag+'으로 태어나다.'});
  G.state = state;
  G.battle = null; G.pendingEvent = null; G.pendingDeath = null; G.pendingBattle = null; G.eraNotice = null;
  logMsg(`1864년 봄, ${state.pc.name}. ${origin.tag}의 삶이 시작된다.`, 'hist');
  logMsg('행동력 3으로 한 달을 보낸다. 장소를 골라 움직이고, 달을 넘기면 세상이 흐른다.', '');
  saveGame(true);
  return state;
}

/* ---------------- 로그 ---------------- */
function logMsg(text, tone){
  const s = G.state; if(!s) return;
  s.log.unshift({d:`${s.year}.${String(s.month).padStart(2,'0')}`, text, tone:tone||''});
  if(s.log.length > 60) s.log.length = 60;
}

/* ---------------- 효과 적용 ---------------- */
function applyEffects(e, depth){
  if(!e) return [];
  depth = depth || 0;
  const s = G.state, pc = s.pc;
  const parts = [];

  if(e.money){
    s.money = Math.max(0, s.money + e.money);
    if(e.money < 0 && s.money <= 0) s.debt += Math.abs(e.money)*0.5;
    parts.push(`자금 ${e.money>0?'+':''}${moneyText(e.money)}`);
  }
  if(e.debt){ s.debt = Math.max(0, s.debt + e.debt); parts.push(`빚 ${e.debt>0?'+':''}${moneyText(e.debt)}`); }
  if(e.food){ s.food = Math.max(0, s.food + e.food); parts.push(`식량 ${e.food>0?'+':''}${e.food}가마`); }
  if(e.health){ pc.health = clamp(pc.health + e.health, 0, 100); parts.push(`건강 ${e.health>0?'+':''}${e.health}`); }
  if(e.fame){ pc.fame = clamp(pc.fame + e.fame, 0, 100); parts.push(`명성 ${e.fame>0?'+':''}${e.fame}`); }
  if(e.honor){ pc.honor = clamp(pc.honor + e.honor, 0, 100); parts.push(`명예 ${e.honor>0?'+':''}${e.honor}`); }
  if(e.wanted){ s.wanted = clamp(s.wanted + e.wanted, 0, 100); parts.push(`수배 ${e.wanted>0?'+':''}${e.wanted}`); }
  if(e.stat){
    Object.keys(e.stat).forEach(k=>{
      if(pc.stats[k] === undefined) return;
      pc.stats[k] = clamp(pc.stats[k] + e.stat[k], 1, 100);
      parts.push(`${STAT_LABELS[k]} ${e.stat[k]>0?'+':''}${e.stat[k]}`);
    });
  }
  if(e.rel){
    Object.keys(e.rel).forEach(k=>{
      if(s.rel[k] === undefined) s.rel[k] = 0;
      s.rel[k] = clamp(s.rel[k] + e.rel[k], -100, 100);
    });
  }
  if(e.flags){
    Object.keys(e.flags).forEach(k=>{ s.flags[k] = (s.flags[k]||0) + e.flags[k]; });
  }
  if(e.stocks){ s.stocks = Math.max(0, s.stocks + e.stocks); parts.push(`주식 ${e.stocks>0?'+':''}${moneyText(e.stocks)}`); }
  if(e.asset){ addAsset(e.asset); parts.push(`자산 «${e.asset.name}» 획득`); }
  if(e.childEdu){ const c = pickChild(); if(c){ c.edu = (c.edu||0) + e.childEdu; parts.push(`${c.name}의 교육 +${e.childEdu}`); } }
  if(e.childHealth){ const c = pickChild(); if(c){ c.health = clamp((c.health||100) + e.childHealth, 0, 100); if(c.health<=0) c.alive=false; } }
  if(e.unlock){ s.unlocked[e.unlock] = true; parts.push('새로운 길이 열렸다'); }

  if(e.check && !depth){
    const ok = rollStat(e.check.stat, e.check.diff);
    const sub = ok ? e.check.success : e.check.fail;
    const subParts = applyEffects(sub, depth+1);
    parts.push(`${ok?'성공':'실패'} · ${ok ? (e.check.successText||'') : (e.check.failText||'')}`);
    if(subParts.length) parts.push(...subParts);
  }
  if(e.risk && !depth){
    if(chance(e.risk.p)){
      if(e.risk.text) parts.push(e.risk.text);
      const sub = Object.assign({}, e.risk); delete sub.p; delete sub.text;
      const subParts = applyEffects(sub, depth+1);
      if(subParts.length) parts.push(...subParts);
    }
  }
  if(e.battle){ G.pendingBattle = e.battle; }
  return parts;
}

function rollStat(statKey, diff){
  const v = G.state.pc.stats[statKey] || 0;
  let bonus = 0;
  if(statKey === 'trd' && G.state.flags.marketTip) bonus += 6;
  if(statKey === 'int' && G.state.flags.educated) bonus += 4;
  if(statKey === 'mar' && G.state.flags.weapon) bonus += 6;
  const s = G.state;
  if(statKey==='net') bonus += (s.rel.people||0)/8 + s.contacts.length*0.6;
  if(statKey==='trd') bonus += (s.rel.merchant||0)/10;
  if(statKey==='int') bonus += (s.rel.court||0)/12;
  if(statKey==='mar') bonus += (s.rel.military||0)/10;
  const p = clamp(0.5 + (v + bonus - diff)/42, 0.06, 0.94);
  return chance(p);
}

function addAsset(a){
  G.state.assets.push({
    id:'a'+Date.now()+Math.floor(Math.random()*999),
    type:a.type||'etc', name:a.name||'자산', value:a.value||1,
    rent:a.rent||0, year:G.state.year
  });
}
function pickChild(){
  const kids = G.state.family.children.filter(c=>c.alive);
  return kids.length ? pick(kids) : null;
}

/* ---------------- 도시 이동 ---------------- */
function cityAvailable(key){
  const c = CITIES[key];
  if(!c) return false;
  const eid = G.state.era;
  if(c.avail && !c.avail[eid]) return false;
  if(c.locked && c.locked[eid]) return false;
  return true;
}
function cityName(key){
  const c = CITIES[key];
  return (c && c.names[G.state.era]) || key;
}
function locsFor(key){
  const c = CITIES[key];
  const base = (ERA_LOCS[G.state.era] || []).slice();
  const extra = (c && c.extra && c.extra[G.state.era]) || [];
  extra.forEach(t=>{ if(!base.includes(t)) base.push(t); });
  return base;
}
function travelTo(key){
  const s = G.state;
  if(!cityAvailable(key)) return {ok:false, msg:'지금은 갈 수 없는 곳이다.'};
  if(s.city === key) return {ok:false, msg:'이미 이곳에 있다.'};
  if(s.ap < 1) return {ok:false, msg:'행동력이 없다.'};
  const c = CITIES[key];
  const cost = c.foreign ? 2.2 : 0.9;
  if(s.money < cost) return {ok:false, msg:'노잣돈이 모자란다.'};
  s.ap--; s.money -= cost;
  const from = s.city;
  s.city = key;
  logMsg(`${cityName(from)}에서 ${cityName(key)}로 길을 떠났다. (${moneyText(cost)})`, 'hist');
  saveGame(true);
  return {ok:true, msg:`${cityName(key)}에 도착했다.`};
}

/* ---------------- 직업 ---------------- */
function currentJob(){ return G.state.pc.job; }
function setJob(job){
  G.state.pc.job = {id:job.id, name:job.name, pay:job.pay, stat:job.stat};
  logMsg(`«${job.name}»이 되었다. 월급 ${moneyText(job.pay)}.`, 'good');
}
function jobsAt(place){
  return JOBS.filter(j=>j.era.includes(G.state.era) && j.place === place);
}
function tryJob(place){
  const s = G.state;
  const cands = jobsAt(place);
  if(!cands.length) return {text:'이 시대, 이곳에는 맞는 일자리가 없다.', tone:'bad'};
  cands.sort((a,b)=>{
    const qa = (s.pc.stats[a.stat]||0) >= a.req ? 1:0;
    const qb = (s.pc.stats[b.stat]||0) >= b.req ? 1:0;
    if(qa!==qb) return qb-qa;
    return b.pay - a.pay;
  });
  const job = cands[0];
  const val = s.pc.stats[job.stat] || 0;
  const p = val >= job.req
    ? clamp(0.62 + (val - job.req)*0.025, 0.5, 0.95)
    : clamp(0.32 - (job.req - val)*0.035, 0.06, 0.4);
  if(chance(p)){
    setJob(job);
    return {text:`${job.name} 자리를 얻었다. ${job.desc}`, tone:'good'};
  }
  return {text:`${job.name} 자리에 지원했으나 떨어졌다. (${STAT_LABELS[job.stat]} ${job.req} 요구)`, tone:'bad'};
}

/* ---------------- 행동 ---------------- */
function actionsFor(type){
  const s = G.state;
  const acts = [];
  const add = (id, name, desc, cost, run, opts)=>{
    acts.push(Object.assign({id, name, desc, cost:cost||0, run, ap:1}, opts||{}));
  };
  const town = era().id;

  if(type==='gov'){
    add('job','관직·일자리 지원','공무원, 관리, 군인 자리를 알아본다', 0, ()=>{
      return tryJob('gov');
    });
    add('bribe','청탁과 뇌물','관리에게 돈을 건네 일을 처리한다', 1.6, ()=>{
      const e = {check:{stat:'net', diff:26, success:{rel:{court:6}, wanted:3, fame:1}, fail:{wanted:10, honor:-2}, successText:'인사가 웃으며 서류를 넘겨받았다.', failText:'돈만 받고 모른 척했다.'}};
      return finish('관청의 뒷문을 두드렸다.', applyEffects(e), '');
    });
    add('permit','허가와 인허','사업 허가, 토지 문서를 정리한다', 1.2, ()=>{
      const e = {check:{stat:'net', diff:24, success:{fame:2, rel:{court:3}, honor:1}, fail:{money:-0.6, wanted:3}, successText:'문서에 관인(官印)이 찍혔다.', failText:'서류가 반려되었다.'}};
      return finish('관청 창구에 서류를 냈다.', applyEffects(e), '');
    });
    add('clear','수배를 푼다','돈과 인맥으로 신원을 세탁한다', 2.6, ()=>{
      if(s.wanted <= 0) return {text:'수배된 일이 없다.', tone:''};
      const e = {check:{stat:'net', diff:30, success:{wanted:-24}, fail:{wanted:8}, successText:'명단에서 이름이 빠졌다.', failText:'순사가 오히려 의심했다.'}};
      return finish('관리의 손을 잡았다.', applyEffects(e), '');
    });
    add('petition','민원을 넣는다','억울한 일을 호소한다', 0.4, ()=>{
      const e = {check:{stat:'int', diff:22, success:{wanted:-8, honor:1}, fail:{wanted:3}, successText:'민원이 받아들여졌다.', failText:'서류가 되돌아왔다.'}};
      return finish('민원 서류를 작성했다.', applyEffects(e), '');
    });
    if(['empire','liberation','industrial','modern'].includes(town)){
      add('enlist','군에 지원한다','전장으로 나간다 (전투)', 0, ()=>{
        G.pendingBattle = (town==='liberation'&&s.year>=1950)? 'war50' : 'uibyeong';
        return {text:'제복을 받아 들었다. 훈련이 시작된다.', tone:'hist'};
      });
    }
  }

  if(type==='market'){
    add('buy','곡식·식량을 산다','3가마를 산다', 1.6, ()=>{
      s.food += 3;
      logMsg('식량 3가마를 샀다.', '');
      return {text:'쌀가마 세 개를 지고 돌아왔다.', tone:''};
    });
    add('sell','곡식을 판다','남는 식량을 판다', 0, ()=>{
      if(s.food < 2) return {text:'팔 곡식이 없다.', tone:'bad'};
      s.food -= 2; s.money += 0.9;
      logMsg(`곡식 2가마를 팔아 ${moneyText(0.9)}을 받았다.`, 'good');
      return {text:'장바닥의 값은 늘 오르내린다.', tone:''};
    });
    add('trade','장사를 한다','값을 읽고 사고판다', 0.5, ()=>{
      const e = {check:{stat:'trd', diff:24, success:{money:rf(1.4,3.4), fame:1}, fail:{money:-0.7, health:-2}, successText:'값싼 물건을 제때 사서 비싸게 넘겼다.', failText:'값이 내려 손해를 봤다.'}};
      const p = applyEffects(e);
      if(s.flags.marketTip){ s.flags.marketTip = 0; logMsg('시세 정보가 도움이 되었다.', 'gold'); }
      return finish('장시를 한 바퀴 돌았다.', p, '');
    });
    add('gift','선물을 산다','인연에게 건넬 물건', 1.2, ()=>{
      s.flags.gift = (s.flags.gift||0)+1;
      logMsg('선물을 장만했다. (인연을 만날 때 쓸 수 있다)', 'gold');
      return {text:'비단 손수건과 과일, 값은 나갔지만 쓸 데가 있다.', tone:''};
    });
    add('tip','시세를 살핀다','거래의 감을 잡는다', 0, ()=>{
      const e = {check:{stat:'int', diff:20, success:{}, fail:{}}};
      const ok = rollStat('int', 20);
      if(ok){ s.flags.marketTip = 1; logMsg('다음 거래에 도움이 될 시세를 파악했다.', 'gold'); }
      return {text: ok? '쌀값과 무명값의 흐름을 읽었다.' : '값이 오르내려 종잡을 수 없다.', tone: ok?'good':''};
    });
  }

  if(type==='school'){
    add('study','글을 읽고 배운다','지략을 기른다', 0.3, ()=>{
      const g = ri(1,2);
      const e = {stat:{int:g}, health:-2, money:0};
      return finish('촛불을 켜고 책을 폈다.', applyEffects(e), 'good');
    });
    add('job','훈장·교사 자리','가르치는 일을 구한다', 0, ()=>tryJob('school'));
    add('exam','시험에 응시한다','지략으로 명예를 얻는다', 0.8, ()=>{
      const e = {check:{stat:'int', diff:34, success:{fame:5, honor:3, money:1, flags:{educated:1}}, fail:{fame:-1, health:-2}, successText:'합격자 명단에 이름이 올랐다.', failText:'낙방했다. 책을 덮을 수는 없었다.'}};
      return finish('시험장에 들어섰다.', applyEffects(e), 'hist');
    });
    add('child','자녀를 공부시킨다','자녀의 교육을 늘린다', 1.2, ()=>{
      const c = pickChild();
      if(!c) return {text:'가르칠 자녀가 없다.', tone:'bad'};
      c.edu = (c.edu||0)+2;
      logMsg(`${c.name}의 교육이 늘었다. (${c.edu})`, 'good');
      return {text:`${c.name}의 손에 책을 쥐여주었다.`, tone:''};
    });
  }

  if(type==='tavern'){
    add('drink','술 한잔','사람들 사이에 앉는다', 0.3, ()=>{
      const e = {health:-2, stat:{net:1}};
      return finish('탁주 한 사발을 비웠다.', applyEffects(e), '');
    });
    add('net','인맥을 넓힌다','새로운 사람을 만난다', 0.2, ()=>{
      const e = {check:{stat:'net', diff:24, success:{}, fail:{fame:-1}}};
      const ok = rollStat('net', 24);
      if(ok){ const c = makeContact(); addContact(c); logMsg(`${c.name}(${c.role})과 인연이 닿았다.`, 'good'); }
      return {text: ok ? '술자리에서 쓸 만한 사람을 알게 되었다.' : '어색한 자리였다. 아무도 기억하지 못할 것이다.', tone: ok?'good':''};
    });
    add('info','정보를 듣는다','세상의 소문을 줍는다', 0, ()=>{
      const ok = rollStat('int', 22);
      if(ok){
        const tips = ['어느 상회가 곧 문을 닫는다더라.','북쪽에서 곡식이 들어온다더라.','새로 생긴 관청에 사람을 구한다더라.','어느 집안이 혼처를 찾고 있다더라.'];
        logMsg('소문: ' + pick(tips), 'gold');
      }
      return {text: ok ? '술잔 너머로 쓸 만한 이야기가 들려왔다.' : '술값만 나갔다.', tone: ok?'gold':''};
    });
    add('date','인연을 만난다','혼인 전, 마음을 나눈다', 0.5, ()=>{
      if(s.family.spouse) return {text:'이미 배우자가 있다.', tone:''};
      if(!s.courtship){
        s.courtship = makeCandidate();
        s.courtship.affection = 20;
        logMsg(`${s.courtship.name}을(를) 알게 되었다.`, 'gold');
        return {text:`${s.courtship.name}. ${s.courtship.className} 집안의 사람이다. 다시 만나면 가까워질 수 있다.`, tone:'gold'};
      }
      const c = s.courtship;
      const gain = ri(10,18) + (s.flags.gift? 10:0);
      if(s.flags.gift){ s.flags.gift = 0; }
      c.affection = clamp(c.affection + gain, 0, 100);
      logMsg(`${c.name}과(와) 가까워졌다. 호감 ${c.affection}`, 'good');
      return {text:`${c.name}, 미소를 지었다. (호감 ${c.affection}/100)`, tone:'good'};
    });
  }

  if(type==='clinic'){
    add('treat','진료를 받는다','약을 짓고 몸을 돌본다', 1.2, ()=>{
      const e = {health:ri(18,28), money:-0};
      return finish('의원의 문을 두드렸다.', applyEffects(e), 'good');
    });
    add('hospital','입원한다','큰돈을 들여 치료한다', 4, ()=>{
      s.ap = 0;
      const e = {health:45};
      return finish('입원하여 며칠을 누웠다.', applyEffects(e), 'good');
    });
    add('checkup','건강을 살핀다','몸 상태를 점검한다', 0.6, ()=>{
      const h = s.pc.health;
      const txt = h>80?'의원이 건강하다고 했다.':h>50?'무리하지 말라고 했다.':'치료가 필요하다고 했다.';
      return {text:txt, tone:''};
    });
  }

  if(type==='dojo'){
    add('train','몸을 단련한다','무예와 체력을 기른다', 0.2, ()=>{
      const e = {stat:{mar:1, vit:1}, health:-3};
      return finish('땀을 흘려 몸을 만들었다.', applyEffects(e), 'good');
    });
    add('duel','결투·시합','몸으로 이름을 얻는다', 0, ()=>{
      const e = {check:{stat:'mar', diff:28, success:{money:1.5, fame:3, health:-6}, fail:{health:-10, fame:-1}}, risk:{p:.12, health:-14}};
      return finish('사람들이 둥글게 둘러섰다.', applyEffects(e), '');
    });
    add('militia','의병·군사 훈련','총을 들 준비를 한다', 0.3, ()=>{
      if(!['colonial','empire','liberation'].includes(town)) return {text:'지금은 그런 때가 아니다.', tone:''};
      s.flags.drilled = 1;
      return finish('산속에서 총을 다루는 법을 익혔다.', applyEffects({stat:{mar:2}, wanted:2}), 'hist');
    });
  }

  if(type==='estate'){
    add('rest','쉰다','집에서 몸을 돌본다', 0, ()=>{
      const e = {health:ri(6,12)};
      return finish('마루에 누워 하루를 보냈다.', applyEffects(e), 'good');
    });
    add('family','가족과 시간을 보낸다','아이를 돌보고 어른을 모신다', 0, ()=>{
      const e = {honor:1, childEdu:1, health:2};
      return finish('아이의 머리를 쓰다듬었다.', applyEffects(e), '');
    });
    add('match','혼인을 중매한다','집안끼리 혼사를 맺는다', 2.6, ()=>{
      if(s.family.spouse) return {text:'이미 배우자가 있다.', tone:''};
      const e = {check:{stat:'net', diff:24, success:{}, fail:{money:-1, fame:-1}, successText:'중매인이 마음에 드는 상대를 데려왔다.', failText:'중매인이 발을 뺐다.'}};
      const ok = rollStat('net', 24);
      if(ok){
        s.matchCandidates = makeCandidates(3);
        logMsg('혼처 후보가 저택으로 찾아왔다.', 'hist');
        return {text:'후보들을 만나 보라.', tone:'hist', modal:'match'};
      }
      return finish('혼처를 알아보았다.', applyEffects({money:-1, fame:-1}), '');
    });
    add('adopt','양자를 들인다','대를 이을 아이를 맞는다', 4, ()=>{
      if(s.family.children.filter(c=>c.alive).length) return {text:'이미 자녀가 있다.', tone:''};
      if(s.money < 4) return {text:'양자 비용이 모자란다.', tone:'bad'};
      const ok = rollStat('net', 28);
      if(!ok){ s.money -= 2; logMsg('양자 들이기를 알아보았으나 뜻대로 되지 않았다.', 'bad'); return {text:'집안 어른들이 난색을 보였다. 수고비만 나갔다.', tone:'bad'}; }
      const gender = chance(0.5)?'m':'f';
      const old = s.year < 1945;
      const pool = gender==='m' ? (old?NAMES.maleOld:NAMES.maleModern) : (old?NAMES.femaleOld:NAMES.femaleModern);
      const given = pick(pool);
      const age = ri(8,16);
      const base = {}; STAT_ORDER.forEach(k=>{ base[k] = 16 + ri(0,12); });
      const child = {id:'k'+Date.now()+ri(0,999), name:given, given, gender, birthYear:s.year-age,
        alive:true, edu:ri(0,4), health:100, base, affection:40, trait:pick(NAMES.traits), adopted:true};
      s.family.children.push(child);
      logMsg(`${given}${gender==='m'?' 군':' 양'}을(를) 양자로 들였다. (${age}세)`, 'hist');
      return {text:`${given}, 이제 가문의 아이가 되었다.`, tone:'good'};
    });
    add('trychild','아이를 기다린다','부부가 아이를 갖는다', 0, ()=>{
      if(!s.family.spouse) return {text:'배우자가 없다.', tone:'bad'};
      if(s.family.children.filter(c=>c.alive).length >= 4) return {text:'자녀가 이미 넷이다. 집안이 버거워진다.', tone:''};
      s.ap = 0;
      const c = tryBirth(false);
      if(c) return {text:`${c.name}, 새 생명이 태어났다. 가문에 사람이 늘었다.`, tone:'good'};
      return {text:'이번 달에는 아이가 생기지 않았다. 몸을 추슬렀다.', tone:''};
    });
    add('edu','자녀를 가르친다','교육과 인성을 기른다', 1.4, ()=>{
      const c = pickChild();
      if(!c) return {text:'가르칠 자녀가 없다.', tone:'bad'};
      c.edu = (c.edu||0) + 2; c.affection = clamp((c.affection||50)+5,0,100);
      logMsg(`${c.name}의 교육이 늘었다. (${c.edu})`, 'good');
      return {text:`${c.name}과 마주 앉아 글을 가르쳤다.`, tone:'good'};
    });
    add('will','유서와 족보를 정리한다','가문의 기록을 남긴다', 0.5, ()=>{
      s.flags.will = 1;
      return finish('족보의 여백에 이름을 적었다.', applyEffects({honor:3, fame:1}), 'gold');
    });
  }

  if(type==='black'){
    add('smuggle','밀수·암거래','위험하지만 돈이 된다', 0.4, ()=>{
      const e = {check:{stat:'trd', diff:28, success:{money:rf(2.4,5), wanted:7}, fail:{wanted:14, health:-7}}, risk:{p:.15, wanted:12, health:-10}};
      return finish('어두운 골목에서 짐을 넘겨받았다.', applyEffects(e), 'bad');
    });
    add('gamble','도박','한판에 건다', 1.6, ()=>{
      const win = chance(0.42);
      if(win){ applyEffects({money:2.4}); return {text:'주사위가 좋게 나왔다. 돈이 두 배가 되었다.', tone:'gold'}; }
      applyEffects({money:-2.4, fame:-1});
      return {text:'패를 잘못 읽었다. 판돈을 잃었다.', tone:'bad'};
    });
    add('forgery','서류를 위조한다','신분과 이름을 바꾼다', 1.2, ()=>{
      const e = {check:{stat:'int', diff:30, success:{wanted:-22, honor:-2}, fail:{wanted:14, health:-6}}, risk:{p:.2, wanted:16, text:'위조한 문서가 발각되었다.'}};
      return finish('서기에게 돈을 건넸다.', applyEffects(e), 'bad');
    });
    add('loan','사채를 쓴다','급한 돈을 빌린다', 0, ()=>{
      s.money += 3; s.debt += 4.2;
      logMsg(`사채 ${moneyText(4.2)}을 빌렸다. (이자 붙음)`, 'bad');
      return {text:'돈은 당장 필요했다. 이자는 나중의 일이다.', tone:'bad'};
    });
    if(town==='modern' || town==='ai'){
      add('gang','뒷골목과 부딪힌다','사채업자와의 충돌', 0, ()=>{
        G.pendingBattle = 'gang';
        return {text:'뒷골목의 셈이 틀어졌다. 사람들이 몰려온다.', tone:'bad'};
      });
    }
    add('weapon','무기를 마련한다','전투에 대비한다', 2.2, ()=>{
      s.flags.weapon = 1;
      return {text:'낡았지만 쓸 만한 총을 손에 넣었다.', tone:''};
    });
  }

  if(type==='port'){
    add('labor','부두에서 일한다','몸으로 돈을 번다', 0, ()=>{
      const e = {check:{stat:'vit', diff:18, success:{money:0.9, health:-5}, fail:{health:-8}}, risk:{p:.08, health:-10}};
      return finish('짐을 지고 배를 오갔다.', applyEffects(e), '');
    });
    add('traderoute','배를 이용해 무역한다','상술로 이익을 낸다', 1.8, ()=>{
      const e = {check:{stat:'trd', diff:30, success:{money:rf(2.8,6)}, fail:{money:-1.6, health:-4}}, risk:{p:.1, money:-1, text:'풍랑을 만나 짐을 잃었다.'}};
      return finish('부두에서 배를 골랐다.', applyEffects(e), '');
    });
    add('stow','밀항한다','먼 곳으로 몸을 피한다', 1.4, ()=>{
      if(town!=='colonial' && town!=='liberation') return {text:'지금은 밀항할 곳이 없다.', tone:''};
      const e = {check:{stat:'net', diff:26, success:{wanted:-10, money:-0.4}, fail:{wanted:12, health:-8}}, risk:{p:.2, health:-16, wanted:10, text:'숨은 배에서 잡혀 물에 뛰어들었다.'}};
      const p = applyEffects(e);
      if(!s.unlocked.manchuria && chance(.5)){ s.unlocked.manchuria = true; }
      return finish('밤배에 몸을 실었다.', p, 'bad');
    });
  }

  if(type==='news'){
    add('job','기자 자리','글을 써서 먹고산다', 0, ()=>tryJob('news'));
    add('write','기사를 쓴다','지략으로 명성을 얻는다', 0.3, ()=>{
      const e = {check:{stat:'int', diff:28, success:{money:1.1, fame:3}, fail:{fame:-1, money:-0.3}}, risk:{p:.1, wanted:6, text:'기사가 검열에 걸렸다.'}};
      return finish('원고지를 폈다.', applyEffects(e), '');
    });
    add('ad','광고·여론을 만든다','돈으로 이름을 알린다', 2, ()=>{
      return finish('신문에 이름을 실었다.', applyEffects({fame:4, honor:1, money:0}), 'gold');
    });
    add('expose','진실을 쓴다','검열을 뚫고 사실을 알린다', 0.5, ()=>{
      if(town!=='colonial' && town!=='empire') return {text:'지금은 쓸 이야기가 없다.', tone:''};
      const e = {check:{stat:'int', diff:34, success:{fame:5, honor:4, wanted:10, flags:{independence:1}}, fail:{wanted:16, health:-8}}, risk:{p:.2, health:-18, wanted:10, text:'취조실에서 밤을 새웠다.'}};
      return finish('검열의 눈을 피해 원고를 넘겼다.', applyEffects(e), 'hist');
    });
  }

  if(type==='factory'){
    add('job','회사·공장에 취업','조직의 한 자리를 얻는다', 0, ()=>tryJob('factory'));
    add('work','현장에서 일한다','몸으로 월급을 만든다', 0, ()=>{
      const e = {check:{stat:'vit', diff:20, success:{money:0.9, health:-5}, fail:{health:-8}}, risk:{p:.08, health:-10}};
      return finish('기계 앞에 섰다.', applyEffects(e), '');
    });
    add('learn','기술을 배운다','지략과 실무를 익힌다', 0.6, ()=>{
      return finish('기술자의 손끝을 따라 했다.', applyEffects({stat:{int:1}, health:-2, flags:{skilled:1}}), 'good');
    });
    add('venture','사업에 투자한다','공장과 사업에 돈을 건다', 4, ()=>{
      const e = {check:{stat:'trd', diff:34, success:{money:rf(3,7), asset:{type:'factory',name:'작은 공장 지분',value:6,rent:.25}}, fail:{money:-4}}, risk:{p:.15, money:-2, text:'거래처가 부도났다.'}};
      return finish('사업 서류에 서명했다.', applyEffects(e), 'hist');
    });
  }

  if(type==='exchange'){
    add('invest','주식·펀드에 투자','돈을 굴린다', 2.4, ()=>{
      const e = {check:{stat:'int', diff:30, success:{stocks:2.4}, fail:{money:-1.2}}, risk:{p:.1, money:-1}};
      return finish('증권 창구에 주문을 냈다.', applyEffects(e), '');
    });
    add('sellstock','주식을 판다','평가액을 현금으로 바꾼다', 0, ()=>{
      if(s.stocks <= 0) return {text:'가진 주식이 없다.', tone:'bad'};
      const v = s.stocks; s.stocks = 0; s.money += v*0.97;
      logMsg(`주식을 팔아 ${moneyText(v*0.97)}을 손에 넣었다.`, 'good');
      return {text:'증권사 직원이 서류를 넘겼다.', tone:'good'};
    });
    add('property','부동산을 산다','땅과 집을 사들인다', 6, ()=>{
      const e = {check:{stat:'trd', diff:28, success:{asset:{type:'land',name:'번화가의 땅',value:8,rent:.18}, fame:1}, fail:{money:-1.5}}, risk:{p:.1, money:-1}};
      return finish('등기소에 다녀왔다.', applyEffects(e), 'hist');
    });
    add('sellasset','자산을 판다','부동산을 현금화한다', 0, ()=>{
      if(!s.assets.length) return {text:'팔 자산이 없다.', tone:'bad'};
      const a = s.assets[0];
      const v = a.value * (0.9 + Math.random()*0.35);
      s.money += v*0.96; s.assets.shift();
      logMsg(`«${a.name}»을 팔아 ${moneyText(v*0.96)}을 마련했다.`, 'good');
      return {text:'집주인과 값이 맞았다.', tone:'good'};
    });
    if(town==='modern' || town==='ai'){
      add('negotiate','경쟁사와 협상한다','시장을 둘러싼 결전', 1, ()=>{
        G.pendingBattle = 'rival';
        return {text:'회의실 문이 닫혔다. 숫자와 자존심이 걸린 싸움이다.', tone:'hist'};
      });
    }
    add('fund','투자 조합에 돈을 맡긴다','크게 걸어본다', 3.2, ()=>{
      const e = {check:{stat:'int', diff:32, success:{money:rf(2,6)}, fail:{money:-3.2}}, risk:{p:.18, money:-1, text:'운용사가 사라졌다.'}};
      return finish('계약서에 도장을 찍었다.', applyEffects(e), 'hist');
    });
  }

  if(type==='secret'){
    add('fund','독립운동 자금을 댄다','조국을 위해 돈을 쓴다', 1.8, ()=>{
      return finish('은밀한 곳에서 봉투를 건넸다.', applyEffects({money:-1.8, honor:4, wanted:5, flags:{independence:2}, rel:{people:3}}), 'hist');
    });
    add('join','비밀 조직에 몸을 담는다','목숨을 건 선택', 0, ()=>{
      const key = town==='colonial' ? (s.year>=1920?'manchu':'colonialraid') : 'uibyeong';
      G.pendingBattle = key;
      s.flags.independence = (s.flags.independence||0)+2;
      return {text:'암호를 외우고 문을 두드렸다.', tone:'hist'};
    });
    add('network','연락망을 만든다','사람을 잇는다', 0.4, ()=>{
      const e = {check:{stat:'net', diff:28, success:{rel:{people:4}, wanted:3}, fail:{wanted:8}}, risk:{p:.15, wanted:10, text:'미행에 붙잡힐 뻔했다.'}};
      return finish('약속 장소로 갔다.', applyEffects(e), 'hist');
    });
    add('arms','무기와 폭탄을 마련한다','위험한 준비', 2.4, ()=>{
      const e = {money:-2.4, flags:{weapon:1}, wanted:8, honor:2};
      return finish('무기를 숨겨 왔다.', applyEffects(e), 'bad');
    });
  }

  if(type==='church'){
    add('pray','기도한다','마음의 안정을 찾는다', 0, ()=>{
      return finish('조용히 무릎을 꿇었다.', applyEffects({health:4, honor:1}), 'good');
    });
    add('school','선교사에게 배운다','영어와 신학문', 0.8, ()=>{
      return finish('선교사의 책을 펼쳤다.', applyEffects({money:-0.8, stat:{int:2}, flags:{educated:1}}), 'good');
    });
    add('charity','구제와 자선','사람들을 돕는다', 1, ()=>{
      return finish('쌀 자루를 나누어 주었다.', applyEffects({money:-1, honor:3, fame:1, rel:{people:2}}), 'gold');
    });
  }

  return acts;
}

function finish(text, parts, tone){
  return {text, parts, tone:tone||''};
}

function doAction(type, id){
  const s = G.state;
  if(!s || s.ended) return {ok:false};
  if(s.pendingDeath) return {ok:false};
  const a = actionsFor(type).find(x=>x.id===id);
  if(!a) return {ok:false, msg:'그런 행동은 없다.'};
  if(s.ap < 1) return {ok:false, msg:'이번 달 행동력을 다 썼다.'};
  if(a.cost && s.money < a.cost) return {ok:false, msg:'자금이 모자란다.'};

  s.ap = Math.max(0, s.ap - 1);
  if(a.cost){
    s.money -= a.cost;
    logMsg(`${moneyText(a.cost)}을 썼다.`, '');
  }
  const res = a.run();
  if(!res) return {ok:true};
  if(res.text) logMsg(res.text, res.tone || '');
  if(res.parts && res.parts.length){
    const clean = res.parts.filter(p=>p);
    if(clean.length) logMsg(clean.join(' · '), res.tone==='bad'?'bad':'');
  }
  if(res.modal) G.actionModal = res.modal;
  checkDeath();
  saveGame(true);
  return Object.assign({ok:true}, res);
}

/* ---------------- 인연 ---------------- */
function makeContact(){
  const eraId = G.state.era;
  const roles = {
    joseon:['이방','향리','보부상','훈장','포도청 순사','기생','양반 자제'],
    gae:['상회 주인','신문 기자','관리','역관','선교사','개화파 청년'],
    empire:['관료','독립협회 회원','상인','군인','기자','의병'],
    colonial:['신문 기자','독립운동가','상회 사장','총독부 서기','의사','광부'],
    liberation:['미군 통역','정치인','교사','상인','경찰','피난민'],
    industrial:['건설업자','회사 간부','기자','공무원','노동자','교수'],
    modern:['증권사 직원','변호사','기업 간부','기자','의사','스타트업 대표'],
    ai:['투자자','개발자','기업 임원','기자','교수','창업가']
  };
  const role = pick(roles[eraId] || roles.modern);
  const name = (G.state.pc.surname==='이'? pick(NAMES.surname.filter(x=>x!=='이')) : pick(NAMES.surname)) + (G.state.pc.gender==='m'? pick(NAMES.maleOld) : pick(NAMES.femaleOld));
  return {name, role, affection:ri(20,40), status:'지인'};
}
function addContact(c){
  const s = G.state;
  if(s.contacts.find(x=>x.name===c.name)) return;
  s.contacts.push(c);
  if(s.contacts.length > 8) s.contacts.shift();
}

/* ---------------- 혼인 ---------------- */
function makeCandidate(){
  const gender = G.state.pc.gender === 'm' ? 'f' : 'm';
  const oldEra = ['joseon','gae','empire','colonial','liberation'].includes(G.state.era);
  const name = (G.state.pc.gender==='m'? pick(NAMES.femaleOld) : pick(NAMES.maleOld)) + ' ' + (G.state.pc.gender==='m'?'낭자':'서방');
  const classes = ['양반','중인','상민','의원 집안','관리 집안','상회 집안'];
  const stats = {};
  STAT_ORDER.forEach(k=>{ stats[k] = ri(12, 34); });
  return {
    id:'c'+Date.now()+ri(0,999), name:name.split(' ')[0], label:name,
    gender, age:ri(17,26), className:pick(classes),
    stats, affection:40, dowry:rf(0.5,3.5),
    trait:pick(NAMES.traits)
  };
}
function makeCandidates(n){
  const out = [];
  for(let i=0;i<n;i++) out.push(makeCandidate());
  return out;
}
function marry(cand){
  const s = G.state;
  if(s.family.spouse) return {ok:false, msg:'이미 배우자가 있다.'};
  if(s.money < 1.2) return {ok:false, msg:'혼례 비용이 모자란다.'};
  s.money -= 1.2;
  cand.affection = 100;
  cand.marryYear = s.year;
  cand.marryAge = cand.age;
  s.family.spouse = cand;
  s.money += cand.dowry;
  const e = {fame:2, honor:2, health:2};
  applyEffects(e);
  logMsg(`${cand.name}과(와) 혼인했다. 혼수 ${moneyText(cand.dowry)}.`, 'hist');
  s.matchCandidates = null;
  s.courtship = null;
  saveGame(true);
  return {ok:true, text:`${cand.name}, 이제 가문의 사람이다.`};
}
function propose(){
  const s = G.state;
  if(!s.courtship) return {ok:false, msg:'만나는 사람이 없다.'};
  if(s.courtship.affection < 55) return {ok:false, msg:'아직 마음을 얻지 못했다.'};
  return marry(s.courtship);
}

/* ---------------- 자녀 ---------------- */
function tryBirth(force){
  const s = G.state;
  const sp = s.family.spouse;
  if(!sp) return null;
  const kids = s.family.children.filter(c=>c.alive);
  if(kids.length >= 4) return null;
  const ageNow = sp.marryAge !== undefined ? sp.marryAge + (s.year - sp.marryYear) : sp.age;
  if(ageNow > 43 && s.pc.gender==='m') return null;
  if(s.pc.gender==='f' && s.pc.age > 43) return null;
  const p = force ? 1 : 0.22;
  if(!chance(p)) return null;
  const gender = chance(0.5) ? 'm' : 'f';
  const oldEra = s.year < 1945;
  const pool = gender==='m' ? (oldEra?NAMES.maleOld:NAMES.maleModern) : (oldEra?NAMES.femaleOld:NAMES.femaleModern);
  const given = pick(pool);
  const base = {};
  STAT_ORDER.forEach(k=>{
    base[k] = clamp(Math.round((s.pc.stats[k] + (sp.stats[k]||20))/2 * 0.55 + ri(6,14)), 8, 70);
  });
  const child = {
    id:'k'+Date.now()+ri(0,999), name:given, given,
    gender, birthYear:s.year, alive:true, edu:0, health:100,
    base, affection:60, trait:pick(NAMES.traits)
  };
  s.family.children.push(child);
  s.statsLife.children++;
  logMsg(`${given}${gender==='m'?' 군':' 양'}이 태어났다. 가문에 새 사람이 늘었다.`, 'hist');
  applyEffects({honor:2, health:-2});
  saveGame(true);
  return child;
}
function childStats(c){
  const out = {};
  STAT_ORDER.forEach(k=>{
    out[k] = clamp((c.base?c.base[k]:20) + Math.floor((c.edu||0)*0.8), 8, 100);
  });
  return out;
}
function primeHeir(){
  const s = G.state;
  const kids = s.family.children.filter(c=>c.alive && childAge(c)>=6);
  const pot = c=>{ const st = childStats(c); return STAT_ORDER.reduce((a,k)=>a+st[k],0) + (c.edu||0)*3 - childAge(c)*0.4; };
  return kids.sort((a,b)=>pot(b)-pot(a));
}

/* ---------------- 사망 ---------------- */
function checkDeath(){
  const s = G.state;
  if(!s || s.ended || s.pendingDeath) return;
  if(s.pc.health <= 0){
    s.pendingDeath = {cause:'병으로 몸이 다했다'};
    G.pendingDeath = s.pendingDeath;
  }
}
function naturalDeathRoll(){
  const s = G.state;
  const age = s.pc.age;
  if(age < 48) return;
  let p = Math.pow(age-47, 2)/65000;
  if(s.pc.health < 30) p += 0.02;
  if(s.pc.health < 15) p += 0.04;
  if(chance(p)){
    s.pendingDeath = {cause:'노환으로 세상을 떠났다'};
    G.pendingDeath = s.pendingDeath;
  }
}
function dieNow(cause){
  const s = G.state;
  s.pendingDeath = {cause:cause||'세상을 떠났다'};
  G.pendingDeath = s.pendingDeath;
}

function succeedWith(heirId){
  const s = G.state;
  if(!s.pendingDeath) return {ok:false, msg:'아직 죽지 않았다.'};
  const heir = s.family.children.find(c=>c.id===heirId && c.alive);
  if(!heir) return {ok:false, msg:'후계자를 고르시오.'};
  const age = childAge(heir);
  if(age < 6) return {ok:false, msg:'너무 어린 아이는 가문을 잇기 어렵다.'};

  const old = s.pc;
  // 이전 세대 기록
  const rec = s.chronicle[s.chronicle.length-1];
  rec.deathYear = s.year;
  rec.job = old.job ? old.job.name : '무직';
  rec.fame = old.fame;
  rec.honor = old.honor;
  rec.summary = summarizeLife(old);

  const st = childStats(heir);
  // 상속: 자산은 유지, 현금 일부 분할
  const inheritance = Math.max(0, s.money * 0.7);
  s.money = inheritance;
  s.debt = s.debt * 0.8;
  s.generation++;
  s.pc = {
    surname: old.surname,
    given: heir.given || heir.name,
    name: old.surname + (heir.given || heir.name),
    gender: heir.gender,
    birthYear: heir.birthYear,
    age: age,
    stats: st,
    health: clamp(80 + ri(-4,8), 40, 100),
    fame: Math.round(old.fame * 0.6 + 6),
    honor: Math.round(old.honor * 0.75 + 4),
    job: null,
    traits: [heir.trait]
  };
  if(heir.trait && TRAIT_MODS[heir.trait]){
    Object.keys(TRAIT_MODS[heir.trait]).forEach(k=>{
      if(s.pc.stats[k]!==undefined) s.pc.stats[k] = clamp(s.pc.stats[k] + TRAIT_MODS[heir.trait][k], 1, 100);
    });
  }
  s.pc.traits = heir.trait ? [heir.trait] : [];
  s.family.children = [];
  s.family.spouse = null;
  s.ap = 3; s.apMax = 3;
  s.pendingDeath = null;
  G.pendingDeath = null;
  s.chronicle.push({gen:s.generation, name:s.pc.name, birthYear:s.pc.birthYear, deathYear:null, origin:'계승', summary:`${s.year}년, ${old.name}의 뒤를 이어 가문을 잇다.`});
  s.family.siblings = (s.family.siblings||[]).concat([]);
  logMsg(`${s.pc.name}, ${age}세에 가문을 이어받았다. 조상의 이름이 어깨에 얹힌다.`, 'hist');
  saveGame(true);
  return {ok:true};
}

function summarizeLife(pc){
  const parts = [];
  if(pc.fame >= 60) parts.push('이름을 널리 알린');
  else if(pc.fame >= 30) parts.push('동네에서 알려진');
  else parts.push('조용히 살아간');
  parts.push(pc.job ? pc.job.name : '평민');
  const s = G.state;
  if((s.flags.independence||0) >= 2) parts.push('독립에 뜻을 둔');
  if((s.flags.proJapan||0) >= 2) parts.push('권력에 몸을 기댄');
  return parts.join(' ') + '.';
}

/* ---------------- 시간 진행 ---------------- */
function tick(opts){
  opts = opts || {};
  const s = G.state;
  const out = { notices:[], event:null, died:false, eraChanged:null, ended:false };
  if(!s || s.ended || s.pendingDeath) return out;

  s.turn++;
  s.month++;
  if(s.month > 12){ s.month = 1; s.year++; }
  s.pc.age = s.year - s.pc.birthYear;

  // 시대 전환
  const e = eraAt(s.year);
  if(e.id !== s.era){
    s.era = e.id;
    G.state.era = e.id;
    out.eraChanged = e;
    G.eraNotice = e;
    logMsg(`— ${e.name} — ${e.tagline}`, 'hist');
    saveGame(true);
  }

  // 생활비
  const members = household();
  const living = 0.62 + 0.18*(members-1);
  const foodNeed = 0.24 * members;
  if(s.money >= living) s.money -= living;
  else { s.debt += (living - s.money)*1.2; s.money = 0; }
  if(s.food >= foodNeed) s.food -= foodNeed;
  else {
    const lack = foodNeed - s.food; s.food = 0;
    s.pc.health = clamp(s.pc.health - Math.round(lack*16), 0, 100);
    out.notices.push('먹을 것이 모자라 몸이 쇠했다. 장에서 곡식을 사야 한다.');
    logMsg('배를 곯았다. 건강이 떨어졌다.', 'bad');
  }

  // 수입
  if(s.pc.job){
    const pay = s.pc.job.pay * (1 + (s.pc.stats.net-20)*0.004);
    s.money += pay;
  }
  // 배우자와 장성한 자녀의 일손
  if(s.family.spouse) s.money += 0.28;
  s.family.children.forEach(c=>{
    const a = s.year - c.birthYear;
    if(c.alive && a >= 14 && a <= 65) s.money += 0.16;
  });
  s.assets.forEach(a=>{ if(a.rent) s.money += a.rent; });
  if(s.stocks > 0){
    const drift = (Math.random()-0.5)*0.09;
    s.stocks = Math.max(0, s.stocks * (1+drift));
  }

  // 빚 이자
  if(s.debt > 0){
    s.debt *= 1.025;
    if(s.debt > 60){
      s.assets.splice(0,1);
      s.debt *= 0.5;
      out.notices.push('빚에 눌려 자산 하나를 처분했다.');
    }
    if(s.debt > 120 && s.money < 1){
      s.ended = true; s.ending = 'bankrupt';
      out.ended = true;
      return out;
    }
  }

  // 건강
  if(s.pc.health < 100 && s.food > 0) s.pc.health = clamp(s.pc.health + 1.4, 0, 100);
  if(s.pc.age > 50) s.pc.health = clamp(s.pc.health - (s.pc.age-50)*0.045, 0, 100);
  if(s.pc.age > 65) s.pc.health = clamp(s.pc.health - 0.6, 0, 100);
  if(chance(0.035) && s.pc.health < 55){
    s.pc.health = clamp(s.pc.health - ri(4,10), 0, 100);
    out.notices.push('몸살이 났다. 몸이 무겁다.');
    logMsg('몸살이 났다. 약을 지어야 한다.', 'bad');
  }

  // 수배
  if(s.wanted > 0) s.wanted = clamp(s.wanted - 0.7, 0, 100);
  if(s.wanted >= 85 && ['empire','colonial','liberation'].includes(s.era) && chance(0.05)){
    s.pc.health = 0;
    s.pendingDeath = {cause:'체포되어 총살형을 당했다'};
    G.pendingDeath = s.pendingDeath;
    logMsg('헌병대에 끌려가 총살형을 당했다.', 'bad');
    return out;
  }
  if(s.wanted > 60 && chance(0.14)){
    s.ap = 0;
    s.pc.health = clamp(s.pc.health - 12, 0, 100);
    s.wanted = 25;
    s.money = Math.max(0, s.money - 1.5);
    out.notices.push('순사에게 붙잡혀 며칠 갇혔다. 돈을 물고 풀려났다.');
    logMsg('체포되어 유치장에서 며칠을 보냈다.', 'bad');
  }

  // 자녀 성장 및 출산
  if(s.month === 12) tryBirth(false);

  // 행동력 회복
  s.apMax = 3 + (s.pc.stats.vit >= 55 ? 1:0);
  s.ap = s.apMax;

  // 역사 이벤트
  const ev = HISTORY.find(x=>x.y === s.year && (x.m||1) === s.month && !s.seen.includes(x.id) && (!x.cond || x.cond(s)));
  if(ev){
    out.event = ev;
    G.pendingEvent = ev;
    s.pendingEventId = ev.id;
    s.statsLife.events++;
  }

  // 무작위 사건
  if(!out.event && chance(0.22)){
    const re = pick(RANDOM_EVENTS);
    const parts = applyEffects(re.effects || {});
    logMsg(re.text, (re.effects && (re.effects.health<0 || re.effects.money<0)) ? 'bad' : '');
    out.notices.push(re.text);
    if(parts.length) logMsg(parts.join(' · '), '');
  }

  // 사망 판정
  checkDeath();
  if(!s.pendingDeath) naturalDeathRoll();
  if(s.pendingDeath){ out.died = true; }

  // 종료
  if(!out.ended && (s.year > 2026 || (s.year===2026 && s.month>=12))){
    if(s.year > 2026 || (s.year===2026 && s.month===12)){
      s.ended = true; s.ending = 'final';
      out.ended = true;
    }
  }

  if(s.money > s.statsLife.peakWealth) s.statsLife.peakWealth = s.money;
  saveGame(true);
  return out;
}

function nextMonth(){
  const out = tick();
  if(out.event) G.pendingEvent = out.event;
  return out;
}

function skipToEvent(){
  const s = G.state;
  let guard = 0, months = 0;
  const collected = [];
  while(guard++ < 120 && !s.pendingDeath && !s.ended){
    const out = tick({fast:true});
    months++;
    if(out.notices.length) collected.push(...out.notices);
    if(out.event || out.eraChanged || out.died || out.ended) break;
    if(months >= 36) break;
  }
  return {months, notices:collected};
}

/* ---------------- 사건 선택 처리 ---------------- */
function resolveChoice(choice){
  const s = G.state;
  if(!s || !G.pendingEvent) return null;
  const ev = G.pendingEvent;
  let parts = [], extra = '';
  if(choice.effects){
    parts = applyEffects(choice.effects);
    extra = choice.outcome || (choice.effects.check ? '' : '');
  } else if(choice.outcome){
    extra = choice.outcome;
  }
  if(choice.outcome) logMsg(choice.outcome, 'hist');
  if(parts.length) logMsg(parts.filter(Boolean).join(' · '), '');
  if(!s.seen.includes(ev.id)) s.seen.push(ev.id);
  s.pendingEventId = null;
  G.pendingEvent = null;
  // 사망/전투/후속
  checkDeath();
  saveGame(true);
  return {parts, extra, battle:G.pendingBattle, died:!!s.pendingDeath};
}

/* ---------------- 전투 ---------------- */
function startBattle(key){
  const cfg = BATTLES[key];
  if(!cfg) return;
  const s = G.state;
  const maxHp = Math.round(38 + s.pc.stats.vit*0.9 + s.pc.health*0.3 + (s.flags.weapon?10:0));
  G.battle = {
    key, cfg, round:1, maxRounds:cfg.rounds,
    enemyMax: Math.round(cfg.power*1.7 + 20),
    enemyHp: Math.round(cfg.power*1.7 + 20),
    playerMax: maxHp, playerHp: maxHp,
    log:[{t:'전투가 시작되었다. '+cfg.desc, cls:''}],
    result:null, loot:null
  };
  G.pendingBattle = null;
}

function battleTactic(tid){
  const b = G.battle, s = G.state;
  if(!b || b.result) return;
  const pc = s.pc, cfg = b.cfg;
  const mar = pc.stats.mar + (s.flags.weapon?6:0), int = pc.stats.int, vit = pc.stats.vit;
  let dmg = 0, self = 0, line = '';
  const enemyHit = () => Math.round(cfg.power*0.20 + rf(0,7) - vit*0.06);

  if(tid==='charge'){
    dmg = Math.round(7 + mar*0.42 + rf(0,6));
    self = Math.round(4 + enemyHit()*0.75);
    line = `정면으로 돌격했다. 적에게 ${dmg}의 타격, 아군 피해 ${self}.`;
  } else if(tid==='flank'){
    const ok = chance(clamp(0.35 + (int - cfg.power)/100, 0.12, 0.85));
    if(ok){ dmg = Math.round(10 + mar*0.45 + int*0.2); self = Math.round(2 + rf(0,4)); line = `측면을 찔렀다. 적의 허를 찔러 ${dmg}의 피해.`; }
    else { dmg = Math.round(3 + mar*0.1); self = Math.round(6 + enemyHit()); line = '기습이 읽혔다. 오히려 반격을 받았다.'; }
  } else if(tid==='scheme'){
    const ok = chance(clamp(0.3 + (int - cfg.power)/90, 0.1, 0.88));
    if(ok){ dmg = Math.round(9 + int*0.6); self = Math.round(1 + rf(0,3)); line = `계략이 통했다. 적이 흐트러지며 ${dmg}의 피해.`; }
    else { dmg = Math.round(2 + int*0.1); self = Math.round(5 + enemyHit()); line = '계략이 간파당했다. 진형이 흔들렸다.'; }
  } else if(tid==='hold'){
    dmg = Math.round(3 + mar*0.1);
    self = Math.round(enemyHit()*0.4);
    b.playerHp = Math.min(b.playerMax, b.playerHp + Math.round(6 + vit*0.1));
    line = `방어하며 숨을 골랐다. 적에게 ${dmg}의 피해, 몸을 추슬렀다.`;
  } else if(tid==='flee'){
    if(chance(0.45)){ b.result='fled'; line='싸움을 피해 몸을 숨겼다.'; }
    else { self = Math.round(enemyHit()*1.2 + 4); line='도망치다 붙잡혔다.'; }
  }

  b.enemyHp = Math.max(0, b.enemyHp - dmg);
  b.playerHp = Math.max(0, b.playerHp - self);
  b.log.push({t: line, cls: self>dmg?'hit':'good'});

  if(b.result === 'fled'){
    finishBattle('fled');
    return;
  }
  if(b.enemyHp <= 0){ finishBattle('win'); return; }
  if(b.playerHp <= 0){ finishBattle('lose'); return; }
  b.round++;
  if(b.round > b.maxRounds){
    // 판정
    if(b.enemyHp < b.enemyMax*0.5) finishBattle('win');
    else finishBattle('lose');
  }
}

function finishBattle(result){
  const b = G.battle, s = G.state;
  if(!b) return;
  b.result = result;
  const cfg = b.cfg;
  if(result==='win'){
    s.statsLife.battlesWon++;
    const loot = {};
    ['money','fame','honor'].forEach(k=>{ if(cfg.reward && cfg.reward[k]) loot[k] = cfg.reward[k]; });
    s.pc.health = clamp(s.pc.health - ri(4,10), 0, 100);
    b.loot = loot;
    logMsg(`${cfg.title} — 이겼다.`, 'good');
    const rewardParts = applyEffects(Object.assign({}, loot));
    if(rewardParts.length) logMsg(rewardParts.join(' · '), 'good');
  } else if(result==='lose'){
    s.statsLife.battlesLost++;
    s.pc.health = clamp(s.pc.health - ri(18,32), 0, 100);
    s.wanted = clamp(s.wanted + (G.state.era==='colonial'? 16 : 6), 0, 100);
    logMsg(`${cfg.title} — 패했다. 몸과 이름에 상처가 남았다.`, 'bad');
    if(chance(0.12)){ dieNow('전장에서 목숨을 잃었다'); }
  } else {
    logMsg(`${cfg.title} — 싸움을 피했다.`, '');
    applyEffects({fame:-2});
  }
  checkDeath();
  saveGame(true);
}

/* ---------------- 저장 / 불러오기 ---------------- */
const SAVE_KEY = 'gamun-chronicle-1864-v1';
function saveGame(silent){
  try{
    const s = G.state;
    if(!s) return;
    const data = {state:s, savedAt:Date.now()};
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }catch(err){ if(!silent) console.warn('save failed', err); }
}
function hasSave(){
  try{ return !!localStorage.getItem(SAVE_KEY); }catch(e){ return false; }
}
function loadGame(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return false;
    const data = JSON.parse(raw);
    if(!data || !data.state) return false;
    G.state = data.state;
    G.battle = null; G.pendingEvent = null; G.pendingDeath = G.state.pendingDeath || null;
    if(G.state.pendingEventId){
      const ev = HISTORY.find(x=>x.id === G.state.pendingEventId);
      if(ev) G.pendingEvent = ev;
      else G.state.pendingEventId = null;
    }
    return true;
  }catch(e){ return false; }
}
function clearSave(){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} }

function exportSave(){
  const s = G.state;
  if(!s) return null;
  return JSON.stringify({state:s, savedAt:Date.now()});
}
function importSave(text){
  try{
    const data = JSON.parse(text);
    if(!data.state) return false;
    G.state = data.state;
    saveGame(true);
    return true;
  }catch(e){ return false; }
}

/* ---------------- 엔딩 ---------------- */
function computeEnding(){
  const s = G.state;
  const honor = s.pc.honor, indep = s.flags.independence||0, pro = s.flags.proJapan||0;
  const wealth = s.money + s.stocks + s.assets.reduce((a,x)=>a+x.value,0);
  if(s.ending === 'bankrupt') return {id:'bankrupt', title:'가문의 파산', text:'빚이 이름을 삼켰다. 가문의 문패는 내려지고, 사람들은 오래도록 그 이름을 잊지 않았다.'};
  if(indep >= 4 && honor >= 60) return Object.assign({id:'independence'}, EPILOGUE.independence);
  if(pro >= 4 && honor < 45) return Object.assign({id:'proJapan'}, EPILOGUE.proJapan);
  if(wealth >= 60) return Object.assign({id:'rich'}, EPILOGUE.rich);
  if(honor >= 70) return Object.assign({id:'honorHigh'}, EPILOGUE.honorHigh);
  return Object.assign({id:'normal'}, EPILOGUE.normal);
}

/* ---------------- 테스트/디버그 API ---------------- */
window.__game = {
  G,
  newGame,
  travelTo,
  cityAvailable,
  locsFor,
  tick,
  nextMonth,
  skipToEvent,
  actionsFor,
  doAction,
  resolveChoice,
  startBattle,
  battleTactic,
  makeCandidates,
  marry,
  propose,
  tryBirth,
  dieNow,
  succeedWith,
  computeEnding,
  applyEffects,
  saveGame,
  loadGame,
  hasSave,
  clearSave,
  exportSave,
  importSave,
  get state(){ return G.state; },
  setState(st){ G.state = st; }
};
