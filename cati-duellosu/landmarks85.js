import * as T from './three.module.js';
import {sides,pi,mod,smooth,ink,steel,silver,white,red,cyan,gold,flint,tube,tip,front,noise,put,beam,drift} from './landscape65.js';
import {blend} from './sculpt65.js';
const {sin,cos,abs}=Math;
const glass=new T.MeshStandardMaterial({metalness:.68,roughness:.093,vertexColors:true});
const shafts=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.048,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});

function gulls({world,batch,animate,low}){
 const n=low?7:14,b=batch();
 // Both wing joints in one draw. A glide lasts for most of each cycle.
 for(let i=0;i<n;i++)for(const d of sides){
  b.tri(white,[0,0,0],[d*.52,.15,.03],[d*.23,.091,.19]);
  b.tri(0x40526f,[d*.52,.15,.03],[d*.88,-.04,.07],[d*.23,.091,.19]);
 }
 // The two opposing wings have opposite winding.
 const flock=put(world,b,'circling-gulls',wing);
 flock.frustumCulled=false;
 const p=flock.geometry.attributes.position;
 p.setUsage(T.DynamicDrawUsage);
 animate.push((t,g)=>{
  let k=0;
  for(let j=0;j<n;j++){
   const u=t*(.22+.11*noise(j))+j*.47;
   const x=sin(u)*18+cos(j*7)*6,y=5.68+cos(u*2)*1.33+sin(j*5)*1.6+g.shock85*2.35,z=-33-6*cos(u);
   const flap=sin(t*9+j*3)*(.07+.3*smooth(sin(u*4),.1,.8)+g.shock85*.19);
   for(const d of sides){
    const bank=sin(u)*d*.14;
    const elbow=.18+flap+bank;
    const write=(dx,dy,dz)=>p.setXYZ(k++,x+dx*d,y+dy,z+dz);
    write(0,0,0);write(.52,elbow,0);write(.23,.09+.5*flap,.24);
    write(.52,elbow,0);write(.91,bank*1.7+flap*1.91+.08,.14);write(.23,.09+.5*flap,.24);
   }
  }
  p.needsUpdate=true;
 });
}
const wing=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});

