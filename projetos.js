(() => {
 const dialog=document.querySelector('dialog');
 const content=dialog.querySelector('.conteudo');
 const inside=dialog.querySelector('.interior');
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover:hover) and (pointer:fine)');
 let active=null,panelFrame=0;
 function clearFrame(){
   active?.opening?.cancel();
   cancelAnimationFrame(panelFrame);
   dialog.classList.remove('trocando');
   dialog.removeAttribute('style');
   inside.removeAttribute('style');
   dialog.querySelector('.previa')?.remove();
 }
 function restore(){
   if(!active)return;
   const {item,card,button}=active;
   clearFrame();
   item.prepend(card);
   card.querySelector('.mais')?.remove();
   item.style.height='';
   item.classList.remove('selecionado');
   dialog.classList.remove('saindo');
   active=null;
   button.focus({preventScroll:true});
 }
 function collapse(){
   active?.opening?.cancel();
   cancelAnimationFrame(panelFrame);
   const state=active;
   const {item,card}=state;
   const start=dialog.getBoundingClientRect();
   const pile=item.parentElement.getBoundingClientRect();
   const w=item.offsetWidth,h=item.offsetHeight;
   const target={left:pile.left+(pile.width-w)/2,top:pile.top,width:w,height:h};
   const from=start, to=target;

   const scroll=dialog.scrollTop;
   if(!dialog.classList.contains('trocando')){
     const preview=card.querySelector('figure').cloneNode(true);
     preview.className='previa';
     preview.setAttribute('aria-hidden','true');

     state.full=start;
     inside.style.width=dialog.clientWidth+'px';
     inside.style.height=dialog.clientHeight+'px';
     dialog.classList.add('trocando');
     dialog.append(preview);
     dialog.scrollTop=0;
     inside.scrollTop=scroll;
   }
   const preview=dialog.querySelector('.previa');
   const duration=205;
   const began=performance.now();
   function draw(now){
     const t=Math.max(0,Math.min(1,(now-began)/duration));
     const k=t*t*(3-2*t);
     const mix=key=>from[key]+(to[key]-from[key])*k;
     const width=mix('width'),height=mix('height');
     const fade=Math.max(0,Math.min(1,(t-.13)/.74));
     const alpha=1-fade;
     Object.assign(dialog.style,{width:width+'px',height:height+'px',
       left:mix('left')+'px',top:mix('top')+'px',borderRadius:(16*alpha)+'px'});
     // As duas faces cabem no quadro sem mudar a razão entre os eixos.
     const scale=Math.min(width/state.full.width,height/state.full.height);
     inside.style.transform='translate(-50%,-50%) scale('+scale+')';
     inside.style.opacity=alpha;
     preview.style.width=Math.min(width,height*1.3)+'px';
     preview.style.opacity=1-alpha;
     if(t<1){panelFrame=requestAnimationFrame(draw);return}
     dialog.close();restore();
   }
   draw(began);
 }
 function closeCard(){
   if(!active||active.closing)return;
   active.closing=true;
   dialog.classList.add('saindo');
   if(quiet.matches){dialog.close();restore();return}
   active.item.dispatchEvent(new Event('recolher'));
   collapse();
 }
 for(const item of document.querySelectorAll('.case')){
   const card=item.querySelector('.cena'),button=card.querySelector('button');
   button.setAttribute('aria-label','Ver projeto '+card.querySelector('h3').textContent);
   function neutral(){
     card.style.removeProperty('--rx');card.style.removeProperty('--ry');
   }
   item.addEventListener('pointermove',e=>{
     if(item.parentElement.classList.contains('arrastando')||!item.classList.contains('puxado')||active||quiet.matches||!fine.matches||e.pointerType==='touch')return;
     const r=item.getBoundingClientRect();
     card.style.setProperty('--rx', (0.5-(e.clientY-r.top)/r.height)*12+'deg');
     card.style.setProperty('--ry', ((e.clientX-r.left)/r.width-.5)*16+'deg');
   });
   item.addEventListener('pointerleave',neutral);
   card.addEventListener('click',e=>{
     if(!active && !e.target.closest('button,a'))button.click();
   });
   button.onclick=()=>{
     if(active)return;
     const origin=card.getBoundingClientRect();
     active={card,item,button,origin};
     item.style.height=item.offsetHeight+'px';
     item.classList.add('selecionado');
     neutral();
     const more=document.createElement('div');
     more.className='mais';
     more.append(item.querySelector('template').content.cloneNode(true));
     more.querySelector('h2')?.remove();
     card.querySelector('.copy').append(more);
     dialog.classList.toggle('invertido',item.matches(':nth-of-type(even)'));
     dialog.dataset.case=item.id;
     dialog.setAttribute('aria-labelledby',card.querySelector('h3').id);
     content.replaceChildren(card);
     dialog.showModal();
     dialog.scrollTop=0;
     if(quiet.matches)return;
     const full=dialog.getBoundingClientRect();
     const dx=origin.left+origin.width/2-full.left-full.width/2;
     const dy=origin.top+origin.height/2-full.top-full.height/2;
     const angle=parseFloat(getComputedStyle(item).getPropertyValue('--ang'));
     active.opening=dialog.animate([
       {transform:'translate('+dx+'px,'+dy+'px) scale('+origin.width/full.width+','+origin.height/full.height+') perspective(1400px) rotateY('+angle+'deg)'},
       {transform:'translate(0,0) scale(1) perspective(1400px) rotateY(0deg)'}
     ],{duration:560,easing:'cubic-bezier(.18,.78,.18,1)'});
     more.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
       {duration:280,delay:200,fill:'both'});
   };
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeCard()});
 dialog.addEventListener('close',()=>{if(!dialog.open)restore()});
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();closeCard()};
 dialog.addEventListener('click',e=>{
   const r=dialog.getBoundingClientRect();
   if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeCard();
 });

 const root=document.documentElement;
 const intro=document.querySelector('#abertura');
 const skip=intro.querySelector('button');
 const name=intro.querySelector('div');
 const main=document.querySelector('main');
 const art=document.querySelector('.arte');
 const iris=document.createElement('i');
 intro.append(iris);
 const ease='cubic-bezier(.2,.76,.18,1)';
 let running=false,frame,watch,animations=[],using3D=false;
 function play(node,keys,duration,delay,easing=ease){
   animations.push(node.animate(keys,{duration,delay,easing,fill:'both'}));
 }
 function finish(){
   if(!running&&!root.classList.contains("aguarda-som"))return;
   root.classList.remove("aguarda-som");
   running=false;
   window.audioIntro?.(-1);
   clearTimeout(watch);
   cancelAnimationFrame(frame);
   animations.forEach(a=>a.cancel());animations=[];
   root.classList.remove('intro-on','entrou','passagem');
   main.inert=false;
   if(using3D)window.vooMarca.end();
   using3D=false;
   if(document.activeElement===skip)logoButton.focus({preventScroll:true});
 }
 function begin(){
   if(running||motion.matches)return;
   root.classList.remove('aguarda-som');
   running=true;initialWidth=innerWidth;
   root.classList.add('intro-on');
   window.scrollTo({top:0,behavior:'instant'});
   main.inert=true;
   watch=setTimeout(finish,5400);
   name.replaceChildren();
   const yellow='#fff700',black='#0c0d0e';
   const inverse={color:yellow,backgroundColor:black};
   const original={color:black,backgroundColor:yellow};
   play(intro,[inverse,original],900,0,'steps(1,end)');
   for(const [word,delay] of [['PEDRO',0],['RAMIRO',900]]){
     const line=document.createElement('strong');
     name.append(line);
     for(const [i,letter] of [...word].entries()){
       const part=document.createElement('span');part.textContent=letter;line.append(part);
       play(part,[{transform:'translateY('+(i%2?'-115':'115')+'%) skewX(-12deg)'},{transform:'none'}],390,delay+40+i*48);
     }
     play(line,[{transform:'scale(1.04)'},{transform:'scale(1)'}],680,delay);
     if(!delay)play(line,[{clipPath:'inset(0)'},{clipPath:'inset(0 0 100%)'}],180,710);
     else play(line,[{transform:'scale(1)'},{transform:'scale(.015) rotate(-12deg)'}],410,1740,'cubic-bezier(.7,0,.8,.25)');
   }
   play(iris,[{transform:'rotate(-18deg) scale(.001)'},{transform:'rotate(0deg) scale(1)'}],360,1970,'cubic-bezier(.66,0,.95,.5)');
   let zero=document.timeline.currentTime??performance.now();
   function tick(now){
     if(!running)return;
     const elapsed=now-zero;
     window.audioIntro?.(elapsed);
     if(elapsed>=2290 && !root.classList.contains('passagem')){
       root.classList.add('passagem');
       using3D=window.vooMarca?.start()||false;
       if(!using3D){
         const r=art.getBoundingClientRect();
         const tx=innerWidth/2-r.left-r.width/2,ty=innerHeight/2-r.top-r.height/2;
         play(art,[{transform:'translate('+tx+'px,'+ty+'px) scale(12) rotate(15deg)'},{transform:'none'}],1800,0,'cubic-bezier(.24,.72,.2,1)');
       }
     }
     const p=Math.max(0,Math.min(1,(elapsed-2290)/1900));
     if(using3D)window.vooMarca.progress(p);
     if(p>.69)root.classList.add('entrou');
     if(p>=1){finish();return}
     frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);
 }
 skip.onclick=finish;
 window.addEventListener('keydown',e=>{if(e.key==='Escape')finish()});
 window.addEventListener('hashchange',finish);
 let initialWidth=innerWidth;
 window.addEventListener('resize',()=>{if(Math.abs(initialWidth-innerWidth)>40)finish()});
 motion.addEventListener('change',finish);

 if(root.classList.contains('intro-on')){
   if(document.querySelector('#ouvir').hidden)begin();
   else{
     root.classList.add('aguarda-som');
     main.inert=true;
     window.addEventListener('audio-pronto',()=>{
       if(root.classList.contains('aguarda-som'))begin();
     },{once:true});
   }
 }
 clearTimeout(window.introGuard);
})();
