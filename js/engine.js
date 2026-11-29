/* ==========================================================================
   engine.js — 상태 · 경제 · 행동 · 인물 관계 · 국가 정세 · 사건 · 전투 · 계승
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
function moneyShort(units){ return moneyText(units); }

/* ---------------- 곡식 시세 ----------------
   생활비와 같은 단위(units)로 계산한다. 해마다 값이 오르내리고,
   흉년(flags.hunger)에는 값이 뛴다. UI는 5가마 단위로 사고판다.
------------------------------------------------ */
const GRAIN_BASE = {joseon:0.30, gae:0.33, empire:0.35, colonial:0.38, liberation:0.34, industrial:0.32, modern:0.30, ai:0.29};
function grainPrice(){
  const s = G.state; if(!s) return 0.32;
  const base = GRAIN_BASE[s.era] || 0.32;
  const wave = Math.sin((s.year*7 + s.month*0.6) * 0.7) * 0.16;
  const hunger = (s.flags.hunger ? 0.28 : 0) + (s.flags.harvest ? -0.12 : 0);
  return Math.round(base * (1 + wave + hunger) * 100) / 100;
}
function grainMood(){
  const s = G.state;
  const p = grainPrice(), base = GRAIN_BASE[s.era] || 0.32;
  if(p > base*1.22) return '흉년이라 값이 뛰었다';
  if(p < base*0.86) return '풍년이라 값이 싸다';
  return '값이 평년과 비슷하다';
}
function buyGrain(n){
  const s = G.state; if(!s) return {ok:false};
  const price = grainPrice(), cost = price*n;
  if(s.money < cost) return {ok:false, msg:`자금이 모자란다. (${moneyText(cost)} 필요)`, parts:[]};
  s.money -= cost; s.food += n;
  return {ok:true, text:`장에서 쌀 ${n}가마를 샀다. ${grainMood()}.`, parts:[`자금 -${moneyText(cost)}`,`식량 +${n}가마`], tone:''};
}
function sellGrain(n){
  const s = G.state; if(!s) return {ok:false};
  if(s.food < n) return {ok:false, msg:`팔 곡식이 모자란다. (보유 ${Math.floor(s.food)}가마)`};
  const price = grainPrice()*0.86, gain = price*n;
  s.food -= n; s.money += gain;
  return {ok:true, text:`남는 곡식 ${n}가마를 장에 내다 팔았다. ${grainMood()}.`, parts:[`식량 -${n}가마`,`자금 +${moneyText(gain)}`], tone:''};
}
function dateText(){ return `${G.state.year}년 ${G.state.month}월`; }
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
    v:2,
    year:1864, month:3, turn:0, era:'joseon',
    generation:1,
    pc:{
      surname:cfg.surname || '이',
      given:cfg.given || '무명',
      name:(cfg.surname||'이') + (cfg.given||'무명'),
      gender:cfg.gender || 'm',
      originId:origin.id,
      originName:origin.name,
      birthYear, age:cfg.age || 22,
      stats, health:88 + ri(-4,8),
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
    figs:{},
    nation:{d:{stability:0,defense:0,industry:0}, powers:{}, factions:{}, focuses:{}},
    statsLife:{battlesWon:0, battlesLost:0, children:0, events:0, figures:0, peakWealth:origin.money}
  };
  state.chronicle.push({gen:1, name:state.pc.name, birthYear, deathYear:null, origin:origin.name, summary:'조선 후기, '+origin.tag+'으로 태어나다.'});
  G.state = state;
  G.battle = null; G.pendingEvent = null; G.pendingDeath = null; G.pendingBattle = null; G.eraNotice = null;
  logMsg(`1864년 봄, ${state.pc.name}. ${origin.tag}의 삶이 시작된다.`, 'hist');
  logMsg(`행동력 ${state.ap}. 다섯 개의 핵심 메뉴에서 고르고, 달을 넘기면 세상이 흐른다.`, '');
  saveGame(true);
  return state;
}

/* ---------------- 로그 ---------------- */
function logMsg(text, tone){
  const s = G.state; if(!s) return;
  s.log.unshift({d:`${s.year}.${String(s.month).padStart(2,'0')}`, text, tone:tone||''});
  if(s.log.length > 80) s.log.length = 80;
}

/* ---------------- 국가 정세 ---------------- */
function nationPreset(){
  return NATIONS[G.state.era] || NATIONS.joseon;
}
function nationView(){
  const s = G.state, p = nationPreset(), e = era();
  const years = Math.max(0, s.year - e.from);
  const d = s.nation && s.nation.d ? s.nation.d : {stability:0,defense:0,industry:0};
  const drift = p.drift || {};
  const val = (base, key, delta) => clamp(Math.round(base + (delta||0) + (drift[key]||0)*years), 4, 100);
  const stability = val(p.base.stability, 'stability', d.stability);
  const defense = val(p.base.defense, 'defense', d.defense);
  const industry = val(p.base.industry, 'industry', d.industry);
  const powers = Object.keys(p.powers).map(k=>{
    const extra = (s.nation.powers && s.nation.powers[k]) || 0;
    const dp = (drift.powers && drift.powers[k]) || 0;
    return {name:k, pct:clamp(Math.round(p.powers[k] + extra + dp*years), 0, 95)};
  });
  const factions = (p.factions||[]).map(([k,v])=>{
    const extra = (s.nation.factions && s.nation.factions[k]) || 0;
    return {name:k, pct:clamp(Math.round(v + extra), 0, 100)};
  });
  const focused = (s.nation.focuses && s.nation.focuses[s.era]) || null;
  return {
    name:p.name, ruler:p.ruler, flag:p.flag,
    stability, defense, industry,
    powers, factions, focused,
    focuses: p.focuses.map(f=>Object.assign({}, f, {done: focused===f.id})),
    canFocus: !focused
  };
}
function applyNation(eff){
  if(!eff) return [];
  const s = G.state; const out = [];
  if(!s.nation) s.nation = {d:{stability:0,defense:0,industry:0}, powers:{}, factions:{}, focuses:{}};
  if(eff.nation){
    ['stability','defense','industry'].forEach(k=>{
      if(eff.nation[k]){ s.nation.d[k] = (s.nation.d[k]||0) + eff.nation[k]; out.push(`${k==='stability'?'안정도':k==='defense'?'국방':'산업'} ${eff.nation[k]>0?'+':''}${eff.nation[k]}`); }
    });
  }
  if(eff.powers){
    Object.keys(eff.powers).forEach(k=>{ s.nation.powers[k] = (s.nation.powers[k]||0) + eff.powers[k]; });
  }
  if(eff.faction){
    Object.keys(eff.faction).forEach(k=>{ s.nation.factions[k] = (s.nation.factions[k]||0) + eff.faction[k]; });
  }
  return out;
}
function chooseFocus(fid){
  const s = G.state;
  const v = nationView();
  const f = v.focuses.find(x=>x.id===fid);
  if(!f) return {ok:false, msg:'그런 중점이 없다.'};
  if(v.focused) return {ok:false, msg:'이 시대의 중점은 이미 정했다.'};
  if(s.ap < 2) return {ok:false, msg:'중점을 정하려면 행동력 2가 필요하다.'};
  s.ap -= 2;
  s.nation.focuses[s.era] = fid;
  const parts = applyNation(f.effects || {});
  if(f.effects && f.effects.pc){
    const p = f.effects.pc;
    const e = {};
    if(p.fame) e.fame = p.fame;
    if(p.honor) e.honor = p.honor;
    if(p.money) e.money = p.money;
    if(p.int) e.stat = Object.assign(e.stat||{}, {int:p.int});
    if(p.mar) e.stat = Object.assign(e.stat||{}, {mar:p.mar});
    if(p.trd) e.stat = Object.assign(e.stat||{}, {trd:p.trd});
    if(p.net) e.stat = Object.assign(e.stat||{}, {net:p.net});
    parts.push(...applyEffects(e));
  }
  if(f.effects && f.effects.flag){ s.flags[f.effects.flag] = (s.flags[f.effects.flag]||0)+1; }
  if(f.effects && f.effects.rel) applyEffects({rel:f.effects.rel});
  if(f.effects && f.effects.stocks) applyEffects({stocks:f.effects.stocks});
  if(f.effects && f.effects.asset) applyEffects({asset:f.effects.asset});
  logMsg(`국가 중점 «${f.name}»을 정했다. ${f.perk||''}`, 'hist');
  saveGame(true);
  return {ok:true, text:f.name, parts, perk:f.perk};
}

