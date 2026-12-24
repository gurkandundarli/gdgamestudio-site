import {weaveActor} from './surface55.js';
import {reflections,rainOn} from './atmosphere.js';
import * as T from './three.module.js';
import {makeFighter,costumeWind} from './fighter.js';
import {t as translate} from './i18n.js';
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

export function preview(el,kit={},options={}){
  const hero=options.hero===true,studio=!!options.studio,close=studio&&options.closeup;
  activeStop?.();
  clearTimeout(releaseTimer);
  renderer??=createRenderer();
  const canvas=renderer.domElement, software=renderer instanceof SoftwareRenderer;
  if(software)renderer.quality=2;
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none';
  canvas.tabIndex=0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',translate('Karakter önizlemesi. Döndürmek için sürükle veya yön tuşlarını kullan.','Character preview. Drag or use the arrow keys to rotate.'));
  el.replaceChildren(canvas);

  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
  if(!software)reflections(scene);
  camera.position.set(0,close?1.86:hero?1.59:1.43,5);
  camera.lookAt(0,close?1.65:hero?1.268:1,0);
  const actor=makeFighter(false,kit.skin,kit.weapon,kit.paint,{...kit,name:kit.tag||kit.name});
  if(!software)weaveActor(actor.root);
  const inspect=options.engrave&&actor.root.getObjectByName('rifle');
  const plate=new T.Vector3();
  const sky=new T.HemisphereLight(0xfffaff,0x94b0e0,1.88);
  const key=new T.DirectionalLight(0xffe2b2,2.17);
  const rim=new T.DirectionalLight(0x61efff,2.5);
  key.position.set(-4,6,4);
  rim.position.set(3,3,-4);
  scene.add(actor.root,sky,key,rim);

  const bounds=new T.Box3();
  const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let still=!!preference?.matches;
  let angle=studio?options.angle??2.81:hero?2.22:options.victory?3.34:2.45, pointer=null, lastX=0, width=0, height=0;
  let frame=0, lastDraw=-Infinity, dirty=true, stopped=false;
  function resize(){
    width=el.clientWidth;
    height=el.clientHeight;
    if(!width||!height)return;
    const ratio=Math.min(window.devicePixelRatio||1,software?1.5:2,Math.sqrt((studio?(software?505000:1150000):280000)/(width*height)));
    renderer.setSize(Math.round(width*ratio),Math.round(height*ratio),false);
    dirty=true;
  }
  // Fit the actual silhouette on turns, including the longest barrel and scarf.
  function fit(){
    const aspect=width/height;
    if(studio){
      const half=inspect?Math.max(.17,.32/aspect):close?Math.max(.505,.405/aspect):Math.max(1.22,(options.victory?.98:.88)/aspect);
      camera.left=-half*aspect;camera.right=half*aspect;
      camera.top=half;camera.bottom=-half;
      camera.updateProjectionMatrix();
      canvas.style.background='transparent';
      return;
    }
    if(hero){
      // Frame the eyes and shoulders consistently even as the hem flares.
      const half=Math.max(.914,.998/aspect),offset=.092-.17*facing;
      camera.left=offset-half*aspect;camera.right=offset+half*aspect;
      camera.top=half;camera.bottom=-half;
      camera.updateProjectionMatrix();
      canvas.style.background='transparent';
      return;
    }
    const {min,max}=bounds.setFromObject(actor.root,true);
    const halfW=options.victory?Math.max(1.33*aspect,1.25):Math.max(Math.max(1.16,max.y-.91)*aspect,(max.x-min.x)*.5+.112);
    const center=options.victory?0:T.MathUtils.clamp((max.x+min.x)*.15,max.x-halfW+.075,min.x+halfW-.075);
    camera.left=center-halfW;
    camera.right=center+halfW;
    camera.top=halfW/aspect;
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    canvas.style.background='radial-gradient(ellipse '+(23/halfW)+'% 4% at '+
      (50-50*center/halfW)+'% '+(50+49/camera.top)+'%,#06152f99,transparent)';
  }
  let lastWind,facing=0;
  const opened=performance.now();
  const sample=(key,t)=>typeof options[key]==='function'?options[key](t):options[key];
  function draw(now){
    if(stopped)return;
    frame=requestAnimationFrame(draw);
    if(!width||!height||document.hidden)return;
    if(!!preference?.matches!==still){still=!still;dirty=true}
    const requested=hero||studio?options.wind?.()??7:0;
    if(still&&requested!==lastWind)dirty=true;
    if(!dirty&&(still||now-lastDraw<(software?65:32)))return;
    // Lean into the selected breeze, preserving any manual turn offset.
    const target=requested<0?1:0;
    const blend=still||lastWind===undefined?1:1-Math.exp(-Math.max(0,now-lastDraw)/145);
    if(Math.abs(target-facing)>.001)dirty=true;
    facing+=(target-facing)*blend;
    lastWind=requested;
    lastDraw=now;
    const t=still?0:now*.001;
    actor.root.rotation.y=angle+1.51*facing+(pointer===null?(hero?.089:.022)*Math.sin(t*1.2):0);
    const local=Math.cos(actor.root.rotation.y);
    const wind=hero||studio?requested*local*(still?.36:1+.19*Math.sin(t*2.21)+.1*Math.sin(t*4.57+.63)):
      costumeWind(kit.map||0,1,t,still);
    const elapsed=still?(studio?1.62:0):Math.max(0,(now-opened)*.001);
    const victory=sample('victory',elapsed)??0;
    const cycle=elapsed%8.5;
    const reload=sample('reload',elapsed)??(!hero&&!options.victory&&cycle>4&&cycle<5.65?(cycle-4)/1.65:0);
    actor.update(t,0,0,0,0,hero?.58+.17*facing:0,0,'body',1,{
      wind,windTime:t,reduced:still,variant:options.variant||0,intro:sample('intro',elapsed)||0,feedback:sample('feedback',elapsed)||0,victory,reload,celebration:sample('celebration',elapsed),
      map:kit.map,rain:rainOn({map:kit.map||0,turn:1}),gaze:hero?Math.sin(actor.root.rotation.y):undefined
    });
    if(inspect){
      inspect.localToWorld(plate.set(.058,-.006,-.129));
      camera.position.set(plate.x,plate.y+.13,plate.z+4);
      camera.lookAt(plate);
    }
    if(dirty||victory){fit();dirty=false;}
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
    options.onTurn?.(angle);lastX=e.clientX;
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
    angle+=e.key==='ArrowLeft'?-.24:.24;options.onTurn?.(angle);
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
