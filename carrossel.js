(() => {
  const pile=document.querySelector('.pilha');
  const cards=[...pile.querySelectorAll('.case')];
  const names=cards.map(card=>card.querySelector('h3').textContent);
  const output=document.querySelector('.controle output');
  const choices=document.querySelectorAll('.faixa a');
  const arrows=document.querySelectorAll('.setas button');
  let index=0, preview=-1, touch=null;
  let hoverTimer;
  function cancelHover(){clearTimeout(hoverTimer)}
  pile.addEventListener('pointerdown',cancelHover,true);
  window.addEventListener('blur',cancelHover);
  function highlight(i){
    cancelHover();
    if(!touch && preview===i)return;
    preview=i;
    const selected=i<0?index:i;
    cards.forEach((card,j)=>{
      card.classList.toggle('destaque',j===selected);
      card.classList.toggle('puxado',j===i);
    });
    pile.classList.toggle('escolhendo',i>=0);
    output.textContent=String(selected+1).padStart(2,'0')+' / 08   '+names[selected];
  }
  const mobile=matchMedia('(max-width:820px)');
  let position=0,coast=0;
  mobile.addEventListener('change',()=>layout(position));
  const wrap=n=>((n%cards.length)+cards.length)%cards.length;
  function markChoice(){
    choices.forEach(link=>{
      if(link.hash==='#'+cards[index].id)link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    });
  }
  function layout(to){
    position=to;
    const next=wrap(Math.round(to));
    const changed=index!==next;
    index=next;
    if(changed)markChoice();
    cards.forEach((card,i)=>{
      const d=wrap(i-to+cards.length/2)-cards.length/2;
      card.style.setProperty('--d',d);
      card.style.setProperty('--lado',Math.sign(d));
      card.style.setProperty('--dist',Math.abs(d));
      card.style.setProperty('--ang',-d*(mobile.matches?5:12)+'deg');
      card.style.setProperty('--ordem',5-Math.round(Math.abs(d)));
      card.inert=mobile.matches ? Math.abs(wrap(i-next+4)-4)>1 : Math.abs(d)>2.65;
      card.querySelector('.abrir')?.setAttribute('tabindex',i===index?'0':'-1');
    });
    if(changed && preview<0){preview=-2;highlight(-1)}
  }
  function move(to){
    cancelAnimationFrame(coast);
    coast=0;
    pile.classList.remove('arrastando');
    layout(to);
    preview=-2;
    highlight(-1);
  }
  cards.forEach((card,i)=>{
    card.addEventListener('recolher',()=>move(i));
    card.addEventListener('pointerenter',e=>{
      if(touch || coast || spinning || e.pointerType!=='mouse')return;
      cancelHover();
      hoverTimer=setTimeout(()=>{
        if(touch || coast || spinning || !card.matches(':hover') || document.querySelector('dialog[open]'))return;
        highlight(i);
        card.querySelector('.abrir')?.dispatchEvent(new Event('destacar'));
      },350);
    });
    card.addEventListener('pointerleave',()=>{
      cancelHover();
      if(!touch&&preview===i&&!document.querySelector('dialog[open]'))highlight(-1);
    });
    card.addEventListener('focusin',e=>{
      if(!spinning && e.target.matches(':focus-visible'))highlight(i);
    });
    card.addEventListener('focusout',()=>{if(!touch)highlight(-1)});
  });
  arrows[0].onclick=()=>slide(-1);
  arrows[1].onclick=()=>slide(1);
  pile.addEventListener('click',e=>{
    if(e.target.matches('.case.puxado'))e.target.querySelector('button')?.click();
  });
  pile.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    move(index+(e.key==='ArrowLeft'?-1:1));
    cards[index].querySelector('button').focus({preventScroll:true});
  });
  let blockClick=false;
  pile.addEventListener('dragstart',e=>e.preventDefault());
  pile.addEventListener('click',e=>{
    if(blockClick && e.detail){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  function slide(direction){
    cancelAnimationFrame(coast);
    highlight(-1);
    pile.classList.add('arrastando');
    settle(0,Math.round(position)+direction);
  }
  function settle(velocity,destination){
    const start=position;
    const projected=start+Math.max(-2.6,Math.min(2.6,velocity*185));
    const end=destination??Math.round(projected);
    if(reduced.matches||Math.abs(end-start)<.002){move(end);return}
    const duration=Math.min(880,340+Math.abs(end-start)*165);
    const began=performance.now();
    function glide(now){
      const t=Math.max(0,Math.min(1,(now-began)/duration));
      const progress=destination===undefined?1-(1-t)**3:t*t*(3-2*t);
      layout(start+(end-start)*progress);
      if(t<1)coast=requestAnimationFrame(glide);
      else move(end);
    }
    coast=requestAnimationFrame(glide);
  }
  pile.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    blockClick=false;
    cancelAnimationFrame(coast);
    coast=0;
    const held=e.target.closest('.case');
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,time:e.timeStamp,
      finger:e.pointerType==='touch',velocity:0,start:position,held,step:parseFloat(getComputedStyle(pile).getPropertyValue('--passo'))*innerWidth/100};
  });
  window.addEventListener('pointermove',e=>{
    if(!touch||e.pointerId!==touch.id)return;
    const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
    if(!blockClick){
      if(Math.hypot(dx,dy)<6)return;
      if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx))return;
      blockClick=true;
      if(e.isTrusted)pile.setPointerCapture(e.pointerId);
      pile.classList.add('arrastando');
      touch.held?.classList.add('segurado');
    }
    const dt=Math.max(4,e.timeStamp-touch.time);
    const speed=(touch.lastX-e.clientX)/dt/touch.step;
    touch.velocity=dt>100?speed:touch.velocity*.55+speed*.45;
    touch.lastX=e.clientX;
    touch.time=e.timeStamp;
    const slack=touch.finger?0:Math.min(42,touch.step*.22);
    const pull=slack?slack*Math.tanh(dx/slack):0;
    pile.style.setProperty('--mao-x',pull+'px');
    pile.style.setProperty('--mao-y',touch.finger?'0px':32*Math.tanh(dy/54)+'px');
    if(Math.abs(dx)>slack*1.45 && preview>=0)highlight(-1);
    layout(touch.start-(dx-pull)/touch.step);
  });
  function release(e){
    if(!touch||e.pointerId!==touch.id)return;
    const drag=touch;
    touch=null;
    drag.held?.classList.remove('segurado');
    pile.style.removeProperty('--mao-x');
    pile.style.removeProperty('--mao-y');
    if(blockClick){
      if(preview>=0 && Math.abs(position-drag.start)<.12){
        layout(drag.start);
        pile.classList.remove('arrastando');
        if(!drag.held?.matches(':hover'))highlight(-1);
      }else{
        highlight(-1);
        const momentum=e.type==='pointerup'?drag.velocity*Math.exp(-Math.max(0,e.timeStamp-drag.time)/90):0;
        settle(drag.finger?Math.max(-.004,Math.min(.004,momentum)):momentum);
      }
      setTimeout(()=>{if(!touch)blockClick=false},320);
    }else if(pile.classList.contains('arrastando'))move(Math.round(position));
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  pile.addEventListener('lostpointercapture',release);
  document.querySelector('dialog').addEventListener('close',()=>{
    const selected=cards.findIndex(card=>card.contains(document.activeElement));
    if(selected>=0)move(selected);
  });
  function jump(hash){
    const i=cards.findIndex(card=>'#'+card.id===hash);
    if(i>=0 && (i!==index || preview!==-1))move(i);
  }
  move(0);


  const section=pile.closest('section');
  const title=section.querySelector('h2');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let seen=false, spinning=false, effects=[];
  function endMotion(){

    effects.forEach(anim=>anim.cancel());
    effects=[];
    spinning=false;
    pile.classList.remove('troca-direta');
    document.querySelector('.cortina')?.remove();
  }
  function animate(el,frames,options){
    const anim=el.animate(frames,{fill:'backwards',...options});
    effects.push(anim);
    return anim;
  }

  function scrollEntrance(){
    seen=true;
    section.classList.remove('em-espera');
    if(reduced.matches)return;
    const easing='cubic-bezier(.2,.75,.2,1)';
    const text=title.textContent;
    title.setAttribute('aria-label',text);
    title.replaceChildren(...Array.from(text,(letter,i)=>{
      const glyph=document.createElement('span');
      glyph.textContent=letter;
      glyph.style.display='inline-block';
      glyph.setAttribute('aria-hidden','true');
      animate(glyph,[
        {transform:'translateY(.78em) skewX(-9deg)',clipPath:'inset(0 0 100% 0)',opacity:0},
        {transform:'translateY(0) skewX(0deg)',clipPath:'inset(-10%)',opacity:1}
      ],{delay:i*44,duration:395,easing});
      return glyph;
    }));
  }
  function entrance(label, navigate){
    const revealSection=()=>{
      navigate?.();
      section.classList.remove('em-espera');
    };
    seen=true;
    endMotion();

    if(reduced.matches){revealSection();return}
    spinning=true;
    const overlay=document.createElement('div');
    overlay.className='cortina'+(label?' area':'');
    overlay.setAttribute('aria-hidden','true');
    const word=document.createElement('span');
    word.textContent=label||'Projetos';
    overlay.append(word);
    document.body.append(overlay);
    const easing='cubic-bezier(.2,.75,.2,1)';
    // Só troca o conteúdo de fundo quando a cortina cobre toda a janela.
    const rise=animate(overlay,[{transform:'translateY(100%)'},{transform:'translateY(0)'}],
      {duration:235,easing:'cubic-bezier(.48,0,.18,1)'});
    rise.onfinish=()=>{
      pile.classList.add('troca-direta');
      revealSection();

      animate(overlay,[{transform:'translateY(0)'},{transform:'translateY(-101%)'}],
        {duration:285,delay:365,easing:'cubic-bezier(.68,0,.33,1)'}).onfinish=endMotion;
    };
    animate(word,[
      {transform:'translateY(65%) skewX(-8deg)',clipPath:'inset(100% 0 0 0)'},
      {transform:'none',clipPath:'inset(0)'}
    ],{delay:170,duration:200,easing});
  }
  pile.addEventListener('pointerdown',endMotion);
  section.addEventListener('keydown',()=>{if(!spinning)endMotion()});
  arrows.forEach(a=>a.addEventListener('click',endMotion));
  if(!seen)section.classList.add('em-espera');
  // O limite é o conteúdo visível, sem contar o espaço acima e abaixo.
  function resetOutsideProjects(){
    if(section.classList.contains('sem-escolha') || document.querySelector('dialog[open]'))return;
    const top=title.getBoundingClientRect().top;
    const bottom=section.querySelector('.controle').getBoundingClientRect().bottom;
    if(top<innerHeight && bottom>0)return;
    cancelHover();
    cancelAnimationFrame(coast);
    coast=0;
    touch?.held?.classList.remove('segurado');
    touch=null;
    blockClick=false;
    pile.classList.remove('arrastando');
    pile.style.removeProperty('--mao-x');
    pile.style.removeProperty('--mao-y');
    highlight(-1);
    choices.forEach(link=>link.removeAttribute('aria-current'));
    section.classList.add('sem-escolha');
  }
  function checkSection(){
    resetOutsideProjects();
    if(seen||(!scrollY && location.hash!=='#projetos'))return;
    const r=section.getBoundingClientRect();
    if(r.top>innerHeight*.78||r.bottom<0)return;
    if(location.hash==='#contatos' && r.top<0){
      section.classList.remove('em-espera');
      seen=true;
      return;
    }
    scrollEntrance();
  }
  window.addEventListener('scroll',checkSection,{passive:true});
  window.addEventListener('hashchange',()=>{
    if(cards.some(c=>'#'+c.id===location.hash)){
      seen=true;
      section.classList.remove('em-espera');
    }
    checkSection();
  });
  requestAnimationFrame(checkSection);
  document.querySelectorAll('.faixa a,.palco a[href="#projetos"]').forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const label=a.querySelector('b')?.innerHTML.replace(/<br>/gi,' ');
    entrance(label,()=>{
      if(label){
        section.classList.remove('sem-escolha');
        jump(a.hash);
        markChoice();
      }
      if(location.hash!==a.hash){
        try { history.pushState(null,'',a.hash); } catch { location.hash=a.hash; }
      }
      const fits=section.querySelector('.controle').getBoundingClientRect().bottom-section.getBoundingClientRect().top<=innerHeight;
      const showHeading=!label||fits;
      (showHeading?section:pile).scrollIntoView({block:showHeading?'start':'center',behavior:'instant'});
      if(label)cards[index].querySelector('button').focus({preventScroll:true});
      else {section.tabIndex=-1;section.focus({preventScroll:true})}
    });
  }));

  // Cada data acompanha a entrada da linha correspondente.
  const entries=[...document.querySelectorAll('.texto h2,.texto dt')];
  let pending=false;
  function reveal(){
    pending=false;
    const edge=innerHeight*.89;
    const states=entries.map(el=>reduced.matches||el.getBoundingClientRect().top<edge);
    entries.forEach((el,i)=>{
      el.classList.toggle('aguarda-linha',!states[i]);
      if(el.tagName==='DT')el.nextElementSibling.classList.toggle('aguarda-linha',!states[i]);
    });
  }
  function update(){if(!pending){pending=true;requestAnimationFrame(reveal)}}
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  reduced.addEventListener('change',update);
  document.fonts.ready.then(update);
  reveal();
})();
