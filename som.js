(() => {
  const control = document.querySelector('#som'), gate = document.querySelector('#ouvir');
  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx;
  try { ctx = new Audio(); } catch { control.hidden = true; return; }
  const output = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = 480;
  filter.Q.value = .35;
  output.connect(filter).connect(ctx.destination);
  let enabled = true, last = -1;
  const voices = new Set();
  function showState(){
    gate.hidden = !enabled || ctx.state === 'running';
    if(ctx.state==='running')window.dispatchEvent(new Event('audio-pronto'));
    control.setAttribute('aria-pressed',String(enabled));
    control.querySelector('span').textContent = enabled ? 'Som on' : 'Som off';
  }
  function unlock(event){
    if(gate.contains(event?.target||null) || event?.target?.closest?.("#som"))return;
    if(enabled && ctx.state !== 'running') ctx.resume().catch(showState);
  }
  ctx.onstatechange = showState;
  showState();
  unlock();
  for(const event of ['pointerdown','touchend','keydown','click'])
    window.addEventListener(event,unlock,{capture:true,passive:true});
  function stop(){
    for(const wave of voices) wave.stop(ctx.currentTime+.016);
    output.gain.setTargetAtTime(0,ctx.currentTime,.004);
    output.gain.setValueAtTime(1,ctx.currentTime+.022);
  }
  // Associa um grave senoidal a um harmônico audível em caixas menores.
  function pulse(from,to,length,volume=.12,delay=0){
    if(!enabled || ctx.state!=='running' || document.hidden)return;
    const start=ctx.currentTime+delay;
    for(const ratio of [1,2]){
      const wave=ctx.createOscillator(), env=ctx.createGain();
      wave.type=ratio===1?'sine':'triangle';
      wave.frequency.setValueAtTime(from*ratio,start);
      wave.frequency.exponentialRampToValueAtTime(to*ratio,start+length);
      env.gain.setValueAtTime(0,start);
      env.gain.linearRampToValueAtTime(volume/(ratio**2),start+.014);
      env.gain.exponentialRampToValueAtTime(.0001,start+length);
      wave.connect(env).connect(output);
      voices.add(wave);
      wave.onended=()=>voices.delete(wave);
      wave.start(start); wave.stop(start+length);
    }
  }
  // Um único estalo de ruído filtrado, sem osciladores ou cauda tonal.
  const sample=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.055),ctx.sampleRate);
  const samples=sample.getChannelData(0);
  for(let i=0;i<samples.length;i++){
    const t=i/ctx.sampleRate;
    samples[i]=(Math.random()*2-1)*Math.min(1,t/.001)*Math.exp(-t/.009);
  }
  function clickSound(){
    if(!enabled || ctx.state!=='running' || document.hidden)return;
    last=ctx.currentTime+.12;
    stop();
    const sound=ctx.createBufferSource(), band=ctx.createBiquadFilter(), gain=ctx.createGain();
    sound.buffer=sample;
    band.type='bandpass';
    band.frequency.value=1250;
    band.Q.value=1.65;
    gain.gain.value=.48;
    sound.connect(band).connect(gain).connect(ctx.destination);
    sound.start(ctx.currentTime+.008);
  }
  control.onclick=()=>{
    enabled=!enabled;
    showState();
    if(!enabled){stop();return}
    ctx.resume().then(clickSound).catch(showState);
  };
  const cues=[[0,138,52,1.2],[900,164,65,1.25],[1750,58,148,1],[2290,180,43,2.1],[3630,110,55,.72]];
  let next=0;
  window.audioIntro = elapsed=>{
    if(elapsed<0){next=0;stop();return}
    if(ctx.state!=='running')return;
    while(next<cues.length && elapsed>=cues[next][0]){
      const [at,a,b,d]=cues[next++];
      if(elapsed-at<300){
        pulse(a,b,d,.21);
        // Médios audíveis também nos alto-falantes do celular.
        pulse(a*2.4,b*2.4,d*.72,.075);
      }
    }
  };
  gate.onclick=async()=>{
    try{ await ctx.resume(); showState(); }catch{ showState(); }

  };
  document.querySelector('.arte button').addEventListener('giro',()=>{
    pulse(294,440,.4,.045);
    [.09,.37,.72,1.18,1.82].forEach((d,i)=>pulse(480-i*40,240,.32,.045-i*.005,d));
  });
  const card=document.querySelector('.retrato');
  card.addEventListener('foto',()=>pulse(240,350,.48,.055));
  card.addEventListener('medalha',()=>{pulse(330,330,.32,.04);pulse(440,440,.4,.035,.09)});
  card.addEventListener('virar',()=>{pulse(280,415,.27,.04);pulse(390,220,.42,.05,.32)});
  document.querySelectorAll('nav a, footer a, .abrir, dialog button, .linha a, .setas button').forEach(link=>{
    const art=link.matches('.faixa a');
    function digital(){
      [294,370,440].forEach((hz,i)=>pulse(hz,hz,.15,.065,i*.055));
    }
    link.addEventListener(link.matches('.abrir')?'destacar':'pointerenter',e=>{
      if((e.type!=='destacar' && e.pointerType!=='mouse')||ctx.currentTime-last<.12)return;
      last=ctx.currentTime; if(art)return digital(); pulse(265,196,.17,.05);
    });
    link.addEventListener('click',clickSound);

  });
})();
