import {blend,sculpt} from './sculpt65.js';

// Detail follows the moving bones. The pads, laces, seams and folds are
// baked with each limb so they add no per-frame work or extra draws.
export function fieldKit(style,s,look,bones,tools){
 const {hand,upper,lower,thigh,shin,boot}=bones;
 const {patch,box,ball,ink,steel,pearl,lead,rubber,flap,hide,high,accent}=tools;
 const {pad,trim,cloth,edge}=look;
 const strand=sculpt(patch),{sin,cos,PI}=Math;
 for(const dir of [-1,1]){
   // Stitched glove welt and raised metacarpal guards.
   strand(hand,hide,flap,[[.067*s,.043*dir,.044,.003],[.081*s,.068*dir,.027,.006],
       [.08*s,.053*dir,-.04,.006],[.055*s,.041*dir,-.057,.002]],1,6,5);
   for(let i=0;i<3;i++){
     const x=dir*(.066-.006*i),y=-.003+.026*i,z=-.197+i*.03;
     ball(boot,steel,x,y,z,.016,.013,.014);
     strand(boot,edge,trim,[[x,y,z,.007],[x*.68,y+.015,z-.025,.007],
       [-x*.71,y+.006,z-.017,.007],[-x,y+.021,z+.024,.006]],.87,5,5);
   }
   box(boot,rubber,.104*dir,-.041,.046,.021,.108,.092,0,.14*dir,.26*dir);
   box(boot,trim,.116*dir,-.042,.037,.008,.018,.067,0,.14*dir,.15*dir);
   // Creases converge behind the knee; the shin is padded at the front.
   for(let i=0;i<3;i++){
     strand(thigh,edge,cloth,[[.084*dir,-.346+.023*i,.064,.002],[.115*dir,-.322+.018*i,.007,.016],
       [.111*dir,-.317+.032*i,-.076,.018],[.026*dir,-.312+.026*i,-.116,.001]],.66,5,6);
   }
   box(shin,steel,.093*dir,-.004,-.115,.024,.056,.021,0,.33*dir,-.14*dir);
   ball(shin,trim,.097*dir,-.004,-.131,.009,.01,.006);
 }
 for(let j=0;j<3;j++){
   box(hand,lead,.09*s,.032-j*.024,-.012,.016,.015,.043,-.21);
   box(hand,j===0?trim:steel,.099*s,.032-j*.024,-.022,.005,.008,.024,-.21);
 }
 patch(boot,18,6,(u,v,i,j)=>{
   const a=(u-.5)*2.66,k=sin(v*PI*.6),w=.116+.01*k-.011*v*v;
   return [w*sin(a),-.087+.101*v-.013*v*cos(a),-.05-(.193+.009*k-.008*v*v)*cos(a),
     j===1?lead:j===5?flap:blend(rubber,hide,.15+.39*v)];
 });
 patch(shin,10,6,(u,v,i,j)=>{
   const k=2*u-1;
   return [.067*k,-.072+.139*v+.033*Math.abs(k),-.163+.026*k*k+.043*(v-.46)**2,
     i===0||i===10?lead:j===2?trim:blend(ink,lead,v*.89)];
 });
 // A shaped vambrace over the wrist, with flexible transverse ribs.
 for(let j=0;j<4;j++){
   patch(lower,12,3,(u,v)=>{
     const a=(u-.5)*2.46,r=.073+.005*j+.005*sin(PI*v);
     return [r*sin(a),-.31+.029*j+.018*v-.019*cos(a*2),-r*cos(a),
       blend(j===3?trim:edge,j===3?pearl:steel,.49*sin(PI*v))];
   });
 }
 // Embroidered rank tabs with bevelled edges above each sleeve.
 patch(upper,16,7,(u,v,i,j)=>{
   const a=(u-.5)*1.97,r=.151+.009*sin(PI*v)-.024*v**3;
   return [r*sin(a),-.081+.138*v-.015*cos(a*3),-r*cos(a),
     !i||i===16||!j?edge:j===1?trim:blend(pad,cloth,.58-.48*v)];
 });
 for(let i=0;i<1+style%3;i++)for(const d of [-1,1]){
   box(upper,style%2?trim:high,d*.026,-.05+i*.026,-.159,.059,.013,.009,0,-d*.16,d*.31);
 }
 ball(upper,steel,s*.091,-.046,-.127,.011,.011,.011);
}

export function punctures(node,s,look,tools){
 const {patch,ink}=tools;
 for(let k=0;k<3;k++){
   const x=s*(.062-k*.037),y=.018-.024*k;
   patch(node,12,5,(u,v,i,j)=>{
     const a=u*Math.PI*2,r=(.02-.003*k)*(1+.16*Math.sin(i*7+k))*[.002,.5,.62,.74,.92,1][j];
     const px=x+r*Math.sin(a);
     return [px,y+r*Math.cos(a),-.171+.33*px*px-.008*Math.sin(v*Math.PI),
       [0x080712,ink,0x453032,look.trim,look.edge,look.cloth][j]];
   },false,true);
 }
}

// Coverage is sampled from the baked upward normals, never from the last
// frame. Quantization avoids rewriting buffer attributes between flurries.
export function deposits(geometry,group){
 const {color,position,normal}=geometry.attributes;
 const coverage=[];
 for(let i=0;i<position.count;i++){
   const y=position.getY(i),x=position.getX(i),z=position.getZ(i);
   if(group==='head'&&y<.105)continue;
   if(group==='sleeve'&&y<-.03)continue;
   const slope=normal.getY(i);
   if(slope<.15)continue;
   const grain=.65+.19*Math.sin(x*91+y*167)+.14*Math.cos(z*49-x*124);
   coverage.push(i,slope*grain,color.getX(i),color.getY(i),color.getZ(i));
 }
 let last=0;
 return amount=>{
   const stage=Math.round(amount*24);
   if(last===stage)return;
   last=stage;
   for(let i=0;i<coverage.length;i+=5){
     const value=coverage[i+1]*stage/24,a=Math.min(1,Math.max(0,(value-.071)*1.4));
     color.setXYZ(coverage[i],coverage[i+2]*(1-a)+.76*a,coverage[i+3]*(1-a)+.89*a,coverage[i+4]*(1-a)+a);
   }
   color.needsUpdate=true;
 };
}