function harbour(ctx){
 const {world,batch,animate,map,unlit}=ctx,city=map===0;
 const H=city?-3.81:map===18?-9.41:-3;
 if(map!==48){
  const bay=batch();
  for(let j=0;j<20;j++){
   const z=-7-3*j;
   bay.quad(blend(0x1789a8,0x30577a,j/20),[-47,H,z],[47,H,z],[47,H,z-3],[-47,H,z-3]);
  }
  put(world,bay,'harbour',unlit);
 }
 const ship=batch();
 // White passenger ferry, two levels, sloped stem, orange and black funnel.
 for(const d of sides){
  const z=1.32*d;
  ship.box(0x213143,0,.33,0,8.4,.72,2.66);
  ship.box(white,0,1.06,0,7.91,.98,2.61);
  ship.box(white,0,2.1,0,6.38,.95,1.88);
  for(let j=-5;j<=5;j++)ship.box(0x174361,j*.634,1.03,z,.463,.44,.123);
  for(let j=-3;j<=3;j++)ship.box(0x225478,j*.784,2.091,d*.95,.64,.54,.13);
  for(const x of [-2,2])ship.solid(tube,red,x,.89,d*1.412,.249,.071,.249,front);
  for(let j=0;j<2;j++){
   const end=d*(4.73-j*.49);
   ship.box(j?white:ink,end,.51-j*.11,0,1.64,.19,2.11,d*.34);
  }
 }
 ship.box(0xffe4b3,0,1.57,0,8.37,.146,2.78);
 ship.box(white,0,2.64,0,6.77,.148,2.17);
 ship.solid(tube,gold,-.94,3.13,0,.54,1.19,.54);
 ship.solid(tube,ink,-.94,3.62,0,.556,.32,.55);
 ship.box(steel,1.89,3.58,0,.079,1.87,.094);
 ship.box(red,1.53,4.29,0,.744,.46,.045);
 const ferry=put(world,ship,'city-lines');
 const wake=batch();
 for(const d of sides)for(let j=0;j<32;j++)wake.solid(flint,j%2?white:0x73ccdc,3.94-j*.36,0,d*(1.17+j*.084),.392,.094,.194);
 const foam=put(ferry,wake,'stern-wake',unlit);
 animate.push(t=>{
  ferry.position.set(mod(t*(city?2.43:3.41)+21,57)-28.5,H+.11*sin(t*2.17),city?-15.23:map===18?-25:-40);
  ferry.rotation.x=.087*sin(t*1.1);
  ferry.rotation.z=.036*cos(t*2.17);
  foam.position.y=.132;foam.scale.z=1+.08*sin(t*3);
 });
 drift(ctx,world,'harbour-glints',[white,0x98e2ed,0xffdb8f],124,(mark,i,t)=>{
  mark(mod(71*noise(i)-3*t,71)-35,H+.07,-10-31*noise(i+22),.23+.22*sin(i+t*2),.024);
 });
 if(map===18)return;
 const h=map===48?4.41:1.35,z=map===48?-50.5:-38;
 if(city){
  const span=batch();
  span.box(0x536575,0,h-.19,z,86,.37,2.93);
  for(const d of sides){
   const x=d*13;
   for(const s of sides){
    span.box(0xb7c2ce,x,1.77,z+1.49*s,.476,12.62,.465);
    for(let j=0;j<13;j++){
     const at=k=>[k*d,2.36+.032*k*k,z+s*1.49];
     beam(span,0x364961,at(j),at(j+1),.11);
     if(!(j%2))beam(span,0x465667,at(j),[j*d,h,z+s*1.49],.045);
    }
    beam(span,steel,[x,7.83,z+s*1.49],[24*d,h,z+s*1.49],.146);
   }
   span.box(0xb7c2ce,x,7.15,z,.474,.53,3.34);
  }
  put(world,span,'transcontinental-span');
 }
 for(const d of sides){
  const c=batch();
  for(let i=-8;i<=8;i++){
   const x=i*3.5+noise(i)*1.02;
   c.box([0xe3d9bf,0xd43426,0x323d46,gold][(i+8)%4],x,.216,0,1.63,.37,.71);
   c.box(0x304967,x-.06*d,.481,0,.924,.25,.67);
   c.box(white,x+.821*d,.247,0,.053,.155,.69);
  }
  const line=put(world,c,'bridge-traffic',unlit);
  animate.push(t=>line.position.set(d*mod(t*(d===1?6.6:5.62),3.5*17)-d*29.75,h,z+d*.77));
  const trail=line.clone();world.add(trail);
  animate.push(()=>trail.position.copy(line.position).setX(line.position.x+(line.position.x>0?-59.5:59.5)));
 }
}

