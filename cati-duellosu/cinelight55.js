import * as T from './three.module.js';
import {nightSky,solarTime,rainOn} from './atmosphere.js';
import {skyConditions} from './ballistics.js';
import {floodDepth} from './locations55.js';

const V=T.Vector3, uniform=value=>({value});
// Online games use absolute server seconds. Wrap whole shader cycles so
// sub-frame animation survives conversion to a 32-bit GPU uniform.
const shaderTime=seconds=>seconds%(Math.PI*200);
export const waterLevel=(map,t)=>map===34?-floodDepth(t):({7:-1.65,12:-7.746,14:-2.95,20:-3.27,29:-2.8}[map]??null);

// Reflect the view across the waterline, then replace its near plane with
// that waterline. The reflected view cannot see the underside of the deck.
export function mirrorView(source,dest,plane){
 const pos=source.position,dir=source.getWorldDirection(new V()),n=plane.normal;
 dest.position.copy(pos).addScaledVector(n,-2*plane.distanceToPoint(pos));
 dest.up.set(0,1,0).applyQuaternion(source.quaternion).reflect(n);
 dest.lookAt(dir.reflect(n).add(dest.position));
 dest.updateMatrixWorld();dest.projectionMatrix.copy(source.projectionMatrix);
 const clip=plane.clone().applyMatrix4(dest.matrixWorldInverse);
 const c=new T.Vector4(...clip.normal.toArray(),clip.constant);
 const q=new T.Vector4(Math.sign(c.x),Math.sign(c.y),1,1).applyMatrix4(source.projectionMatrixInverse);
 c.multiplyScalar(2/c.dot(q));
 const m=dest.projectionMatrix.elements;
 m[2]=c.x;m[6]=c.y;m[10]=c.z+1-.0003;m[14]=c.w;
 dest.projectionMatrixInverse.copy(dest.projectionMatrix).invert();
}
const mirrorVertex=`
 uniform mat4 reflectVP;
 varying vec4 ref;
 varying vec3 at;
 #ifdef OCEAN
 varying vec3 paint;
 #endif
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  at=world.xyz;
  ref=reflectVP*world;
  #ifdef OCEAN
  paint=color;
  #endif
  gl_Position=projectionMatrix*viewMatrix*world;
 }`;
const mirrorFragment=`
 uniform sampler2D mirrorMap;
 varying vec4 ref;
 varying vec3 at;
 uniform float clock,neon;
 uniform vec3 tint;
 #ifdef OCEAN
 varying vec3 paint;
 #endif
 void main(){
  vec2 p=at.xz;
  vec3 viewDir=normalize(cameraPosition-at);
  float edge=pow(1.-abs(viewDir.y),3.);
  vec2 wave=vec2(sin(4.2*p.y+clock*2.1+sin(p.x*3.))+.34*sin(27.*p.y-clock*3.),
    cos(p.y*13.+p.x*2.+clock*3.)+.41*cos(21.*p.x-clock));
  vec2 uv=.5+.5*ref.xy/max(.0001,ref.w);
  #ifdef OCEAN
   uv+=wave*vec2(.0038,.013);
  #else
   uv+=wave*vec2(.0008,.003);
  #endif
  vec4 m=texture2D(mirrorMap,clamp(uv,.001,.999));
  float shine=pow(max(0.,cos(p.x*.8+p.y*.37+wave.x*.4)),16.);
  vec3 sky=tint*(.41+.26*wave.y)+vec3(1.,.82,.52)*shine*1.28;
  vec3 rgb=m.rgb+sky*(1.-m.a);
  #ifdef OCEAN
   gl_FragColor=vec4(mix(paint,rgb,.27+.36*edge)+.08*shine,1.);
  #else
   float area=.5+.22*sin(2.1*p.x+sin(4.*p.y))+.18*cos(2.*p.y+.7*p.x)+.1*wave.x;
   vec3 signs=mix(vec3(1.,.017,.28),vec3(.014,.76,1.),smoothstep(-2.,1.7,p.x));
   rgb+=neon*signs*pow(.5+.5*cos(p.x*3.1+.12*wave.y),6.)*(.55+.26*wave.x);
   gl_FragColor=vec4(rgb,(.06+.41*smoothstep(.41,.76,area))*(.77+edge*.36+neon*.18));
  #endif
  #include <colorspace_fragment>
 }`;

