  function formaMarca(node) {
    const T=window.THREE;
    const tokens = node.getAttribute('d').match(/[MLCQZ]|-?[0-9.]+/g);
    const shape = new T.Shape();
    let path, op, i=0;
    const x = () => Number(tokens[i++])-378;
    const y = () => 452-Number(tokens[i++]);
    while (i<tokens.length) {
      if (/[A-Z]/.test(tokens[i])) op=tokens[i++];
      switch(op) {
        case 'M':
          if (path) {path=new T.Path();shape.holes.push(path)}
          else path=shape;
          path.moveTo(x(),y());op='L';break;
        case 'L':path.lineTo(x(),y());break;
        case 'Q':path.quadraticCurveTo(x(),y(),x(),y());break;
        case 'C':path.bezierCurveTo(x(),y(),x(),y(),x(),y());break;
        case 'Z':path.closePath();break;
        default:throw Error('Contorno inválido');
      }
    }
    return shape;
  }
(() => {
  const T = window.THREE;
  const button = document.querySelector('.arte button');
  const hero = document.querySelector('#inicio');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!T || !button) return;
  const impulses=[];
  let fallbackFrame=0;
  const svg=button.querySelector('svg');
  function spinAngle(now){
    let angle=0;
    for(let i=impulses.length-1;i>=0;i--){
      const {start,duration}=impulses[i];
      const u=Math.max(0,(now-start)/duration);
      if(u>=1){impulses.splice(i,1);continue}
      const ramp=.1;
      const progress=u<ramp ? u*u/ramp : 1-(1-u)**2/(1-ramp);
      angle+=4*Math.PI*progress;
    }
    return angle;
  }
  function svgSpin(now){
    fallbackFrame=0;
    if(button.classList.contains('pronta'))return;
    const angle=spinAngle(now);
    svg.style.transform=impulses.length?'perspective(1100px) rotateY('+angle+'rad)':'';
    if(impulses.length)fallbackFrame=requestAnimationFrame(svgSpin);
  }
  button.addEventListener('click',()=>{
    if(reduced.matches || hero.inert)return;
    const now=performance.now();
    spinAngle(now);
    impulses.push({start:now,duration:2200+Math.min(impulses.length,6)*210});
    if(impulses.length<=3)button.dispatchEvent(new Event('giro'));
    if(!fallbackFrame&&!button.classList.contains('pronta'))fallbackFrame=requestAnimationFrame(svgSpin);
  });
  reduced.addEventListener('change',()=>{impulses.length=0;svg.style.transform=''});
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const context = canvas.getContext('webgl2', {alpha:true,antialias:true});
  if (!context) return; // O SVG continua disponível sem WebGL.
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30,1,10,8000);
  const mark = new T.Group();
  scene.add(mark);

  // Cada contorno vem do próprio SVG da página. O segundo caminho interno é vazado.
  const face = new T.MeshBasicMaterial({color:0xfff700});
  const edge = new T.MeshPhongMaterial({color:0xffbb00,emissive:0x563100,specular:0xffeda5,shininess:26});
  const pieces = Array.from(document.querySelectorAll('#marca path'), (path,i) => {
    const depth = i ? 54 : 110;
    const geo = new T.ExtrudeGeometry(formaMarca(path), {
      depth,curveSegments:48,bevelSegments:5,bevelSize:i?2:5,bevelThickness:i?5:12
    });
    geo.translate(0,0,-depth/2);
    const mesh = new T.Mesh(geo,[face,edge]);
    mesh.position.z = i*32;
    mark.add(mesh);
    return mesh;
  });
  scene.add(new T.AmbientLight(0xffffff,.47));
  function light(color,strength,x,y,z) {
    const l=new T.DirectionalLight(color,strength);
    l.position.set(x,y,z);scene.add(l);return l;
  }
  const key=light(0xfffef1,2.15,-3,5,6);
  light(0xffee98,1.35,5,-2,2);
  light(0xffffff,2,-1,4,-3);
  button.append(canvas);

  let width,height,visible=false,frame=0,last=0,start=performance.now();
  let x=0,y=0,tx=0,ty=0;
  // O centro do olho vem do recorte do vetor (596, 271).
  let flight=null;
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  function finishFlight(){
    if(!flight)return;
    flight=null;
    camera.clearViewOffset();
    camera.zoom=1;
    camera.position.set(0,0,0);
    canvas.removeAttribute('class');
    button.append(canvas);
    start=-2000;
    resize();
    if(visible){cancelAnimationFrame(frame);draw(performance.now())}
  }
  window.vooMarca={
    start(){
      if(context.isContextLost()||reduced.matches)return false;
      reset();
      const z=camera.position.z;

      canvas.className='voo';
      document.body.append(canvas);
      // A área desenhada exclui a reserva da barra de rolagem.
      const {width:W,height:H}=canvas.getBoundingClientRect();
      flight={W,H,z,p:0};
      renderer.setPixelRatio(Math.min(1.5,devicePixelRatio,1800/Math.max(W,H)));
      renderer.setSize(W,H,false);
      start=-2000;
      return true;
    },
    progress(p){if(flight){flight.p=p;request()}},
    end:finishFlight
  };
  function travel(){
    const {p,W,H,z}=flight;
    const rect=button.getBoundingClientRect();
    const settle=smooth((p-.38)/.59);
    const align=smooth((p-.33)/.61);
    const follow=1-align;
    const depth=p>=.97 ? z : p<.11 ? -40+160*p/.11 :
      120*Math.pow(z/120, 1-Math.pow(1-(p-.11)/.86,1.48));
    mark.rotation.x*=settle;
    mark.rotation.y*=settle;
    mark.rotation.z=mark.rotation.z*settle+.28*follow;
    mark.position.multiplyScalar(settle);
    const eye=new T.Vector3(218,181,0).applyEuler(mark.rotation);
    camera.position.set(eye.x*follow,eye.y*follow,depth);
    camera.zoom=1+(rect.height/H-1)*settle;
    camera.setViewOffset(W,H,(W/2-rect.left-rect.width/2)*settle,
      (H/2-rect.top-rect.height/2)*settle,W,H);
  }

  function resize(){
    if(flight)return;
    width=button.clientWidth;height=button.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setSize(width,height,false);
    const bounds=button.getBoundingClientRect();
    camera.aspect=bounds.width/bounds.height;
    camera.position.z=Math.max(1140,1410/camera.aspect)/(2*Math.tan(Math.PI/12));
    camera.updateProjectionMatrix();request();
  }
  function request(){
    if (!frame && visible && !document.hidden && !context.isContextLost()) frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if (!width || !height || !visible) return;
    const still=reduced.matches;
    const dt=Math.min(.06,(now-last)/1000);
    last=now;
    const lerp=1-Math.exp(-dt*8);
    x+=(tx-x)*lerp;y+=(ty-y)*lerp;
    const t=still?0:now/1000;
    const p=still?1:Math.max(0,Math.min(1,(now-start)/1100));
    const turn=(1-p)**3;
    const settle=Math.sin(p*Math.PI*2)*(1-p);
    const dx=still?0:x, dy=still?0:y;
    mark.rotation.set(-.115+dy*.32+.035*Math.sin(t*1.45)+turn*.6,
      -.20+dx*.46+.055*Math.sin(t*.98)-turn*2.55,
      -.026-dx*.07+.019*Math.sin(t*1.25)-turn*.42);
    mark.position.set(dx*28, -dy*34+Math.sin(t*1.6)*14-105*turn,0);
    mark.scale.setScalar(1-.36*turn+.05*settle);
    for(let i=1;i<pieces.length;i++){
      const lag=Math.max(0,1-p*(1.35-i*.15));
      pieces[i].position.y=-180*lag**3+Math.sin(t*(1.9+i*.3))*i*5;
      pieces[i].position.z=32*i+lag*90;
    }
    key.position.x=-3+dx*2;
    if(flight)travel();
    else if(!still)mark.rotation.y+=spinAngle(now);
    renderer.render(scene,camera);
    button.classList.add('pronta');
    if (!still) request();
  }
  hero.addEventListener('pointermove',e=>{
    if (flight || hero.closest('[inert]') || reduced.matches || e.pointerType==='touch') return;
    const b=button.getBoundingClientRect();
    const clamp=v=>Math.max(-1,Math.min(1,v));
    tx=clamp(2*(e.clientX-b.left)/b.width-1);
    ty=clamp(2*(e.clientY-b.top)/b.height-1);
  });
  function reset(){tx=ty=0}
  hero.addEventListener('pointerleave',reset);
  window.addEventListener('blur',reset);

  reduced.addEventListener('change',()=>{reset();request()});
  canvas.addEventListener('webglcontextlost',()=>button.classList.remove('pronta'));
  canvas.addEventListener('webglcontextrestored',request);
  document.addEventListener('visibilitychange',request);
  new ResizeObserver(resize).observe(button);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()}).observe(button);
  resize();
})();






