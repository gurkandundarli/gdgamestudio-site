import * as T from './three.module.js';
import {gearParts,skyConditions} from './ballistics.js';

// Presentation only. The turn's authoritative wind determines the direction.
// A soft local breeze on sheltered roofs has no effect on projectiles.
export function costumeWind(map,turn,t,reduced=false){
  const wind=skyConditions(map,turn).wind||-3.35;
  return reduced?wind*.36:wind*(1+.23*Math.sin(t*2.21)+.12*Math.sin(t*4.57+.63));
}

// Articulated low-poly duellist, in metres. The caller owns the transform of root.
// The clothing, face and equipment are baked into one coloured mesh per joint.
export function makeFighter(enemy=false, style=0, weapon=0, paint=0, kit={}) {
  const V = T.Vector3, mix = T.MathUtils.lerp, pi = Math.PI;
  function joint(parent, name, x=0, y=0, z=0) {
    const node = new T.Group();
    node.name=name;
    node.position.set(x,y,z);
    if (parent) parent.add(node);
    return node;
  }
  const root = joint(null,enemy?'Kızıl':'Turkuaz'), actor=joint(root,'pose');
  const torso=joint(actor,'torso'), head=joint(torso,'head',0,.805,-.044);
  const gun=joint(actor,'rifle'), muzzle=joint(gun,'muzzle',0,0,-1.445);
  const material = new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.06});
  const alloy = new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.46});
  const parts=gearParts(kit?.gear);
  const cache=new Map(), colour=new T.Color();
  function batch(group) {
    if (!cache.has(group)) cache.set(group,{v:[],c:[]});
    return cache.get(group);
  }
  function tri(group,c,a,b,d) {
    const data=batch(group);
    data.v.push(...a,...b,...d);
    colour.setHex(c);
    for(let i=0;i<3;i++) data.c.push(colour.r,colour.g,colour.b);
  }
  function quad(g,c,a,b,d,e) {tri(g,c,a,b,d);tri(g,c,a,d,e);}
  function solid(g,c,geo,x,y,z,rx=0,ry=0,rz=0) {
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const p=geo.getAttribute('position'), idx=geo.index, out=batch(g);
    colour.setHex(c);
    for(let k=0;k<(idx?idx.count:p.count);k++){
      const i=idx?idx.getX(k):k;
      out.v.push(p.getX(i),p.getY(i),p.getZ(i));
      out.c.push(colour.r,colour.g,colour.b);
    }
    geo.dispose();
  }
  const box=(g,c,x,y,z,w,h,d,...r)=>solid(g,c,new T.BoxGeometry(w,h,d),x,y,z,...r);
  const ball=(g,c,x,y,z,w,h,d,...r)=>solid(g,c,new T.IcosahedronGeometry(1,0).scale(w,h,d),x,y,z,...r);
  const tube=(g,c,x,y,z,rt,rb,len,rx=0,rz=0)=>solid(g,c,new T.CylinderGeometry(rt,rb,len,10),x,y,z,rx,0,rz);
  const barrel=(c,z,r,len,y=0)=>tube(gun,c,0,y,z,r,r,len,pi/2);
  // Successive elliptical sections, ordered bottom-up. Optional centre offset in z,x.
  function shell(g,c,rows,n=8) {
    let prev;
    for(let j=0;j<rows.length;j++){
      const [y,w,d,z=0,x=0]=rows[j], ring=[];
      for(let i=0;i<n;i++){
        const a=(i+.5)*2*pi/n;
        ring.push([x+w*Math.sin(a),y,z-d*Math.cos(a)]);
      }
      for(let i=0;i<n;i++) {
        const k=(i+1)%n;
        if(prev) quad(g,c,prev[i],ring[i],ring[k],prev[k]);
        if(j===0) tri(g,c,[x,y,z],ring[i],ring[k]);
        if(j===rows.length-1) tri(g,c,[x,y,z],ring[k],ring[i]);
      }
      prev=ring;
    }
  }
  // Convex XY plate with a slight wrap towards the sides of the face.
  function plate(g,c,outline,z,thick,wrap=0) {
    let area=0;
    const a=outline.map(([x,y],i)=>{
      const [nx,ny]=outline[(i+1)%outline.length];
      area+=x*ny-nx*y;
      return [x,y,z+Math.abs(x)*wrap];
    });
    if(area<0) a.reverse();
    const b=a.map(([x,y,d])=>[x,y,d+thick]);
    for(let i=0;i<a.length;i++){
      const k=(i+1)%a.length;
      quad(g,c,a[i],a[k],b[k],b[i]);
      if(i>0&&i+1<a.length){tri(g,c,a[0],a[k],a[i]);tri(g,c,b[0],b[i],b[k]);}
    }
  }
  const ink=0x101729, rubber=0x1a2436, steel=0x536984, lead=0x35445c, pearl=0xf4f4e7;
  const gold=0xff960d, bright=0xffdc68, skin=enemy?0xc87856:0xdb8a56, lightSkin=enemy?0xed9b6f:0xffb477;
  // A readable team scarf is retained even when both players choose the same kit.
  const [cloth,pad,edge,trim]=[
    enemy?[0xca1932,0xff4038,0x93152a,gold]:[0x23355a,0x3f5676,0x1d2941,gold],
    [0x3d2163,0x9549f8,0x281e4c,0xf37eff],
    [0xe0a05b,0xffdf90,0x875532,0xffedb6],
    [0x416538,0x86b946,0x2b4437,0xc2e677],
    [0xd8ecf8,0xfeffff,0x7899bc,0x5281cb],
    [0x151629,0x433650,0x212334,0xffcd49]
  ][style] || [0x23355a,0x3f5676,0x1d2941,gold];
  const accent=enemy?0xff3931:0x00d2dc, high=enemy?0xff7950:0x6dfff1, dark=enemy?0xa70d27:0x007590;
  const hair=enemy?0xe4e3ee:0x181629, lock=enemy?0xfff6e6:0x2e2a42, beard=enemy?0x583936:0x452626;
  const sides=[-1,1];
  const [tint,highlight]=[
    [0xf86b00,0xffb000],[0x8028ff,0xff58ee],[0x016877,0x22dedc],
    [0x28652a,0xabe52c],[0x0143b0,0x08dbff],[0xa0540b,0xffdf44]
  ][style]||[0xf86b00,0xffb000];

  // Tapered jaw, broad brow and shaped stubble.
  shell(head,skin,[[-.213,.09,.102,-.044],[-.148,.167,.163,-.019],[-.037,.203,.18,-.008],[.114,.207,.178],[.181,.133,.145]],10);
  shell(head,beard,[[-.231,.085,.094,-.067],[-.19,.144,.146,-.038],[-.137,.182,.173,-.02],[-.101,.182,.17,-.017]],10);
  box(head,beard,0,-.099,-.18,.135,.032,.028);
  box(head,0xbe6852,0,-.119,-.198,.106,.012,.014);
  shell(head,lightSkin,[[-.088,.025,.025,-.19],[-.069,.043,.05,-.184],[.019,.022,.026,-.178]],6);
  shell(head,hair,[[.025,.209,.196,.026],[.125,.223,.211,.014],[.205,.17,.169,.018],[.229,.1,.096,.018]],10);
  shell(head,hair,[[-.128,.135,.1,.084],[-.056,.197,.149,.059],[.102,.222,.189,.028]],10);
  if(!style) {
    shell(head,hair,[[.074,.008,.012,-.178,-.184],[.14,.077,.074,-.135,-.124],[.204,.099,.102,-.086,-.073],[.236,.037,.039,-.032,-.028]],6);
  } else if(style===1) {
    shell(head,edge,[[.048,.266,.266],[.19,.25,.249],[.29,.121,.121]],10);
    shell(head,pad,[[.088,.259,.269],[.158,.264,.261],[.251,.201,.188],[.292,.127,.128]],10);
    box(head,ink,0,.184,-.092,.093,.061,.414,-.47);
    for(const s of sides){
      box(head,rubber,.233*s,.013,0,.076,.219,.193,-.23);
      box(head,trim,.273*s,.021,0,.016,.047,.152,-.23);
    }
    shell(head,ink,[[-.246,.083,.086,-.091],[-.142,.214,.196,-.039],[-.061,.202,.186,-.026]]);
    for(let k=0;k<3;k++)box(head,trim,0,-.103-k*.028,-.215,.09,.012,.019);
  } else if(style===2) {
    shell(head,cloth,[[-.235,.246,.159,.093],[-.087,.239,.17,.103],[.12,.257,.183,.062],[.263,.149,.119]],10);
    shell(head,pad,[[.069,.26,.25],[.154,.285,.279],[.245,.248,.24],[.291,.124,.122]],12);
    shell(head,edge,[[.117,.281,.274],[.147,.295,.289]],12);
    shell(head,cloth,[[-.257,.18,.183,-.036],[-.15,.247,.246,-.033],[-.073,.241,.235,-.018]],10);
    shell(head,pad,[[-.138,.251,.252,-.032],[-.11,.25,.252,-.024]],10);
  } else if(style===3) {
    shell(head,cloth,[[.081,.249,.242],[.198,.24,.231],[.25,.186,.175],[.262,.136,.115]]);
    box(head,edge,0,.105,-.244,.42,.033,.243,.065);
    box(head,trim,0,.098,-.367,.37,.014,.013);
    box(head,pad,0,.179,-.221,.114,.088,.02);
    box(head,ink,0,.181,-.233,.045,.045,.011,0,0,.785);
    box(head,edge,0,.099,.22,.309,.062,.022);
    for(const s of sides){
      box(head,edge,.223*s,-.019,.006,.08,.174,.142,-.15);
      box(head,pad,.258*s,-.015,.004,.031,.118,.096,-.15);
    }
  } else if(style===4) {
    shell(head,cloth,[[-.243,.274,.194,.079],[-.08,.31,.216,.059],[.156,.295,.232,.041],[.29,.212,.186,.028],[.333,.082,.087]]);
    for(let k=0;k<12;k++){
      const a=-.81+k*.43;
      ball(head,k%2?pearl:0xc4dded,.25*Math.cos(a),.24*Math.sin(a)+.004,-.101,.086,.106,.096);
    }
    shell(head,edge,[[.073,.227,.23,-.02],[.151,.218,.229,-.01],[.215,.162,.16]]);
    shell(head,rubber,[[-.258,.154,.172,-.047],[-.12,.224,.214,-.027],[-.056,.212,.223,-.018]]);
  } else if(style===5) {
    shell(head,ink,[[.065,.234,.233],[.112,.252,.246],[.176,.251,.256]]);
    shell(head,trim,[[.087,.248,.242],[.108,.252,.251]]);
    shell(head,pad,[[.091,.206,.206,0,-.072],[.147,.296,.275,0,-.047],[.248,.24,.241,0,-.023],[.266,.187,.123]]);
    box(head,ink,.073,.182,-.246,.131,.116,.035,0,.17);
    box(head,trim,.069,.182,-.267,.066,.066,.018,0,.17,.785);
    box(head,bright,.069,.182,-.278,.031,.031,.012,0,.17,.785);
  }
  for(const s of sides) {
    ball(head,skin,s*.202,-.039,.018,.047,.078,.044);
    box(head,beard,s*.172,-.061,-.076,.033,.119,.044,-.22);
    box(head,ink,s*.201,.017,-.055,.03,.051,.186,.12);
    box(head,steel,s*.218,.02,-.099,.008,.032,.056,.12);
    box(head,gold,s*.223,.022,-.101,.007,.032,.016,.12);
    const lens=(c,xy,z,d)=>plate(head,c,xy.map(([x,y])=>[x*s,y]),z,d,.32);
    lens(ink,[[.001,.009],[.009,.066],[.155,.084],[.217,.052],[.202,-.022],[.067,-.053]],-.237,.054);
    lens(tint,[[.017,.013],[.025,.053],[.15,.07],[.201,.047],[.187,-.008],[.073,-.035]],-.24,.008);
    lens(highlight,[[.019,.026],[.025,.053],[.15,.07],[.201,.047],[.197,.029],[.071,.012]],-.243,.006);
    lens(0xffed99,[[.055,.018],[.08,.059],[.106,.062],[.081,.021]],-.245,.003);
  }
  box(head,ink,0,.044,-.222,.061,.049,.03);
  box(head,ink,0,.025,.199,.23,.044,.02);
  box(head,steel,.019,.025,.21,.062,.052,.018);
  box(head,accent,.019,.025,.222,.038,.02,.01);

  // Torso, layered ballistic vest, belt and rear equipment.
  shell(torso,cloth,[[-.104,.194,.135],[.047,.18,.132],[.349,.293,.178],[.476,.317,.151],[.554,.145,.107]]);
  shell(torso,ink,[[.103,.208,.149],[.335,.272,.186],[.471,.244,.162]]);
  shell(torso,skin,[[.48,.106,.104],[.667,.115,.121]]);
  box(torso,lead,0,.292,-.153,.314,.239,.058);
  box(torso,rubber,0,.293,-.184,.251,.144,.023);
  for (const s of sides) {
    box(torso,ink,.174*s,.341,-.149,.067,.362,.046,0,0,-s*.25);
    box(torso,steel,.187*s,.38,-.172,.051,.114,.022,0,0,-s*.25);
    box(torso,trim,.184*s,.379,-.188,.065,.049,.014,0,0,-s*.25);
    box(torso,ink,.184*s,.379,-.197,.045,.018,.011,0,0,-s*.25);
    box(torso,lead,.141*s,.306,.153,.077,.388,.062,0,0,-s*.45);
    box(torso,rubber,.162*s,.075,.018,.122,.114,.266);
    box(torso,edge,.176*s,.087,.039,.108,.087,.138);
    box(torso,steel,.229*s,.11,.039,.021,.024,.111);
    box(torso,rubber,.109*s,.145,-.174,.134,.129,.066);
    box(torso,lead,.109*s,.182,-.188,.14,.043,.057);
    box(torso,trim,.109*s,.168,-.217,.042,.021,.009);
  }
  shell(torso,ink,[[-.008,.222,.168],[.076,.224,.166]]);
  box(torso,steel,0,.032,-.155,.139,.081,.026);
  box(torso,ink,0,.032,-.171,.097,.049,.017);
  box(torso,trim,0,.032,-.182,.047,.028,.011);
  shell(torso,rubber,[[.075,.144,.083,.175],[.156,.195,.116,.172],[.385,.192,.112,.163],[.46,.134,.072,.171]]);
  box(torso,style?pad:lead,0,.286,.263,.249,.228,.044);
  box(torso,ink,0,.286,.29,.209,.185,.018);
  for(const s of sides) {
    if(style===5){
      if(s===1){
       box(torso,trim,0,.288,.303,.118,.118,.017,0,0,pi*.25);
       box(torso,accent,0,.288,.316,.067,.067,.012,0,0,pi*.25);
      }
    }else if(style===4){
      box(torso,accent,0,.288,.303,.147,.037,.014,0,0,s*pi*.25);
    }else{
      box(torso,accent,.044*s,.296,.303,.109,.035,.014,0,0,s*.55);
    }
    box(torso,pearl,.032*s,.245,.303,.078,.017,.014,0,0,s*.55);
    box(torso,trim,.151*s,.17,.252,.03,.046,.024);
  }
  // Radio, harness loops, ceramic plate seams and a recessed signal strip.
  box(torso,ink,.187,.264,.209,.082,.21,.116);
  box(torso,steel,.187,.406,.209,.018,.16,.019);
  box(torso,trim,.187,.477,.209,.023,.027,.027);
  for(const s of sides){
    box(torso,edge,.114*s,.261,.292,.024,.202,.025);
    for(let i=0;i<4;i++){
      box(torso,steel,.114*s,.19+i*.047,.309,.021,.012,.018);
      box(torso,steel,.078*s,.259+i*.024,-.199,.058,.009,.013);
    }
    box(torso,high,.073*s,.386,.292,.054,.014,.025);
    box(torso,steel,.157*s,.078,.137,.056,.028,.029);
  }
  // Rolled scarf, folds, knot and two flexible wind-blown tails.
  shell(torso,dark,[[.394,.137,.122,-.062],[.482,.266,.224],[.56,.257,.211],[.61,.19,.162]]);
  plate(torso,accent,[[-.224,.528],[-.016,.337],[.224,.491],[.183,.565],[-.17,.57]],-.239,.074,.388);
  shell(torso,accent,[[.514,.21,.23,-.01],[.566,.28,.244],[.613,.213,.201]],10);
  shell(torso,high,[[.57,.281,.247],[.589,.254,.227]],10);
  ball(torso,accent,-.1,.571,.198,.118,.087,.106);
  const tails=[];
  const clothMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(let j=0;j<2;j++){
    const geometry=new T.BufferGeometry(), cols=[], pos=new T.BufferAttribute(new Float32Array(9*9),3);
    const idx=[];
    for(let i=0;i<9;i++) {
      for(const c of [dark,j?dark:accent,j?accent:high]){
        colour.setHex(c);cols.push(colour.r,colour.g,colour.b);
      }
      if(i<8) for(let k=0;k<2;k++){
        const o=i*3+k;
        idx.push(o,o+1,o+3,o+3,o+1,o+4);
      }
    }
    geometry.setAttribute('position',pos);
    geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    geometry.setIndex(idx);
    const clothMesh=new T.Mesh(geometry,clothMaterial);
    clothMesh.name='scarf-'+j;
    clothMesh.frustumCulled=false;
    torso.add(clothMesh);
    tails.push({geometry,pos});
  }

  // One preallocated, indexed surface per moving accessory. Duplicate only
  // at colour seams, so the same mesh works with software and WebGL lighting.
  function textile(parent,name,count,faces){
    const data=new Float32Array(count*3),indices=[],colors=[],source=[],ids=new Map();
    for(const [a,b,c,tone] of faces)for(const i of [a,b,c]){
      const key=i*0x1000000+tone;
      if(!ids.has(key)){
        ids.set(key,source.length);source.push(i);
        colour.setHex(tone);colors.push(colour.r,colour.g,colour.b);
      }
      indices.push(ids.get(key));
    }
    const geo=new T.BufferGeometry();
    const pos=new T.BufferAttribute(new Float32Array(source.length*3),3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo,clothMaterial);
    mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=true;parent.add(mesh);
    return {
      point(i,v){v.toArray(data,3*i)},
      flush(){
        for(let i=0;i<source.length;i++){
          const p=source[i]*3;pos.setXYZ(i,data[p],data[p+1],data[p+2]);
        }
        pos.needsUpdate=true;geo.computeVertexNormals();
      }
    };
  }

  // Bias-cut halves share the shoulder line but separate at the vent. The
  // inlaid crest and piping are part of the fabric, never decals above it.
  const span=[0,.098,.196,.294,.392,.49,.588,.686,.784,.832,.91,.966,1];
  const lengths=[0,.05,.1,.15,.2,.25,.3,.35,.4,.45,.5,.55,.6,.65,.7,.75,.8,.85,.89,.914,.958,1];
  const nc=span.length,nr=lengths.length;
  const woven=[],ground=new T.Color(style?cloth:enemy?0x801932:0x123456);
  const border=new T.Color(style?edge:enemy?0x440f27:0x091934);
  const panelIndex=(s,i,j)=>(s>0?nc*nr:0)+j*nc+i;
  for(const s of sides)for(let j=0;j<nr-1;j++)for(let i=0;i<nc-1;i++){
    const a=panelIndex(s,i,j),b=a+1,c=b+nc,d=a+nc;
    const base=ground.clone().lerp(border,.1+.6*lengths[j]+.09*Math.sin(i*1.68)).getHex();
    function dye(x,y){
      if(i===11||j===20)return ink;
      if(i===10||j===19)return accent;
      if(i===8||j===17)return trim;
      if(i===0&&j>=13)return dark;
      const r=x+Math.abs(y-8);
      if(r<1)return trim;
      if(r>=2&&r<3)return high;
      if(r>=3&&r<4)return accent;
      if(y+x>=11&&y+x<12&&x>2&&x<8)return high;
      if(y+x>=13&&y+x<14&&x>1&&x<7)return accent;
      if(j===1)return dark;
      return base;
    }
    const faces=j<8?[[a,d,c],[a,c,b]]:[[a,d,b],[d,c,b]];
    for(const f of faces){
      const col=f.reduce((v,k)=>v+k%nc,0)/3;
      const row=f.reduce((v,k)=>v+Math.floor((k%(nr*nc))/nc),0)/3;
      woven.push([...(s>0?f:f.reverse()),dye(col,row)]);
    }
  }
  const cape=textile(torso,'cape',nc*nr*2,woven);
  // Exposed quiff and loose nape locks. Helmet, hood and beret variants have
  // their own attachment heights and lengths; the visor stays unobstructed.
  const locks=[],hairFaces=[],ringSize=5,sections=6;
  const streak=style===4?0xd5faff:enemy?0xffefd6:0x57496c;
  function tuft(x,y,z,width,length,lift,bend,shade){
    const first=locks.length*ringSize*sections;
    locks.push({x,y,z,width,length,lift,bend,first});
    for(let i=0;i<sections-1;i++)for(let j=0;j<ringSize;j++){
      const a=first+i*ringSize+j,b=first+i*ringSize+(j+1)%ringSize;
      const color=j===0&&i>1?streak:j===2?hair:shade;
      hairFaces.push([a,b,a+ringSize,color],[b,b+ringSize,a+ringSize,color]);
    }
  }
  if(!style){
    for(let k=-3;k<=3;k++){
      const u=k/3;
      tuft(.146*u,.173-.045*u*u,-.095+.044*u*u,.059,.39-.09*u*u,
        .102+.039*Math.cos(k*3.1),.067*u,k%2?lock:hair);
    }
  }
  const [tuftY,tuftZ]=[[.047,.143],[-.042,.153],[-.118,.179],[-.011,.162],[-.062,.212],[-.012,.163]][style]||[.047,.143];
  for(let i=-2;i<=2;i++){
    const x=i*.059;
    tuft(x,tuftY+.024*Math.sin(i*3),tuftZ,.053,.239+.034*Math.cos(i*2),
      -.044+.033*Math.cos(i*3),i*.027,style===4?pearl:i%2?hair:lock);
  }
  const hairMesh=textile(head,'wind-hair',locks.length*sections*ringSize,hairFaces);
  const clothFrame=new T.Matrix4(),clothInv=new T.Matrix4(),hairFrame=new T.Matrix4(),hairInv=new T.Matrix4();
  const clamp=T.MathUtils.clamp;
  function aboveGround(v,frame,inverse,floor){
    // Project along the deck normal, including rolled and prone poses.
    const m=frame.elements,n=inverse.elements;
    const lift=floor-(m[1]*v.x+m[5]*v.y+m[9]*v.z+m[13]);
    if(lift>0){v.x+=n[4]*lift;v.y+=n[5]*lift;v.z+=n[6]*lift}
  }
  function drape(time,wind,travel,recoil,kneel,tuck,air,settle,tumble,reduced){
    actor.updateMatrix();head.updateMatrix();
    clothFrame.multiplyMatrices(actor.matrix,torso.matrix);clothInv.copy(clothFrame).invert();
    hairFrame.multiplyMatrices(clothFrame,head.matrix);hairInv.copy(hairFrame).invert();
    const breeze=clamp(wind/9,-1.24,1.24);
    const gust=clamp(breeze-.71*travel,-1.37,1.37);
    const pressure=Math.abs(gust),still=reduced?0:1;
    const free=1-settle;
    let cx=0,cy=.492,cz=.191;
    for(let j=0;j<nr;j++){
      const u=lengths[j],phase=5.41*time-7.42*u;
      const lift=still*(.11*Math.sin(phase)+.047*Math.cos(time*8.21-u*12));
      if(j){
        // Integrate a unit tangent along the warp. Gusts lift the hem without
        // stretching the cloth. The collar clears the pack before bending.
        const ds=(u-lengths[j-1])*(1.31-.26*tuck);
        const opening=smooth(u,0,.36);
        const dx=(gust*.97+lift*.83+recoil*.104)*opening;
        const dy=-.62+opening*(-.34+.34*pressure+.53*kneel+.67*air+lift+.168*recoil);
        const dz=.93+opening*(-.63+.22*pressure+.38*kneel+.14*air+lift+.23*recoil);
        const scale=ds/Math.sqrt(dx*dx+dy*dy+dz*dz);
        cx+=scale*dx;cy+=scale*dy;cz+=scale*dz;
      }
      const vent=smooth(u,.62,1),billow=smooth(u,.01,.71);
      const width=(.255+.281*Math.sqrt(u))*(1-.26*tuck);
      for(const s of sides)for(let i=0;i<nc;i++){
        const v=span[i]*s;
        const wave=10.9*v+1.37*Math.sin(phase+v*2)*still+u*1.9;
        const fold=Math.cos(wave)*(.014+.044*u);
        const ripple=still*Math.sin(phase+v*2.6)*billow;
        const point=vent*(.12*Math.abs(v)-.109*Math.sin(Math.PI*Math.abs(v)));
        vtx.set(cx+v*width+s*vent*.071+.037*ripple,
          cy+point+.054*ripple+.072*gust*v*billow+.44*settle*u,
          cz-.068*v*v+fold+.056*ripple+vent*s*.056);
        if(settle){
          vtx.applyMatrix4(clothFrame);
          vtx.x+=s*settle*u*.22;
          vtx.y=mix(vtx.y,.035+.016*Math.cos(wave),settle*smooth(u,0,.24));
          vtx.applyMatrix4(clothInv);
        }
        if(!tumble)aboveGround(vtx,clothFrame,clothInv,.024);
        cape.point(panelIndex(s,i,j),vtx);
      }
    }
    cape.flush();
    for(let k=0;k<locks.length;k++){
      const strand=locks[k];
      for(let j=0;j<sections;j++){
        const u=j/(sections-1),bias=u*u,flex=free*bias;
        const phase=time*7.1+k*.93-u*3.76;
        const flutter=still*(Math.sin(phase)+.39*Math.sin(phase*1.71));
        const x=strand.x+strand.bend*u+flex*(.19*gust+.041*flutter);
        const y=strand.y+strand.lift*Math.sin(u*2.29)+flex*(.038*flutter+.059*air+.058*recoil-.039*kneel);
        const z=strand.z+u*strand.length-.041*bias*pressure;
        const radius=strand.width*(1-.98*bias);
        for(let m=0;m<ringSize;m++){
          const a=2*pi*m/ringSize;
          vtx.set(x+radius*Math.cos(a),y+radius*Math.sin(a),z);
          if(!tumble)aboveGround(vtx,hairFrame,hairInv,.024);
          hairMesh.point(strand.first+j*ringSize+m,vtx);
        }
      }
    }
    hairMesh.flush();
  }

  // Stocks, receivers, optics and barrels share a grip position for arm IK.
  const [body,rail,metal]=[
    [pearl,gold,lead],[0x182538,0x00faec,0x3a6279],
    [0xd42735,0xffcf52,0x2b3247],[0xffb128,0xffea91,0x181d2c]
  ][paint]||[pearl,gold,lead];
  const heavy=weapon===2, light=weapon===1, precision=weapon===3, tactical=weapon===4;
  box(gun,ink,0,-.012,-.376,.089,.111,.741);
  box(gun,rubber,0,-.025,.007,.11,.155,.053);
  box(gun,body,0,-.002,-.119,.094,.079,.218);
  box(gun,rail,0,.046,-.104,.096,.028,.206);
  box(gun,ink,0,-.055,-.154,.096,.04,.157,-.33);
  box(gun,metal,0,-.099,-.237,.061,.155,.066,.19);
  box(gun,ink,0,-.108,-.399,.07,.177,.096,-.14);
  box(gun,body,0,-.006,-.458,.113,.105,.449);
  box(gun,metal,0,.051,-.536,.092,.036,.425);
  box(gun,ink,0,.006,-.726,.106,.09,.103);
  box(gun,rail,0,.003,-.758,.11,.102,.022);
  for(const s of sides) {
    box(gun,metal,s*.056,.005,-.312,.014,.038,.106);
    for(let i=0;i<5;i++) box(gun,ink,s*.057,.011,-.48-.043*i,.015,.038,.022,.17);
  }
  const length=light?1.055:heavy?1.514:precision?1.713:tactical?1.326:1.445;
  muzzle.position.z=-length;
  barrel(ink,-(.74+length)*.5,.027,length-.74);
  if(light){
    barrel(metal,-.806,.036,.18);
    barrel(body,-.94,.048,.151);
    barrel(rail,-.982,.049,.023);
    barrel(ink,-1.035,.051,.04);
  }
  if(parts.scope===1||(light&&!parts.scope)){
    box(gun,ink,0,.097,-.382,.088,.085,.114);
    box(gun,rail,0,.139,-.382,.092,.012,.117);
    box(gun,0x05cde6,0,.107,-.322,.062,.043,.012);
  }
  if(!light){
    if(heavy){
      box(gun,metal,0,-.044,-.591,.143,.156,.491);
      box(gun,body,0,-.033,-.649,.154,.129,.309);
      box(gun,ink,0,-.174,-.391,.131,.22,.166,-.092);
      box(gun,rail,0,-.231,-.383,.139,.036,.171,-.092);
      barrel(metal,-1.044,.054,.478);
      barrel(body,-.99,.068,.317);
      for(let k=0;k<5;k++)barrel(ink,-.903-k*.056,.071,.019);
      box(gun,ink,0,0,-1.372,.149,.154,.27);
      for(let k=0;k<3;k++)box(gun,k===0?rail:metal,0,0,-1.271-.08*k,.163,.159,.036);
    } else if(precision){
      barrel(steel,-1.203,.031,.866);
      barrel(body,-.953,.045,.377);
      for(const s of sides)box(gun,metal,.042*s,-.043,-.951,.023,.027,.437,.11,0,0);
      barrel(ink,-1.577,.046,.266);
      barrel(rail,-1.493,.047,.045);
    } else if(tactical){
      barrel(metal,-1.015,.049,.509);
      barrel(ink,-1.166,.073,.317);
      for(let i=0;i<3;i++)barrel(rail,-1.03-i*.032,.076,.014);
      box(gun,body,0,-.009,-.812,.141,.117,.259);
      for(let k=0;k<4;k++)box(gun,metal,0,-.009,-.769-k*.048,.154,.122,.025);
      box(gun,ink,.068,-.016,-.691,.071,.051,.241);
      box(gun,0xff1919,.068,-.016,-.817,.037,.033,.011);
    } else {
      barrel(steel,-1.031,.029,.35);
      barrel(ink,-1.358,.047,.167);
      barrel(rail,-1.3,.049,.029);
      barrel(metal,-1.429,.051,.029);
    }
    barrel(ink,-length+.009,.032,.018);
  }
  if(parts.scope===2||(!light&&!parts.scope)){
    const scale=parts.scope===2?1.69:precision?1.46:tactical?.71:1, front=-.36-.297*scale;
    box(gun,ink,0,.093,-.356,.061,.119,.213);
    barrel(rubber,-.36,.047,.404*scale,.15);
    barrel(metal,-.201,.06,.135,.15);
    barrel(rail,-.139,.061,.025,.15);
    barrel(ink,-.115,.056,.028,.15);
    barrel(0x05889d,-.1,.045,.006,.15);
    barrel(ink,front+.082,precision?.09:.075,.164,.15);
    barrel(rail,front+.071,precision?.092:.077,.077,.15);
    barrel(0xff6600,front-.002,.057,.01,.15);
    barrel(bright,front-.008,.041,.005,.15);
    tube(gun,metal,0,.213,-.368,.035,.035,.055);
    tube(gun,rail,0,.217,-.368,.037,.037,.01);
  }
  if(parts.barrel){
    // Stretch only the barrel beyond the handguard. Grip and sights stay put.
    const v=batch(gun).v,ratio=parts.barrel===1?.75:1.32;
    for(let k=2;k<v.length;k+=3)if(v[k]<-.806)v[k]=-.806+(v[k]+.806)*ratio;
    muzzle.position.z=-.806-(length-.806)*ratio;
  }
  if(parts.suppressor){
    const r=parts.suppressor===1?.066:.078,len=parts.suppressor===1?.18:.346;
    barrel(metal,muzzle.position.z-len*.5,r,len);
    for(let k=0;k<3;k++)barrel(k===1?rail:ink,muzzle.position.z-len+.035*k+.015,r+.004,.017);
    muzzle.position.z-=len;
  }
  if(parts.magazine){
    const y=heavy?-.289:-.209;
    box(gun,parts.magazine===1?rail:metal,0,y,-.383,.128,.094,.151);
    if(parts.magazine===2)tube(gun,ink,0,y,-.386,.123,.123,.161,0,pi/2);
  }
  if(parts.stock)box(gun,parts.stock===2?rubber:rail,0,.015,.051,.126,parts.stock===2?.202:.074,.047);
  if(parts.ammo)box(gun,parts.ammo===1?0x40e7ff:gold,.068,0,-.346,.019,.032,.071);
  const limbs=sides.map(s=>{
    // Separate hand joints allow the grip to break independently on either side.
    const hand=joint(actor,'glove');
    ball(hand,rubber,0,0,0,.097,.092,.103);
    box(hand,lead,.055*s,.013,0,.032,.068,.103);
    for(let i=0;i<3;i++)box(hand,ink,-.057*s,.02,.033*(i-1),.062,.059,.027);
    const upper=joint(actor,'sleeve'), lower=joint(actor,'forearm');
    const thigh=joint(actor,'thigh'), shin=joint(actor,'shin'), boot=joint(actor,'boot');
    shell(upper,cloth,[[-.339,.079,.078],[-.226,.095,.092],[-.093,.112,.115],[.03,.105,.099],[.085,.068,.058]]);
    shell(upper,pad,[[-.126,.132,.123],[-.049,.142,.135],[.066,.119,.112],[.106,.064,.059]]);
    shell(upper,trim,[[-.131,.134,.125],[-.106,.139,.13]]);
    shell(upper,edge,[[-.309,.098,.094],[-.253,.106,.102]]);
    shell(upper,accent,[[-.226,.102,.11],[-.17,.112,.119]]);
    if(style===1||style===4){
      shell(upper,trim,[[-.255,.101,.105],[-.24,.103,.108]]);
    }
    box(upper,accent,0,-.053,.122,.095,.054,.019);
    shell(lower,style===4?cloth:style===1?edge:skin,[[-.282,.054,.054],[-.092,.084,.08],[-.018,.079,.079]]);
    ball(lower,edge,0,-.021,0,.093,.094,.094);
    shell(lower,rubber,[[-.33,.066,.061],[-.211,.083,.078],[-.182,.079,.076]]);
    shell(lower,trim,[[-.232,.083,.08],[-.211,.087,.082]]);
    shell(thigh,edge,[[-.424,.084,.093],[-.202,.112,.126],[-.052,.124,.133],[.056,.112,.121]]);
    shell(thigh,rubber,[[-.267,.117,.12],[-.214,.122,.129]]);
    box(thigh,lead,s*.097,-.169,.012,.082,.172,.143);
    box(thigh,ink,s*.105,-.126,.016,.091,.059,.148);
    box(thigh,trim,s*.151,-.131,.012,.011,.032,.044);
    shell(shin,cloth,[[-.39,.071,.078],[-.164,.098,.104],[.021,.091,.094]]);
    ball(shin,lead,0,0,-.053,.122,.132,.105);
    box(shin,rubber,0,0,-.133,.117,.113,.036);
    shell(shin,rubber,[[-.41,.089,.087],[-.244,.107,.111]]);
    shell(shin,steel,[[-.274,.106,.107],[-.235,.107,.112]]);
    shell(boot,ink,[[-.105,.115,.194,-.041],[-.055,.118,.197,-.041],[-.011,.109,.176,-.036],[.099,.094,.098,.002]]);
    shell(boot,lead,[[-.091,.119,.201,-.041],[-.066,.12,.202,-.041]]);
    box(boot,accent,0,-.022,.124,.094,.036,.026);
    return {s,hand,upper,lower,thigh,shin,boot};
  });

  const points=new Map();
  for(const [group,{v,c}] of cache) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,group===gun?alloy:material);
    points.set(group,geo.attributes.position.array);
    mesh.castShadow=true;
    group.add(mesh);
  }
  cache.clear();

  // The flash and ejected case are attached to the animated barrel and breech.
  const flare=new T.Mesh(new T.OctahedronGeometry(.09),new T.MeshBasicMaterial({color:0xffec8c}));
  const casing=new T.Mesh(new T.CylinderGeometry(.013,.015,.083,8),new T.MeshLambertMaterial({color:0xffbc44}));
  const corona = joint(muzzle,'flash');
  const flame = new T.OctahedronGeometry(.061);
  const flameColor = new T.MeshBasicMaterial({color:0xff8b27});
  for(let i=0;i<6;i++){
    const ray=new T.Mesh(flame,flameColor);
    const a=i*pi/3;
    ray.position.set(.098*Math.cos(a),.098*Math.sin(a),-.152);
    ray.rotation.set(0,.887,a,'ZYX');
    ray.scale.set(.469,.394,i%2?2.04:2.8);
    corona.add(ray);
  }
  corona.add(flare);gun.add(casing);
  const mass=heavy?1.24:light?.71:precision?1.06:tactical?.82:1;

  // Two-link IK keeps both hands attached to the recoiling rifle and the
  // feet planted while the player crouches. All vectors are actor-local.
  const down=new V(0,-1,0), direction=new V(), axis=new V();
  const start=new V(), end=new V(), bend=new V(), pole=new V();
  function link(group,a,b,length) {
    direction.subVectors(b,a);
    group.position.copy(a);
    group.scale.y=direction.length()/length;
    group.quaternion.setFromUnitVectors(down,direction.normalize());
  }
  function solve(length) {
    axis.subVectors(end,start);
    const half=axis.length()*.5;
    axis.normalize();
    pole.addScaledVector(axis,-axis.dot(pole)).normalize();
    bend.lerpVectors(start,end,.5).addScaledVector(pole,Math.sqrt(Math.max(0,length*length-half*half)));
  }
  // Support plane of a baked joint. Only used for contacts in the finale.
  // Measuring along the actual world up axis also handles rolled gear and hats.
  const composed=new T.Matrix4(),invTorso=new T.Matrix4(),vtx=new V();
  function bottom(joint,parent){
    joint.updateMatrix();
    const e=(parent?composed.multiplyMatrices(parent,joint.matrix):joint.matrix).elements;
    const a=points.get(joint);
    let low=Infinity;
    for(let i=0;i<a.length;i+=3)low=Math.min(low,a[i]*e[1]+a[i+1]*e[5]+a[i+2]*e[9]);
    return low+e[13];
  }
  const smooth=T.MathUtils.smoothstep;
  const hop=(t,a,b)=>t<=a||t>=b?0:4*(t-a)*(b-t)/((b-a)**2);
  const resting=new T.Quaternion(),rest=new T.Euler(),wrist=new V();
  function update(t=0,crouch=0,stride=0,kick=0,fall=0,aim=0,hit=0,kind='body',side=1,motion={}) {
    // Authored impulses followed by two-link contact solves. Absolute time
    // makes a reverse seek reproduce the same boot placement and weapon bounce.
    const f=T.MathUtils.clamp(fall,0,1), skull=kind==='head',blast=kind==='blast';
    const hitPulse=hop(f,0,skull?.149:.205), slack=smooth(f,.035,.29);
    const buckle=smooth(f,.077,.505), tip=smooth(f,.166,.659);
    const roll=smooth(f,.5,.845);
    const bounce=hop(f,.646,.779)+.23*hop(f,.779,.85);
    const bodyImpact=hop(f,.471,.617);
    const release=smooth(f,.089,.58), clothFall=smooth(f,.36,.91);
    hit*=1-smooth(f,0,.105);
    kick*=1-smooth(f,0,.104);
    const travel=1-Math.sqrt(Math.min(1,Math.max(0,kick)));
    corona.visible=kick>.48;corona.rotation.z=3*travel;
    corona.scale.setScalar(kick);
    flare.position.z=-.104;
    flare.scale.z=2.74;
    material.emissive.setRGB(.46,.101,.014).multiplyScalar(hit**3);
    const stagger=Math.sin(pi*hit)*hit;
    casing.visible=kick>.015;
    casing.position.set(.071+.537*travel,.033+.949*travel-1.54*travel*travel,-.341+.265*travel);
    casing.rotation.set(13*travel,3*travel,17*travel);
    kick*=mass;
    stride*=1-smooth(f,0,.203);
    const quiet=!!motion.reduced;
    const clock=quiet?0:(motion.windTime??t);
    const wind=motion.wind??costumeWind(0,1,clock,quiet)*(enemy?-1:1);
    const idle=quiet?0:(1-slack)*(1-aim)*Math.max(0,1-Math.abs(stride));
    const speed=Math.abs(stride), phase=t*11, breath=quiet?0:Math.sin(t*3.1)*.009;
    const weight=.014*idle*Math.sin(t*1.73);
    const dodge=f?0:T.MathUtils.clamp(motion.roll||0,0,1);
    const tuck=Math.sin(pi*dodge),skid=f?0:crouch*smooth(speed,.45,.95);
    const air=motion.air||0;
    crouch=mix(crouch,.93,tuck);
    actor.rotation.set(0,0,dodge===1?0:-2*pi*dodge*(motion.dir||1));
    // Rotate the tucked skeleton around its centre of mass.
    const pivot=.65*tuck;
    actor.position.set(Math.sin(actor.rotation.z)*pivot,(1-Math.cos(actor.rotation.z))*pivot+.179*tuck,0);
    const hip=.885-.68*crouch+.034*crouch*crouch+breath-.019*speed*Math.abs(Math.sin(phase));
    const startZ=.026+.131*crouch+.042*kick;
    const sink=1-(1-buckle)**.68;
    const altitude=mix(hip,.203,sink)+.052*bodyImpact+(blast?.123:.028)*hitPulse;
    const lean0=-.055-.181*crouch+.088*kick+.108*stagger;
    const lean=mix(lean0,1.649,tip)+(skull?.104:blast?.325:.23)*hitPulse
      -(skull?.052:.242)*hop(f,.117,.423)-.108*bounce;
    const slide=mix(startZ,.649+.06*side,smooth(f,.062,.619))+(blast?.14:.057)*hitPulse+.054*roll;
    torso.position.set(weight+.019*stride+side*(.131*buckle+.027*hitPulse),altitude,slide);
    torso.rotation.set(lean,
      mix(-.05-.178*aim,side*.215,slack)+side*(.181*hitPulse-.173*roll),
      -.82*weight-.116*stride-.19*skid*stride+side*(.084*hitPulse+.205*slack-.256*roll),'YXZ');
    head.position.set(.058*aim*(1-slack),.805,-.044);
    const neck=hop(f,.589,.726);
    head.rotation.set(mix(.053+.148*crouch+.027*kick,.034,slack)
      +(skull?.42:-.123)*hitPulse-.257*hop(f,.107,.385)+.184*neck-.091*bounce,
      mix(.063+.18*aim+.095*idle*Math.sin(t*1.7),side*(.094+.459*roll),slack)
      +side*(skull?.28:.072)*hitPulse,-.062*aim*(1-slack)-side*(.14*slack+.111*neck));
    if(f>0){
      // Hips land first. The pack then takes the weight, followed by the
      // shoulder and the back of the head, with a smaller trailing recoil.
      torso.position.y+=Math.max(0,.022-bottom(torso));
      torso.updateMatrix();
      invTorso.copy(torso.matrix).invert();
      const clearance=bottom(head,torso.matrix);
      const dy=Math.max(.022-clearance, Math.min(.07,.022-clearance)*roll)+.046*hop(f,.699,.816);
      head.position.y+=dy*invTorso.elements[5];
      head.position.z+=dy*invTorso.elements[6];
      head.position.x+=dy*invTorso.elements[4];
    }else torso.updateMatrix();
    const gunX=mix(.334,.142,aim)+stride*.074;
    const gunY=hip+mix(.189,.496,aim)+.015*kick;
    const gunZ=-.179+.073*aim-.038*crouch+.109*kick;
    // A low crouch releases nearer the deck. Roll the rifle onto its side,
    // letting the muzzle touch first and the stock skip twice.
    const land=.132+Math.sqrt(Math.max(.08,gunY-.094)/6.7);
    const free=Math.max(0,f-.132),tilt=smooth(f,.101,land+.087);
    const skip=hop(f,land,land+.126)+.24*hop(f,land+.126,land+.205);
    const restY=.088+.073*skip;
    gun.position.set(mix(gunX,.786,release)+.111*smooth(f,land,land+.228),
      mix(Math.max(restY,gunY-6.7*free*free),restY,smooth(f,land-.02,land+.04))+.058*hitPulse,
      mix(gunZ,-.628,release)-.062*smooth(f,land,land+.175));
    gun.rotation.set(
      mix((.436-.319*crouch)*(1-aim)+.134*kick+.013*stride,0,tilt)+.137*hitPulse-.177*hop(f,.145,land+.075)+.065*skip,
      mix(.942*(1-aim),1.49,smooth(f,.078,land+.01))+.099*smooth(f,land,land+.173),
      mix(-.055*(1-aim)-.264*stagger,-1.557,tilt)+.162*skip,'YXZ');
    if(f>0)gun.position.y+=Math.max(0,.022-bottom(gun));
    if(motion.tumble){
      // The released rifle retains its own velocity, independent of body spin.
      const u=motion.tumble;
      gun.position.x+=side*u*.56;
      gun.position.z+=u*1.21;
      gun.position.y+=.46*u-1.51*u*u;
      gun.rotation.z+=u*3.68;
      gun.rotation.x+=u*1.7;
    }
    gun.updateMatrix();
    for(const {s,hand,upper,lower,thigh,shin,boot} of limbs) {
      const step=Math.sin(phase)*s;
      const loose=smooth(f,s>0?.141:.086,s>0?.574:.502);
      const open=smooth(f,.242,s===side?.681:.816);
      const fling=hop(f,.144,s===side?.581:.645);
      const handHop=s===side?hop(f,.671,.783):hop(f,.768,.912);
      start.set(s*.275,.441,0).applyMatrix4(torso.matrix);
      end.set(s*.021,-.078,s>0?-.248:-.49).applyMatrix4(gun.matrix);
      hand.quaternion.copy(gun.quaternion);
      if(f>0){
        wrist.set(start.x+s*(.21+.267*open),mix(start.y-.505+.212*fling,.117,open)+.068*handHop,
          start.z-.27-.208*fling+open*(s===side?.338:-.057));
        end.lerp(wrist,loose);
        // Bound the wrist to the reachable sphere once the grip opens.
        direction.subVectors(end,start);
        if(direction.lengthSq()>.655**2)end.lerp(direction.setLength(.655).add(start),loose);
        end.y=Math.max(end.y,.119);
        resting.setFromEuler(rest.set(-.32+fling,s*.42,-1.26*s+.33*handHop));
        hand.quaternion.slerp(resting,loose);
      }
      hand.position.copy(end);
      pole.set(s*mix(s>0?1.11:.33,.231,loose),-1,.44+.551*loose);
      solve(.329);
      if(f>0)bend.y=Math.max(.135,bend.y);
      link(upper,start,bend,.33);
      link(lower,bend,end,.33);
      start.set(.117*s,-.006,0).applyMatrix4(torso.matrix);
      const sweep=smooth(f,s>0?.249:.323,s>0?.72:.819);
      const ankle=hop(f,s>0?.242:.361,s>0?.631:.734);
      end.set(mix((.238+.065*crouch)*s+.142*step*stride,side*.098+s*(s===side?.424:.333),sweep),
        .105+.097*speed*Math.max(0,s*Math.cos(phase))+.094*ankle,
        mix(.125*s+(s>0?.302:-.083)*crouch,s===side?.068:-.104,sweep));
      if(s*stride>0)end.x+=stride*skid*.348;
      end.y+=air*(.16+.079*Math.sin(4*t+s))*(1-sweep);
      end.z+=air*(.26+.13*Math.cos(t*4+s))*(1-sweep);
      boot.position.copy(end);
      boot.rotation.set(.251*speed*Math.max(0,s*Math.cos(phase))+.682*sweep+.12*ankle,
        -s*(.22+crouch*.128+.388*sweep),-.109*stride*step+s*.65*sweep,'YXZ');
      if(f>0){
        boot.position.y+=Math.max(0,.022-bottom(boot));
        end.copy(boot.position);
      }
      pole.set(s*(.496+.314*roll),mix(s>0?-.167:.185,1,buckle),-1+.559*roll);
      solve(.411);
      if(s>0) {
        const w=crouch*crouch*(1-smooth(f,.11,.53));
        bend.x=mix(bend.x,.301,w);
        bend.y=mix(bend.y,.161,w);
        bend.z=mix(bend.z,-.039,w);
      }
      if(f>0)bend.y=Math.max(.181,bend.y);
      link(thigh,start,bend,.411);
      link(shin,bend,end,.411);
    }
    if(motion.tumble){
      const u=motion.tumble;
      actor.rotation.set(1.66*u,.67*side*u,side*2.14*u);
      // Counter-rotate a released item into the actor's local frame.
      resting.copy(actor.quaternion).invert();
      gun.position.applyQuaternion(resting);gun.quaternion.premultiply(resting);
    }
    const settle=motion.tumble||air?0:clothFall;
    const lateral=stride+tuck*(motion.dir||1)*.49;
    drape(clock,wind,lateral,kick+hitPulse,crouch,tuck,air,settle,motion.tumble,quiet);
    for(let j=0;j<2;j++) {
      const {geometry,pos}=tails[j];
      const reach=.685-.193*j;
      for(let i=0;i<9;i++) {
        const u=i/8, wave=clock*5.6-u*7+j, flutter=quiet?0:1-settle;
        const cross=clamp(wind*.139-.67*lateral,-1,1);
        const width=(j?.051:.079)*(1-.31*u);
        for(let k=0;k<3;k++){
          const v=k-1;
          vtx.set(-.104+u*(reach*cross+.066*flutter*Math.sin(wave))+v*u*.045,
            .565-u*(.118+j*.213-.14*speed-.12*kick)+flutter*u*(.078*Math.sin(wave)+.025*Math.cos(clock*7+u*3))+v*width,
            .212+u*(.63+.163*j-.18*Math.abs(cross))+.114*Math.sin(u*pi*1.3)+v*.018*Math.cos(wave)*flutter+(k===1?.014:0));
          if(settle){
            vtx.applyMatrix4(clothFrame);
            vtx.y=mix(vtx.y,.028+.011*j+.007*Math.sin(7*u),settle*smooth(u,0,.62));
            vtx.applyMatrix4(clothInv);
          }
          if(!motion.tumble)aboveGround(vtx,clothFrame,clothInv,.027);
          pos.setXYZ(3*i+k,vtx.x,vtx.y,vtx.z);
        }
      }
      pos.needsUpdate=true;
      geometry.computeVertexNormals();
    }
  }
  update();
  function dispose(){
    root.traverse(part=>{ if(part.isMesh)part.geometry.dispose() });
    flare.material.dispose();flameColor.dispose();casing.material.dispose();
    points.clear();material.dispose();alloy.dispose();
    clothMaterial.dispose();
  }
  return {root,update,muzzle,dispose};
}
