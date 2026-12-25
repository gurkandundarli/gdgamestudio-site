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
export function weaveMaterial(material,key,road=null){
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
 material.customProgramCacheKey=()=>cache+(road?'-asphalt125':'-weave95');
 material.onBeforeCompile=function(s,r){
  prev.call(this,s,r);
  s.uniforms.response95={value:response};s.uniforms.grain55={value:atlas};s.uniforms.tile55={value:coord};
  s.vertexShader='varying vec2 face55;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 n55=abs(normal);
   face55=${road?'uv':'n55.y>max(n55.x,n55.z)?position.xz:n55.x>n55.z?position.zy:position.xy'};
  `);
  s.fragmentShader='varying vec2 face55; uniform sampler2D grain55; uniform vec4 tile55; uniform vec4 response95;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec2 raw55=${road?'vec2(face55.x+route125.x,face55.y)*1.25':'face55*tile55.z'};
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
  if(road){
   s.uniforms.route125={value:road};
   s.fragmentShader='uniform vec4 route125;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',roadLighting);
  }
 };
 material.needsUpdate=true;
}

// The road is one curved sheet. Its UVs measure metres before bending.
// Reuse the concrete tile's aggregate and roughness samples, so the only
// extra work is local shading on visible asphalt. No light or shadow pass.
const roadLighting=`
 #include <emissivemap_fragment>
 float distance125=face55.x+route125.x;
 float side125=abs(face55.y+11.);
 float margin125=smoothstep(13.6,17.35,side125);
 float curb125=1.-smoothstep(0.,.82,abs(side125-16.8));

 // Polished wheel tracks fade into the coarse crown of each lane.
 float lane125=side125<5.545?3.68:(side125<9.345?7.41:11.28);
 float delta125=abs(abs(side125-lane125)-1.04+.045*detail55);
 float blur125=min(.48,fwidth(side125));
 float track125=1.-smoothstep(.07,.36+blur125,delta125);
 float tar125=1.-smoothstep(.014,.075+blur125,abs(side125-5.56+.012*detail55));
 diffuseColor.rgb*=1.-track125*(.18+.16*detail55)-.23*tar125-.21*curb125;
 roughnessFactor=clamp(roughnessFactor-.14*track125-.19*tar125+.09*margin125,.12,.96);

 // Break up sunlight along the outer lanes. The varying, staggered
 // tree shadows tile seamlessly over 144 m, including server time wrap.
 float crown125=distance125+.62*face55.y;
 float tree125=.5+.25*sin(.261799388*crown125)+.25*sin(.654498469*crown125+face55.y);
 float shade125=smoothstep(.27,.83,tree125+.16*detail55)*smoothstep(5.,15.,side125);
 float local125=face55.x-route125.y;
 float roof125=1.-smoothstep(52.6,57.8,abs(local125));
 float sky125=(1.-roof125)*route125.w;
 diffuseColor.rgb*=1.-vec3(.30,.24,.15)*shade125*sky125;
 diffuseColor.rgb+=vec3(.024,.012,.004)*route125.z*(1.-shade125)*sky125;

 // Each pool is centred below a pair of existing 5.8 m gallery lights.
 // Soft falloff avoids a strobe at 20 m/s. Side openings cast a second,
 // cooler trapezoid onto the near shoulder between the support piers.
 float phase125=abs(fract(local125/5.8+.5)-.5)*2.;
 float beam125=(1.-smoothstep(.08,1.,phase125));
 float pool125=(.5+.5*beam125)*(1.-smoothstep(.15,4.9,abs(side125-11.51)));
 float gap125=abs(fract((local125+.47*(face55.y-6.))/5.8+.5)-.5);
 float slit125=smoothstep(.03,.24,gap125)*smoothstep(-6.,5.,face55.y)*route125.w;
 totalEmissiveRadiance+=roof125*(1.+.48*detail55)*
   (vec3(.080,.041,.012)*pool125+vec3(.039,.048,.061)*slit125);
`;
export function weaveActor(root){
 root.traverse(m=>{
  if(!m.isMesh)return;
  const name=m.material?.name;
  weaveMaterial(m.material,name==='stitched leather'?'leather':name);
 });
}