function streetLight(ctx){
 const {world,batch,unlit,animate,low,map}=ctx;
 const dubai=map===2;
 if(dubai){
  const h=batch();
  for(let i=0;i<36;i++){
   const x=i*2.7-46,z=-49+noise(i+93)*9;
   const y=-1.97+sin(i*.51)*1.74+noise(i+388)*2;
   h.solid(flint,blend(0xb46c42,0xf7ae64,noise(i+45)),x,y-5,z,6,7+noise(i+78)*2,5);
  }
  const wall=put(world,h,'haboob');
  animate.push((t,g)=>{
   wall.position.set(6*sin(.51*t),sin(t*.46)*2.1+g.shock85,-4+cos(.34*t)*3);
   wall.scale.y=1+.094*sin(t*.79);
  });
 }
 const glazing=batch(),shine=batch(),n=low?5:8;
 for(const d of sides)for(let j=0;j<n;j++){
  const x=d*(9.3+j*3.38),z=-33-6*noise(j),h=3+noise(j+12)*12;
  glazing.box(dubai?0xb7724e:0x202544,x,h*.5-7,z,2.83,h+14,3.24);
  for(let s=-1;s<=1;s++)glazing.box(dubai?0xc88e56:0x354963,x+s*.81,h*.5-7,z+1.63,.746,h+14,.045);
  for(let k=0;k<16;k++)shine.box(dubai?0xffcc80:k%2?0x448bce:0xdd447e,x,h-1.02*k,z+1.672,2.82,.065,.04);
 }
 put(world,glazing,'reflective-towers',glass);
 put(world,shine,'skyline-inlays',unlit);
 const gleam=batch();
 for(const d of sides)for(let i=0;i<4;i++){
  const x=d<0?-13:14;
  gleam.box(dubai?0xffde97:d<0?0xff47ab:cyan,x+d*(i-1.5)*.581,i*.35,d<0?-21.39:-20.36,.545,.113,.027);
 }
 const glint=put(world,gleam,'travelling-glint',unlit);
 animate.push(t=>glint.position.y=-2.37+3.12*sin(t*1.7));
 if(dubai)return;
 // Ripple rings expand where the roof catches the light of the side signs.
 const puddles=batch(),arcs=batch(),count=low?12:23;
 for(let j=0;j<count;j++){
  const x=10.9*noise(j)-5.45,z=(j%2?-22:0)+noise(j+36)*2.8-1.37;
  const radius=.27+noise(j+109)*.49;
  for(let i=0;i<14;i++){
   const at=u=>[x+radius*cos(u*pi/7),.014,z+.41*radius*sin(u*pi/7)];
   puddles.tri(x<0?0x47265c:0x16466e,[x,.014,z],at(i+1),at(i));
  }
  for(let i=0;i<8;i++)arcs.quad(i%2?(x<0?0xf061ce:0x4bc7e7):0x536cb1,[0,0,0],[0,0,0],[0,0,0],[0,0,0]);
 }
 put(world,puddles,'wet-paving',glass);
 const ripple=put(world,arcs,'puddle-rings',unlit);
 ripple.frustumCulled=false;
 const p=ripple.geometry.attributes.position;
 p.setUsage(T.DynamicDrawUsage);
 animate.push((t,g)=>{
  let k=0;
  for(let j=0;j<count;j++){
   const x=10.9*noise(j)-5.45,z=(j%2?-22:0)+noise(j+36)*2.8-1.37;
   const u=mod(j*.47+t*1.45,1),r=(.16+noise(j+26)*.18)*u*(1+.5*g.shock85);
   const at=(i,f)=>p.setXYZ(k++,x+cos(i*pi/4)*f,.019,z+sin(i*pi/4)*f*.67);
   for(let i=0;i<8;i++){
    const s=r+.018*(1-u);
    at(i,r);at(i+1,r);at(i+1,s);at(i,r);at(i+1,s);at(i,s);
   }
  }
  p.needsUpdate=true;
 });
}

function railway({group,animate,batch}){
 for(const far of [false,true]){
  const car=group.getObjectByName(far?'far-deck':'near-deck'),coach=car.getObjectByName('passenger-car'),accordion=batch();
  for(let j=0;j<7;j++){
   const x=-8.06-j*.098;
   accordion.box(j%2?0x242336:0x676b77,x,-1.587,0,.083,2.769,3.54);
   accordion.box(0x8f9099,x,-.148,0,.031,.063,3.54);
  }
  accordion.box(0x434353,-8.32,-2.99,0,1.2,.17,1.58);
  const flex=put(car,accordion,'gangway');
  const truck=batch();
  for(const x of [-10.41,-22.73]){
   truck.box(steel,x,-3.31,0,2.84,.31,2.9);
   for(const d of sides){
    truck.solid(tube,ink,x+d*.727,-3.557,0,.406,3.36,.406,front);
    truck.solid(tube,silver,x+d*.727,-3.557,1.72,.199,.133,.199,front);
   }
  }
  put(coach,truck,'bogies');
  // The wagon pivots at the coupling. The damage animation has already
  // restored its local transform, so seeking cannot integrate the yaw.
  animate.push((t,g)=>{
   const k=.064*sin(1.38*t)+.009*cos(5.46*t)+.017*g.shock85;
   coach.rotation.y+=k;
   coach.position.z-=8.58*sin(k);
   coach.position.x+=8.58*(cos(k)-1);
   coach.rotation.x=.027*sin(4.4*t);
   flex.rotation.y=k*.49;
   flex.position.z=-4.18*sin(k);
   flex.visible=abs(coach.position.x)<.7;
  });
 }
}

