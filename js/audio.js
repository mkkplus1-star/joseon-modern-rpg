/* ==========================================================================
   audio.js — Web Audio 기반 효과음 (외부 파일 없음)
   ========================================================================== */
const Sound = {
  ctx:null,
  on:true,
  master:null,
  init(){
    if(this.ctx) return;
    // 자동화/무음 환경(오디오 장치 없음)에서는 컨텍스트를 만들지 않는다.
    try{ if(navigator.webdriver) { this.on = false; return; } }catch(e){}
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.18;
      this.master.connect(this.ctx.destination);
    }catch(e){ this.ctx = null; }
  },
  resume(){
    if(!this.ctx) this.init();
    if(this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type, gain, delay, slide){
    if(!this.on) return;
    this.resume();
    if(!this.ctx) return;
    const t0 = this.ctx.currentTime + (delay||0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if(slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40,slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain||0.5, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },
  noise(dur, gain, delay){
    if(!this.on) return;
    this.resume();
    if(!this.ctx) return;
    const t0 = this.ctx.currentTime + (delay||0);
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for(let i=0;i<len;i++) data[i] = (Math.random()*2-1) * (1 - i/len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = gain||0.25;
    const f = this.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=1200;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t0);
  },
  play(name){
    if(!this.on) return;
    switch(name){
      case 'click': this.tone(660, .05, 'triangle', .25); break;
      case 'coin': this.tone(880, .08, 'square', .2); this.tone(1320, .1, 'square', .16, .06); break;
      case 'good': this.tone(523, .1, 'sine', .35); this.tone(784, .16, 'sine', .28, .09); break;
      case 'bad': this.tone(220, .16, 'sawtooth', .25, 0, 120); break;
      case 'page': this.noise(.08, .12); this.tone(420,.06,'triangle',.15); break;
      case 'event': this.tone(392,.2,'sine',.3); this.tone(523,.3,'sine',.25,.14); break;
      case 'war': this.noise(.3,.35); this.tone(90,.5,'sawtooth',.35,0,50); break;
      case 'birth': this.tone(660,.12,'sine',.3); this.tone(880,.2,'sine',.28,.1); this.tone(1100,.25,'sine',.22,.2); break;
      case 'death': this.tone(196,.8,'sine',.3,0,98); this.tone(147,.9,'sine',.2,.15,73); break;
      case 'era': this.tone(261.6,.5,'sine',.28); this.tone(329.6,.5,'sine',.22,.2); this.tone(392,.7,'sine',.2,.4); break;
      case 'save': this.tone(880,.06,'square',.18); this.tone(1174,.08,'square',.14,.05); break;
    }
  },
  toggle(){
    this.on = !this.on;
    try{ localStorage.setItem('gamun-sound', this.on?'1':'0'); }catch(e){}
    if(this.on) this.play('good');
    return this.on;
  },
  load(){
    try{
      const v = localStorage.getItem('gamun-sound');
      if(v === '0') this.on = false;
    }catch(e){}
  }
};
Sound.load();
