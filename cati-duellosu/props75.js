import {blend} from './sculpt65.js';

// Personal props remain attached to their parent articulation through
// arena transforms. All envelopes are sampled from the replay clock.
export function props(style,head,look,tools){
 const {joint,ball,box,patch,steel,ink,pearl}=tools;
 const {pad,trim,edge}=look;
 const gum=joint(head,'bubble gum',0,-.118,-.21);
 const burst=joint(head,'gum pop',0,-.118,-.37);
 const shades=joint(head,'aviators');
 const veil=joint(head,'face veil');
 if(style===9){
   ball(gum,0xf54c8b,0,0,-.123,.131,.131,.131);
   ball(gum,0xffafcb,.039,.055,-.233,.042,.018,.007,-.41,-.37,-.43);
   ball(gum,pearl,.072,.018,-.233,.012,.012,.004);
   for(let i=0;i<9;i++){
     const a=i*2.4;
     ball(burst,i%2?0xffafcb:0xff659b,.18*Math.sin(a),.18*Math.cos(a),-.014*i,.008,.025,.008,0,0,-a);
   }
 }
 if(style===10&&!look.glasses){
   for(const s of [-1,1]){
     patch(shades,22,7,(u,v,i,j)=>{
       const a=2*Math.PI*u,r=[.001,.33,.62,.86,.91,.95,1,1][j];
       const x=(.104+.102*Math.sin(a)*r),y=.003+.073*r*Math.cos(a)+.13*(x-.104);
       return [s*x,y,-.284+.37*x+.019*r*r+(j===7?.016:0),[0x152548,0x113751,0x296380,0x0d1b31,ink,trim,steel,ink][j]];
     },s<0,true);
     box(shades,pearl,s*.148,.032,-.23,.009,.048,.006,0,-s*.39,-s*.42);
     box(shades,trim,s*.207,.021,-.096,.012,.014,.203);
   }
   box(shades,trim,0,.023,-.266,.044,.022,.012);
 }
 if(style===7&&!look.mask){
   patch(veil,30,8,(u,v,i,j)=>{
     const a=(u-.5)*3.68,x=Math.sin(a)*(.212+.012*v);
     return [x,-.232+.165*v+.044*v*Math.abs(Math.sin(a))-.015*Math.cos(a*3)*v,
       -.026-(.21+.022*Math.sin(3*v))*Math.cos(a),j===8?pad:blend(edge,pad,.18+.19*Math.cos(v*15+a))];
   });
 }
 const mist=joint(head,'cold breath');
 // Use a dispersed trail so the opaque software fallback never draws
 // a solid white cloud in front of the eyes.
 for(let i=0;i<31;i++){
   const u=i/30,p=i*2.4,r=.021+u*.084;
   const size=.004+.009*Math.cos(8.1*i)**2;
   ball(mist,i%2?0xb0ccdd:0xe0eff5,r*Math.sin(p),.083*u+r*Math.cos(p),-.27*u,size,size*.72,size);
 }
 return (pose,clock,breathe,wind,eyes)=>{
   gum.visible=pose.gum>.01;
   if(gum.visible)gum.scale.set(pose.gum,pose.gum*(1-.084*(pose.pop||0)),pose.gum);
   burst.visible=pose.pop>.08;
   if(burst.visible)burst.scale.setScalar(pose.pop);
   shades.visible=pose.shades>.03;
   if(shades.visible){
     shades.position.y=.018+.177*(1-pose.shades);
     shades.scale.setScalar(Math.min(1,pose.shades*3));
   }
   veil.visible=style===7&&!look.mask;
   veil.position.y=-.153*(pose.veil||0);
   veil.rotation.x=-.256*(pose.veil||0);
   const phase=pose.frost?pose.exhale:(clock*.62+style*.19)%1;
   const strength=(pose.frost??Math.sin(phase*Math.PI)**2)*breathe;
   mist.visible=strength>.015;
   mist.position.set(wind*.042*phase,-.132+.043*phase,-.298-.39*phase);
   mist.scale.setScalar(.015+strength*(pose.frost?1.26:.87));
   const smoke=mist.children[0].material;
   smoke.opacity=.52*strength;
   if(shades.visible)shades.rotation.z=eyes*.041;
 };
}