function airlift(ctx){
 const {group,batch,animate}=ctx;
 for(const far of [false,true]){
  const frame=group.getObjectByName(far?'far-deck':'near-deck');
  const sling=batch();
  for(const d of sides)beam(sling,steel,[d*2.17,0,0],[d*.89,-2.57,0],.062);
  sling.box(0x48603e,0,-2.98,0,2.82,1.38,1.41);
  for(const d of sides){
   sling.box(0x2b3636,d*1.35,-2.98,0,.153,1.5,1.54);
   sling.box(0xc0a04f,d*.74,-2.98,0,.139,1.47,1.51);
  }
  const load=put(frame,sling,'suspended-load');
  load.position.set(0,-3.42,1.33);
  animate.push((t,g)=>{
   load.rotation.z=.18*sin(t*1.62)+.044*cos(t*3.12)+g.shock85*.22;
   load.rotation.x=.119*sin(t*1.89+.54);
  });
  drift(ctx,frame,'rotorwash',[0x91b5d4,0xb3d1f1,white],84,(mark,i,t,g)=>{
   const a=mod(noise(i)+t*1.41,1),r=.52+2.4*a,h=i*.87+t*4.96;
   const d=i%2?1:-1;
   mark(d*(7.54+.64*a)+cos(h)*r,1.8-7.43*a,-2.94+sin(h)*r,.086*sin(pi*a),.019,.113*a);
  });
 }
}

function sunbeams(ctx){
 const {world,batch,map,animate,low,unlit}=ctx;
 if(!low){
  const b=batch();
  for(let j=0;j<18;j++){
   const x=noise(j)*39-21,w=.42+noise(j+44)*1.5,z=-29-noise(j+58)*19;
   b.quad(0xffd49c,[x-5,-8,z],[x-5+w*1.78,-8,z],[x+7+w*.11,18,z],[x+7,18,z]);
  }
  const rays=put(world,b,'sun-shafts',shafts);
  animate.push(t=>rays.position.x=2.7*sin(t*.32));
 }
 const orbs=[];
 world.traverse(o=>{if(o.name==='sunrise-flight'||o.name==='festival-flight')orbs.push(o)});
 for(const [j,orb] of orbs.slice(0,low?4:8).entries()){
  const burner=batch();
  burner.solid(tip,0xff9525,0,.81,0,.39,1.62,.39);
  burner.solid(tip,0xffed87,0,.62,.17,.29,1.24,.28);
  const flame=put(orb,burner,'fire-jet',unlit);
  animate.push((t,g)=>{
   const a=(.5+.5*sin(t*1.54+j*2))**5;
   flame.scale.setScalar(.23+.18*a);
   flame.scale.y=.31+(.61+.091*sin(19*t))*a+.28*g.shock85;
   flame.position.y=map===47?-.7:-.89;
  });
 }
}

export function landmarks(ctx){
 const {map}=ctx;
 if([0,3,7,14,18,26,29,36,48,51,53].includes(map))gulls(ctx);
 if([0,18,48].includes(map))harbour(ctx);
 if([1,2].includes(map))streetLight(ctx);
 if(map===5)railway(ctx);
 if(map===6)airlift(ctx);
 if(map===16||map===47)sunbeams(ctx);
 if([7,14,48,53].includes(map))roughWater(ctx);
 if(map===50)avalanche(ctx);
 if(map===55)firestorm(ctx);
}