/* ---------------- 역사 인물 ---------------- */
function figState(id){
  const s = G.state;
  if(!s.figs) s.figs = {};
  if(!s.figs[id]) s.figs[id] = {met:false, aff:0, trust:0, count:0, lastYear:0, supportYear:-99, oppYear:-99, eventDone:false};
  return s.figs[id];
}
function bondScore(fs){ return fs.met ? fs.aff*0.55 + fs.trust*0.45 : 0; }
function bondTier(fs){
  if(!fs || !fs.met) return 0;
  const sc = bondScore(fs);
  let t = 1;
  for(let i=1;i<BOND_TIERS.length;i++){ if(sc >= BOND_TIERS[i].min) t = i; }
  return t;
}
function bondName(fs){ return BOND_TIERS[bondTier(fs)].name; }
function figInEra(f){
  const s = G.state;
  return f.eras.includes(s.era) && s.year >= f.y[0] && s.year <= f.y[1];
}
function figList(){
  const s = G.state;
  return FIGURES.filter(figInEra).map(f=>{
    const fs = figState(f.id);
    return {
      id:f.id, name:f.name, title:f.title, glyph:f.glyph, field:f.field,
      here:f.cities.includes(s.city), city:f.cities[0], cities:f.cities,
      met:fs.met, aff:Math.round(fs.aff), trust:Math.round(fs.trust),
      score:Math.round(bondScore(fs)), tier:bondTier(fs), tierName:bondName(fs),
      intro:f.intro, like:f.like, perk:f.perk,
      canSupport: bondTier(fs)>=3 && (s.year - fs.supportYear) >= 3,
      canOpp: bondTier(fs)>=4 && !fs.oppYear || (bondTier(fs)>=4 && (s.year - fs.oppYear) >= 6),
      canEvent: bondTier(fs)>=3 && !fs.eventDone,
      supportText:f.support.text, oppText:f.opportunity.text
    };
  }).sort((a,b)=> b.score - a.score || (a.met===b.met?0:(a.met?-1:1)));
}
function figureHere(id){
  const s = G.state; const f = FIG_MAP[id];
  if(!f) return {ok:false, msg:'그런 사람이 없다.'};
  if(!figInEra(f)) return {ok:false, msg:`지금은 ${f.name}을(를) 만날 수 없다.`};
  if(!f.cities.includes(s.city)) return {ok:false, msg:`${f.name}은(는) 지금 ${cityName(f.cities[0])}에 있다.`};
  return {ok:true, f};
}
function figTierCheck(fs, f, gain){
  const before = bondTier(fs);
  const after = bondTier(fs);
  if(after > before){
    logMsg(`— ${f.name}과(와) ${BOND_TIERS[after].name}이 되었다. — ${f.bond[after-2] || ''}`, 'gold');
  }
}
function figAct(id, kind){
  const s = G.state;
  const r = figureHere(id);
  if(!r.ok) return {ok:false, msg:r.msg};
  const f = r.f, fs = figState(id);
  const before = bondTier(fs);

  if(kind==='meet' || (kind==='talk' && !fs.met)){
    if(s.ap < 1) return {ok:false, msg:'행동력이 없다.'};
    s.ap--;
    fs.met = true; fs.count++;
    fs.aff = clamp(fs.aff + ri(10,18), 0, 100);
    fs.trust = clamp(fs.trust + ri(4,9), 0, 100);
    fs.lastYear = s.year;
    fs.lastLine = f.lines[0];
    s.statsLife.figures++;
    const line = f.lines[0];
    logMsg(`${f.name}을(를) 만났다. “${line}”`, 'hist');
    const parts = [`호감 ${Math.round(fs.aff)} · 신뢰 ${Math.round(fs.trust)}`];
    return {ok:true, text:`${f.name} — ${f.title}`, parts, tone:'hist', tierUp:bondTier(fs)>before};
  }
  if(kind==='talk'){
    if(s.ap < 1) return {ok:false, msg:'행동력이 없다.'};
    s.ap--;
    const bonus = Math.round((s.pc.stats.int - 20)/12) + (s.pc.fame > 40 ? 1 : 0);
    const ga = ri(4,8) + Math.max(0,bonus), gt = ri(1,4);
    fs.aff = clamp(fs.aff + ga, 0, 100);
    fs.trust = clamp(fs.trust + gt, 0, 100);
    fs.count++; fs.lastYear = s.year;
    const line = f.lines[fs.count % f.lines.length];
    fs.lastLine = line;
    logMsg(`${f.name}과(와) 이야기를 나눴다. “${line}”`, '');
    const parts = [`호감 +${ga}`, `신뢰 +${gt}`];
    const tierNow = bondTier(fs);
    if(tierNow > before) logMsg(`— ${f.name}과(와) ${BOND_TIERS[tierNow].name}이 되었다. ${f.bond[Math.min(tierNow-2,3)]||''}`, 'gold');
    return {ok:true, text:'대화', parts, tierUp:tierNow>before};
  }
  if(kind==='gift'){
    const cost = 0.6;
    if(s.money < cost) return {ok:false, msg:'선물할 돈이 모자란다.'};
    s.money -= cost;
    fs.aff = clamp(fs.aff + ri(10,16), 0, 100);
    fs.trust = clamp(fs.trust + ri(2,5), 0, 100);
    fs.lastYear = s.year;
    fs.lastLine = f.giftLine;
    logMsg(`${f.name}에게 선물을 드렸다. ${f.giftLine}`, 'good');
    const tierNow = bondTier(fs);
    if(tierNow > before) logMsg(`— ${f.name}과(와) ${BOND_TIERS[tierNow].name}이 되었다. ${f.bond[Math.min(tierNow-2,3)]||''}`, 'gold');
    return {ok:true, text:'선물', parts:[`자금 -${moneyText(cost)}`, `호감 ${Math.round(fs.aff)}`], tone:'good', tierUp:tierNow>before};
  }
  if(kind==='joint'){
    if(!fs.met) return {ok:false, msg:'먼저 만나야 한다.'};
    if(s.ap < 1) return {ok:false, msg:'행동력이 없다.'};
    s.ap--;
    const jt = ri(10,16), ja = ri(3,7);
    fs.trust = clamp(fs.trust + jt, 0, 100);
    fs.aff = clamp(fs.aff + ja, 0, 100);
    fs.lastYear = s.year;
    fs.lastLine = f.jointLine;
    let parts = [`신뢰 +${jt}`];
    const field = f.field;
    const fieldFx = {
      '사업':{check:{stat:'trd',diff:30},success:{money:rf(2.2,4.8)},fail:{money:-1.4,health:-2},successText:'함께 값을 맞춰 이익을 냈다.',failText:'셈이 틀어져 손해를 봤다.'},
      '정치':{check:{stat:'net',diff:30},success:{fame:3,rel:{court:3},money:1},fail:{wanted:6,honor:-1},successText:'사람들 앞에서 이름을 얻었다.',failText:'자리가 어긋나 쓴소리를 들었다.'},
      '독립':{honor:5,wanted:6,flags:{independence:1},risk:{p:.22,health:-14,text:'일이 탄로나 쫓겼다. 겨우 몸을 숨겼다.'}},
      '민중':{honor:4,rel:{people:5},wanted:4,risk:{p:.15,health:-10,text:'진압에 휘말려 다쳤다.'}},
      '노동':{honor:4,rel:{people:5},wanted:4,risk:{p:.15,health:-10,text:'진압에 휘말려 다쳤다.'}},
      '종교':{honor:3,health:3,rel:{people:4}},
      '언론':{fame:4,honor:2,risk:{p:.15,wanted:6,text:'글이 문제가 되어 조사를 받았다.'}},
      '문화':{fame:4,honor:2,risk:{p:.15,wanted:6,text:'글이 문제가 되어 조사를 받았다.'}},
    };
    const ep = applyEffects(fieldFx[field] || {fame:2, money:1});
    parts = parts.concat(ep);
    logMsg(`${f.name}과(와) 함께 움직였다. ${f.jointLine}`, 'hist');
    const tierNow = bondTier(fs);
    if(tierNow > before) logMsg(`— ${f.name}과(와) ${BOND_TIERS[tierNow].name}이 되었다. ${f.bond[Math.min(tierNow-2,3)]||''}`, 'gold');
    return {ok:true, text:'공동 행동', parts, tone:'hist', tierUp:tierNow>before};
  }
  if(kind==='support'){
    const tier = bondTier(fs);
    if(tier < 3) return {ok:false, msg:'아직 부탁하기에는 인연이 얕다. (친한 사이 이상)'};
    if((s.year - fs.supportYear) < 3) return {ok:false, msg:'최근에 도움을 받았다. 몇 해 뒤에 다시 청하자.'};
    const mult = 1 + (tier-3)*0.5;
    const amount = Math.round(f.support.amount * mult * 10)/10;
    fs.supportYear = s.year;
    applyEffects({money:amount});
    logMsg(`${f.name}에게 도움을 청했다. ${f.support.text}`, 'good');
    return {ok:true, text:'후원', parts:[`자금 +${moneyText(amount)}`], tone:'good'};
  }
  if(kind==='opportunity'){
    const tier = bondTier(fs);
    if(tier < 4) return {ok:false, msg:'기회를 청하려면 동지 이상의 인연이 필요하다.'};
    if(fs.oppYear > -99 && (s.year - fs.oppYear) < 6) return {ok:false, msg:'이미 그 사람의 기회를 받았다.'};
    fs.oppYear = s.year;
    const o = f.opportunity;
    let parts = [];
    if(o.kind==='job'){
      const jobs = JOBS.filter(j=>j.era.includes(s.era));
      jobs.sort((a,b)=>b.pay-a.pay);
      const job = jobs.find(j=> (s.pc.stats[j.stat]||0) >= j.req-10) || jobs[0];
      if(job){ setJob(job); parts.push(`«${job.name}»`); }
    } else if(o.kind==='people'){
      applyEffects({rel:{people:12}, fame:3}); parts.push('민중 +12', '명성 +3');
    } else if(o.kind==='asset'){
      const a = {type:'land', name:o.name||'받은 땅', value:10, rent:.25};
      applyEffects({asset:a}); parts.push('자산 획득');
    } else if(o.kind==='flag'){
      applyEffects({honor:4, wanted:6}); s.flags.independence = (s.flags.independence||0)+2; parts.push('명예 +4', '수배 +6');
    } else {
      applyEffects({fame:8}); parts.push('명성 +8');
    }
    logMsg(`${f.name}의 소개로 기회를 얻었다. ${o.text}`, 'gold');
    return {ok:true, text:'기회', parts, tone:'gold'};
  }
  if(kind==='event'){
    const tier = bondTier(fs);
    if(tier < 3) return {ok:false, msg:'친한 사이가 되어야 그 사람의 이야기가 열린다.'};
    if(fs.eventDone) return {ok:false, msg:'이미 지나간 이야기다.'};
    const ev = Object.assign({}, f.event, {id:'fig_'+f.id, y:s.year, m:s.month, era:s.era, figId:f.id, kicker:f.name+' · 인연의 갈림길'});
    G.pendingEvent = ev;
    return {ok:true, text:'인연의 사건', event:ev};
  }
  return {ok:false, msg:'알 수 없는 행동이다.'};
}

