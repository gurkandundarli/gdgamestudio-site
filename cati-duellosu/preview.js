import * as T from './three.module.js';
import {makeFighter} from './fighter.js';
import {SoftwareRenderer} from './software.js';

// Keep one small renderer between equipment changes, then release it on exit.
let renderer, activeStop, releaseTimer;

function createRenderer(){
  const canvas=document.createElement('canvas');
  try {
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(context) return new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  } catch {}
  return new SoftwareRenderer();
}

export function preview(el,kit={}){
  activeStop?.();
  clearTimeout(releaseTimer);
  renderer??=createRenderer();
  const canvas=renderer.domElement, software=renderer instanceof SoftwareRenderer;
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none';
  canvas.tabIndex=0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Karakter önizlemesi. Döndürmek için sürükle veya yön tuşlarını kullan.');
  el.replaceChildren(canvas);

  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
  camera.position.set(0,1.43,5);
  camera.lookAt(0,1,0);
  const actor=makeFighter(false,kit.skin,kit.weapon,kit.paint,kit);
  const sky=new T.HemisphereLight(0xfffaff,0x94b0e0,1.88);
  const key=new T.DirectionalLight(0xffe2b2,2.17);
  const rim=new T.DirectionalLight(0x61efff,2.5);
  key.position.set(-4,6,4);
  rim.position.set(3,3,-4);
  scene.add(actor.root,sky,key,rim);

  const bounds=new T.Box3();
  const still=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let angle=2.64, pointer=null, lastX=0, width=0, height=0;
  let frame=0, lastDraw=-Infinity, dirty=true, stopped=false;
  function resize(){
    width=el.clientWidth;
    height=el.clientHeight;
    if(!width||!height)return;
    const ratio=Math.min(window.devicePixelRatio||1,software?1.5:2,Math.sqrt(280000/(width*height)));
    renderer.setSize(Math.round(width*ratio),Math.round(height*ratio),false);
    dirty=true;
  }
  // Fit the actual silhouette on turns, including the longest barrel and scarf.
  function fit(){
    const {min,max}=bounds.setFromObject(actor.root,true);
    const aspect=width/height;
    const halfW=Math.max(1.12*aspect,(max.x-min.x)*.5+.075);
    const center=T.MathUtils.clamp((max.x+min.x)*.15,max.x-halfW+.075,min.x+halfW-.075);
    camera.left=center-halfW;
    camera.right=center+halfW;
    camera.top=halfW/aspect;
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    canvas.style.background='radial-gradient(ellipse '+(23/halfW)+'% 4% at '+
      (50-50*center/halfW)+'% '+(50+49/camera.top)+'%,#06152f99,transparent)';
  }
  function draw(now){
    if(stopped)return;
    frame=requestAnimationFrame(draw);
    if(!width||!height||document.hidden)return;
    if(!dirty&&(still||now-lastDraw<(software?65:32)))return;
    lastDraw=now;
    const t=still?0:now*.001;
    actor.root.rotation.y=angle+(pointer===null?.022*Math.sin(t*1.2):0);
    actor.update(t,0,0,0,0,0);
    if(dirty){fit();dirty=false;}
    renderer.render(scene,camera);
  }
  function down(e){
    if(pointer!==null||e.button!==0)return;
    pointer=e.pointerId;
    lastX=e.clientX;
    canvas.setPointerCapture(pointer);
    canvas.style.cursor='grabbing';
  }
  function move(e){
    if(e.pointerId!==pointer||!width)return;
    angle+=(e.clientX-lastX)*Math.PI*1.6/width;
    lastX=e.clientX;
    dirty=true;
  }
  function up(e){
    if(e.pointerId!==pointer)return;
    pointer=null;
    canvas.style.cursor='grab';
  }
  function keydown(e){
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    e.stopPropagation();
    angle+=e.key==='ArrowLeft'?-.24:.24;
    dirty=true;
  }
  const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,keydown};
  for(const [name,fn] of Object.entries(handlers))canvas.addEventListener(name,fn);
  const observer=new ResizeObserver(resize);
  observer.observe(el);
  resize();
  draw(performance.now());

  function stop(){
    if(stopped)return;
    stopped=true;
    activeStop=null;
    cancelAnimationFrame(frame);
    observer.disconnect();
    for(const [name,fn] of Object.entries(handlers))canvas.removeEventListener(name,fn);
    canvas.remove();
    actor.dispose();
    scene.clear();
    renderer.renderLists?.dispose();
    releaseTimer=setTimeout(()=>{
      renderer.dispose?.();
      renderer.forceContextLoss?.();
      renderer=null;
    },4000);
  }
  activeStop=stop;
  return stop;
}
