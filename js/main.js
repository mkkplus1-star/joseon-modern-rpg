/* ==========================================================================
   main.js — 초기화 · 입력 위임 · 단축키
   ========================================================================== */
(function(){
  'use strict';

  function init(){
    Sound.load();
    UI.renderStart();
    bind();
    if(G.state) UI.render();
  }

  function bind(){
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', ()=>{ if(G.state) saveGame(true); });
    document.addEventListener('visibilitychange', ()=>{ if(document.hidden && G.state) saveGame(true); });
  }

  function onClick(e){
    const target = e.target;

    // 오버레이 바깥 클릭
    const ov = target.closest('[data-ui="overlay"]');
    if(ov && target === ov){
      const sheet = ov.querySelector('.sheet');
      if(sheet && !sheet.querySelector('[data-ui="event-done"]') && !sheet.querySelector('[data-tactic]') && !sheet.querySelector('[data-heir]')){
        if(!G.pendingEvent && !G.pendingDeath && !(G.battle && !G.battle.result)){
          UI.close();
        }
      }
      return;
    }

    const nav = target.closest('[data-nav]');
    if(nav){
      if(!G.state){ if(nav.dataset.nav==='sound'){ Sound.toggle(); } return; }
      Sound.play('click');
      const k = nav.dataset.nav;
      if(k==='map') UI.openMap();
      else if(k==='char') UI.openChar();
      else if(k==='family') UI.openFamily();
      else if(k==='chronicle') UI.openChronicle();
      else if(k==='figures') UI.openFigures();
      else if(k==='menu') UI.openMenu();
      else if(k==='sound'){
        const on = Sound.toggle();
        UI.toast(on?'소리 켜짐':'소리 꺼짐');
      }
      return;
    }

    const hub = target.closest('[data-hub]');
    if(hub){
      Sound.play('page');
      UI.openHub(hub.dataset.hub);
      return;
    }

    const fig = target.closest('[data-fig]');
    if(fig){
      Sound.play('page');
      UI.openFigure(fig.dataset.fig);
      return;
    }

    const figBtn = target.closest('[data-fig-act]');
    if(figBtn){
      const [id,kind] = figBtn.dataset.figAct.split(':');
      const r = figAct(id, kind);
      if(!r || r.ok === false){
        if(r && r.msg) UI.toast(r.msg, 'bad');
        return;
      }
      Sound.play(r.tone==='bad'?'bad':(r.tone==='good'?'good':'click'));
      if(r.tierUp) UI.toast('인연이 깊어졌다.', 'good');
      UI.render();
      if(r.event){ UI.openEvent(r.event); return; }
      UI.openFigure(id);
      return;
    }

    const focus = target.closest('[data-focus]');
    if(focus){
      const r = chooseFocus(focus.dataset.focus);
      if(!r || r.ok === false){ UI.toast((r&&r.msg)||'고를 수 없다.', 'bad'); return; }
      Sound.play('good');
      UI.render();
      UI.openNation();
      UI.toast(`국가 중점 «${r.text}» 결정`, 'good');
      return;
    }

    const cr = target.closest('[data-cr]');
    if(cr){ handleCreate(cr.dataset.cr); return; }

    const act = target.closest('[data-do]');
    if(act){
      const [hubId,id] = act.dataset.do.split(':');
      const res = doAction(hubId, id);
      if(!res || res.ok === false){
        if(res && res.msg) UI.toast(res.msg, 'bad');
        return;
      }
      if(res.silent){
        if(res.modal==='figures') UI.openFigures();
        else if(res.modal==='nation') UI.openNation();
        return;
      }
      Sound.play(res.tone==='bad'?'bad':(res.tone==='good'?'good':'click'));
      UI.render();
      if(res.modal === 'match'){ UI.openMatch(); }
      else if(res.modal === 'figures'){ UI.openFigures(); }
      else if(res.modal === 'nation'){ UI.openNation(); }
      else { UI.refreshPlace(); UI.after(); }
      return;
    }

    const city = target.closest('[data-city]');
    if(city){
      const r = travelTo(city.dataset.city);
      if(!r.ok){ UI.toast(r.msg,'bad'); return; }
      Sound.play('page');
      UI.close(); UI.render(); UI.toast(r.msg);
      return;
    }

    const choice = target.closest('[data-choice]');
    if(choice){
      const ev = G.pendingEvent;
      if(!ev) return;
      const idx = parseInt(choice.dataset.choice,10);
      const ch = ev.choices[idx];
      if(!ch) return;
      Sound.play('click');
      const res = resolveChoice(ch);
      UI.eventResult(res, ev, ch);
      return;
    }

    const tac = target.closest('[data-tactic]');
    if(tac){
      battleTactic(tac.dataset.tactic);
      Sound.play('war');
      UI.openBattle();
      return;
    }

    const heir = target.closest('[data-heir]');
    if(heir){
      const r = succeedWith(heir.dataset.heir);
      if(!r.ok){ UI.toast(r.msg,'bad'); return; }
      UI.close(); UI.render(); UI.toast('가문을 이어받았다.');
      Sound.play('birth');
      UI.after();
      return;
    }

    const match = target.closest('[data-match]');
    if(match){
      const idx = parseInt(match.dataset.match,10);
      const cand = (G.state.matchCandidates||[])[idx];
      if(!cand) return;
      const r = marry(cand);
      if(!r.ok){ UI.toast(r.msg,'bad'); return; }
      UI.close(); UI.render(); UI.toast(r.text);
      Sound.play('birth');
      return;
    }

    const ui = target.closest('[data-ui]');
    if(ui){ handleUI(ui.dataset.ui); return; }
  }

  function handleUI(k){
    switch(k){
      case 'close':
        Sound.play('click');
        UI.close();
        UI.after();
        break;
      case 'start':
        UI.renderStart();
        break;
      case 'create':
        UI.renderCreate();
        break;
      case 'continue': {
        if(loadGame()){
          UI.close(); UI.render(); UI.toast('기록을 불러왔다.');
          Sound.play('good');
          UI.after();
        } else UI.toast('저장된 기록이 없다.','bad');
        break;
      }
      case 'help': UI.openHelp(); break;
      case 'figures': UI.openFigures(); break;
      case 'nation': UI.openNation(); break;
      case 'sound': {
        const on = Sound.toggle();
        UI.openMenu();
        UI.toast(on?'소리 켜짐':'소리 꺼짐');
        break;
      }
      case 'save':
        saveGame();
        Sound.play('save');
        UI.toast('저장했다.');
        break;
      case 'export': doExport(); break;
      case 'import': openImport(); break;
      case 'newgame': confirmNew(); break;
      case 'propose': {
        const r = propose();
        if(!r.ok){ UI.toast(r.msg,'bad'); return; }
        UI.close(); UI.render(); UI.toast(r.text);
        Sound.play('birth');
        break;
      }
      case 'event-done':
        UI.close();
        UI.after();
        break;
      case 'battle-done':
        UI.close();
        UI.after();
        break;
      case 'line-end':
        UI.openEnding({title:'가문의 단절', text:'후계자 없이 이름이 끊겼다. 마지막 사람의 이야기만 남았다.'});
        break;
      case 'adopt-heir': {
        const r = adoptHeir();
        if(!r.ok){ UI.toast(r.msg,'bad'); return; }
        Sound.play('birth');
        UI.toast(`${r.name}, 이제 가문의 아이가 되었다.`);
        UI.openDeath();
        break;
      }
    }
  }

  function handleCreate(cmd){
    const c = UI.create;
    syncCreate();
    if(cmd === 'start'){ UI.startFromCreate(); return; }
    if(cmd === 'random'){ UI.randomName(); return; }
    if(cmd.startsWith('origin:')){
      c.origin = cmd.split(':')[1];
      Sound.play('click');
      UI.renderCreate();
      return;
    }
    if(cmd.startsWith('gender:')){
      c.gender = cmd.split(':')[1];
      UI.renderCreate();
      return;
    }
    if(cmd.startsWith('alloc:')){
      const [,k,delta] = cmd.split(':');
      const d = parseInt(delta,10);
      const used = STAT_ORDER.reduce((a,x)=>a+c.alloc[x],0);
      const next = c.alloc[k] + d;
      if(next < 0) return;
      if(d > 0 && used >= 24){ UI.toast('남은 포인트가 없다.','bad'); return; }
      c.alloc[k] = next;
      Sound.play('click');
      UI.renderCreate();
    }
  }

  function syncCreate(){
    const c = UI.create;
    const s = document.getElementById('cr-surname');
    const g = document.getElementById('cr-given');
    const a = document.getElementById('cr-age');
    if(s) c.surname = s.value;
    if(g) c.given = g.value;
    if(a) c.age = clamp(parseInt(a.value||'22',10)||22,16,35);
  }

  function onInput(e){
    if(e.target.id === 'cr-surname') UI.create.surname = e.target.value;
    else if(e.target.id === 'cr-given') UI.create.given = e.target.value;
    else if(e.target.id === 'cr-age') UI.create.age = e.target.value;
  }

  function onChange(e){
    if(e.target && e.target.id === 'import-file'){
      const f = e.target.files && e.target.files[0];
      if(!f) return;
      const reader = new FileReader();
      reader.onload = ()=>{
        if(importSave(String(reader.result))){
          UI.close(); UI.render(); UI.toast('기록을 불러왔다.');
        } else UI.toast('파일을 읽을 수 없다.','bad');
      };
      reader.readAsText(f);
    }
  }

  function openImport(){
    UI.open({
      kicker:'불러오기', title:'세이브 파일',
      body:`
        <p class="note">내보낸 JSON 파일을 고르거나, 내용을 붙여넣으십시오.</p>
        <input type="file" id="import-file" accept=".json,application/json" style="margin-bottom:10px;font-size:12px">
        <textarea id="import-text" placeholder='{"state":{...}}' style="width:100%;height:150px;background:var(--panel2);border:1px solid var(--line);border-radius:6px;color:var(--ink);padding:8px;font-family:monospace;font-size:11px"></textarea>
      `,
      foot:`<button class="btn ghost" data-ui="close">닫기</button><button class="btn primary" data-ui="import-apply">붙여넣은 내용 불러오기</button>`
    });
    document.querySelector('[data-ui="import-apply"]').addEventListener('click', ()=>{
      const t = document.getElementById('import-text');
      if(t && importSave(t.value)){ UI.close(); UI.render(); UI.toast('기록을 불러왔다.'); }
      else UI.toast('내용이 올바르지 않다.','bad');
    });
  }

  function doExport(){
    const data = exportSave();
    if(!data) return;
    const blob = new Blob([data], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gamun-${G.state.pc.name}-${G.state.year}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 3000);
    UI.toast('세이브 파일을 내려받았다.');
  }

  function confirmNew(){
    UI.open({
      kicker:'주의', title:'새 가문을 시작할까',
      body:`<p class="ev-text">현재 <em>${G.state ? G.state.generation+'대' : ''} ${G.state ? G.state.year : ''}년</em>의 기록이 저장에서 지워진다. 이전 세대의 연대기는 사라진다.</p>`,
      foot:`<button class="btn ghost" data-ui="close">취소</button><button class="btn primary" data-ui="new-confirm">새로 시작</button>`
    });
    const b = document.querySelector('[data-ui="new-confirm"]');
    if(b) b.addEventListener('click', ()=>{
      clearSave(); G.state = null; G.battle = null; G.pendingEvent = null; G.pendingDeath = null; G.pendingBattle = null;
      UI.close(); UI.renderCreate();
    });
  }

  function onKey(e){
    if(e.target && ['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if(k === 'escape'){ UI.close(); return; }
    if(!G.state) return;
    if(k === 'n'){
      const r = nextMonthCheck();
      if(r) e.preventDefault();
    } else if(k === 'm'){
      doSkip();
    } else if(k === 'c'){ UI.openChar(); }
    else if(k === 'f'){ UI.openFamily(); }
    else if(k === 'j'){ UI.openChronicle(); }
  }

  function nextMonthCheck(){
    if(G.pendingEvent || G.pendingDeath || (G.battle && !G.battle.result)) return false;
    UI.close();
    const out = nextMonth();
    UI.render();
    Sound.play('page');
    if(out.died) Sound.play('death');
    UI.after();
    return true;
  }

  function doSkip(){
    if(G.pendingEvent || G.pendingDeath || (G.battle && !G.battle.result)) return;
    UI.close();
    const r = skipToEvent();
    UI.render();
    Sound.play('page');
    if(r.months > 0) UI.toast(`${r.months}개월이 흘렀다.`);
    UI.after();
  }

  document.getElementById('btn-next').addEventListener('click', ()=>{
    if(!G.state) return;
    if(G.pendingEvent) { UI.openEvent(G.pendingEvent); return; }
    if(G.pendingDeath) { UI.openDeath(); return; }
    nextMonthCheck();
  });
  document.getElementById('btn-skip').addEventListener('click', ()=>{
    if(!G.state) return;
    doSkip();
  });

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.UI = UI;
  window.G = G;
  window.Sound = Sound;
})();
