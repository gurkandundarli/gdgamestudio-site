import * as T from './three.module.js';
import {nightSky,solarTime,rainOn} from './atmosphere.js';
import {skyConditions} from './ballistics.js';
import {roadY,motoMap} from './moto75.js';
import {floodDepth} from './locations55.js';

const V=T.Vector3, uniform=value=>({value});
// Online games use absolute server seconds. Wrap whole shader cycles so
// sub-frame animation survives conversion to a 32-bit GPU uniform.
const shaderTime=seconds=>seconds%(Math.PI*200);
export const waterLevel=(map,t)=>map===34?-floodDepth(t):({7:-1.65,12:-7.746,14:-2.95,20:-3.27,29:-2.8,39:-9,40:-1.5,48:-3,53:-1.8}[map]??null);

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
 uniform float clock,neon,motorway,travel125;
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
   uv+=wave*vec2(.0011,.004);
   uv.y+=.0025*sin(p.y*75.+sin(15.*p.x)+clock*2.);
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
   float streak=pow(.5+.5*cos(p.x*3.1+.12*wave.y),6.)*(.55+.26*wave.x);
   float film=.5+.5*sin(34.*p.y+sin(p.x*23.+p.y)+.32*clock);
   rgb+=neon*signs*streak*(.72+.5*film)+max(m.rgb-.4,vec3(0.))*.38;
   area+=.1*(film-.5);
   if(motorway>.5){
    // Move the puddle edges with the road, not the wobble of the
    // reflected image. Both waves repeat exactly over 20 pi metres.
    float laneX=p.x+travel125;
    float pores=sin(5.*p.y+sin(laneX*.7)+.5*sin(p.y*23.));
    area=.365+.10*pores+.11*sin(laneX*.9+p.y*1.3)+.19*film;
    rgb*=vec3(.79,.84,.91);
   }
   float roadFade=1.-step(.5,motorway)*smoothstep(8.,14.,abs(at.x));
   gl_FragColor=vec4(rgb,roadFade*(.056+.44*smoothstep(.35,.76,area))*(.7+edge*.44+neon*.24));
  #endif
  #include <colorspace_fragment>
 }`;

// One reusable reflection target for either the sea or the wet pavement.
// On boats the ocean takes priority. Its plane follows platform heave/bank.
function reflections55(renderer,scene){
 const target=new T.WebGLRenderTarget(4,4),view=new T.PerspectiveCamera();
 const plane=new T.Plane(),project=new T.Matrix4();
 const params={mirrorMap:uniform(target.texture),clock:uniform(0),neon:uniform(0),motorway:uniform(0),travel125:uniform(0),reflectVP:uniform(project),tint:uniform(new T.Color())};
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
  // Swell geometry changes height every frame, so identify the surface by
  // the authored mesh name even when a replay begins mid-wave.
  const name=map===7||map===14?'swell':map===12?'offshore-water':
   map===20?'breaking-waves':map>=36?'sea65':'sea55';
  ocean=world?.getObjectByName(name);
  original=ocean?.material;
  params.motorway.value=motoMap(map)?1:0;
  for(const [i,d] of decks.entries()){
   if(motoMap(map)){
    d.scale.set(158,34.5,1);d.position.set(0,roadY+.011,-11);continue;
   }
   d.position.y=.015;
   d.scale.set(map<5?13.96:12.95,map<5?6.72:4.07,1);
   d.position.z=-22*i+(map<5?(i?-1.54:1.54):0);
  }
 }
 function step(g,t,camera,quality){
  const level=g.map===36?-4.75:waterLevel(g.map,t);
  const active=quality>=2&&(g.zoom||0)<.65&&(!g.showIntro||g.showFly)&&!g.victory;
  const reflectSea=active&&level!=null&&ocean&&camera.position.y>level+.15;
  const reflectFloor=active&&level==null&&g.map!==15&&g.map!==17&&(rainOn(g)||[1,18,32,43,44].includes(g.map))&&camera.position.y>.2;
  for(const d of decks)d.visible=!!reflectFloor&&(!motoMap(g.map)||d===decks[0]);
  if(ocean)ocean.material=reflectSea?sea:original;
  if(!reflectFloor&&!reflectSea){last=-1;return}
  plane.normal.set(0,1,0);plane.constant=reflectSea?-level:-decks[0].position.y;
  if(reflectSea){world.updateWorldMatrix(true,false);plane.applyMatrix4(world.matrixWorld)}
  if(plane.distanceToPoint(camera.position)<.08){if(ocean)ocean.material=original;return}
  params.travel125.value=t===0?0:20*((g.roadTime??t)%Math.PI);
  params.clock.value=shaderTime(t);params.neon.value=nightSky(g)||g.map===18?1:0;
  params.tint.value.setHex(nightSky(g)?0x585989:0x93cbe5);
  const tick=Math.floor(t*(quality===3?24:15));
  if(tick===last&&!g.cine&&!g.showFly)return;
  last=tick;
  const span=quality===3?640:384,aspect=camera.aspect;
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
   for(const d of decks)d.visible=!!reflectFloor&&(!motoMap(g.map)||d===decks[0]);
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
 uniform float focus,clock,density,ultra,rain,blast,nightMix;
 uniform vec3 sunDir;
 float luma(vec4 c){return dot(c,vec4(.23,.61,.16,.18));}
 // Prefer blending along a silhouette to blurring the whole frame.
 vec4 smoothEdge(vec4 c,vec2 st){
  vec2 x=vec2(pitch.x,0.),y=vec2(0.,pitch.y);
  vec4 a=texture2D(frame,st-x),b=texture2D(frame,st+x);
  vec4 d=texture2D(frame,st-y),e=texture2D(frame,st+y);
  vec2 grad=vec2(luma(b-a),luma(e-d));
  float m=dot(grad,grad);
  if(m<.0036)return c;
  vec2 offset=pitch*normalize(vec2(-grad.y,grad.x))*.64;
  vec4 pair=.5*(texture2D(frame,st-offset)+texture2D(frame,st+offset));
  float range=abs(luma(a+b+d+e)-4.*luma(c));
  float factor=.19+.62*smoothstep(.03,.43,range);
  if(ultra>.5&&range>.125){
   // Use a longer tangent only on continuous edges, preserving tiny highlights.
   vec4 wide=.5*(texture2D(frame,st-2.*offset)+texture2D(frame,st+2.*offset));
   pair=mix(pair,wide,.32*(1.-smoothstep(.05,.19,abs(luma(wide-pair)))));
  }
  return mix(c,pair,factor);
 }
 // Paired view-space depth differences suppress self-shadow on tilted roofs.
 float cavity(vec2 st,vec2 off,float z){
  vec2 d=vec2(texture2D(depth,st+off).r,texture2D(depth,st-off).r);
  vec2 dz=(z-d)/max(.0001,1.-z);
  vec2 gap=smoothstep(vec2(.004),vec2(.045),dz)*(1.-smoothstep(vec2(.13),vec2(.31),dz));
  return dot(gap,vec2(1.))*smoothstep(.004,.041,dz.x+dz.y);
 }
 void main(){
  vec2 st=coord;
  float bead=0.;
  if(rain>0.){
   vec2 pos=(st-.5)*vec2(pitch.y/pitch.x,1.);
   vec2 grid=pos*16.;
   float col=fract(sin(floor(grid.x)*64.1)*12273.1);
   grid.y+=clock*(.19+.73*col)+col*13.;
   vec2 id=floor(grid);
   float seed=fract(sin(dot(id,vec2(13.7,67.1)))*3241.53);
   vec2 local=(fract(grid)-.5)*vec2(1.,.76);
   float radius=.048+.105*seed;
   bead=smoothstep(.37,.53,length(pos))*step(.82,seed)*(1.-smoothstep(radius-.032,radius,length(local)));
   st-=local*.055*bead;
   bead*=max(0.,local.y*6.);
  }
  if(heat.z>0.){
   vec2 d=(st-heat.xy)*vec2(pitch.y/pitch.x,1.);
   float hot=(1.-smoothstep(.0,.083,abs(d.x)))*smoothstep(-.012,.023,d.y)*(1.-smoothstep(.03,.22,d.y))*heat.z;
   if(blast>0.){
    float r=length(d);
    float ring=1.-smoothstep(.0,.082,abs(r-(1.-blast)*.43));
    st+=.015*blast*ring*d/max(.001,r);
   }
   st.x+=.006*sin(st.y*164.-clock*21.+sin(st.x*73.))*hot;
   st.y+=.002*cos(st.x*89.+clock*15.)*hot;
  }
  vec4 color=smoothEdge(texture2D(frame,st),st);
  float z=texture2D(depth,st).r;
  vec4 viewPos=invProjection*vec4(st*2.-1.,z*2.-1.,1.);
  vec3 pos=viewPos.xyz/viewPos.w;
  vec3 edgeX=dFdx(pos),edgeY=dFdy(pos);
  if(z<.9998&&color.a>.54){
   float rr=clamp(-29./pos.z,1.6,7.);
   vec2 u=vec2(.924,.383)*rr*pitch;
   vec2 v=vec2(-.383,.924)*rr*pitch;
   float occ=cavity(st,u,z)+cavity(st,v,z);
   if(ultra>.5){
    occ=.63*occ+.37*(cavity(st,(u+v)*.41,z)+cavity(st,(v-u)*.41,z));
   }
   color.rgb*=1.-vec3(.123,.11,.098)*occ;
   // Scene-linear aerial perspective. Isolate distant geometry, leaving
   // cover, riders and the target's silhouette at combat distance intact.
   float rangeFog=smoothstep(30.,123.,-pos.z);
   float hazeGain=.078+.46*density;
   color.rgb=mix(color.rgb,lamp*mix(.64,.19,nightMix)*color.a,rangeFog*hazeGain);
   // Derive a grazing bounce from the depth slope, rejecting depth
   // discontinuities so the light never leaks across a rifle or helmet.

   vec3 surface=cross(edgeX,edgeY);
   float facing=abs(dot(surface,pos))*inversesqrt(max(1.e-12,dot(surface,surface)*dot(pos,pos)));
   float span=max(abs(edgeX.z),abs(edgeY.z))/max(.05,-pos.z);
   float grazing=pow(clamp(1.-facing,0.,1.),3.)*(1.-smoothstep(.018,.068,span));
   color.rgb+=grazing*lamp*(.018+nightMix*.026)*(1.-rangeFog);

   if(density>0.){
    vec3 world=(camWorld*vec4(pos,1.)).xyz;
    vec2 plane=world.xz-sunDir.xz*(world.y/max(.22,sunDir.y));
    float stripe=dot(plane,vec2(.157,.087))-.28*clock;
    float shade=smoothstep(.47,1.27,sin(stripe)+.38*sin(.42*plane.y+.17*clock));
    color.rgb*=1.-shade*vec3(.115,.094,.071)*smoothstep(2.,14.,-pos.z);
   }
  }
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
   float endRay=min(46.,length(pos)),scatter=0.;
   float sun=pow(max(0.,dot(ray,sunDir)),4.);
   vec2 slope=sunDir.xz/max(.13,sunDir.y);
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   for(int i=0;i<7;i++){
    if(i==4&&ultra<.5)break;
    vec3 sampleAt=eye+ray*endRay*(float(i)+.44+.12*jitter)/(4.+3.*ultra);
    vec2 cloud=sampleAt.xz-slope*sampleAt.y;
    float u=cloud.x+.19*cloud.y+clock*.2;
    float opening=sin(.93*u+sin(.53*u)+.17*clock)*.57+.37*cos(u*2.64);
    float layer=.48+.32*sin(.55*sampleAt.z+.28*clock+.27*sampleAt.x);
    scatter+=layer*(.24+1.8*smoothstep(.29,.72,opening));
   }
   float fog=clamp(density*endRay*(.012+.058*scatter/(4.+3.*ultra)),0.,.25);
   fog=clamp(fog*(.72+.72*sun),0.,.31);
   color.rgb=mix(color.rgb,lamp*(1.+sun*.51),fog);
   color.a=mix(color.a,1.,fog);
  }
  if(ultra>.5&&density>0.){
   // An eight point aperture halo on isolated highlights, with no HUD sampling.
   vec3 soft=vec3(0.);
   vec2 stepRay=vec2(1.,0.);
   for(int i=0;i<8;i++){
    stepRay=mat2(.7071,.7071,-.7071,.7071)*stepRay;
    vec4 sampleLight=texture2D(frame,st+stepRay*pitch*(2.8+float(i)*.57));
    soft+=max(sampleLight.rgb-vec3(.71),vec3(0.))*sampleLight.a;
   }
   color.rgb+=soft*.062*color.a;
  }
  color.rgb+=vec3(.81,.95,1.)*bead*.39;
  color.a=mix(color.a,1.,bead*.39);
  if(heat.z>0.){
   vec2 to=(st-heat.xy)*vec2(pitch.y/pitch.x,1.);
   float glare=exp(-length(to)*(blast>0.?6.:24.))*min(1.,heat.z);
   color.rgb+=vec3(1.,.42,.085)*glare*.46;
   color.a=mix(color.a,1.,glare*.46);
  }
  // Canvas alpha is premultiplied in output space, the target is linear.
  vec3 base=max(vec3(0.),color.rgb/max(.001,color.a));
  float luma=dot(base,vec3(.2126,.7152,.0722));
  vec3 shadow=vec3(.94,1.003,1.069);
  vec3 lit=vec3(1.034,1.01,.985);
  base*=mix(shadow,lit,smoothstep(.018,.32,luma));
  // Keep pale snow and glints distinct while preserving midtone contrast.
  vec3 toe=max(vec3(0.),base-.68);
  base=base-toe+toe/(1.+1.78*toe);
  gl_FragColor=vec4(base,color.a);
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
  nightMix:uniform(0),sunDir:uniform(new V()),rain:uniform(0),blast:uniform(0),focus:uniform(0),clock:uniform(0),density:uniform(0),ultra:uniform(0)
 };
 const material=new T.ShaderMaterial({vertexShader:processVertex,fragmentShader:processFragment,uniforms:params,depthTest:false,depthWrite:false});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;screen.add(quad);
 const display=new T.Vector2(),amber=new T.Color(0xffba73);
 function draw(camera,g,time,quality,focus,heat){
  reflections.step(g,time,camera,quality);
  const weather=skyConditions(g.map,g.turn).kind;
  const haze=['fog','dust','storm'].includes(weather);
  const shafts=!(g.zoom>.12)&&![23,31].includes(g.map);
  if(quality<2||!focus&&!heat&&!shafts){
   renderer.render(scene,camera);return;
  }
  renderer.getDrawingBufferSize(display);
  const scale=Math.min(1,Math.sqrt((quality===3?3180000:1830000)/(display.x*display.y)));
  const w=Math.round(display.x*scale),h=Math.round(display.y*scale);
  target.setSize(w,h);
  params.invProjection.value=camera.projectionMatrixInverse;params.camWorld.value=camera.matrixWorld;
  params.pitch.value.set(1/w,1/h);params.focus.value=focus;params.clock.value=shaderTime(time);
  params.ultra.value=quality===3?1:0;
  params.density.value=shafts?(haze?.132:.064)*(1-.89*(g.tunnel||0)):0;
  params.nightMix.value=nightSky(g)?1:0;
  params.rain.value=rainOn(g)&&shafts&&time!==0?1:0;
  params.blast.value=0;
  const sun=scene.children.find(m=>m.isDirectionalLight);
  if(sun)params.sunDir.value.subVectors(sun.position,sun.target.position).normalize();
  else params.sunDir.value.set(-.5,.76,.35).normalize();
  params.lamp.value.setHex(nightSky(g)?0x649fc7:0xbfdaf8).lerp(amber,nightSky(g)?0:weather==='dust'?.93:.75*solarTime(g.map,time).gold);
  const age=g.cine?.kind==='blast'?(g.cine.p-.46)*3:g.t-g.detonated?.time;
  if(age>=0&&age<.42&&time!==0){
   const blast=g.cine?.kind==='blast'?g.cine:g.detonated;
   const center=params.heat.value.set(blast.x,blast.y??.64,blast.z??(blast.mine===false?-1.2:-20.8)).project(camera);
   params.blast.value=1-age/.42;
   center.set(.5+.5*center.x,.5+.5*center.y,params.blast.value);
  }else if(heat){
   const center=params.heat.value.copy(heat).project(camera);
   center.set(.5+.5*center.x,.5+.5*center.y,Math.min(1,(g.recoil||0)+(g.eRecoil||0))*3);
  }else params.heat.value.z=0;
  try{renderer.setRenderTarget(target);renderer.render(scene,camera)}
  finally{renderer.setRenderTarget(null)}
  renderer.render(screen,lens);
 }
 function warm(camera){
  if(!renderer.compileAsync)return;
  const previous=renderer.getRenderTarget();
  try{
   renderer.compileAsync(screen,lens).catch(()=>{});
   renderer.setRenderTarget(target);
   renderer.compileAsync(scene,camera).catch(()=>{});
  }finally{renderer.setRenderTarget(previous)}
 }
 return {load:reflections.load,draw,warm};
}
