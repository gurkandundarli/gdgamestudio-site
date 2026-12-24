import * as T from './three.module.js';

// The four 256px tiles share one sampler, including across wardrobe renders.
// Project on the dominant plane of the original face, before skinning. This
// also gives unmapped, non-indexed batches a consistent grain at any angle.
const tiles={
 cloth:[0,.5,2.3,.78],alloy:[.5,.5,2.8,1.08],
 concrete:[0,0,1.13,1.3],leather:[.5,0,3.9,.91]
};
let atlas;
const painted=new WeakSet();
export function weaveMaterial(material,key){
 const tile=tiles[key];
 if(!tile||!material?.isMeshStandardMaterial||painted.has(material)||typeof Image==='undefined')return;
 if(!atlas){
  atlas=new T.TextureLoader().load('sr55-material.webp');
  atlas.anisotropy=2;
 }
 painted.add(material);
 const coord=new T.Vector4(...tile);
 const prev=material.onBeforeCompile,cache=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>cache+'-weave55';
 material.onBeforeCompile=function(s,r){
  prev.call(this,s,r);
  s.uniforms.grain55={value:atlas};s.uniforms.tile55={value:coord};
  s.vertexShader='varying vec2 face55;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 n55=abs(normal);
   face55=n55.y>max(n55.x,n55.z)?position.xz:n55.x>n55.z?position.zy:position.xy;
  `);
  s.fragmentShader='varying vec2 face55; uniform sampler2D grain55; uniform vec4 tile55;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec2 raw55=face55*tile55.z;
    vec2 uv55=tile55.xy+.006+.488*fract(raw55);
    vec2 dx55=dFdx(raw55)*.488,dy55=dFdy(raw55)*.488;
    float micro55=textureGrad(grain55,uv55,dx55,dy55).g;
    float base55=textureLod(grain55,uv55,4.0).g;
    float detail55=clamp((micro55-base55)*tile55.w*2.1,-.35,.35);
    diffuseColor.rgb*=1.+detail55;
    roughnessFactor=clamp(roughnessFactor-detail55*.54,.12,.96);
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
