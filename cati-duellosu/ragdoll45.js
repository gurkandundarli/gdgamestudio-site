import {Vector3 as V,MathUtils as M} from './three.module.js';

// Fixed-step position-based dynamics. Bake the small particle rig on impact
// so pausing, scrubbing or dropping render frames never changes the contacts.
const frames=72,dt=1.27/frames;
export function ragdoll(build){
  let track,identity;
  const out=[],delta=new V();
  function bake(side,region,blast,kneel,gravity){
    const nodes=[],bars=[];
    function particle(x,y,z,r,mass,friction=.18,rebound=.16){
      const p=new V(x,y,z);
      const index=nodes.push({p,old:p.clone(),r,w:1/mass,friction,rebound})-1;
      out[index]??=new V();
      return index;
    }
    function bar(i,j,rest,min=0){
      const a=nodes[i],b=nodes[j];
      bars.push({a,b,length:rest??a.p.distanceTo(b.p),min});
    }
    function kick(i,x,y,z){nodes[i].old.addScaledVector(delta.set(x,y,z),-dt)}
    const h=.886-.54*kneel;
    const pelvis=particle(0,h,0,.195,7);
    const ribs=particle(0,h+.431,0,.304,10);
    const skull=particle(0,h+.795,-.038,.236,4,.29,.08);
    bar(pelvis,ribs);bar(ribs,skull);bar(pelvis,skull,.8,.678);
    const leg=region==='leg',shoulder=region==='shoulder';
    kick(pelvis,side*(leg?.49:.21),leg?-.88:.24,blast?2.7:1.22);
    kick(ribs,side*(shoulder?.72:.45),blast?2.9:leg?.36:1.39,blast?4.1:2.46);
    kick(skull,side*.65,1.14,region==='head'?4.55:2.26);
    for(const s of [-1,1]){
      const arm=particle(s*.273*build,h+.44,0,.144,2);
      const elbow=particle(s*.457*build,h+.18,-.081,.104,1);
      const hand=particle(s*.25,h+.23,-.336,.105,.83);
      const hip=particle(s*.117*build,h,0,.146,2.8);
      const knee=particle(s*.18,h*.57,-.12-.21*kneel,.159,2);
      const boot=particle(s*.237,.119,.128*s,.119,1.3,.57,.06);
      bar(arm,ribs);bar(arm,pelvis);bar(hip,pelvis);bar(hip,ribs);bar(arm,hip);
      bar(arm,elbow,.33);bar(elbow,hand,.33);bar(arm,hand,.656,.181);
      bar(hip,knee,.411);bar(knee,boot,.411);bar(hip,boot,.821,.214);
      // The shoulder can hinge freely. A soft lower bound keeps the
      // wrist from passing through the head at the top of the arc.
      bar(skull,hand,1.19,.293);
      bar(ribs,hand,.96,.241);
      const struck=s===side;
      kick(arm,s*.36,.9,shoulder&&struck?5.4:1.82);
      kick(elbow,s*1.41,1.07,.98);
      kick(hand,s*2.67,blast?3.87:1.51,struck?2.16:.84);
      kick(hip,s*.13,.19,1.23);
      kick(knee,s*.55,.91,leg&&struck?3.8:-.29);
      kick(boot,s*.41,blast?1.86:0,-.5);
    }
    bar(3,9);bar(6,12);bar(3,12);bar(6,9);
    track=new Float32Array((frames+1)*nodes.length*3);
    for(let i=0;i<=frames;i++){
      for(let k=0;k<nodes.length;k++){
        const {p,old,r,friction,rebound}=nodes[k];
        p.toArray(track,3*(i*nodes.length+k));
        delta.subVectors(p,old).multiplyScalar(.993);
        old.copy(p);
        if(p.y<=r+.0001){
          // Rubber boots grip the floor while rigid shoulder plates slide.
          const normal=Math.max(0,-delta.y)+gravity*dt*dt;
          const drag=Math.max(0,1-friction*normal/(Math.hypot(delta.x,delta.z)+1e-8));
          delta.x*=drag;delta.z*=drag;
          if(delta.y<0)delta.y*=-rebound;
        }
        p.add(delta);p.y-=gravity*dt*dt;
      }
      for(let pass=0;pass<7;pass++){
        for(const {a,b,length,min} of bars){
          const d=delta.subVectors(a.p,b.p).length()||1e-6;
          const gap=d-(min?M.clamp(d,min,length):length);
          const correction=gap/(d*(a.w+b.w));
          a.p.addScaledVector(delta,-a.w*correction);
          b.p.addScaledVector(delta,b.w*correction);
        }
        for(const {p,r} of nodes)p.y=Math.max(p.y,r);
      }
    }
  }
  return function sample(f,side,region,blast,kneel,gravity=9.81){
    const key=region+':'+side+':'+blast+':'+(kneel>.5)+':'+gravity;
    if(identity!==key){bake(side,region,blast,kneel>.5?1:0,gravity);identity=key}
    const frame=M.clamp(f,0,1)*frames,i=Math.min(frames-1,Math.floor(frame));
    for(let k=0;k<out.length;k++){
      const j=3*(i*out.length+k);
      out[k].fromArray(track,j).lerp(delta.fromArray(track,j+3*out.length),frame-i);
    }
    return out;
  };
}
