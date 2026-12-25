import {Vector3 as V,MathUtils as M} from './three.module.js';

// Fixed time steps, sampled on demand. A live fall advances one or two
// frames per tick instead of solving all contacts on the first frame.
// Rewinding reads the same track without mutating the newest simulation.
const frames=72,dt=1.27/frames,count=15,width=count*3;
export function ragdoll(build){
  const out=Array.from({length:count},()=>new V()),delta=new V();
  const track=new Float32Array((frames+1)*width);
  const nodes=out.map(()=>({p:new V(),old:new V(),r:0,w:0,friction:0,rebound:0}));
  const bars=[];
  let identity,baked=0;
  function reset(side,region,blast,kneel,wet){
    let next=0;
    bars.length=0;
    function particle(x,y,z,r,mass,friction=.18,rebound=.16){
      const node=nodes[next];
      node.p.set(x,y,z);node.old.copy(node.p);
      node.r=r;node.w=1/mass;
      node.friction=friction*(wet?.58:1);node.rebound=rebound;
      return next++;
    }
    function bar(i,j,rest,min=0){
      const a=nodes[i],b=nodes[j];
      const length=rest??a.p.distanceTo(b.p);
      bars.push({a,b,length,min,ratio:a.w/(a.w+b.w)});
    }
    function kick(i,x,y,z){nodes[i].old.addScaledVector(delta.set(x,y,z),-dt)}
    const h=.886-.54*kneel;
    const pelvis=particle(0,h,0,.195,7);
    const ribs=particle(0,h+.431,0,.304,10);
    const skull=particle(0,h+.795,-.038,.236,4,.29,.08);
    bar(pelvis,ribs);bar(ribs,skull);bar(pelvis,skull,.8,.678);
    const leg=region==='leg',shoulder=region==='shoulder';
    // The location of the impulse controls spin. A struck boot slides
    // out from under the hips, while a shoulder strike winds the trunk.
    const impulse=1/Math.sqrt(build);
    kick(pelvis,side*(leg?.64:.21),leg?-.88:.24,blast?2.7:1.22);
    kick(ribs,side*(shoulder?1.17:.45)*impulse,blast?2.9:leg?.36:1.39,blast?4.1:2.46);
    kick(skull,side*(region==='head'?1.48:.65),1.14,region==='head'?4.55:2.26);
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
      bar(skull,hand,1.19,.293);
      bar(ribs,hand,.96,.241);
      bar(ribs,elbow,.72,.263);
      bar(pelvis,hand,1.34,.214);
      const struck=s===side;
      kick(arm,s*.36,.9,shoulder&&struck?5.4:1.82);
      kick(elbow,s*1.41,1.07,.98);
      kick(hand,s*2.67,blast?3.87:1.51,struck?2.16:.84);
      kick(hip,s*.13,.19,1.23);
      kick(knee,s*.55,.91,leg&&struck?3.8:-.29);
      kick(boot,s*(leg&&struck?1.52:.41),blast?1.86:0,leg&&struck?1.08:-.5);
    }
    bar(3,9);bar(6,12);bar(3,12);bar(6,9);
    bar(7,13,1.12,.237);bar(8,14,1.67,.232);
    for(let i=0;i<count;i++)nodes[i].p.toArray(track,i*3);
    baked=0;
  }
  function advance(target,gravity){
    const g=gravity*dt*dt;
    while(baked<target){
      for(let i=0;i<count;i++){
        const {p,old,r,friction,rebound}=nodes[i];
        delta.subVectors(p,old).multiplyScalar(.993);
        old.copy(p);
        if(p.y<=r+.0001){
          const normal=Math.max(0,-delta.y)+g;
          const drag=Math.max(0,1-friction*normal/(Math.sqrt(delta.x**2+delta.z**2)+1e-8));
          delta.x*=drag;delta.z*=drag;
          if(delta.y<0)delta.y*=-rebound;
        }
        p.add(delta);p.y-=g;
      }
      for(let pass=0;pass<7;pass++){
        for(let i=0;i<bars.length;i++){
          const {a,b,length,min,ratio}=bars[i];
          const d2=delta.subVectors(a.p,b.p).lengthSq();
          if(min&&d2>=min*min&&d2<=length*length)continue;
          const d=Math.sqrt(d2)||1e-6;
          const correction=1-(d<min?min:length)/d;
          a.p.addScaledVector(delta,-ratio*correction);
          b.p.addScaledVector(delta,(1-ratio)*correction);
        }
        for(let i=0;i<count;i++){
          const {p,r}=nodes[i];p.y=Math.max(p.y,r);
        }
      }
      baked++;
      for(let i=0;i<count;i++)nodes[i].p.toArray(track,baked*width+i*3);
    }
  }
  return function sample(f,side,region,blast,kneel,gravity=9.81,wet=false){
    const key=region+':'+side+':'+blast+':'+(kneel>.5)+':'+gravity+':'+wet;
    if(identity!==key){reset(side,region,blast,kneel>.5?1:0,wet);identity=key}
    const frame=M.clamp(f,0,1)*frames,i=Math.min(frames-1,Math.floor(frame));
    advance(i+1,gravity);
    for(let k=0;k<count;k++){
      const j=i*width+3*k;
      out[k].fromArray(track,j).lerp(delta.fromArray(track,j+width),frame-i);
    }
    return out;
  };
}