// One reusable reflection target for either the sea or the wet pavement.
// On boats the ocean takes priority. Its plane follows platform heave/bank.
function reflections55(renderer,scene){
 const target=new T.WebGLRenderTarget(4,4),view=new T.PerspectiveCamera();
 const plane=new T.Plane(),project=new T.Matrix4();
 const params={mirrorMap:uniform(target.texture),clock:uniform(0),neon:uniform(0),reflectVP:uniform(project),tint:uniform(new T.Color())};
 const shared={uniforms:params,vertexShader:mirrorVertex,fragmentShader:mirrorFragment};
 const sea=new T.ShaderMaterial({...shared,defines:{OCEAN:1},vertexColors:true});
 const wet=new T.ShaderMaterial({...shared,transparent:true,depthWrite:false});
 const floor=new T.PlaneGeometry(1,1);
 const decks=[0,-22].map(z=>{
  const panel=new T.Mesh(floor,wet);
  panel.name='rain-film';panel.rotation.x=-Math.PI*.5;
  panel.position.set(0,.015,z);panel.visible=false;scene.add(panel);return panel;
 });
 let ocean,original,world,last=-1;
 function load(group,map){
  last=-1;world=group.getObjectByName('moving-background');
  ocean=world?.getObjectByName(map===20?'breaking-waves':'sea55');
  if([7,12,14].includes(map))world?.traverse(obj=>{
   if(!obj.isMesh||ocean||!obj.material.isMeshBasicMaterial)return;
   const a=obj.geometry.attributes.position;
   if(a.count>0&&Math.abs(a.getX(0))>85&&Math.abs(a.getY(0)+(map===12?7.746:1.65))<.001)ocean=obj;
  });
  original=ocean?.material;
  for(const [i,d] of decks.entries()){
   d.scale.set(map<5?13.96:12.95,map<5?6.72:4.07,1);
   d.position.z=-22*i+(map<5?(i?-1.54:1.54):0);
  }
 }
 function step(g,t,camera,quality){
  const level=waterLevel(g.map,t);
  const active=quality>=2&&(g.zoom||0)<.65&&!g.showIntro&&!g.victory;
  const reflectSea=active&&level!=null&&ocean&&camera.position.y>level+.15;
  const reflectFloor=active&&level==null&&g.map!==15&&g.map!==17&&(rainOn(g)||[1,18,32].includes(g.map))&&camera.position.y>.2;
  for(const panel of decks)panel.visible=!!reflectFloor;
  if(ocean)ocean.material=reflectSea?sea:original;
  if(!reflectFloor&&!reflectSea){last=-1;return}
  plane.normal.set(0,1,0);plane.constant=reflectSea?-level:-.015;
  if(reflectSea){world.updateWorldMatrix(true,false);plane.applyMatrix4(world.matrixWorld)}
  if(plane.distanceToPoint(camera.position)<.08){if(ocean)ocean.material=original;return}
  params.clock.value=shaderTime(t);params.neon.value=nightSky(g)||g.map===18?1:0;
  params.tint.value.setHex(nightSky(g)?0x585989:0x93cbe5);
  const tick=Math.floor(t*(quality===3?24:15));
  if(tick===last&&!g.cine)return;
  last=tick;
  const span=quality===3?512:320,aspect=camera.aspect;
  target.setSize(Math.round(span*Math.min(1,aspect)),Math.round(span/Math.max(1,aspect)));
  mirrorView(camera,view,plane);
  project.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
  for(const panel of decks)panel.visible=false;
  if(ocean)ocean.visible=false;
  const auto=renderer.shadowMap.autoUpdate;
  try{
   renderer.shadowMap.autoUpdate=false;
   renderer.setRenderTarget(target);renderer.render(scene,view);
  }finally{
   renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=auto;
   if(ocean)ocean.visible=true;
   for(const d of decks)d.visible=!!reflectFloor;
  }
 }
 return {load,step};
}