function roughWater(ctx){
 const {group,map}=ctx;
 const navy=map===14,north=map===53,y=navy?-2.95:north?-1.8:map===48?-3:-1.65;
 const frame=group.getObjectByName('far-deck');
 drift(ctx,frame,'bow-feathers',north?[cyan,white,0x9bafd9]:[0x9bd5eb,0xd3ffff,white],147,(mark,i,t,g)=>{
  const a=mod(noise(i+73)+t*(1.33+.11*noise(i)),1),w=noise(i),v=noise(i+176);
  const lift=4*a*(1-a)*(1.1+.6*v+1.23*g.shock85),r=.038+.059*v;
  mark((navy?14.8:7.73)-a*(6.71+10.4*w),y+lift-.05,1.09+a*(2.1+2.5*v)+.45*sin(i),r*1.51,r,.097);
 });
 if(north){
  drift(ctx,ctx.world,'northern-glints',[0xa394f2,0x2ac895,0x6cdff1],137,(mark,i,t)=>{
   const x=cos(i*29)*19,w=.5+.44*sin(t*2.3+i);
   mark(x+.48*sin(t*1.7+i),-1.73+.12*sin(t*2.31+i),-4-27*noise(i),w,.025);
  });
 }
}

function avalanche(ctx){
 const {batch,world,animate,low}=ctx;
 const bank=world.getObjectByName('avalanche');
 // Powder boils around the faster leading edge and fans out behind it.
 const foam=batch();
 for(let i=0;i<(low?16:34);i++){
  const r=.64+noise(i)*2.3;
  foam.solid(flint,blend(0xaacde6,white,noise(i+9)),noise(i+8)*19-9,noise(i+42)*3,noise(i+31)*7,r*1.44,r,r);
 }
 const curl=put(bank,foam,'powder-front');
 animate.push((t,g)=>{
  const phase=mod(t,pi*2)/(2*pi);
  curl.scale.y=1+.23*sin(t*6.5)+g.shock85*.53;
  curl.position.set(-3.17+sin(t*1.9),.77+sin(t*4)*.34,2+phase*3.33);
 });
 drift(ctx,bank,'wind-blown-snow',[white,0xd6e7fe,0x9ac1e2],173,(mark,i,t,g)=>{
  const a=mod(noise(i)+t*1.03,1),w=noise(i+41);
  mark(17*noise(i+82)-9-8*a,.45+4*a*(1-a)*(3+6*w+g.shock85),8+a*4,.096*w,.065);
 });
}

function firestorm(ctx){
 const {world,batch,animate,unlit,low}=ctx;
 const fire=batch(),count=low?46:97;
 for(let i=0;i<count;i++)for(const color of [0xf63c12,0xff902a,0xffdd68]){
  fire.tri(color,[0,0,0],[0,0,0],[0,0,0]);
  fire.tri(color,[0,0,0],[0,0,0],[0,0,0]);
 }
 const f=put(world,fire,'ground-fire',unlit);
 f.frustumCulled=false;
 const p=f.geometry.attributes.position;
 p.setUsage(T.DynamicDrawUsage);
 animate.push((t,g)=>{
  let k=0;
  for(let i=0;i<count;i++){
   const a=i*3.11+t*8,b=i*4+t*13;
   const x=mod(noise(i)*75-t*18,75)-37.5,z=-28-noise(i+15)*4;
   const r=.43+.54*noise(i+73),h=r*(4+1.1*cos(a)+1.1*sin(b)+g.shock85*3);
   for(let j=0;j<3;j++){
    const s=1-j*.276,u=r*s,v=h*s,w=z+.09*j;
    const point=(a,b)=>p.setXYZ(k++,a,b-3.44,w);
    point(x-u,0);point(x+u,0);point(x-.68*u,.6*v);
    point(x-.68*u,.6*v);point(x+u,0);point(x-(1.1+.84*sin(a))*u,v);
   }
  }
  p.needsUpdate=true;
 });
 drift(ctx,world,'flying-ash',[0xff5132,gold,0xffe88b],127,(mark,i,t,g)=>{
  const a=mod(noise(i)+t*.56,1);
  const x=mod(57*noise(i+16)-21*t,57)-28+.73*sin(i+3*t);
  const z=-26.3-noise(i+113)*6;
  mark(x,-2.8+14*a+g.shock85,z,.04+.021*sin(i+t),.042,-.09);
 });
}
