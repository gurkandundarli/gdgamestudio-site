import * as T from './three.module.js';

// The four 256px tiles share one sampler, including across wardrobe renders.
// Project on the dominant plane of the original face, before skinning. This
// also gives unmapped, non-indexed batches a consistent grain at any angle.
const tiles={
 cloth:[0,.5,2.3,.78],alloy:[.5,.5,2.8,1.08],
 concrete:[0,0,1.13,1.55],wood:[.5,0,1.18,1.64],leather:[.5,0,3.9,.91]
};
let atlas;
const painted=new WeakSet();
export function weaveMaterial(material,key){
 const tile=tiles[key];
 if(!tile||!material?.isMeshStandardMaterial||painted.has(material)||typeof Image==='undefined'||!globalThis.document?.createElementNS)return;
 if(!atlas){
  atlas=new T.TextureLoader().load('sr55-material.webp');
  atlas.anisotropy=2;
 }
 painted.add(material);
 const coord=new T.Vector4(...tile);
 // A shared gun, uniform or piece of cover can also appear in the dry
 // wardrobe. Read the active scene at draw time rather than baking a
 // weather variant of every material into the program cache.
 const response=new T.Vector4(0,0,key==='cloth'?.23:key==='leather'?.42:key==='alloy'?.94:.72,
  key==='wood'?.094:key==='alloy'?.039:0);
 const beforeDraw=material.onBeforeRender;
 material.onBeforeRender=function(renderer,scene,camera,geometry,object,group){
  beforeDraw?.call(this,renderer,scene,camera,geometry,object,group);
  response.x=scene?.userData?.wet95||0;
  response.y=scene?.userData?.relief95||0;
 };
 const prev=material.onBeforeCompile,cache=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>cache+'-weave95';
 material.onBeforeCompile=function(s,r){
  prev.call(this,s,r);
  s.uniforms.response95={value:response};s.uniforms.grain55={value:atlas};s.uniforms.tile55={value:coord};
  s.vertexShader='varying vec2 face55;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 n55=abs(normal);
   face55=n55.y>max(n55.x,n55.z)?position.xz:n55.x>n55.z?position.zy:position.xy;
  `);
  s.fragmentShader='varying vec2 face55; uniform sampler2D grain55; uniform vec4 tile55; uniform vec4 response95;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec2 raw55=face55*tile55.z;
    vec2 uv55=tile55.xy+.006+.488*fract(raw55);
    vec2 dx55=dFdx(raw55)*.488,dy55=dFdy(raw55)*.488;
    float micro55=textureGrad(grain55,uv55,dx55,dy55).g;
    float base55=textureLod(grain55,uv55,4.0).g;
    // Milled grain and laminate streaks stay at the object's scale.
    float detail55=clamp((micro55-base55)*tile55.w*2.1,-.35,.35);
    float fade95=1.-smoothstep(.009,.054,max(length(dx55),length(dy55)));
    if(response95.w>0.)detail55+=response95.w*fade95*
     sin(face55.y*186.+micro55*9.+sin(face55.x*13.)*1.4);
    diffuseColor.rgb*=1.+detail55;
    roughnessFactor=clamp(roughnessFactor-detail55*.54,.12,.96);
   `)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    // World-up faces pool water. Cloth absorbs it while milled metal
    // develops a tighter specular reflection. Reuse the grain sample.
    float coat95=0.;
    if(response95.x>0.){
     float up95=max(0.,inverseTransformDirection(normal,viewMatrix).y);
     coat95=response95.x*(.27+.73*up95)*clamp(.93-detail55*1.51,.52,1.);
     diffuseColor.rgb*=1.-coat95*(.38-.25*response95.z);
     roughnessFactor=mix(roughnessFactor,.106,coat95*response95.z);
    }
    // Screen derivatives give the height gradient in the surface tangent
    // plane without another texture or baked tangents on generated meshes.
    if(response95.y>0.){
     vec3 px95=dFdx(vViewPosition),py95=dFdy(vViewPosition);
     vec3 sx95=cross(py95,normal),sy95=cross(normal,px95);
     float area95=dot(px95,sx95);
     vec3 slope95=dFdx(detail55)*sx95+dFdy(detail55)*sy95;
     float bump95=.0019*response95.y*fade95*(1.-.54*coat95);
     normal=normalize(normal+bump95*sign(area95)*slope95/max(abs(area95),.0000001));
    }
   `);
 };
 material.needsUpdate=true;
}
export function weaveActor(root){
 root.traverse(m=>{
  if(!m.isMesh)return;
  const name=m.material?.name;
  weaveMaterial(m.material,name==='stitched leather'?'leather':name);
 });
}