const processVertex='varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}';
const processFragment=`
 varying vec2 coord;
 uniform sampler2D frame,depth;
 uniform mat4 invProjection,camWorld;
 uniform vec2 pitch;
 uniform vec3 lamp,heat;
 uniform float focus,clock,density,ultra;
 void main(){
  vec2 st=coord;
  if(heat.z>0.){
   vec2 d=(st-heat.xy)*vec2(pitch.y/pitch.x,1.);
   float hot=(1.-smoothstep(.0,.083,abs(d.x)))*smoothstep(-.012,.023,d.y)*(1.-smoothstep(.03,.22,d.y))*heat.z;
   st.x+=.005*sin(st.y*164.-clock*21.+sin(st.x*73.))*hot;
   st.y+=.002*cos(st.x*89.+clock*15.)*hot;
  }
  vec4 color=texture2D(frame,st);
  float z=texture2D(depth,st).r;
  vec4 viewPos=invProjection*vec4(st*2.-1.,z*2.-1.,1.);
  vec3 pos=viewPos.xyz/viewPos.w;
  if(focus>0.){
   // Circle of confusion, in pixels. Keep the actor's extended limbs sharp.
   float radius=smoothstep(.21,.81,abs(1.+focus/pos.z))*(3.7+2.8*ultra);
   if(radius>.18){
    vec2 offset=vec2(radius,0.);
    float weight=1.;
    for(int i=0;i<13;i++){
     if(i==8&&ultra<.5)break;
     offset=mat2(-.7374,.6755,-.6755,-.7374)*offset;
     vec2 uv=st+pitch*offset*sqrt((float(i)+1.)/(8.+5.*ultra));
     color+=texture2D(frame,uv);weight+=1.;
    }
    color/=weight;
   }
  }
  if(density>0.){
   // Integrate light through drifting bands of dust in world space. Stop
   // at the first opaque surface. The bands narrow toward the key light.
   vec3 eye=camWorld[3].xyz;
   vec3 ray=mat3(camWorld)*normalize(pos);
   float endRay=min(42.,length(pos)),scatter=0.;
   for(int i=0;i<7;i++){
    if(i==4&&ultra<.5)break;
    vec3 sampleAt=eye+ray*endRay*(float(i)+.5)/(4.+3.*ultra);
    float u=(sampleAt.x+.96*sampleAt.y+.17*sampleAt.z+clock*.52);
    float opening=sin(.93*u+sin(.53*u)+.17*clock)*.57+.37*cos(u*2.64);
    float layer=.48+.32*sin(.55*sampleAt.z+.28*clock+.27*sampleAt.x);
    scatter+=layer*(.24+1.8*smoothstep(.29,.72,opening));
   }
   float fog=clamp(density*endRay*(.014+.048*scatter/(4.+3.*ultra)),0.,.25);
   color.rgb=mix(color.rgb,lamp,fog);
   color.a=mix(color.a,1.,fog);
  }
  // Canvas alpha is premultiplied in output space, the target is linear.
  gl_FragColor=vec4(color.rgb/max(.001,color.a),color.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb*=gl_FragColor.a;
 }`;
export function cineLight(renderer,scene){
 const reflections=reflections55(renderer,scene);
 const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
 const params={
  frame:uniform(target.texture),depth:uniform(target.depthTexture),invProjection:uniform(null),camWorld:uniform(null),
  pitch:uniform(new T.Vector2()),lamp:uniform(new T.Color()),heat:uniform(new V()),
  focus:uniform(0),clock:uniform(0),density:uniform(0),ultra:uniform(0)
 };
 const material=new T.ShaderMaterial({vertexShader:processVertex,fragmentShader:processFragment,uniforms:params,depthTest:false,depthWrite:false});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;screen.add(quad);
 const display=new T.Vector2(),amber=new T.Color(0xffba73);
 function draw(camera,g,time,quality,focus,heat){
  reflections.step(g,time,camera,quality);
  const weather=skyConditions(g.map,g.turn).kind;
  const haze=['fog','dust','storm'].includes(weather);
  const shafts=!(g.zoom>.12)&&![23,31].includes(g.map);
  if(quality<2||!focus&&!heat&&!(shafts&&(quality===3||haze))){
   renderer.render(scene,camera);return;
  }
  renderer.getDrawingBufferSize(display);
  const scale=Math.min(1,Math.sqrt((quality===3?2260000:1380000)/(display.x*display.y)));
  const w=Math.round(display.x*scale),h=Math.round(display.y*scale);
  target.setSize(w,h);
  params.invProjection.value=camera.projectionMatrixInverse;params.camWorld.value=camera.matrixWorld;
  params.pitch.value.set(1/w,1/h);params.focus.value=focus;params.clock.value=shaderTime(time);
  params.ultra.value=quality===3?1:0;
  params.density.value=shafts?(haze?.098:.059):0;
  params.lamp.value.setHex(nightSky(g)?0x649fc7:0xbfdaf8).lerp(amber,nightSky(g)?0:weather==='dust'?.93:.75*solarTime(g.map,time).gold);
  if(heat){
   const center=params.heat.value.copy(heat).project(camera);
   center.set(.5+.5*center.x,.5+.5*center.y,Math.min(1,(g.recoil||0)+(g.eRecoil||0))*3);
  }else params.heat.value.z=0;
  try{renderer.setRenderTarget(target);renderer.render(scene,camera)}
  finally{renderer.setRenderTarget(null)}
  renderer.render(screen,lens);
 }
 return {load:reflections.load,draw};
}
