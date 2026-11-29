/* ==========================================================================
   ui.js — 화면 · 핵심 메뉴 · 인물 · 국가 정세 · 모달
   ========================================================================== */

const UI = {
  create:{
    surname:'이', given:'', origin:'yangban', gender:'m', age:22,
    alloc:{int:4, mar:4, trd:4, net:4, vit:4}
  },
  current:null,
  lastEvent:null,

  /* ---------- 공통 ---------- */
  esc(s){
    return String(s===undefined||s===null?'':s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  },
  season(){
    const m = G.state ? G.state.month : 3;
    if(m>=3 && m<=5) return '봄';
    if(m>=6 && m<=8) return '여름';
    if(m>=9 && m<=11) return '가을';
    return '겨울';
  },
  placeName(t){
    const d = LOC_TYPES[t];
    return d ? (d.names[G.state.era] || d.names.modern) : t;
  },
  placeDesc(t){
    const d = LOC_TYPES[t];
    return d ? (d.desc[G.state.era] || '') : '';
  },
  theme(eraId){
    const e = ERA_MAP[eraId];
    document.body.dataset.theme = e ? e.theme : 'joseon';
    document.body.dataset.era = eraId || 'joseon';
    const meta = document.querySelector('meta[name=theme-color]');
    if(meta){
      const colors = {joseon:'#efe3cb',gae:'#e6dfd1',empire:'#e9e0ca',colonial:'#191510',liberation:'#cfc7b2',industrial:'#f0e6d0',modern:'#080f1c',ai:'#04070f'};
      meta.setAttribute('content', colors[eraId]||'#efe3cb');
    }
  },

  /* ---------- 시작 화면 ---------- */
  renderStart(){
    G.state = null; UI.current = null;
    UI.theme('joseon');
    document.getElementById('hud').style.display = 'none';
    document.querySelector('.actionbar').style.display = 'none';
    document.querySelector('.nav').style.display = 'none';
    const has = hasSave();
    const view = document.getElementById('view');
    const eras = ERAS.map(e=>`
      <div class="tl-item">
        <div class="ty">${e.from} — ${e.to}</div>
        <div class="tt">${e.name}</div>
        <div class="td">${e.tagline}</div>
      </div>`).join('');
    view.innerHTML = `
      <div class="create">
        <div class="create-head">
          <div class="ck">A FAMILY CHRONICLE · 1864 — 2026</div>
          <h1>가문의 세기</h1>
          <p>조선 후기 1864년, 이름 하나로 시작한다.<br>다섯 개의 메뉴로 살아가고, 시대의 인물과 인연을 맺는다.<br>162년의 국운과 가문의 운명이 함께 흐른다.</p>
        </div>
        <div style="display:flex;gap:7px;margin:2px 0 10px">
          <button class="btn primary" data-ui="create" style="flex:2">새 가문 시작 ▸</button>
          ${has?'<button class="btn" data-ui="continue" style="flex:1">이어하기</button>':'<button class="btn ghost" data-ui="help" style="flex:1">도움말</button>'}
        </div>
        <p class="note">이제 난이도는 한결 부드럽다. 초기 자금과 식량이 넉넉하고, 빚과 질병의 압박도 줄었다. 배우자를 얻고 자녀를 키우면 가문은 이어진다. 매달 자동 저장된다.</p>
        <div class="create-step" style="margin-top:12px">
          <div class="cs-n">THE TIMES</div>
          <h3>지나갈 여덟 개의 시대</h3>
          <div class="timeline">${eras}</div>
        </div>
        <div class="create-step">
          <div class="cs-n">HOW TO PLAY</div>
          <h3>다섯 개의 메뉴, 하나의 시대</h3>
          <div class="list">
            <div class="row"><div><div class="rn">생업 · 수련 · 교류 · 정세 · 가문</div><div class="rd">장소 열네 곳 대신 다섯 개의 핵심 메뉴로 움직인다.</div></div></div>
            <div class="row"><div><div class="rn">시대의 인물</div><div class="rd">흥선대원군부터 김구, 박정희, 정주영까지. 만나고 선물하고 함께 움직여 인연을 쌓는다.</div></div></div>
            <div class="row"><div><div class="rn">국가 정세</div><div class="rd">안정도·국방·산업과 열강의 영향력, 그리고 국가 중점을 고른다.</div></div></div>
          </div>
        </div>
        <p class="center small dim" style="margin-top:14px">1864년 3월 · 한성 · 162년의 기록</p>
      </div>`;
  },

  /* ---------- 캐릭터 생성 ---------- */
  renderCreate(){
    UI.theme('joseon');
    document.getElementById('hud').style.display = 'none';
    document.querySelector('.actionbar').style.display = 'none';
    const c = UI.create;
    const origin = ORIGINS[c.origin];
    const used = STAT_ORDER.reduce((a,k)=>a+c.alloc[k],0);
    const pool = 24 - used;
    const origins = Object.values(ORIGINS).map(o=>`
      <button class="origin ${c.origin===o.id?'on':''}" data-cr="origin:${o.id}">
        <b>${o.name}</b>
        <small>${o.tag} · ${o.desc}</small>
        <span class="ob">${o.bonus}</span>
      </button>`).join('');
    const rows = STAT_ORDER.map(k=>{
      const base = 16 + c.alloc[k] + (origin.mods[k]||0);
      return `
        <div class="alloc">
          <span class="sn">${STAT_LABELS[k]}</span>
          <div class="bar"><i style="width:${clamp(base,0,100)}%"></i></div>
          <button class="mbtn" data-cr="alloc:${k}:-1">−</button>
          <span class="av">${base}</span>
          <button class="mbtn" data-cr="alloc:${k}:1">+</button>
        </div>`;
    }).join('');
    document.getElementById('view').innerHTML = `
      <div class="create">
        <div class="create-head" style="padding-top:8px">
          <div class="ck">1864 · 高宗 元年</div>
          <h1>한 사람의 시작</h1>
          <p>이름과 신분, 그리고 타고난 재주를 정하십시오.<br>이 선택이 162년 가문의 출발점이 된다.</p>
        </div>
        <div class="create-step">
          <div class="cs-n">01 · 이름</div>
          <h3>누구로 태어나는가</h3>
          <div class="field">
            <label>성<input id="cr-surname" maxlength="2" value="${UI.esc(c.surname||'이')}"></label>
            <label>이름<input id="cr-given" maxlength="6" placeholder="예: 도현" value="${UI.esc(c.given||'')}"></label>
            <button class="btn ghost small" data-cr="random" style="align-self:flex-end">무작위</button>
          </div>
          <div class="seg">
            <button class="${c.gender==='m'?'on':''}" data-cr="gender:m">남성</button>
            <button class="${c.gender==='f'?'on':''}" data-cr="gender:f">여성</button>
          </div>
          <div class="field" style="margin-bottom:0">
            <label>나이<input id="cr-age" type="number" min="16" max="35" value="${c.age}"></label>
            <label style="flex:2">한 줄 소개<div class="small dim" style="padding-top:7px">1864년 봄, 한성에서 삶이 시작된다.</div></label>
          </div>
        </div>
        <div class="create-step">
          <div class="cs-n">02 · 신분</div>
          <h3>어떤 집안에 태어나는가</h3>
          <div class="origins">${origins}</div>
        </div>
        <div class="create-step">
          <div class="cs-n">03 · 재주</div>
          <h3>타고난 능력치 <span class="small dim">(남은 포인트 <b id="cr-pool">${pool}</b>)</span></h3>
          ${rows}
          <p class="note">능력치는 지략·무예·상술·인맥·체력. 판정은 이 값과 난이도의 차이로 결정된다. 실패는 부상·수배·손실로 돌아온다.</p>
          <p class="note" style="border-color:var(--good)">출신에 따라 시작 자금·명성·명예가 다르다. 초기 자금은 넉넉하게 조정되었다.</p>
        </div>
        <div style="display:flex;gap:6px;margin-top:4px">
          <button class="btn ghost" data-ui="start" style="flex:0 0 90px">← 뒤로</button>
          <button class="btn primary" data-cr="start" style="flex:1" ${pool<0?'disabled':''}>이 삶을 시작한다 ▸</button>
        </div>
      </div>`;
  },

  randomName(){
    const c = UI.create;
    const surname = pick(NAMES.surname);
    const given = c.gender==='m' ? pick(NAMES.maleOld) : pick(NAMES.femaleOld);
    const s = document.getElementById('cr-surname');
    const g = document.getElementById('cr-given');
    if(s) s.value = surname;
    if(g) g.value = given;
    Sound.play('page');
  },

  startFromCreate(){
    const c = UI.create;
    const surname = (document.getElementById('cr-surname')||{}).value || '이';
    const given = ((document.getElementById('cr-given')||{}).value || '').trim();
    const age = clamp(parseInt((document.getElementById('cr-age')||{}).value||'22',10)||22, 16, 35);
    if(!given){
      UI.toast('이름을 입력하십시오.', 'bad');
      document.getElementById('cr-given') && document.getElementById('cr-given').focus();
      return;
    }
    const stats = {};
    STAT_ORDER.forEach(k=>{ stats[k] = 16 + c.alloc[k]; });
    newGame({surname, given, gender:c.gender, origin:c.origin, age, stats});
    UI.render();
    Sound.play('good');
    UI.firstSteps();
  },

  firstSteps(){
    const s = G.state;
    const origin = ORIGINS[s.pc.originId || 'yangban'] || null;
    const prologue = {
      yangban:'아버지의 빚과 집안의 족보 한 장이 남았다. 누구는 그것을 자존심이라 부르고, 누구는 그것을 사치라 부른다.',
      jungin:'왜관의 문 좁은 틈으로 세상이 보였다. 말을 아는 것이 이 시대의 마지막 재산이었다.',
      sangmin:'등짐을 지고 걸으면 등이 아프고, 값을 모르면 손해를 본다. 거리에서 자란 몸은 그것을 먼저 배웠다.',
      nobi:'이름은 불렸으나 족보에는 없었다. 다만 목숨 하나는 누구의 것이 아니었다.'
    };
    const body = `
      <div class="event-art"><span class="glyph">始</span><span class="yr">1864</span></div>
      <p class="ev-text">1864년 봄, 대원군이 경복궁을 다시 세우고 세상의 값이 다시 매겨지던 때. <em>${UI.esc(s.pc.name)}</em>, ${s.pc.age}살의 이름이 이제 이 밖에 던져진다. ${prologue[origin?origin.id:'sangmin']||''}</p>
      <p class="ev-text">한 달에 <em>행동 3회</em>. 다섯 개의 메뉴에서 살 길을 고집어내고, <em>다음 달</em>을 누를 때 세상과 역사가 함께 흐른다.</p>
      <div class="list">
        <div class="row"><div><div class="rn">① 생업 · 수련</div><div class="rd">일하고 벌고, 몸과 머리를 기른다. 돈과 건강이 삶의 바닥이다.</div></div></div>
        <div class="row"><div><div class="rn">② 교류 · 인연</div><div class="rd">시대의 인물을 만나 호감과 신뢰를 쌓는다. 인연은 자금과 기회가 된다.</div></div></div>
        <div class="row"><div><div class="rn">③ 정세 · 국가 중점</div><div class="rd">안정도·국방·산업과 열강의 판도가 당신의 선택에 따라 움직인다.</div></div></div>
        <div class="row"><div><div class="rn">④ 가문</div><div class="rd">혼인하고 자녀를 가르친다. 죽으면 자녀가 가문을 잇는다.</div></div></div>
      </div>`;
    UI.open({kicker:'첫걸음', title:'가문의 첫 장', body, foot:'<button class="btn primary" data-ui="close">시작한다</button>'});
  },

  /* ---------- 메인 렌더 ---------- */
  render(){
    const s = G.state;
    window.scrollTo(0,0);
    if(!s){ UI.renderStart(); return; }
    UI.theme(s.era);
    document.getElementById('hud').style.display = '';
    document.querySelector('.actionbar').style.display = '';
    document.querySelector('.nav').style.display = '';
    UI.renderHUD();
    UI.renderStage();
  },

  snapshot(){
    const s = G.state; if(!s) return null;
    return {money:s.money, food:s.food, health:s.pc.health, fame:s.pc.fame, honor:s.pc.honor};
  },
  flash(){
    document.body.classList.remove('scene-flash');
    void document.body.offsetWidth;
    document.body.classList.add('scene-flash');
    setTimeout(()=>document.body.classList.remove('scene-flash'), 760);
  },

  renderHUD(){
    const s = G.state;
    const e = ERA_MAP[s.era];
    document.getElementById('hud-era').textContent = e.name;
    document.getElementById('hud-date').textContent = `${s.year}년 ${s.month}월`;
    const apEl = document.getElementById('hud-ap');
    apEl.textContent = `행동 ${s.ap}/${s.apMax}`;
    apEl.classList.toggle('empty', s.ap <= 0);
    document.getElementById('hud-gen').textContent = `${s.generation}대`;
    document.getElementById('hud-name').textContent = s.pc.name;
    document.getElementById('hud-age').textContent = `${s.pc.age}세`;
    document.getElementById('hud-job').textContent = s.pc.job ? s.pc.job.name : '무직';
    document.getElementById('brand-sub').textContent = `${s.year} · ${e.name}`;
    document.getElementById('brand-seal').innerHTML = `<span>${s.pc.surname.slice(0,1)}</span>`;

    const prev = UI._prevSnap;
    const cur = UI.snapshot();
    const mark = (d, txt, threshold) => {
      if(!prev || Math.abs(d) < (threshold||0.005)) return '';
      return `<em class="delta ${d>0?'up':'down'}">${txt}</em>`;
    };
    const dMoney = prev ? s.money - prev.money : 0;
    const dFood = prev ? s.food - prev.food : 0;
    const dHealth = prev ? s.pc.health - prev.health : 0;
    const dFame = prev ? s.pc.fame - prev.fame : 0;
    const dHonor = prev ? s.pc.honor - prev.honor : 0;
    const pop = (d, t) => d>t ? 'pop-up' : (d<-t ? 'pop-down' : '');
    const chips = [
      {i:'자금', v:moneyCompact(s.money), cls: s.money < 2 ? 'low':'', d: mark(dMoney, (dMoney>0?'+':'−')+moneyCompact(Math.abs(dMoney)), 0.01), pop: pop(dMoney,0.01)},
      {i:'식량', v:Math.floor(s.food)+'가마', cls: s.food < 2 ? 'low':'', d: mark(dFood, (dFood>0?'+':'')+Math.round(dFood)+'가마', 0.4), pop: pop(dFood,0.4)},
      {i:'건강', v:Math.round(s.pc.health), cls: s.pc.health < 30 ? 'low':'high', d: mark(dHealth, (dHealth>0?'+':'')+Math.round(dHealth), 0.4), pop: pop(dHealth,0.4)},
      {i:'명성', v:Math.round(s.pc.fame), cls:'', d: mark(dFame, (dFame>0?'+':'')+Math.round(dFame), 0.4), pop: pop(dFame,0.4)},
      {i:'명예', v:Math.round(s.pc.honor), cls: s.pc.honor < 20?'low':'', d: mark(dHonor, (dHonor>0?'+':'')+Math.round(dHonor), 0.4), pop: pop(dHonor,0.4)},
      {i:'수배', v:Math.round(s.wanted), cls: s.wanted > 0 ? 'warn':'', d:'', pop:''},
      {i:'부채', v: s.debt > 0 ? moneyCompact(s.debt) : '—', cls: s.debt > 0 ? 'warn':'', d:'', pop:''},
      {i:'인연', v: (s.statsLife.figures||0) + '명', cls:'', d:'', pop:''}
    ];
    document.getElementById('resbar').innerHTML = chips.map(c=>
      `<div class="chip ${c.cls} ${c.pop}"><i>${c.i}</i><b>${c.v}</b>${c.d||''}</div>`
    ).join('');
    UI._prevSnap = cur;
    const nb = document.getElementById('btn-next');
    if(nb){
      nb.classList.toggle('ready', s.ap <= 0 && !s.ended);
      nb.textContent = '다음 달 ▸';
    }
  },

  renderNationPanel(){
    const v = nationView();
    const bar = (label,val,cls)=>`
      <div class="natbar ${cls||''}">
        <div class="nb-t"><span>${label}</span><b>${val}</b></div>
        <div class="bar"><i style="width:${val}%"></i></div>
      </div>`;
    const powers = v.powers.map(p=>`
      <div class="power">
        <span class="pn">${UI.esc(p.name)}</span>
        <div class="bar"><i style="width:${p.pct}%"></i></div>
        <b>${p.pct}</b>
      </div>`).join('');
    const focusTxt = v.focused
      ? (v.focuses.find(f=>f.id===v.focused)||{}).name || '완료'
      : '미정 · 정세에서 고른다 (행동 2)';
    return `
      <section class="nation" aria-label="국가 정세">
        <div class="nation-head">
          <div class="nh-left">
            <div class="nh-k">국가 정세 · NATIONAL SITUATION</div>
            <div class="nh-t">${UI.esc(v.name)} <span>${UI.esc(v.ruler)}</span></div>
          </div>
          <button class="btn ghost small" data-ui="nation">판도 ▸</button>
        </div>
        <div class="nat-grid">
          ${bar('안정도', v.stability, v.stability<35?'bad':'')}
          ${bar('국방', v.defense, '')}
          ${bar('산업', v.industry, 'good')}
        </div>
        <div class="powers">${powers}</div>
        <div class="focus-line ${v.focused?'done':''}">
          <span>국가 중점</span><b>${UI.esc(focusTxt)}</b>
        </div>
      </section>`;
  },

  renderStage(){
    const s = G.state;
    const view = document.getElementById('view');
    const city = CITIES[s.city] || CITIES.hanseong;
    const cname = city.names[s.era] || city.key;
    const e = ERA_MAP[s.era];
    const tags = [
      `${UI.season()}`,
      s.pc.job ? s.pc.job.name : '무직',
      `가족 ${household()}명`
    ];
    if(s.wanted > 30) tags.push('수배 중');
    if(s.debt > 0) tags.push('빚 '+moneyShort(s.debt));
    const nextH = HISTORY.find(x=>!s.seen.includes(x.id) && (x.y > s.year || (x.y===s.year && (x.m||1) > s.month)) && (!x.cond || x.cond(s)));
    if(nextH) tags.push(`다음 역사 ${nextH.y} · ${nextH.title}`);
    const warns = [];
    if(s.food < 2) warns.push('식량이 거의 없다 · 생업에서 곡식을 사라');
    if(s.money < 1) warns.push('자금이 바닥났다 · 생업에서 일하라');
    if(s.pc.health < 35) warns.push('건강이 위태롭다 · 수련에서 치료하라');
    if(s.debt > 0) warns.push('빚에 이자가 붙는다');

    const hubs = HUBS.map(h=>{
      const n = hubActions(h.id).length;
      return `<button class="hub" data-hub="${h.id}">
        <span class="hglyph">${h.glyph}</span>
        <span class="hbody">
          <span class="hn">${UI.esc(hubName(h.id))}</span>
          <span class="hd">${UI.esc(h.desc)}</span>
        </span>
        <span class="hcount">${n}</span>
      </button>`;
    }).join('');

    const figs = figList();
    const shown = figs.slice(0,4);
    const figCards = shown.map(f=>`
      <button class="figcard ${f.met?'met':''}" data-fig="${f.id}">
        <span class="fglyph">${f.glyph}</span>
        <span class="fbody">
          <span class="fname">${UI.esc(f.name)} <em>${UI.esc(f.tierName)}</em></span>
          <span class="fsub">${UI.esc(f.title)} · ${f.here?'이 도시':'외지'}</span>
          <span class="bondbar"><i style="width:${f.score}%"></i></span>
        </span>
      </button>`).join('');

    const logs = s.log.slice(0,8).map(l=>`
      <div class="jentry ${l.tone}"><span class="jt">${l.d}</span>${UI.esc(l.text)}</div>
    `).join('');

    view.innerHTML = `
      <section class="hero" data-glyph="${city.glyph}">
        <div class="hero-kicker">${e.name} · ${UI.season()} · ${s.generation}대</div>
        <h1>${UI.esc(cname)}</h1>
        <p>${UI.esc(city.desc[s.era] || '')}</p>
        <div class="hero-tags">${tags.map(t=>`<span class="tag">${UI.esc(t)}</span>`).join('')}${warns.map(t=>`<span class="tag hero-warn">${UI.esc(t)}</span>`).join('')}</div>
      </section>
      ${UI.renderNationPanel()}
      <div class="section-head"><h2>핵심 메뉴</h2><span>${e.tagline}</span><div class="rule"></div></div>
      <div class="hubs">${hubs}</div>
      <div class="section-head"><h2>시대의 인연</h2><span>${figs.filter(f=>f.met).length}명과 만남</span><div class="rule"></div></div>
      <div class="figs">${figCards || '<div class="jentry fade">이 시대에 만날 수 있는 인물이 아직 없다.</div>'}</div>
      <div class="section-head"><h2>기록</h2><span>${s.year}.${String(s.month).padStart(2,'0')}</span><div class="rule"></div></div>
      <div class="journal"><div class="jtitle">최근의 일</div>${logs || '<div class="jentry fade">아직 아무 일도 일어나지 않았다.</div>'}</div>
    `;
  },

  /* ---------- 모달 ---------- */
  open(opts){
    const toast = document.getElementById('toast');
    if(toast) toast.innerHTML = '';
    const root = document.getElementById('modal-root');
    root.classList.add('open');
    document.body.classList.add('modal-open');
    root.innerHTML = `
      <div class="overlay" data-ui="overlay">
        <div class="sheet ${opts.wide?'wide':''}" role="dialog" aria-modal="true">
          <div class="sheet-head">
            <div style="min-width:0">
              ${opts.kicker?`<div class="sh-k">${UI.esc(opts.kicker)}</div>`:''}
              <h3>${opts.title||''}</h3>
              ${opts.sub?`<p>${opts.sub}</p>`:''}
            </div>
            ${opts.noClose?'':'<button class="sheet-close" data-ui="close" aria-label="닫기">✕</button>'}
          </div>
          <div class="sheet-body">${opts.body||''}</div>
          ${opts.foot!==null?`<div class="sheet-foot">${opts.foot||'<button class="btn ghost" data-ui="close">닫기</button>'}</div>`:''}
        </div>
      </div>`;
    root.querySelector('.sheet-body').scrollTop = 0;
  },
  close(){
    const root = document.getElementById('modal-root');
    root.classList.remove('open');
    document.body.classList.remove('modal-open');
    root.innerHTML = '';
    UI.current = null;
  },

  toast(msg, tone){
    if(!msg) return;
    const wrap = document.getElementById('toast');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    if(tone==='bad') el.style.background = 'var(--bad)', el.style.color = '#fff';
    if(tone==='good') el.style.background = 'var(--good)', el.style.color = '#fff';
    wrap.appendChild(el);
    setTimeout(()=>{ el.remove(); }, 3000);
  },

  /* ---------- 핵심 메뉴(허브) ---------- */
  openHub(hub){
    const s = G.state;
    if(!s) return;
    UI.current = {kind:'hub', hub};
    const acts = hubActions(hub);
    const money = s.money;
    const body = acts.map(a=>{
      const afford = !a.cost || money >= a.cost;
      const need = a.id==='focus' ? 2 : 1;
      const free = (a.id==='figures' || a.id==='focus');
      const dis = (!afford || s.ap < (a.id==='figures'?1:need)) ? 'disabled' : '';
      const cost = a.costLabel || (a.cost ? moneyText(a.cost) : '무료');
      return `<button class="act" data-do="${hub}:${a.id}" ${dis}>
        <div><div class="an">${a.name}</div><div class="ad">${a.desc}</div></div>
        <div class="ac">${afford?cost:'<span class="bad">부족</span>'}<span class="cost">${free?(a.id==='focus'?'행동 2':'창 열기'):'행동 1'}</span></div>
      </button>`;
    }).join('');
    const extra = hub==='state' ? `<p class="note mt8">국가 중점을 정하면 안정도·국방·산업과 열강의 판도가 움직인다. 시대마다 한 번씩 고를 수 있다.</p>` : '';
    const extra2 = hub==='social' ? `<p class="note mt8">인연은 호감과 신뢰로 깊어진다. 지인·친한 사이·동지·각별한 인연마다 열리는 것이 다르다.</p>` : '';
    UI.open({
      kicker:`${cityName(s.city)} · ${hubName(hub)}`,
      title: hubName(hub),
      sub: HUB_MAP[hub] ? HUB_MAP[hub].desc : '',
      body: `<div class="note">${moneyText(s.money)} 보유 · 행동 ${s.ap}/${s.apMax}</div>${body}${extra}${extra2}`,
      foot:'<button class="btn ghost" data-ui="close">나가기</button>'
    });
  },

  refreshPlace(){
    if(UI.current && UI.current.kind==='hub'){
      UI.openHub(UI.current.hub);
    }
  },

  /* ---------- 역사 인물 ---------- */
  openFigures(){
    const s = G.state;
    const list = figList();
    const body = list.map(f=>`
      <button class="figrow ${f.met?'met':''}" data-fig="${f.id}">
        <div class="fglyph">${f.glyph}</div>
        <div class="fmain">
          <div class="fname">${UI.esc(f.name)} <span class="pill">${f.tierName}</span> ${f.here?'':'<span class="pill">외지</span>'}</div>
          <div class="fsub">${UI.esc(f.title)} · ${UI.esc(f.field)} · ${f.here?'이 도시에 있음':UI.esc(cityName(f.city)+'에 있음')}</div>
          <div class="bondbar"><i style="width:${f.score}%"></i></div>
          <div class="fstats">호감 ${f.aff} · 신뢰 ${f.trust}${f.met?'':' · 아직 만나지 못함'}</div>
        </div>
      </button>`).join('');
    UI.open({
      kicker:'교류 · 시대의 사람들', title:'역사 인물',
      sub:`${ERA_MAP[s.era].name} · ${s.year}년에 만날 수 있는 사람들`,
      wide:true,
      body:`<div class="figlist">${body || '<p class="note">이 시대에 만날 수 있는 인물이 없다.</p>'}</div>
        <p class="note mt12">만나고, 이야기하고, 선물하고, 함께 움직이면 인연이 깊어진다. 인연이 깊으면 자금·관직·사업 기회와 전용 사건이 열리고, 마지막 엔딩도 달라진다.</p>`,
      foot:'<button class="btn ghost" data-ui="close">닫기</button>'
    });
  },

  openFigure(id){
    const s = G.state;
    const f = FIG_MAP[id];
    if(!f) return;
    const fs = figState(id);
    const lastLine = fs.lastLine ? `
        <div class="fig-voice"><p>“${UI.esc(fs.lastLine)}”</p><span class="fv-who">— ${UI.esc(f.name)}</span></div>` : '';
    const fv = figList().find(x=>x.id===id) || {};
    const tier = bondTier(fs);
    const bondText = tier>=2 ? f.bond[Math.min(tier-2,3)] : (fs.met ? '아직 서로를 알아 가는 중이다.' : '만나지 못했다.');
    const here = f.cities.includes(s.city);
    const canMeet = s.ap >= 1;
    const cost = '0.6';
    const acts = [];
    if(!fs.met){
      acts.push(`<button class="act" data-fig-act="${id}:meet" ${here&&canMeet?'':'disabled'}>
        <div><div class="an">찾아가 만난다</div><div class="ad">첫인사를 나누고 인연을 시작한다.</div></div>
        <div class="ac">무료<span class="cost">행동 1</span></div></button>`);
    } else {
      acts.push(`<button class="act" data-fig-act="${id}:talk" ${here&&canMeet?'':'disabled'}>
        <div><div class="an">이야기를 나눈다</div><div class="ad">호감과 신뢰를 조금씩 쌓는다.</div></div>
        <div class="ac">무료<span class="cost">행동 1</span></div></button>`);
      acts.push(`<button class="act" data-fig-act="${id}:gift" ${here&&s.money>=0.6?'':'disabled'}>
        <div><div class="an">선물을 드린다</div><div class="ad">${UI.esc(f.like)}을(를) 좋아한다.</div></div>
        <div class="ac">${moneyText(0.6)}<span class="cost">행동 1</span></div></button>`);
      acts.push(`<button class="act" data-fig-act="${id}:joint" ${here&&canMeet?'':'disabled'}>
        <div><div class="an">함께 움직인다</div><div class="ad">공동 행동. 신뢰가 크게 오르고 시대에 따라 위험이 따른다.</div></div>
        <div class="ac">무료<span class="cost">행동 1</span></div></button>`);
      if(fv.canSupport) acts.push(`<button class="act" data-fig-act="${id}:support">
        <div><div class="an">도움을 청한다</div><div class="ad">${UI.esc(f.support.text)}</div></div>
        <div class="ac">후원<span class="cost">자금 지원</span></div></button>`);
      if(fv.canOpp) acts.push(`<button class="act" data-fig-act="${id}:opportunity">
        <div><div class="an">기회를 청한다</div><div class="ad">${UI.esc(f.opportunity.text)}</div></div>
        <div class="ac">기회<span class="cost">동지 이상</span></div></button>`);
      if(fv.canEvent) acts.push(`<button class="act" data-fig-act="${id}:event">
        <div><div class="an">인연의 사건</div><div class="ad">${UI.esc(f.event.title)} — 그 사람과 얽힌 갈림길.</div></div>
        <div class="ac">사건<span class="cost">친한 사이 이상</span></div></button>`);
    }
    UI.open({
      kicker:`${f.eras.map(x=>ERA_MAP[x].name).join(' · ')} · ${f.field}`,
      title:`${UI.esc(f.name)} <span class="pill">${UI.esc(f.title)}</span>`,
      sub:`${UI.esc(f.intro)}`,
      body:`
        <div class="fig-hero"><span class="fglyph big">${f.glyph}</span>
          <div>
            <div class="fig-tier">${BOND_TIERS[tier].name} ${fs.met?`<span class="dim small">· 호감 ${Math.round(fs.aff)} · 신뢰 ${Math.round(fs.trust)}</span>`:''}</div>
            <div class="bondbar big"><i style="width:${Math.round(bondScore(fs))}%"></i></div>
            <div class="small dim">${UI.esc(bondText)}</div>
          </div>
        </div>
        ${lastLine}
        <div class="kv mt12">
          <div class="k"><i>성향</i><b style="font-size:12px">${UI.esc(f.like)}</b></div>
          <div class="k"><i>활동</i><b style="font-size:12px">${f.y[0]}—${f.y[1]}</b></div>
        </div>
        <p class="note">${UI.esc(f.perk)}</p>
        ${here?'':'<p class="note warn">'+UI.esc(f.name)+'은(는) 지금 '+UI.esc(cityName(f.cities[0]))+'에 있다. 지도에서 이동해야 만날 수 있다.</p>'}
        ${acts.join('')}
        <div class="divider"></div>
        <p class="note">인연 등급: 면식 → 지인(25) → 친한 사이(45) → 동지(65) → 각별한 인연(85)</p>
      `,
      foot:`<button class="btn ghost" data-ui="figures">목록으로</button><button class="btn ghost" data-ui="close">닫기</button>`
    });
    UI.current = {kind:'figure', id};
  },

  /* ---------- 국가 정세 ---------- */
  openNation(){
    const s = G.state;
    const v = nationView();
    const natRow = (label,val,cls)=>`
      <div class="natrow"><span>${label}</span>
        <div class="bar ${cls||''}"><i style="width:${val}%"></i></div><b>${val}</b></div>`;
    const powers = v.powers.map(p=>`
      <div class="natrow"><span>${UI.esc(p.name)}</span>
        <div class="bar gold"><i style="width:${p.pct}%"></i></div><b>${p.pct}</b></div>`).join('');
    const factions = v.factions.map(p=>`
      <div class="natrow"><span>${UI.esc(p.name)}</span>
        <div class="bar"><i style="width:${p.pct}%"></i></div><b>${p.pct}</b></div>`).join('');
    const focuses = v.focuses.map(f=>`
      <div class="focuscard ${f.done?'done':''}">
        <div class="fch"><b>${UI.esc(f.name)}</b>${f.done?'<span class="pill">완료</span>':'<span class="pill">행동 2</span>'}</div>
        <div class="fcd">${UI.esc(f.desc)}</div>
        <div class="fcp">${UI.esc(f.perk)}</div>
        ${f.done||v.focused?'':`<button class="btn small primary" data-focus="${f.id}">이 중점을 정한다</button>`}
      </div>`).join('');
    UI.open({
      kicker:'정세 · 국가 판도', title:v.name,
      sub:`${v.ruler} · ${s.year}년 · 국가 중점 ${v.focused?'완료':'미정'}`,
      wide:true,
      body:`
        <div class="nat-cols">
          <div>
            <div class="section-head" style="margin-top:0"><h2>국력</h2><div class="rule"></div></div>
            ${natRow('안정도',v.stability, v.stability<35?'bad':'good')}
            ${natRow('국방',v.defense)}
            ${natRow('산업',v.industry,'good')}
            <div class="section-head"><h2>열강 영향력</h2><div class="rule"></div></div>
            ${powers}
          </div>
          <div>
            <div class="section-head" style="margin-top:0"><h2>세력 판도</h2><div class="rule"></div></div>
            ${factions}
            <p class="note mt12">안정도는 판정에, 국방은 전투에, 산업은 수입에 영향을 준다. 열강의 영향력이 높아지면 시대의 압박이 커진다.</p>
          </div>
        </div>
        <div class="divider"></div>
        <div class="section-head" style="margin-top:0"><h2>국가 중점</h2><span>시대마다 하나</span><div class="rule"></div></div>
        <div class="focus-list">${focuses}</div>
        <p class="note">중점은 한 시대에 하나만 고를 수 있다. 선택은 안정도·국방·산업과 열강의 판도, 그리고 당신의 능력치에 남는다.</p>
      `,
      foot:'<button class="btn ghost" data-ui="close">닫기</button>'
    });
  },

  /* ---------- 지도 ---------- */
  openMap(){
    const s = G.state;
    const list = Object.keys(CITIES).map(k=>{
      const c = CITIES[k];
      const avail = cityAvailable(k);
      const here = s.city === k;
      const nm = c.names[s.era];
      const cost = c.foreign ? 1.8 : 0.7;
      return `<button class="citycard ${here?'here':''}" data-city="${k}" ${(here||!avail)?'disabled':''}>
        <div class="cn">${UI.esc(nm)}</div>
        <div class="cd">${UI.esc(c.desc[s.era]||'')}</div>
        ${here?'<div class="ct">지금 이곳</div>':(avail?`<div class="ct">이동 · 행동 1 · ${moneyText(cost)}</div>`:'<div class="lock">지금은 갈 수 없다</div>')}
      </button>`;
    }).join('');
    const figsHere = figList().filter(f=>f.here);
    UI.open({
      kicker:'지도', title:'어디로 갈까',
      sub:`${ERA_MAP[s.era].name} · ${UI.season()} · 보유 ${moneyText(s.money)}`,
      body:`<div class="map">${list}</div>
        <p class="note mt12">먼 곳으로 갈수록 노잣돈이 든다. 상해·만주는 개항 이후에만 갈 수 있다.</p>
        <div class="section-head"><h2>이 도시의 인연</h2><div class="rule"></div></div>
        ${figsHere.map(f=>`<div class="row"><div><div class="rn">${UI.esc(f.name)}</div><div class="rd">${UI.esc(f.title)} · ${f.tierName}</div></div><div class="rv">${f.here?'만날 수 있음':''}</div></div>`).join('') || '<div class="row dim"><div class="rd">이 도시에 있는 인연이 없다.</div></div>'}`,
      foot:'<button class="btn ghost" data-ui="close">닫기</button>'
    });
  },

  /* ---------- 인물 ---------- */
  openChar(){
    const s = G.state, pc = s.pc;
    const stats = STAT_ORDER.map(k=>`
      <div class="statrow"><span class="sn">${STAT_LABELS[k]}</span>
        <div class="bar"><i style="width:${pc.stats[k]}%"></i></div>
        <span class="sv">${pc.stats[k]}</span></div>`).join('');
    const assets = s.assets.length ? s.assets.map(a=>`
      <div class="row"><div><div class="rn">${UI.esc(a.name)}</div><div class="rd">${a.type==='land'?'땅':a.type==='shop'?'가게':a.type==='factory'?'공장':'자산'} · ${a.year}년</div></div>
      <div class="rv">${moneyText(a.rent)}/월</div></div>`).join('') : '<div class="row dim"><div class="rd">보유 자산 없음</div></div>';
    const contactList = s.contacts.length ? s.contacts.map(c=>`
      <div class="row"><div><div class="rn">${UI.esc(c.name)}</div><div class="rd">${UI.esc(c.role)}</div></div><div class="rv">호감 ${c.affection}</div></div>`).join('')
      : '<div class="row dim"><div class="rd">아는 사람이 없다. 교류에서 사람들을 만나 보라.</div></div>';
    const figRows = figList().filter(f=>f.met).map(f=>`
      <div class="row"><div><div class="rn">${UI.esc(f.name)}</div><div class="rd">${UI.esc(f.title)} · 호감 ${f.aff} · 신뢰 ${f.trust}</div></div><div class="rv">${f.tierName}</div></div>`).join('');
    const flagLabels = {independence:'독립운동', proJapan:'친일', business:'사업', official:'관료', military:'군인', politics:'정치', labor:'노동', reform:'개혁', educated:'학식', innovation:'혁신'};
    const flags = Object.keys(s.flags).filter(k=>flagLabels[k] && s.flags[k]).map(k=>`<span class="flag ${k==='independence'?'ind':k==='proJapan'?'pro':''}">${flagLabels[k]} ${s.flags[k]}</span>`).join('');
    UI.open({
      kicker:`${s.generation}대 · ${ERA_MAP[s.era].name}`, title:UI.esc(pc.name),
      sub:`${pc.age}세 · ${pc.job?pc.job.name:'무직'} · ${s.year - pc.birthYear}년생${pc.traits&&pc.traits.length?' · '+pc.traits.join('·'):''}`,
      body:`
        <div class="stats">${stats}</div>
        <div class="kv mt12">
          <div class="k"><i>건강</i><b>${Math.round(pc.health)}</b></div>
          <div class="k"><i>명성</i><b>${Math.round(pc.fame)}</b></div>
          <div class="k"><i>명예</i><b>${Math.round(pc.honor)}</b></div>
          <div class="k"><i>수배</i><b>${Math.round(s.wanted)}</b></div>
          <div class="k"><i>자금</i><b>${moneyText(s.money)}</b></div>
          <div class="k"><i>부채</i><b>${s.debt>0?moneyText(s.debt):'없음'}</b></div>
        </div>
        ${flags?`<div class="flags">${flags}</div>`:''}
        <div class="section-head"><h2>관계</h2><span>시대의 사람들</span><div class="rule"></div></div>
        <div class="kv">
          ${Object.keys(REL_LABELS).map(k=>`<div class="k"><i>${REL_LABELS[k]}</i><b style="color:${s.rel[k]>10?'var(--good)':s.rel[k]<-10?'var(--bad)':'var(--ink)'}">${s.rel[k]>0?'+':''}${Math.round(s.rel[k]||0)}</b></div>`).join('')}
        </div>
        <div class="divider"></div>
        <div class="section-head" style="margin-top:0"><h2>자산</h2><span>주식 ${s.stocks>0?moneyText(s.stocks):'없음'}</span><div class="rule"></div></div>
        <div class="list">${assets}</div>
        <div class="section-head"><h2>인연</h2><span>${figList().filter(f=>f.met).length}명</span><div class="rule"></div></div>
        <div class="list">${figRows || '<div class="row dim"><div class="rd">아직 인연이 없다. 교류에서 역사 인물을 만나 보라.</div></div>'}</div>
        <div class="section-head"><h2>지인</h2><span>${s.contacts.length}명</span><div class="rule"></div></div>
        <div class="list">${contactList}</div>
      `,
      foot:'<button class="btn ghost" data-ui="close">닫기</button>'
    });
  },

  /* ---------- 가족 ---------- */
  openFamily(){
    const s = G.state;
    const sp = s.family.spouse;
    const spouse = sp ? `
      <div class="row"><div><div class="rn">${UI.esc(sp.name)} <span class="pill">${sp.className}</span></div>
      <div class="rd">${sp.marryAge!==undefined? (sp.marryAge + (s.year-sp.marryYear))+ '세' : sp.age+'세'} · ${sp.trait} · 혼수 ${moneyText(sp.dowry)}</div></div>
      <div class="rv">${sp.affection>=80?'금슬':''}</div></div>` :
      `<div class="row dim"><div><div class="rn">배우자 없음</div><div class="rd">교류에서 인연을 만나거나, 혼인을 중매할 수 있다.</div></div></div>`;
    const kids = s.family.children.length ? s.family.children.map(c=>{
      const st = childStats(c);
      return `<div class="row">
        <div><div class="rn">${UI.esc(s.pc.surname + (c.given||c.name))} ${c.gender==='m'?'군':'양'} <span class="pill">${childAge(c)}세</span></div>
        <div class="rd">교육 ${c.edu||0} · ${c.alive?'무사':'고인'} · ${STAT_LABELS.int} ${st.int} / ${STAT_LABELS.mar} ${st.mar} / ${STAT_LABELS.trd} ${st.trd}</div></div>
        <div class="rv">${c.alive && childAge(c)>=6?'후계 가능':''}</div>
      </div>`;
    }).join('') : '<div class="row dim"><div class="rd">자녀가 없다. 혼인하고 해가 지나면 아이가 태어날 수 있다.</div></div>';
    const courtship = s.courtship ? `
      <div class="divider"></div>
      <div class="row"><div><div class="rn">${UI.esc(s.courtship.name)}</div><div class="rd">호감 ${s.courtship.affection}/100 · ${s.courtship.className}</div></div>
      <div class="rv">${s.courtship.affection>=55?'청혼 가능':'더 만나야 함'}</div></div>` : '';
    UI.open({
      kicker:'가문', title:`${UI.esc(s.pc.surname)}씨 가문 · ${s.generation}대`,
      sub:`가족 ${household()}명 · 세대 ${s.generation}`,
      body:`
        <div class="section-head" style="margin-top:0"><h2>배우자</h2><div class="rule"></div></div>
        <div class="list">${spouse}</div>
        <div class="section-head"><h2>자녀</h2><span>${s.family.children.length}명</span><div class="rule"></div></div>
        <div class="list">${kids}</div>
        ${courtship}
        <p class="note mt12">자녀의 교육은 가문 메뉴에서 높일 수 있다. 교육이 높을수록 계승 시 능력치가 좋다.</p>
      `,
      foot:`<button class="btn ghost" data-ui="close">닫기</button>${s.courtship&&s.courtship.affection>=55?'<button class="btn primary" data-ui="propose">청혼한다</button>':''}`
    });
  },

  /* ---------- 연대기 ---------- */
  openChronicle(){
    const s = G.state;
    const items = s.chronicle.slice().reverse().map(c=>`
      <div class="tl-item">
        <div class="ty">${c.birthYear || '?'} — ${c.deathYear || '현재'} · ${c.gen}대</div>
        <div class="tt">${UI.esc(c.name)}</div>
        <div class="td">${UI.esc(c.summary||'')}${c.job?` · ${c.job}`:''}</div>
      </div>`).join('');
    const keyHist = s.log.filter(l=>l.tone==='hist').slice(0,16).map(l=>`
      <div class="row"><div><div class="rd">${l.d}</div><div class="rn" style="font-weight:400">${UI.esc(l.text)}</div></div></div>`).join('');
    UI.open({
      kicker:'연대기', title:'가문의 기록',
      sub:`${s.chronicle[0].birthYear}년부터 ${s.year}년까지 · ${s.generation}대`,
      wide:true,
      body:`
        <div class="timeline">${items}</div>
        <div class="divider"></div>
        <div class="section-head" style="margin-top:0"><h2>남긴 선택들</h2><div class="rule"></div></div>
        <div class="list">${keyHist || '<div class="row dim"><div class="rd">아직 기록이 없다.</div></div>'}</div>
      `,
      foot:'<button class="btn ghost" data-ui="close">닫기</button>'
    });
  },

  /* ---------- 메뉴 ---------- */
  openMenu(){
    const s = G.state;
    UI.open({
      kicker:'설정', title:'저장과 설정',
      body:`
        <div class="list">
          <div class="row"><div><div class="rn">자동 저장</div><div class="rd">매달, 그리고 모든 행동 뒤에 저장된다.</div></div><div class="rv good">켜짐</div></div>
          <div class="row"><div><div class="rn">소리</div><div class="rd">효과음 ${Sound.on?'켜짐':'꺼짐'}</div></div><button class="btn small" data-ui="sound">${Sound.on?'끄기':'켜기'}</button></div>
        </div>
        <div class="divider"></div>
        <div class="list">
          <button class="act" data-ui="save"><div><div class="an">지금 저장한다</div><div class="ad">현재 상태를 저장한다.</div></div></button>
          <button class="act" data-ui="export"><div><div class="an">세이브 내보내기</div><div class="ad">JSON 파일로 내려받는다.</div></div></button>
          <button class="act" data-ui="import"><div><div class="an">세이브 불러오기</div><div class="ad">내보낸 파일을 불러온다.</div></div></button>
          <button class="act" data-ui="help"><div><div class="an">도움말</div><div class="ad">능력치·인연·국가 정세·계승 규칙.</div></div></button>
          <button class="act" data-ui="newgame"><div><div class="an" style="color:var(--bad)">새 가문 시작</div><div class="ad">현재 기록을 지우고 처음부터.</div></div></button>
        </div>
        <p class="note mt12">현재 ${s.generation}대 · ${s.year}년 · ${ERA_MAP[s.era].name}</p>
      `,
      foot:'<button class="btn ghost" data-ui="close">닫기</button>'
    });
  },

  openHelp(){
    UI.open({
      kicker:'도움말', title:'어떻게 사는가',
      body:`
        <p class="ev-text"><em>한 달에 행동 3회.</em> 다섯 개의 핵심 메뉴에서 행동을 고르고, 오른쪽 아래 <em>다음 달</em>을 누르면 시간이 흐른다. <em>사건까지</em>를 누르면 다음 역사 사건까지 빨리 감는다.</p>
        <div class="list">
          <div class="row"><div><div class="rn">다섯 메뉴</div><div class="rd">생업(돈) · 수련(몸과 머리) · 교류(사람) · 정세(국가) · 가문(집안). 예전의 열네 장소는 이 다섯으로 묶였다.</div></div></div>
          <div class="row"><div><div class="rn">인연</div><div class="rd">시대의 인물을 만나 대화·선물·공동행동으로 호감과 신뢰를 쌓는다. 지인·친한 사이·동지·각별한 인연에서 자금, 관직·사업 기회, 전용 사건, 엔딩 분기가 열린다.</div></div></div>
          <div class="row"><div><div class="rn">국가 정세</div><div class="rd">안정도·국방·산업과 열강의 영향력, 세력 판도가 표시된다. 정세에서 국가 중점을 고르면 지표와 능력치가 바뀐다.</div></div></div>
          <div class="row"><div><div class="rn">판정</div><div class="rd">능력치가 난이도보다 높을수록 성공 확률이 오른다. 실패는 부상·수배·손실로 돌아온다.</div></div></div>
          <div class="row"><div><div class="rn">생활비</div><div class="rd">매달 자금과 식량이 나간다. 식량이 없으면 건강이 떨어진다. 빚은 매달 이자가 붙는다.</div></div></div>
          <div class="row"><div><div class="rn">죽음과 계승</div><div class="rd">건강 0, 노화, 전투로 죽는다. 자녀(6세 이상) 중 한 명을 골라 가문을 잇는다. 없으면 끝.</div></div></div>
          <div class="row"><div><div class="rn">단축키</div><div class="rd">N 다음 달 · M 사건까지 · C 인물 · F 가족 · J 연대기</div></div></div>
        </div>`,
      foot:'<button class="btn primary" data-ui="close">알겠다</button>'
    });
  },

  /* ---------- 사건 ---------- */
  choiceOdds(c){
    const e = c && c.effects; if(!e) return '';
    if(e.check){
      const p = rollStatP(e.check.stat, e.check.diff);
      return `성공 가능성 약 ${Math.round(p*100)}%`;
    }
    if(e.risk) return `위험 ${Math.round(e.risk.p*100)}%`;
    return '';
  },

  openEvent(ev){
    UI.lastEvent = ev;
    const isFig = !!ev.figId;
    UI.flash();
    const body = `
      <div class="event-art"><span class="glyph">${ev.glyph||'史'}</span><span class="yr">${ev.y}</span></div>
      <h4 class="ev-title">${UI.esc(ev.title)}</h4>
      <p class="ev-text">${UI.esc(ev.text)}</p>
      <div class="choices">
        ${ev.choices.map((c,i)=>{
          const odds = UI.choiceOdds(c);
          const risky = (c.hint&&c.hint.indexOf('위험')>=0) || (c.effects&&c.effects.risk);
          return `<button class="choice ${risky?'risk':''}" data-choice="${i}">
          <b>${UI.esc(c.label)}</b>${c.hint?`<small>${UI.esc(c.hint)}</small>`:''}${odds?`<span class="odds">${odds}</span>`:''}
        </button>`;
        }).join('')}
      </div>`;
    UI.open({kicker: ev.kicker || (isFig?'인연의 갈림길':`${ev.y}년 · 역사의 갈림길`), title:'선택', body, foot:null, noClose:true});
    Sound.play('event');
  },

  eventResult(res, ev, choice){
    const parts = (res.parts||[]).filter(Boolean);
    const outcome = choice.outcome || '';
    const verdict = parts.find(p=>/^(성공|실패)/.test(p)) || '';
    const head = outcome || (verdict.startsWith('성공') ? '뜻대로 되었다. 그날의 센이 맞아떨어진 것이다.' : verdict.startsWith('실패') ? '뜻대로 되지 않았다. 세상은 늘 한 수 늦게 움직인다.' : '선택이 기록되었다.');
    const body = `
      <div class="event-art"><span class="glyph">${ev.glyph||'史'}</span><span class="yr">${ev.y}</span></div>
      <p class="ev-text">${UI.esc(head)}</p>
      ${parts.length?`<div class="list">${parts.map(p=>`<div class="row"><div class="rd">${UI.esc(p)}</div></div>`).join('')}</div>`:''}
      ${res.battle?`<p class="note warn">곧 전투가 시작된다.</p>`:''}
      ${res.died?`<p class="note warn">몸이 버티지 못했다.</p>`:''}
    `;
    UI.open({
      kicker:`${ev.y}년 · 결과`, title: outcome ? '그 선택의 뒤' : '그날의 결과',
      body, foot:`<button class="btn primary" data-ui="event-done">계속</button>`, noClose:true
    });
  },

  eraModal(e){
    UI.flash();
    const body = `
      <div class="event-art"><span class="glyph">${e.glyph}</span><span class="yr">${e.from}</span></div>
      <p class="ev-text">${e.desc}</p>
      <div class="hero-tags">
        <span class="tag">${e.from}—${e.to}</span>
        <span class="tag">${e.tagline}</span>
      </div>
      <p class="note mt12">화폐 단위는 ${e.moneyLabel}. 생활비와 물가는 시대에 맞게 바뀐다. 국가 정세와 인연도 새 시대에 맞춰 다시 태어난다.</p>`;
    UI.open({kicker:'시대가 바뀐다', title:e.name, body, foot:`<button class="btn primary" data-ui="close">계속</button>`, noClose:true});
    Sound.play('era');
  },

  /* ---------- 전투 ---------- */
  openBattle(){
    const b = G.battle;
    if(!b) return;
    const pPct = Math.max(0, b.playerHp/b.playerMax*100);
    const ePct = Math.max(0, b.enemyHp/b.enemyMax*100);
    const logs = b.log.slice(-8).map(l=>`<p class="${l.cls||''}">${UI.esc(l.t)}</p>`).join('');
    let foot = null;
    let tactics = '';
    if(!b.result){
      tactics = `<div class="tactics">
        <button class="tactic" data-tactic="charge">정면 돌격<small>무예 · 큰 피해, 큰 위험</small></button>
        <button class="tactic" data-tactic="flank">측면 기습<small>지략 · 성공 시 치명타</small></button>
        <button class="tactic" data-tactic="scheme">계략<small>지략 · 적을 흔든다</small></button>
        <button class="tactic" data-tactic="hold">방어·재정비<small>체력 회복</small></button>
        <button class="tactic" data-tactic="flee">후퇴<small>명성 - · 목숨 우선</small></button>
      </div>`;
    } else {
      const msg = b.result==='win' ? '이겼다.' : b.result==='lose' ? '패했다. 몸에 상처가 남았다.' : '싸움을 피했다.';
      foot = `<button class="btn primary" data-ui="battle-done">계속</button>`;
      const loot = (b.cfg.reward && b.result==='win') ? Object.keys(b.cfg.reward).filter(k=>['money','fame','honor'].includes(k)).map(k=>k==='money'?`자금 +${moneyText(b.cfg.reward[k])}`:k==='fame'?`명성 +${b.cfg.reward[k]}`:`명예 +${b.cfg.reward[k]}`) : [];
      tactics = `<p class="note">${msg}</p>${loot.length?`<div class="battle-loot">${loot.map(x=>`<span>${UI.esc(x)}</span>`).join('')}</div>`:''}`;
    }
    UI.open({
      kicker:`전투 · ${Math.min(b.round,b.maxRounds)}/${b.maxRounds}합`, title:b.cfg.title,
      sub:b.cfg.desc, noClose:true, foot,
      body:`
        <div class="battle-top">
          <div class="fighter">
            <div class="fn">${UI.esc(G.state.pc.name)}</div>
            <div class="fs">체력 ${b.playerHp} / ${b.playerMax}</div>
            <div class="hpline"><i style="width:${pPct}%"></i></div>
          </div>
          <div class="vs">對</div>
          <div class="fighter">
            <div class="fn">${UI.esc(b.cfg.enemy)}</div>
            <div class="fs">전력 ${b.enemyHp} / ${b.enemyMax}</div>
            <div class="hpline enemy"><i style="width:${ePct}%"></i></div>
          </div>
        </div>
        <div class="battle-log">${logs}</div>
        ${tactics}
      `
    });
    if(!b.result) Sound.play('war');
  },

  /* ---------- 혼인 후보 ---------- */
  openMatch(){
    const s = G.state;
    const cands = s.matchCandidates || [];
    const body = cands.map((c,i)=>{
      const st = STAT_ORDER.map(k=>`${STAT_LABELS[k]} ${c.stats[k]}`).join(' · ');
      return `<button class="heir" data-match="${i}">
        <div class="hav">${c.gender==='m'?'男':'女'}</div>
        <div style="min-width:0">
          <div class="hn">${UI.esc(c.name)} <span class="pill">${c.age}세</span></div>
          <div class="hd">${c.className} · ${c.trait} · 혼수 ${moneyText(c.dowry)}</div>
          <div class="hs">${st}</div>
        </div>
      </button>`;
    }).join('');
    UI.open({
      kicker:'혼인', title:'혼처 후보', sub:'한 사람을 고르면 혼례 비용 1.2개월치가 든다.',
      body:`<div>${body}</div><p class="note">혼수는 가문의 자금이 된다. 마음에 들지 않으면 다음 달에 다시 중매할 수 있다.</p>`,
      foot:'<button class="btn ghost" data-ui="close">다음에</button>'
    });
  },

  /* ---------- 사망과 계승 ---------- */
  openDeath(){
    const s = G.state;
    const d = G.pendingDeath || s.pendingDeath;
    if(!d) return;
    if(!s.pendingDeath) s.pendingDeath = d;
    const heirs = primeHeir();
    const heirHtml = heirs.length ? heirs.map(c=>{
      const st = childStats(c);
      return `<button class="heir" data-heir="${c.id}">
        <div class="hav">${c.gender==='m'?'男':'女'}</div>
        <div style="min-width:0">
          <div class="hn">${UI.esc(s.pc.surname + (c.given||c.name))} <span class="pill">${childAge(c)}세</span></div>
          <div class="hd">교육 ${c.edu||0} · ${c.trait}</div>
          <div class="hs">${STAT_ORDER.map(k=>`${STAT_LABELS[k]} ${st[k]}`).join(' · ')}</div>
        </div>
      </button>`;
    }).join('') : '';
    const body = `
      <div class="event-art"><span class="glyph">終</span><span class="yr">${s.year}</span></div>
      <p class="ev-text"><em>${UI.esc(s.pc.name)}</em>, ${UI.esc(d.cause)}. 향년 ${s.pc.age}세.</p>
      <p class="record">${UI.esc(summarizeLife(s.pc))}</p>
      <div class="divider"></div>
      ${heirs.length ? `
        <div class="section-head" style="margin-top:0"><h2>가문을 이을 사람</h2><div class="rule"></div></div>
        ${heirHtml}
        <p class="note">한 명을 고르면 그 사람으로 계속 플레이한다. 자산은 80%가 남고, 명성과 명예는 일부 계승된다.</p>
        ${heirs.every(c=>childAge(c)>=40) ? '<p class="note warn">모든 후계자가 40세를 넘었다. 아이를 얻기 어려우니 가문에서 양자를 들여야 할지도 모른다.</p>' : ''}
      ` : `
        <p class="note warn">후계자가 없다. 그래도 가문을 잇고 싶다면, 대를 이을 아이를 들일 수 있다.</p>
        ${s.money>=4?'<button class="act" data-ui="adopt-heir"><div><div class="an">양자를 들여 가문을 잇는다</div><div class="ad">혼례·수고비 4개월치. 8~16세의 아이가 후계자가 된다.</div></div><div class="ac">'+moneyText(4)+'</div></button>':'<p class="note">양자를 들일 자금이 없다.</p>'}
      `}
    `;
    UI.open({
      kicker:'한 사람의 끝', title:'죽음', body, noClose:true,
      foot: heirs.length ? '<button class="btn ghost" data-ui="line-end">가문을 포기한다</button>' : '<button class="btn primary" data-ui="line-end">가문의 끝을 본다</button>'
    });
    Sound.play('death');
  },

  openEnding(custom){
    const s = G.state;
    if(s && s.year) UI.theme(eraAt(s.year).id);
    let end = custom;
    if(!end){
      if(!s) return;
      if(s.pendingDeath && !primeHeir().length) end = {title:'가문의 단절', text:'후계자 없이 이름이 끊겼다. 족보의 마지막 줄은 비어 있다.'};
      else end = computeEnding();
    }
    const totalWealth = s ? moneyText(s.money + s.stocks + s.assets.reduce((a,x)=>a+x.value,0)) : '—';
    const gens = s ? s.chronicle.map(c=>`
      <div class="tl-item">
        <div class="ty">${c.birthYear||'?'} — ${c.deathYear||'현재'} · ${c.gen}대</div>
        <div class="tt">${UI.esc(c.name)}</div>
        <div class="td">${UI.esc(c.summary||'')}${c.job?' · '+c.job:''}</div>
      </div>`).join('') : '';
    UI.open({
      kicker:'162년의 기록', title:'가문의 마지막 장', noClose:true, wide:true,
      body:`
        <div class="end-title">${end.title}</div>
        <p class="end-quote">${end.text}</p>
        ${end.figure?`<p class="note">가장 깊었던 인연: ${UI.esc(end.figure)}</p>`:''}
        <div class="kv">
          <div class="k"><i>세대</i><b>${s?s.generation:'—'}대</b></div>
          <div class="k"><i>가문 자산</i><b>${totalWealth}</b></div>
          <div class="k"><i>명예</i><b>${s?Math.round(s.pc.honor):'—'}</b></div>
          <div class="k"><i>명성</i><b>${s?Math.round(s.pc.fame):'—'}</b></div>
          <div class="k"><i>전투 승</i><b>${s?s.statsLife.battlesWon:0}</b></div>
          <div class="k"><i>자녀</i><b>${s?s.statsLife.children:0}명</b></div>
        </div>
        <div class="divider"></div>
        <div class="timeline">${gens}</div>
        <p class="note">같은 시대, 다른 선택. 새 가문으로 다시 시작할 수 있다.</p>
      `,
      foot:'<button class="btn primary" data-ui="newgame">새 가문 시작</button><button class="btn ghost" data-ui="close">기록을 남긴다</button>'
    });
    Sound.play('era');
  },

  /* ---------- 후속 처리 ---------- */
  after(){
    const s = G.state;
    if(!s) return;
    if(G.pendingEvent){
      UI.openEvent(G.pendingEvent);
      return;
    }
    if(G.pendingDeath){
      UI.openDeath();
      return;
    }
    if(G.pendingBattle){
      const k = G.pendingBattle;
      G.pendingBattle = null;
      startBattle(k);
      UI.openBattle();
      return;
    }
    if(G.eraNotice){
      const e = G.eraNotice;
      G.eraNotice = null;
      UI.eraModal(e);
      return;
    }
    if(s.ended){
      UI.openEnding();
      return;
    }
  }
};
