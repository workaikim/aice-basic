/* =========================================================
   AICE Basic 교안 공통 효과음 (v1 · 부드럽고 묵직한 교육용)
   - 파일 없이 Web Audio로 합성. 사인파·삼각파만, 로우패스로 날카로움 제거.
   - 사용: <script src="../../assets/aice-sound.js"></script>
           AiceSound.ok() / bad() / tick() / warn() / combo(n) / finish()
           AiceSound.setMuted(true|false), AiceSound.isMuted()
   - 음소거 상태는 localStorage('aice-muted')에 기억.
   ========================================================= */
(function(){
  let ctx=null, master=null, verb=null, muted=false;
  try{ muted = localStorage.getItem("aice-muted")==="1"; }catch(e){}

  function init(){
    if(ctx) return true;
    try{
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      master=ctx.createGain(); master.gain.value=0.5;
      const lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=2200; lp.Q.value=0.4;
      // 아주 짧고 약한 잔향
      verb=ctx.createConvolver();
      const len=Math.floor(ctx.sampleRate*0.5), buf=ctx.createBuffer(2,len,ctx.sampleRate);
      for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}
      verb.buffer=buf;
      const wet=ctx.createGain(); wet.gain.value=0.12;
      master.connect(lp); lp.connect(ctx.destination);
      master.connect(verb); verb.connect(wet); wet.connect(lp);
      return true;
    }catch(e){ return false; }
  }
  // 부드러운 음 하나: 마림바/우드 느낌(기본음 + 약한 2배음)
  function note(freq,{dur=0.45,vol=0.22,delay=0,type="sine",bend=0,attack=0.015,harm=0.18}={}){
    if(muted||!init()) return;
    if(ctx.state==="suspended") ctx.resume();
    const t=ctx.currentTime+delay;
    const g=ctx.createGain();
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+attack);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    g.connect(master);
    [[1,1],[2,harm]].forEach(([mul,amp])=>{
      if(amp<=0) return;
      const o=ctx.createOscillator(), og=ctx.createGain();
      o.type=type; o.frequency.setValueAtTime(freq*mul,t);
      if(bend) o.frequency.exponentialRampToValueAtTime(Math.max(30,freq*mul*bend),t+dur);
      og.gain.value=amp; o.connect(og); og.connect(g);
      o.start(t); o.stop(t+dur+0.05);
    });
  }
  const S={
    // 정답: 완전5도 위로 두 음(G3 → D4), 따뜻하게
    ok(){ note(196,{dur:0.5,vol:0.22}); note(293.66,{dur:0.55,vol:0.2,delay:0.08}); },
    // 오답: 낮고 둔탁한 '툭' (피치가 살짝 내려감)
    bad(){ note(110,{dur:0.22,vol:0.28,bend:0.8,harm:0}); },
    // 클릭: 거의 들리지 않는 작은 톡
    tick(){ note(440,{dur:0.06,vol:0.05,harm:0}); },
    // 데이터 범위 경고: 부드러운 '톡톡'
    warn(){ note(164.81,{dur:0.16,vol:0.2,harm:0}); note(164.81,{dur:0.16,vol:0.2,harm:0,delay:0.17}); },
    // 콤보: 짧은 패드 아르페지오 (단계가 오를수록 한 음씩 추가, 최대 4음)
    combo(n=3){ [196,246.94,293.66,392].slice(0,Math.min(4,Math.max(2,n-1))).forEach((f,i)=>note(f,{dur:0.7,vol:0.14,delay:i*0.09,type:"triangle",harm:0.08})); },
    // 결과: 잔잔한 화음
    finish(){ [130.81,196,261.63,329.63].forEach((f,i)=>note(f,{dur:1.4,vol:0.12,delay:i*0.12,type:"triangle",attack:0.04,harm:0.06})); },
    setMuted(v){ muted=!!v; try{localStorage.setItem("aice-muted",muted?"1":"0")}catch(e){} },
    isMuted(){ return muted; }
  };
  window.AiceSound=S;
})();