/* ---------------- 효과 적용 ---------------- */
function applyEffects(e, depth){
  if(!e) return [];
  depth = depth || 0;
  const s = G.state, pc = s.pc;
  const parts = [];

  if(e.money){
    s.money = Math.max(0, s.money + e.money);
    if(e.money < 0 && s.money <= 0) s.debt += Math.abs(e.money)*0.4;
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
    const named = Object.keys(e.rel).filter(k=>REL_LABELS[k]).map(k=>`${REL_LABELS[k]} ${e.rel[k]>0?'+':''}${e.rel[k]}`);
    if(named.length) parts.push(...named);
  }
  if(e.flags){
    Object.keys(e.flags).forEach(k=>{ s.flags[k] = (s.flags[k]||0) + e.flags[k]; });
  }
  if(e.stocks){ s.stocks = Math.max(0, s.stocks + e.stocks); parts.push(`주식 ${e.stocks>0?'+':''}${moneyText(e.stocks)}`); }
  if(e.asset){ addAsset(e.asset); parts.push(`자산 «${e.asset.name}» 획득`); }
  if(e.childEdu){ const c = pickChild(); if(c){ c.edu = (c.edu||0) + e.childEdu; parts.push(`${c.name}의 교육 +${e.childEdu}`); } }
  if(e.childHealth){ const c = pickChild(); if(c){ c.health = clamp((c.health||100) + e.childHealth, 0, 100); if(c.health<=0) c.alive=false; } }
  if(e.unlock){ s.unlocked[e.unlock] = true; parts.push('새로운 길이 열렸다'); }
  if(e.nation || e.powers || e.faction){ parts.push(...applyNation(e)); }
  if(e.fig && e.fig.id === undefined && depth >= 0){
    // fig 효과는 resolveChoice에서 대상 인물을 붙여 준다.
  }

  if(e.check && !depth){
    const ok = rollStat(e.check.stat, e.check.diff);
    const sub = ok ? e.check.success : e.check.fail;
    const subParts = applyEffects(sub, depth+1);
    const pickText = v => Array.isArray(v) ? pick(v) : v;
    const defOk = ['일이 뜻대로 풀렸다.','손끝이 가볍게 움직였다.','짐작이 맞았다.','한 번의 판단이 값을 했다.'];
    const defNo = ['일이 어긋났다.','생각보다 세상은 만만치 않다.','한 수 물렀다.','틀린 것은 판단이 아니라 때였다.'];
    const okSrc = e.check.successText !== undefined ? e.check.successText : e.successText;
    const noSrc = e.check.failText !== undefined ? e.check.failText : e.failText;
    const txt = ok ? (pickText(okSrc) || pick(defOk)) : (pickText(noSrc) || pick(defNo));
    parts.push(`${ok?'성공':'실패'} · ${txt}`);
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

function rollStatP(statKey, diff){
  const s = G.state;
  if(!s) return 0.5;
  const v = s.pc.stats[statKey] || 0;
  let bonus = 0;
  if(statKey === 'trd' && s.flags.marketTip) bonus += 6;
  if(statKey === 'int' && s.flags.educated) bonus += 4;
  if(statKey === 'mar' && s.flags.weapon) bonus += 6;
  if(statKey==='net') bonus += (s.rel.people||0)/8 + s.contacts.length*0.6;
  if(statKey==='trd') bonus += (s.rel.merchant||0)/10;
  if(statKey==='int') bonus += (s.rel.court||0)/12;
  if(statKey==='mar') bonus += (s.rel.military||0)/10;
  const nat = nationView();
  const natMod = (nat.stability - 50)/16;
  return clamp(0.62 + (v + bonus - diff + natMod)/34, 0.15, 0.95);
}
function rollStat(statKey, diff){
  return chance(rollStatP(statKey, diff));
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
  const cost = c.foreign ? 1.8 : 0.7;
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
function tryBestJob(){
  const s = G.state;
  const cands = JOBS.filter(j=>j.era.includes(s.era)).slice();
  if(!cands.length) return {text:'이 시대에는 맞는 일자리가 없다.', tone:'bad'};
  cands.sort((a,b)=>{
    const qa = (s.pc.stats[a.stat]||0) >= a.req ? 1:0;
    const qb = (s.pc.stats[b.stat]||0) >= b.req ? 1:0;
    if(qa!==qb) return qb-qa;
    return b.pay - a.pay;
  });
  const job = cands[0];
  const val = s.pc.stats[job.stat] || 0;
  const figBonus = Math.round((bondTier(figState('heungseon')) + bondTier(figState('parkchunghee')) + bondTier(figState('rheesyngman')) + bondTier(figState('kimdaejung')))/4);
  const p = val >= job.req
    ? clamp(0.72 + (val - job.req)*0.02 + figBonus*0.03, 0.5, 0.96)
    : clamp(0.4 - (job.req - val)*0.03, 0.12, 0.5);
  if(chance(p)){
    setJob(job);
    return {text:`${job.name} 자리를 얻었다. ${job.desc}`, tone:'good'};
  }
  return {text:`${job.name} 자리에 지원했으나 떨어졌다. (${STAT_LABELS[job.stat]} ${job.req} 요구)`, tone:'bad'};
}

/* ---------------- 핵심 메뉴(허브) 행동 ---------------- */
function eraAssetName(){
  const e = G.state.era;
  const names = {
    joseon:['장시의 가게','논과 밭','말린 곡식 창고'],
    gae:['개항장의 상회','인삼 밭','증기선 지분'],
    empire:['역전의 상회','경성 외곽의 땅','광산 지분'],
    colonial:['공장 지분','경성의 가게','인삼 농장'],
    liberation:['부산의 창고','판잣집','미군 물자 상회'],
    industrial:['봉제공장','공단의 땅','건설 현장 지분'],
    modern:['아파트','증권 지분','상가 건물'],
    ai:['데이터센터 지분','온라인 상회','오피스 빌딩']
  };
  return pick(names[e] || names.modern);
}
function makeShopAsset(){
  const name = eraAssetName();
  const type = /땅|밭|아파트|대지/.test(name)?'land':/공장|데이터|지분/.test(name)?'factory':'shop';
  const value = ri(7,12);
  return {type, name, value, rent: type==='land'?0.16:type==='factory'?0.4:0.3};
}

function hubActions(hub){
  const s = G.state;
  const acts = [];
  const add = (id, name, desc, cost, run, opts)=>{
    acts.push(Object.assign({id, name, desc, cost:cost||0, run, ap:1}, opts||{}));
  };
  const town = s.era;

  if(hub==='work'){
    add('job','일자리를 구한다','이 시대의 일자리에 지원한다 (무료)', 0, ()=>tryBestJob());
    add('buyfood','곡식을 산다',`쌀 1가마 ${moneyText(grainPrice())} · 5가마를 산다 (${grainMood()})`, 0, ()=>{
      const r = buyGrain(5);
      return finish(r.text || r.msg, r.parts || [], r.ok ? '' : 'bad');
    }, {costLabel:`−${moneyText(grainPrice()*5)}`});
    add('sellfood','곡식을 판다','남는 곡식을 장에 내다 (3가마)', 0, ()=>{
      const r = sellGrain(3);
      return finish(r.text || r.msg, r.parts || [], r.ok ? 'good' : 'bad');
    }, {costLabel:`+${moneyText(grainPrice()*0.86*3)}`});
    add('trade','장사를 한다','값을 읽고 사고판다', 0.4, ()=>{
      const e = {check:{stat:'trd', diff:26, success:{money:rf(1.8,3.8), fame:1}, fail:{money:-0.6, health:-1},
        successText:['값싼 물건을 제때 사서 비싸게 넘겼다.','장이 끝나기 직전에 값을 맞춰 남겼다.','소문을 믿고 사 둔 무명이 제값을 받았다.','흥정 끝에 웃돈을 붙여 넘겼다.'],
        failText:['값이 내려 손해를 봤다.','사고 나니 값이 꺾였다. 셈이 틀렸다.','장꾼들의 값을 따라가다 떼였다.','흥정이 길어져 좋은 때를 놓쳤다.']}};
      const p = applyEffects(e);
      if(s.flags.marketTip){ s.flags.marketTip = 0; logMsg('시세 정보가 도움이 되었다.', 'gold'); }
      return finish(pick(['광주리 하나를 들고 장시를 한 바퀴 돌았다.','좌판 사이를 오가며 값을 눈에 담았다.','저울 앞에 앉아 하루를 보냈다.']), p, '');
    });
    add('labor','몸으로 일한다','품을 팔아 현금을 만든다', 0, ()=>{
      const e = {check:{stat:'vit', diff:19, success:{money:1.0, health:-4}, fail:{health:-6},
        successText:['짐을 지고 언덕을 열 번 올랐다. 품삯이 두둑하다.','장터 하역을 맡아 땀값을 받았다.','남의 집 담장을 고쳐 주고 삯을 받았다.'],
        failText:['일감을 찾지 못해 발만 부르텄다.','허리를 다쳐 반나절 만에 멈췄다.','품을 판 주인이 값을 깎았다.']},
        risk:{p:.06, health:-8}};
      const p = applyEffects(e);
      return finish(pick(['새벽부터 저물 때까지 몸을 썼다.','무거운 섬돌을 옮기다 손바닥이 터졌다.','하루 품을 팔아 동전을 쥐었다.']), p, '');
    });
    add('invest','돈을 굴린다','주식·채권·땅에 돈을 건다', 1.6, ()=>{
      const early = ['joseon','gae','empire','colonial','liberation'].includes(town);
      const e = {check:{stat:'int', diff:28, success: early?{money:rf(1.8,4)}:{stocks:rf(1.8,3.6)}, fail:{money:-1.2},
        successText:['흐름을 읽고 값을 남겼다.','남들이 팔 때 사 두었다. 그것이 값을 했다.','남의 말을 듣지 않은 것이 약이 되었다.'],
        failText:['고점에 들어가 물렸다.','값이 내릴 줄 모르고 버티다 손을 놓았다.','소문 하나에 기대를 걸었는데, 소문이었다.']}};
      const p = applyEffects(e);
      return finish(pick(['창구에 주문을 넣었다.','이자를 계산해 보니 손가락이 저렸다.','저녁까지 값을 적어 두었다.']), p, '');
    });
    add('venture','사업을 일군다','가게·공장·땅을 마련한다', 4, ()=>{
      const e = {check:{stat:'trd', diff:32, success:{asset:makeShopAsset(), fame:1}, fail:{money:-3},
        successText:['새 사업이 자리를 잡았다.','간판을 걸자 첫 손님이 들어왔다.','주인 없는 자리를 먼저 잡았다. 그것이 승부였다.'],
        failText:['자본만 태우고 문을 닫았다.','세 들어온 가게가 한 철을 못 버텼다.','장부가 끝내 맞지 않았다.']}, risk:{p:.12, money:-2, text:'거래처가 부도났다.'}};
      return finish(pick(['사업 서류에 서명했다.','창고 열쇠를 받아 들었다.','시장 통에 이름 석 자를 걸었다.']), applyEffects(e), 'hist');
    });
  }

  if(hub==='train'){
    add('study','글과 기술을 익힌다','지략을 기른다', 0.3, ()=>{
      const p = applyEffects({stat:{int:ri(1,3)}, health:-1});
      return finish(pick(['촛불을 켜고 책을 폈다.','새로 들어온 책장을 밤새 넘겼다.','남의 글을 베껴 쓰다 손목이 아팠다.']), p, 'good');
    });
    add('drill','몸을 단련한다','무예와 체력을 기른다', 0.2, ()=>{
      const p = applyEffects({stat:{mar:1, vit:1}, health:-2});
      return finish(pick(['땀을 흘려 몸을 만들었다.','활을 쏘다 어깨가 저렸다.','빈터에서 맨손으로 허공을 쳤다.']), p, 'good');
    });
    add('heal','몸을 돌본다','약을 짓고 치료를 받는다', 1.0, ()=>{
      const gain = s.pc.health < 40 ? ri(30,42) : ri(18,26);
      const p = applyEffects({health:gain});
      return finish(pick(['의원·의사의 문을 두드렸다.','약방에서 쓴 약을 지어 먹었다.','뜸을 뜨고 하루를 누워 지냈다.']), p, 'good');
    });
    add('exam','시험·자격에 도전한다','지략으로 이름을 얻는다', 0.8, ()=>{
      const e = {check:{stat:'int', diff:31, success:{fame:5, honor:3, money:1, flags:{educated:1}},
        fail:{fame:-1, health:-2},
        successText:['합격자 명단에 이름이 올랐다.','답안이 채점관의 눈에 들었다.','마지막 문제에서 손이 멈추지 않았다.'],
        failText:['낙방했다. 책을 덮을 수는 없었다.','답안이 중간에 엉켰다.','한 문제 차이로 이름이 빠졌다.']}};
      return finish(pick(['시험장에 들어섰다.','붓을 적셔 이름을 썼다.','새벽에 장원 난을 기다렸다.']), applyEffects(e), 'hist');
    });
  }

  if(hub==='social'){
    add('network','사람들을 만난다','새로운 인연을 만든다', 0.2, ()=>{
      const ok = rollStat('net', 23);
      if(ok){ const c = makeContact(); addContact(c); logMsg(`${c.name}(${c.role})과 인연이 닿았다.`, 'good'); }
      return {text: ok ? pick(['술자리에서 쓸 만한 사람을 알게 되었다.','뜬금없는 자리였는데, 명함이 하나 늘었다.','누군가 내 이름을 기억하고 있었다.']) : pick(['어색한 자리였다. 아무도 기억하지 못할 것이다.','빈 탁자에 앉아 국만 먹다 나왔다.','말을 걸 사람을 찾지 못했다.']), tone: ok?'good':''};
    });
    add('gossip','소문을 듣는다','세상의 값과 움직임을 읽는다', 0.3, ()=>{
      const ok = rollStat('int', 21);
      if(ok){
        const tips = ['어느 상회가 곧 문을 닫는다더라.','북쪽에서 곡식이 들어온다더라.','새로 생긴 관청에 사람을 구한다더라.','어느 집안이 혼처를 찾고 있다더라.','값이 오른다는 말만 돌고 물건은 없다더라.'];
        s.flags.marketTip = 1;
        logMsg('소문: ' + pick(tips), 'gold');
      }
      return {text: ok ? pick(['술잔 너머로 쓸 만한 이야기가 들려왔다.','옆자리 사내가 목소리를 낮추고 말했다.','값에 관한 말이 두 번 나왔다. 그것을 기억했다.']) : pick(['술값만 나갔다.','소문은 많고 사실은 없었다.','웃음소리만 듣고 돌아왔다.']), tone: ok?'gold':''};
    });
    add('figures','역사 인물을 만난다','시대의 사람과 인연을 쌓는다', 0, ()=>{
      return {text:'시대의 사람들을 찾아 나섰다.', tone:'hist', modal:'figures'};
    });
    add('courtship','인연을 만난다','혼인 전, 마음을 나눈다', 0.3, ()=>{
      if(s.family.spouse) return {text:'이미 배우자가 있다.', tone:''};
      if(!s.courtship){
        s.courtship = makeCandidate();
        s.courtship.affection = 24;
        logMsg(`${s.courtship.name}을(를) 알게 되었다.`, 'gold');
        return {text:`${s.courtship.name}. ${s.courtship.className} 집안의 사람이다. 다시 만나면 가까워질 수 있다.`, tone:'gold'};
      }
      const c = s.courtship;
      const giftBonus = s.flags.gift ? 10 : 0;
      const gain = ri(10,18) + giftBonus;
      if(s.flags.gift){ s.flags.gift = 0; }
      c.affection = clamp(c.affection + gain, 0, 100);
      logMsg(`${c.name}과(와) 가까워졌다. 호감 ${c.affection}`, 'good');
      const mood = giftBonus ? `${c.name}이(가) 선물을 받고 얼굴을 붉혔다.` : pick([
        `${c.name}, 웃다가 고개를 숙였다.`,
        `${c.name}이(가) 오늘은 먼저 말을 걸었다.`,
        `${c.name}의 손끝이 내 소매에 스쳤다. 그대로 걸었다.`,
        `${c.name}이(가) 내 이야기에 웃음을 터뜨렸다.`
      ]);
      return {text:`${mood} (호감 ${c.affection}/100)`, tone:'good'};
    });
    add('match','혼인을 중매한다','집안끼리 혼사를 맺는다', 2.2, ()=>{
      if(s.family.spouse) return {text:'이미 배우자가 있다.', tone:''};
      const ok = rollStat('net', 22);
      if(ok){
        s.matchCandidates = makeCandidates(3);
        logMsg('혼처 후보가 저택으로 찾아왔다.', 'hist');
        return {text:'후보들을 만나 보라.', tone:'hist', modal:'match'};
      }
      return finish('혼처를 알아보았다.', applyEffects({money:-1, fame:-1}), '');
    });
    add('giftbuy','선물을 산다','인연에게 건넬 물건', 1.0, ()=>{
      s.flags.gift = (s.flags.gift||0)+1;
      logMsg('선물을 장만했다. (인연을 만날 때 쓸 수 있다)', 'gold');
      return {text:'비단 손수건과 과일, 값은 나갔지만 쓸 데가 있다.', tone:''};
    });
  }

  if(hub==='state'){
    add('focus','국가 중점을 정한다','시대의 방향을 고른다 (행동 2)', 0, ()=>{
      return {text:'국가의 다음 중점을 고른다.', tone:'hist', modal:'nation'};
    });
    add('gov','관청에 청탁한다','돈과 인맥으로 일을 처리한다', 1.4, ()=>{
      const e = {check:{stat:'net', diff:25, success:{rel:{court:6}, wanted:3, fame:1}, fail:{wanted:8, honor:-1},
        successText:['인사가 웃으며 서류를 넘겨받았다.','서류가 책상 아래로 사라지고, 다른 서류가 올라왔다.','말없이 은근한 봉투가 오갔다.'],
        failText:['돈만 받고 모른 척했다.','서류는 반려되고 이름만 남았다.','문전에서 되돌아섰다.']}};
      return finish(pick(['관청의 뒷문을 두드렸다.','저녁 무렵 관아 뒤를 찾았다.','해 진 뒤에 담장 아래서 누군가를 만났다.']), applyEffects(e), '');
    });
    add('cause','시국에 참여한다','시대의 싸움에 몸을 둔다', 0.4, ()=>{
      const map = {
        joseon:{text:'향약과 상소에 이름을 올렸다.', e:{honor:3, rel:{people:3}, fame:1}},
        gae:{text:'개항 반대의 상소에 참여했다.', e:{honor:4, wanted:4, rel:{people:3}}},
        empire:{text:'의병에 총과 곡식을 보냈다.', e:{honor:5, wanted:6, flags:{independence:1}, risk:{p:.18,health:-12,text:'산길에서 순사와 마주쳐 크게 다쳤다.'}}},
        colonial:{text:'독립운동의 연락을 도왔다.', e:{honor:6, wanted:8, flags:{independence:1}, risk:{p:.2,health:-14,text:'연락망이 노출되어 헌병대에 끌려갔다.'}}},
        liberation:{text:'새 나라의 조직에 참여했다.', e:{fame:4, rel:{court:4}, honor:2}},
        industrial:{text:'노동자와 학생의 시위에 나섰다.', e:{honor:4, fame:3, wanted:5, rel:{people:4}}},
        modern:{text:'시민운동의 서명에 이름을 올렸다.', e:{fame:3, honor:3, rel:{people:4}}},
        ai:{text:'청년의 목소리에 힘을 보탰다.', e:{fame:3, honor:3, rel:{people:3}}}
      };
      const v = map[town] || map.modern;
      return finish(v.text, applyEffects(v.e), 'hist');
    });
    add('press','언론에 글을 쓴다','지략으로 여론을 만든다', 0.3, ()=>{
      const e = {check:{stat:'int', diff:27, success:{fame:3, money:1}, fail:{fame:-1, money:-0.3},
        successText:['글이 지면에 실리고 사람들 입에 올랐다.','편집장이 다음 원고를 청했다.','누군가 그 글을 베껴 붙였다.'],
        failText:['원고가 반려되고 돌아왔다.','지면은 다른 이야기로 채워졌다.','글이 짧아 뜻이 흐려졌다.']},
        risk:{p:['empire','colonial'].includes(town)?0.16:0.04, wanted:6, text:'글이 검열에 걸렸다.'}};
      return finish(pick(['원고지를 폈다.','새벽까지 한 문장을 고쳤다.','신문사 문을 두드렸다.']), applyEffects(e), '');
    });
    if(['gae','empire','colonial','liberation'].includes(town)){
      add('under','비밀 조직과 연계한다','은밀한 사람들을 돕는다', 1.2, ()=>{
        const e = {check:{stat:'net', diff:27, success:{honor:4, wanted:5, flags:{independence:1}, rel:{people:3}},
          fail:{wanted:10, health:-4}, successText:'암호를 맞추고 문을 통과했다.', failText:'미행에 붙잡힐 뻔했다.'},
          risk:{p:.12, health:-10, wanted:8, text:'조직의 거점이 습격당했다.'}};
        return finish('어두운 골목의 문을 두드렸다.', applyEffects(e), 'hist');
      });
    }
  }

  if(hub==='family'){
    add('rest','쉰다','집에서 몸을 돌본다', 0, ()=>{
      const p = applyEffects({health:ri(8,14)});
      return finish(pick(['마루에 누워 하루를 보냈다.','문을 닫고 저녁까지 잠들었다.','바람이 좋은 날, 마당에 앉아 해를 쬐었다.']), p, 'good');
    });
    add('together','가족과 시간을 보낸다','아이를 돌보고 어른을 모신다', 0, ()=>{
      const p = applyEffects({honor:1, childEdu:1, health:2});
      return finish(pick(['아이의 머리를 쓰다듬었다.','어른의 이야기를 끝까지 들었다.','식구들과 한 상에 앉아 밥을 나눴다.']), p, '');
    });
    add('teach','자녀를 가르친다','교육과 인성을 기른다', 1.2, ()=>{
      const c = pickChild();
      if(!c) return {text:'가르칠 자녀가 없다.', tone:'bad'};
      c.edu = (c.edu||0) + 2; c.affection = clamp((c.affection||50)+5,0,100);
      logMsg(`${c.name}의 교육이 늘었다. (${c.edu})`, 'good');
      return {text:`${c.name}과 마주 앉아 글을 가르쳤다.`, tone:'good'};
    });
    add('birth','아이를 기다린다','부부가 아이를 갖는다', 0, ()=>{
      if(!s.family.spouse) return {text:'배우자가 없다.', tone:'bad'};
      if(s.family.children.filter(c=>c.alive).length >= 4) return {text:'자녀가 이미 넷이다. 집안이 버거워진다.', tone:''};
      s.ap = 0;
      const c = tryBirth(false);
      if(c) return {text:`${c.name}, 새 생명이 태어났다. 가문에 사람이 늘었다.`, tone:'good'};
      return {text:'이번 달에는 아이가 생기지 않았다. 몸을 추슬렀다.', tone:''};
    });
    add('adopt','양자를 들인다','대를 이을 아이를 맞는다', 4, ()=>{
      if(s.family.children.filter(c=>c.alive).length) return {text:'이미 자녀가 있다.', tone:''};
      if(s.money < 4) return {text:'양자 비용이 모자란다.', tone:'bad'};
      const ok = rollStat('net', 25);
      if(!ok){ s.money -= 1.5; logMsg('양자 들이기를 알아보았으나 뜻대로 되지 않았다.', 'bad'); return {text:'집안 어른들이 난색을 보였다. 수고비만 나갔다.', tone:'bad'}; }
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
    add('will','유서와 족보를 정리한다','가문의 기록을 남긴다', 0.4, ()=>{
      s.flags.will = 1;
      return finish('족보의 여백에 이름을 적었다.', applyEffects({honor:3, fame:1}), 'gold');
    });
  }

  return acts;
}

function finish(text, parts, tone){
  return {text, parts, tone:tone||''};
}

function doAction(hub, id){
  const s = G.state;
  if(!s || s.ended) return {ok:false};
  if(s.pendingDeath) return {ok:false};
  const a = hubActions(hub).find(x=>x.id===id);
  if(!a) return {ok:false, msg:'그런 행동은 없다.'};
  // 안내용 행동: 행동력을 쓰지 않고 창만 연다.
  if(id==='figures') return {ok:true, text:'시대의 사람들', modal:'figures', silent:true};
  if(id==='focus') return {ok:true, text:'국가 중점', modal:'nation', silent:true};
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
  // 행동 사이 돌발 소식 (선택 없이 조용히 지나가는 사건)
  if(!res.modal && chance(0.16)){
    const re = pick(RANDOM_EVENTS);
    const mp = applyEffects(re.effects || {});
    logMsg(re.text, (re.effects && (re.effects.health<0 || re.effects.money<0)) ? 'bad' : '');
    if(mp.length) logMsg(mp.join(' · '), '');
  }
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
  if(ageNow > 45 && s.pc.gender==='m') return null;
  if(s.pc.gender==='f' && s.pc.age > 45) return null;
  const p = force ? 1 : 0.4;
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
  applyEffects({honor:2, health:-1});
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
    // 가문의 구원: 4년에 한 번, 돈이 있으면 위기를 넘긴다 (난이도 완화)
    const last = s.flags.lastRescue === undefined ? -99 : s.flags.lastRescue;
    if(s.year - last >= 4 && s.money >= 0.8){
      s.flags.lastRescue = s.year;
      s.money = Math.max(0, s.money - 0.8);
      s.pc.health = 24;
      logMsg('몸이 버티지 못했으나 가족이 약을 구해 왔다. 위기를 넘겼다. (건강 24)', 'hist');
      return;
    }
    s.pendingDeath = {cause:'병으로 몸이 다했다'};
    G.pendingDeath = s.pendingDeath;
  }
}
function naturalDeathRoll(){
  const s = G.state;
  const age = s.pc.age;
  if(age < 50) return;
  let p = Math.pow(age-49, 2)/130000;
  if(s.pc.health < 30) p += 0.012;
  if(s.pc.health < 15) p += 0.025;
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

function adoptHeir(){
  const s = G.state;
  if(!s || !s.pendingDeath) return {ok:false, msg:'아직 그때가 아니다.'};
  if(s.money < 4) return {ok:false, msg:'양자 비용이 모자란다.'};
  if(primeHeir().length) return {ok:false, msg:'이미 후계자가 있다.'};
  s.money -= 4;
  const gender = chance(0.5)?'m':'f';
  const old = s.year < 1945;
  const pool = gender==='m' ? (old?NAMES.maleOld:NAMES.maleModern) : (old?NAMES.femaleOld:NAMES.femaleModern);
  const given = pick(pool);
  const age = ri(8,16);
  const base = {}; STAT_ORDER.forEach(k=>{ base[k] = 16 + ri(0,14); });
  const child = {id:'k'+Date.now()+ri(0,999), name:given, given, gender, birthYear:s.year-age,
    alive:true, edu:ri(0,4), health:100, base, affection:50, trait:pick(NAMES.traits), adopted:true};
  s.family.children.push(child);
  logMsg(`대를 잇기 위해 ${given}${gender==='m'?' 군':' 양'}을(를) 양자로 들였다. (${age}세)`, 'hist');
  saveGame(true);
  return {ok:true, name:given, age};
}

function succeedWith(heirId){
  const s = G.state;
  if(!s.pendingDeath) return {ok:false, msg:'아직 죽지 않았다.'};
  const heir = s.family.children.find(c=>c.id===heirId && c.alive);
  if(!heir) return {ok:false, msg:'후계자를 고르시오.'};
  const age = childAge(heir);
  if(age < 6) return {ok:false, msg:'너무 어린 아이는 가문을 잇기 어렵다.'};

  const old = s.pc;
  const rec = s.chronicle[s.chronicle.length-1];
  rec.deathYear = s.year;
  rec.job = old.job ? old.job.name : '무직';
  rec.fame = old.fame;
  rec.honor = old.honor;
  rec.summary = summarizeLife(old);

  const st = childStats(heir);
  const inheritance = Math.max(0, s.money * 0.8);
  s.money = inheritance;
  s.debt = s.debt * 0.7;
  s.generation++;
  s.pc = {
    surname: old.surname,
    given: heir.given || heir.name,
    name: old.surname + (heir.given || heir.name),
    gender: heir.gender,
    birthYear: heir.birthYear,
    age: age,
    stats: st,
    health: clamp(84 + ri(-4,8), 45, 100),
    fame: Math.round(old.fame * 0.55 + 6),
    honor: Math.round(old.honor * 0.62 + 6),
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
function figureEncounter(){
  const s = G.state;
  const pool = FIGURES.filter(f=>figInEra(f) && figState(f.id).met && f.cities.includes(s.city));
  if(!pool.length) return null;
  const f = pick(pool);
  const fs = figState(f.id);
  fs.aff = clamp(fs.aff + 2, 0, 100);
  return f;
}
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

  // 생활비 (완화: 0.42 + 0.12 · 식량 0.14)
  const members = household();
  const living = 0.42 + 0.12*(members-1);
  const foodNeed = 0.14 * members;
  if(s.money >= living) s.money -= living;
  else { s.debt += (living - s.money)*0.8; s.money = 0; }
  if(s.food >= foodNeed) s.food -= foodNeed;
  else {
    const lack = foodNeed - s.food; s.food = 0;
    s.pc.health = clamp(s.pc.health - Math.round(lack*10), 0, 100);
    out.notices.push('먹을 것이 모자라 몸이 쇠했다. 장에서 곡식을 사야 한다.');
    logMsg('배를 곯았다. 건강이 떨어졌다.', 'bad');
  }

  // 수입
  if(s.pc.job){
    const nat = nationView();
    const pay = s.pc.job.pay * (1 + (s.pc.stats.net-20)*0.003) * (0.92 + nat.industry/500);
    s.money += pay;
  }
  if(s.family.spouse) s.money += 0.26;
  s.family.children.forEach(c=>{
    const a = s.year - c.birthYear;
    if(c.alive && a >= 14 && a <= 65) s.money += 0.16;
  });
  s.assets.forEach(a=>{ if(a.rent) s.money += a.rent; });
  if(s.stocks > 0){
    const drift = (Math.random()-0.5)*0.08;
    s.stocks = Math.max(0, s.stocks * (1+drift));
  }

  // 빚 이자 (완화)
  if(s.debt > 0){
    s.debt *= 1.012;
    if(s.debt > 150){
      s.assets.splice(0,1);
      s.debt *= 0.5;
      out.notices.push('빚에 눌려 자산 하나를 처분했다.');
    }
    if(s.debt > 300 && s.money < 1){
      s.ended = true; s.ending = 'bankrupt';
      out.ended = true;
      return out;
    }
  }

  // 건강
  if(s.pc.health < 100 && s.food > 0) s.pc.health = clamp(s.pc.health + 2.0, 0, 100);
  if(s.pc.age > 50) s.pc.health = clamp(s.pc.health - (s.pc.age-50)*0.035, 0, 100);
  if(s.pc.age > 66) s.pc.health = clamp(s.pc.health - 0.45, 0, 100);
  if(chance(0.022) && s.pc.health < 50){
    s.pc.health = clamp(s.pc.health - ri(3,7), 0, 100);
    out.notices.push('몸살이 났다. 몸이 무겁다.');
    logMsg('몸살이 났다. 약을 지어야 한다.', 'bad');
  }

  // 수배
  if(s.wanted > 0) s.wanted = clamp(s.wanted - 0.8, 0, 100);
  if(s.wanted >= 88 && ['empire','colonial','liberation'].includes(s.era) && chance(0.03)){
    s.pc.health = 0;
    s.pendingDeath = {cause:'체포되어 총살형을 당했다'};
    G.pendingDeath = s.pendingDeath;
    logMsg('헌병대에 끌려가 총살형을 당했다.', 'bad');
    return out;
  }
  if(s.wanted > 65 && chance(0.08)){
    s.ap = 0;
    s.pc.health = clamp(s.pc.health - 8, 0, 100);
    s.wanted = 22;
    s.money = Math.max(0, s.money - 1.0);
    out.notices.push('순사에게 붙잡혀 며칠 갇혔다. 돈을 물고 풀려났다.');
    logMsg('체포되어 유치장에서 며칠을 보냈다.', 'bad');
  }

  // 자녀 성장 및 출산
  if(s.month === 12) tryBirth(false);

  // 행동력 회복
  s.apMax = 3 + (s.pc.stats.vit >= 50 ? 1:0);
  s.ap = s.apMax;

  // 역사 이벤트
  const ev = HISTORY.find(x=>x.y === s.year && (x.m||1) === s.month && !s.seen.includes(x.id) && (!x.cond || x.cond(s)));
  if(ev){
    out.event = ev;
    G.pendingEvent = ev;
    s.pendingEventId = ev.id;
    s.statsLife.events++;
  }

  // 돌발 선택 이벤트 (시대별) — 역사 이벤트가 없을 때 자주, 같은 사건은 8년 뒤에 다시
  if(!out.event && chance(0.26)){
    if(!s.flashYear) s.flashYear = {};
    const pool = FLASH_EVENTS.filter(f=>(!f.eras || f.eras.includes(s.era)) && (s.year - (s.flashYear[f.id]===undefined?-99:s.flashYear[f.id]) >= 8));
    if(pool.length){
      const base = pick(pool);
      const fe = Object.assign({}, base, {y:s.year, m:s.month, era:s.era, id:base.id+'_'+s.year});
      fe.baseId = base.id;
      out.event = fe;
      G.pendingEvent = fe;
      s.pendingEventId = fe.id;
      s.flashYear[base.id] = s.year;
    }
  }

  // 자동 소소한 사건
  if(!out.event && chance(0.42)){
    const re = pick(RANDOM_EVENTS);
    const parts = applyEffects(re.effects || {});
    logMsg(re.text, (re.effects && (re.effects.health<0 || re.effects.money<0)) ? 'bad' : '');
    out.notices.push(re.text);
    if(parts.length) logMsg(parts.join(' · '), '');
  }

  // 사회 변화 소식
  if(!out.event && chance(0.3)){
    const pool = SOCIAL_EVENTS[s.era] || SOCIAL_EVENTS.modern;
    const se = pick(pool);
    const sp = applyEffects(se.effects || {});
    logMsg('세상 소식: ' + se.text, '');
    if(sp.length) logMsg(sp.join(' · '), '');
  }

  // 풍흉 표시 (3월에 그 해의 작황이 정해진다)
  if(s.month === 3 && !out.event){
    s.flags.harvest = chance(0.62) ? 1 : 0;
    s.flags.hunger = !s.flags.harvest && chance(0.4) ? 1 : 0;
  }

  // 인연의 안부
  if(!out.event && chance(0.08)){
    const f = figureEncounter();
    if(f){
      logMsg(`${f.name}이(가) 사람을 보내 안부를 물었다. (호감 +2)`, 'gold');
      out.notices.push(`${f.name}의 안부가 왔다.`);
    }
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
    const eff = Object.assign({}, choice.effects);
    parts = applyEffects(eff);
    extra = choice.outcome || '';
  } else if(choice.outcome){
    extra = choice.outcome;
  }
  if(choice.effects && choice.effects.fig){
    const fg = choice.effects.fig;
    const fs = figState(ev.figId || '');
    if(ev.figId && fs){
      fs.aff = clamp(fs.aff + (fg.aff||0), 0, 100);
      fs.trust = clamp(fs.trust + (fg.trust||0), 0, 100);
      fs.eventDone = true;
      parts.push(`호감 ${fg.aff>0?'+':''}${fg.aff||0} · 신뢰 ${fg.trust>0?'+':''}${fg.trust||0}`);
    }
  }
  if(ev.figId) figState(ev.figId).eventDone = true;
  if(choice.outcome) logMsg(choice.outcome, 'hist');
  if(parts.length) logMsg(parts.filter(Boolean).join(' · '), '');
  if(!s.seen.includes(ev.id)) s.seen.push(ev.id);
  s.pendingEventId = null;
  G.pendingEvent = null;
  checkDeath();
  saveGame(true);
  return {parts, extra, battle:G.pendingBattle, died:!!s.pendingDeath};
}

/* ---------------- 전투 ---------------- */
function startBattle(key){
  const cfg = BATTLES[key];
  if(!cfg) return;
  const s = G.state;
  const nat = nationView();
  const maxHp = Math.round(44 + s.pc.stats.vit*1.0 + s.pc.health*0.3 + (s.flags.weapon?12:0) + nat.defense*0.25);
  G.battle = {
    key, cfg, round:1, maxRounds:cfg.rounds,
    enemyMax: Math.round(cfg.power*1.45 + 14),
    enemyHp: Math.round(cfg.power*1.45 + 14),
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
  const nat = nationView();
  const mar = pc.stats.mar + (s.flags.weapon?6:0), int = pc.stats.int, vit = pc.stats.vit;
  let dmg = 0, self = 0, line = '';
  const enemyHit = () => Math.round(cfg.power*0.17 + rf(0,6) - vit*0.06 - nat.defense*0.03);

  if(tid==='charge'){
    dmg = Math.round(7 + mar*0.42 + rf(0,6));
    self = Math.round(4 + enemyHit()*0.7);
    line = `정면으로 돌격했다. 적에게 ${dmg}의 타격, 아군 피해 ${self}.`;
  } else if(tid==='flank'){
    const ok = chance(clamp(0.4 + (int - cfg.power)/100, 0.15, 0.88));
    if(ok){ dmg = Math.round(10 + mar*0.45 + int*0.2); self = Math.round(2 + rf(0,4)); line = `측면을 찔렀다. 적의 허를 찔러 ${dmg}의 피해.`; }
    else { dmg = Math.round(3 + mar*0.1); self = Math.round(5 + enemyHit()); line = '기습이 읽혔다. 오히려 반격을 받았다.'; }
  } else if(tid==='scheme'){
    const ok = chance(clamp(0.35 + (int - cfg.power)/90, 0.12, 0.9));
    if(ok){ dmg = Math.round(9 + int*0.6); self = Math.round(1 + rf(0,3)); line = `계략이 통했다. 적이 흐트러지며 ${dmg}의 피해.`; }
    else { dmg = Math.round(2 + int*0.1); self = Math.round(4 + enemyHit()); line = '계략이 간파당했다. 진형이 흔들렸다.'; }
  } else if(tid==='hold'){
    dmg = Math.round(3 + mar*0.1);
    self = Math.round(enemyHit()*0.4);
    b.playerHp = Math.min(b.playerMax, b.playerHp + Math.round(7 + vit*0.1));
    line = `방어하며 숨을 골랐다. 적에게 ${dmg}의 피해, 몸을 추슬렀다.`;
  } else if(tid==='flee'){
    if(chance(0.55)){ b.result='fled'; line='싸움을 피해 몸을 숨겼다.'; }
    else { self = Math.round(enemyHit()*1.1 + 3); line='도망치다 붙잡혔다.'; }
  }

  b.enemyHp = Math.max(0, b.enemyHp - dmg);
  b.playerHp = Math.max(0, b.playerHp - self);
  b.log.push({t: line, cls: self>dmg?'hit':'good'});

  if(b.result === 'fled'){ finishBattle('fled'); return; }
  if(b.enemyHp <= 0){ finishBattle('win'); return; }
  if(b.playerHp <= 0){ finishBattle('lose'); return; }
  b.round++;
  if(b.round > b.maxRounds){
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
    s.pc.health = clamp(s.pc.health - ri(3,8), 0, 100);
    b.loot = loot;
    logMsg(`${cfg.title} — 이겼다.`, 'good');
    const rewardParts = applyEffects(Object.assign({}, loot));
    if(rewardParts.length) logMsg(rewardParts.join(' · '), 'good');
  } else if(result==='lose'){
    s.statsLife.battlesLost++;
    s.pc.health = clamp(s.pc.health - ri(14,26), 0, 100);
    s.wanted = clamp(s.wanted + (s.era==='colonial'? 16 : 6), 0, 100);
    logMsg(`${cfg.title} — 패했다. 몸과 이름에 상처가 남았다.`, 'bad');
    if(chance(0.05)){ dieNow('전장에서 목숨을 잃었다'); }
  } else {
    logMsg(`${cfg.title} — 싸움을 피했다.`, '');
    applyEffects({fame:-2});
  }
  checkDeath();
  saveGame(true);
}

/* ---------------- 저장 / 불러오기 ---------------- */
const SAVE_KEY = 'gamun-chronicle-1864-v2';
const SAVE_KEY_OLD = 'gamun-chronicle-1864-v1';
function saveGame(silent){
  try{
    const s = G.state;
    if(!s) return;
    localStorage.setItem(SAVE_KEY, JSON.stringify({state:s, savedAt:Date.now()}));
  }catch(err){ if(!silent) console.warn('save failed', err); }
}
function hasSave(){
  try{ return !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_KEY_OLD)); }catch(e){ return false; }
}
function migrateState(st){
  if(!st) return st;
  if(!st.figs) st.figs = {};
  if(!st.nation) st.nation = {d:{stability:0,defense:0,industry:0}, powers:{}, factions:{}, focuses:{}};
  if(!st.statsLife.figures) st.statsLife.figures = 0;
  return st;
}
function loadGame(){
  try{
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_KEY_OLD);
    if(!raw) return false;
    const data = JSON.parse(raw);
    if(!data || !data.state) return false;
    G.state = migrateState(data.state);
    G.battle = null; G.pendingEvent = null; G.pendingDeath = G.state.pendingDeath || null;
    if(G.state.pendingEventId){
      const ev = HISTORY.find(x=>x.id === G.state.pendingEventId) || FLASH_EVENTS.find(x=>x.id === G.state.pendingEventId);
      if(ev) G.pendingEvent = ev;
      else G.state.pendingEventId = null;
    }
    return true;
  }catch(e){ return false; }
}
function clearSave(){ try{ localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY_OLD); }catch(e){} }

function exportSave(){
  const s = G.state;
  if(!s) return null;
  return JSON.stringify({state:s, savedAt:Date.now()});
}
function importSave(text){
  try{
    const data = JSON.parse(text);
    if(!data.state) return false;
    G.state = migrateState(data.state);
    saveGame(true);
    return true;
  }catch(e){ return false; }
}

/* ---------------- 엔딩 ---------------- */
function bestFigureEnding(){
  const s = G.state;
  let best = null, bestScore = -1;
  FIGURES.forEach(f=>{
    const fs = figState(f.id);
    if(bondTier(fs) >= 5 && bondScore(fs) > bestScore){ best = f; bestScore = bondScore(fs); }
  });
  return best;
}
function computeEnding(){
  const s = G.state;
  const honor = s.pc.honor, indep = s.flags.independence||0, pro = s.flags.proJapan||0;
  const wealth = s.money + s.stocks + s.assets.reduce((a,x)=>a+x.value,0);
  if(s.ending === 'bankrupt') return {id:'bankrupt', title:'가문의 파산', text:'빚이 이름을 삼켰다. 가문의 문패는 내려지고, 사람들은 오래도록 그 이름을 잊지 않았다.'};
  const bf = bestFigureEnding();
  if(bf && bf.ending) return Object.assign({id:bf.ending.id, figure:bf.name}, bf.ending);
  if(indep >= 4 && honor >= 60) return Object.assign({id:'independence'}, EPILOGUE.independence);
  if(pro >= 4 && honor < 45) return Object.assign({id:'proJapan'}, EPILOGUE.proJapan);
  if(wealth >= 70) return Object.assign({id:'rich'}, EPILOGUE.rich);
  if(honor >= 70) return Object.assign({id:'honorHigh'}, EPILOGUE.honorHigh);
  return Object.assign({id:'normal'}, EPILOGUE.normal);
}

/* ---------------- 디버그/테스트 API ---------------- */
window.__game = {
  G,
  newGame,
  travelTo,
  cityAvailable,
  locsFor,
  tick,
  nextMonth,
  skipToEvent,
  hubActions,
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
  figList,
  figAct,
  figState,
  primeHeir,
  adoptHeir,
  household,
  checkDeath,
  summarizeLife,
  bondTier,
  nationView,
  chooseFocus,
  FIGURES,
  FLASH_EVENTS,
  get state(){ return G.state; },
  setState(st){ G.state = st; }
};
