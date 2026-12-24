import {character,entrance} from './personality55.js';
import {ragdoll} from './ragdoll45.js';
import {appearance,portrait} from './costume45.js';
import * as T from './three.module.js';
import {gearParts,skyConditions,tuneGun} from './ballistics.js';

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
  const leather=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.03});
  leather.name='leather';
  alloy.name='alloy';
  const textileSurface=material.clone();
  textileSurface.name='cloth';
  const parts=gearParts(kit?.gear);
  const recoilPeak=enemy?1:tuneGun({head:0,body:0,bolt:1000},kit?.gear).recoil;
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
  style=Number.isInteger(style)&&style>=0&&style<12?style:0;
  const gold=0xff960d,bright=0xffdc68;
  const look=appearance(style,enemy,kit?.look),cue=character(style);
  const {cloth,pad,edge,trim,skin,hair,lock,streak,build,female,cut,optic,gloves}=look;
  const simulate=ragdoll(build);
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.19,metalness:.6,side:T.DoubleSide});
  const accent=enemy?0xff3931:0x00d2dc, high=enemy?0xff7950:0x6dfff1, dark=enemy?0xa70d27:0x007590;
  const sides=[-1,1];
  const [tint,highlight]=[
    [0xf86b00,0xffb000],[0x8028ff,0xff58ee],[0x016877,0x22dedc],
    [0x28652a,0xabe52c],[0x0143b0,0x08dbff],[0xa0540b,0xffdf44]
  ][optic===2?0:optic===3?4:style%6]||[0xf86b00,0xffb000];

  const {eyes,brows,pupils,frame,gleam,lens,mouth,teeth,eyebrows}=portrait(style,head,look,
    {joint,shell,plate,ball,box,tube,tri,quad,tint,highlight,accent,ink,pearl,steel,gold});
  // The CPU rasterizer draws only opaque geometry. It keeps the coloured
  // rims and glints. WebGL enables the partially silvered layer as well.
  const filter=look.glasses?new T.MeshStandardMaterial({
    vertexColors:true,roughness:.19,metalness:.6,transparent:true,opacity:0,depthWrite:false
  }):null;
  torso.scale.x=build;
  head.scale.x=(female?.953:1)/build;
  if(!cut){
  if(style===1) {
    shell(head,edge,[[.048,.266,.266],[.19,.25,.249],[.29,.121,.121]],10);
    shell(head,pad,[[.088,.259,.269],[.158,.264,.261],[.251,.201,.188],[.292,.127,.128]],10);
    box(head,ink,0,.184,-.092,.093,.061,.414,-.47);
    for(const s of sides){
      box(head,rubber,.233*s,.013,0,.076,.219,.193,-.23);
      box(head,trim,.273*s,.021,0,.016,.047,.152,-.23);
    }
    for(const d of sides)for(let i=0;i<3;i++)
      box(head,i===1?trim:edge,d*(.088+i*.047),.193-i*.017,-.213+i*.017,.022,.066,.02,-.47,d*.43,d*.33);
  } else if(style===2) {
    shell(head,cloth,[[-.235,.246,.159,.093],[-.087,.239,.17,.103],[.12,.257,.183,.062],[.263,.149,.119]],10);
    shell(head,pad,[[.069,.26,.25],[.154,.285,.279],[.245,.248,.24],[.291,.124,.122]],12);
    shell(head,edge,[[.117,.281,.274],[.147,.295,.289]],12);
    box(head,edge,.091,.149,-.253,.084,.084,.024,0,-.27,pi/4);
    box(head,trim,.09,.149,-.267,.054,.054,.019,0,-.27,pi/4);
    ball(head,0x12b7ca,.089,.149,-.277,.023,.023,.016);
  } else if(style===3) {
    shell(head,cloth,[[.081,.249,.242],[.198,.24,.231],[.25,.186,.175],[.262,.136,.115]]);
    box(head,edge,0,.105,-.244,.42,.033,.243,.065);
    box(head,trim,0,.098,-.367,.37,.014,.013);
    box(head,pad,0,.179,-.221,.114,.088,.02);
    box(head,ink,0,.181,-.233,.045,.045,.011,0,0,.785);
    box(head,edge,0,.099,.22,.309,.062,.022);
    for(let i=-4;i<=4;i++)box(head,pad,i*.042,.115,-.343,.022,.008,.008);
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
  } else if(style===5) {
    shell(head,ink,[[.065,.234,.233],[.112,.252,.246],[.176,.251,.256]]);
    shell(head,trim,[[.087,.248,.242],[.108,.252,.251]]);
    shell(head,pad,[[.091,.206,.206,0,-.072],[.147,.296,.275,0,-.047],[.248,.24,.241,0,-.023],[.266,.187,.123]]);
    box(head,ink,.073,.182,-.246,.131,.116,.035,0,.17);
    box(head,trim,.069,.182,-.267,.066,.066,.018,0,.17,.785);
    box(head,bright,.069,.182,-.278,.031,.031,.012,0,.17,.785);
  }
  }
  // Torso, layered ballistic vest, belt and rear equipment.
  const harness=joint(torso,'harness');
  const hide=[2,5,6,8,10].includes(style)?0x673528:0x242338;
  const flap=[2,5,6,8,10].includes(style)?0x9d5733:lead;
  const waist=.18*cue.waist,shoulders=.317*cue.shoulder;
  shell(torso,cloth,[[-.104,.194,.135],[.047,waist,.132],[.209,waist+.043,.142],[.349,shoulders-.024,.178],[.476,shoulders,.151],[.554,.145,.107]],10);
  shell(torso,ink,[[.103,.208,.149],[.335,.272,.186],[.471,.244,.162]]);
  shell(torso,skin,[[.48,.106,.104],[.667,.115,.121]]);
  box(torso,lead,0,.292,-.153,.314,.239,.058);
  box(torso,rubber,0,.293,-.184,.251,.144,.023);
  for (const s of sides) {
    box(harness,hide,.174*s,.341,-.149,.067,.362,.046,0,0,-s*.25);
    box(torso,steel,.187*s,.38,-.172,.051,.114,.022,0,0,-s*.25);
    box(torso,trim,.184*s,.379,-.188,.065,.049,.014,0,0,-s*.25);
    box(torso,ink,.184*s,.379,-.197,.045,.018,.011,0,0,-s*.25);
    box(harness,hide,.141*s,.306,.153,.077,.388,.062,0,0,-s*.45);
    box(torso,rubber,.162*s,.075,.018,.122,.114,.266);
    box(torso,edge,.176*s,.087,.039,.108,.087,.138);
    box(torso,steel,.229*s,.11,.039,.021,.024,.111);
    box(harness,hide,.109*s,.145,-.174,.134,.129,.066);
    box(harness,flap,.109*s,.182,-.188,.14,.043,.057);
    box(torso,trim,.109*s,.168,-.217,.042,.021,.009);
  }
  shell(harness,hide,[[-.008,.222,.168],[.076,.224,.166]]);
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
  // Topstitching follows both webbing straps. Opposing tabs close the
  // chest pouches, with reinforced seams and a raised central insignia.
  for(const s of sides){
    for(let i=0;i<6;i++)box(torso,trim,s*(.139+i*.007),.218+i*.028,-.177,.008,.015,.009,0,0,-s*.25);
    box(harness,hide,s*.108,.14,-.21,.045,.068,.014);
    box(torso,steel,s*.108,.15,-.222,.048,.032,.014);
    box(torso,trim,s*.108,.15,-.23,.02,.012,.006);
    if(style===8||style===1||style===5)box(torso,pad,s*.254,.462,0,.144,.09,.297,0,0,-s*.24);
    if(style===7||style===11||style===2)
      shell(torso,cloth,[[-.191,.094,.151,.032,s*.17],[-.067,.075,.149,0,s*.143],[.035,.054,.124,.011,s*.135]],7);
  }
  box(torso,edge,0,.462,-.239,.088,.088,.02,0,0,pi/4);
  box(torso,trim,0,.462,-.254,.064,.064,.018,0,0,pi/4);
  box(torso,ink,0,.462,-.265,.03,.03,.008,0,0,pi/4);
  // Lapels with a piping seam, re-enforced cartridge pockets, and a
  // different arrangement on the weapon side to leave the stock clear.
  for(const s of sides){
    const insert=(color,xy,z)=>plate(torso,color,xy.map(([x,y])=>[s*x,y]),z,.022,.093);
    insert(pad,[[.018,.238],[.028,.312],[.145,.35],[.115,.24]],-.226);
    insert(edge,[[.037,.271],[.129,.307],[.123,.284],[.034,.256]],-.228);
    insert(trim,[[.026,.316],[.139,.355],[.138,.345],[.025,.306]],-.228);
    box(harness,flap,.222*s,.121,.018,.078,.118,.124);
    box(harness,hide,.24*s,.153,.018,.06,.062,.135);
    box(torso,steel,.27*s,.14,.018,.014,.034,.032);
    const retainer=style===5?trim:edge;
    for(let i=0;i<2;i++)box(harness,retainer,.19*s,.171+i*.023,.076,.081,.01,.128,0,0,.12*s);
    if(s<0||style===8){
      for(let i=0;i<3;i++){
        const x=(.197+i*.029)*s;
        tube(torso,style===5?gold:steel,x,.294,-.138+i*.012,.012,.012,.092);
        tube(torso,trim,x,.347,-.138+i*.012,.003,.012,.022);
      }
      box(harness,hide,.226*s,.29,-.146,.104,.047,.036,0,-s*.36);
    }
  }
  const tails=[];
  const clothMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
  clothMaterial.name='cloth';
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
      if(style>=6){
        if(i===10||j===19)return accent;
        if(i===8||j===17)return trim;
        const dist=Math.abs(Math.hypot(x,y-8)-4);
        switch(style){
          case 6: if(Math.abs(x-3+((y+2)%5)*.73)<1)return trim;break;
          case 7: if(y>x+6&&y<x+10)return y<x+8?pad:trim;break;
          case 8: if(Math.abs(x+Math.abs(y-7)-5)<1||x<1)return trim;break;
          case 9: if(dist<.8||Math.hypot(x,y-8)<2)return high;break;
          case 10:if(x<8&&y<x+8&&y>x+2&&(y-x)%3<1.45)return trim;break;
          case 11:if(x<1||Math.abs(y-9)<.6||Math.abs(x-Math.abs(y-9))<.55)return trim;
        }
        return base;
      }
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
  const cape=look.cape===1?null:textile(torso,'cape',nc*nr*2,woven);
  const mantle=look.cape===2,cloak=look.cape===3;
  const clothToGun=new T.Matrix4(),gunToCloth=new T.Matrix4(),nearGun=new V();
  const hem=span.map((x,i)=>[0,.043,.18,.009,.052,.117,.021,.082,.24,.029,.138,.012,.036][i]);
  // Exposed quiff and loose nape locks. Helmet, hood and beret variants have
  // their own attachment heights and lengths; the visor stays unobstructed.
  const locks=[],hairFaces=[],ringSize=5,sections=6;

  function tuft(x,y,z,width,length,lift,bend,shade){
    const first=locks.length*ringSize*sections;
    locks.push({x,y,z,width,length,lift,bend,first});
    for(let i=0;i<sections-1;i++)for(let j=0;j<ringSize;j++){
      const a=first+i*ringSize+j,b=first+i*ringSize+(j+1)%ringSize;
      const color=j===0&&i>1?streak:j===2?hair:shade;
      hairFaces.push([a,b,a+ringSize,color],[b,b+ringSize,a+ringSize,color]);
    }
  }
  if(cut===1||(!style&&!cut)){
    for(let k=-3;k<=3;k++){
      const u=k/3;
      tuft(.146*u,.173-.045*u*u,-.095+.044*u*u,.059,.39-.09*u*u,
        .102+.039*Math.cos(k*3.1),.067*u,k%2?lock:hair);
    }
  }
  const [tuftY,tuftZ]=[[.047,.143],[-.042,.153],[-.118,.179],[-.011,.162],[-.062,.212],[-.012,.163]][style]||[.047,.143];
  if(cut===2||(!cut&&style>=6)){
    // Ponytail, choppy bob, swept crest, curls, locs, flowing platinum.
    const [y,z,w,length,rise,spread]=[
      [.225,.203,.071,.478,.051,.032],[.04,.145,.065,.196,-.25,.051],
      [.133,.143,.057,.271,.08,.027],[.034,.167,.047,.213,-.084,.053],
      [.172,.1,.038,.502,-.19,.047],[.093,.126,.072,.657,-.266,.056]
    ][cut===2?0:style-6];
    for(let i=-3;i<=3;i++){
      tuft(i*spread,y+.039*Math.cos(3*i),z,w,length*(1+.13*Math.sin(i*2.5)),
        rise+(style===6?.041:.094)*Math.cos(i*2),i*.025,i%2?lock:hair);
    }
  }else for(let i=-2;i<=2;i++){
    const x=i*.059;
    tuft(x,(cut?.024:tuftY)+.024*Math.sin(i*3),cut?.147:tuftZ,.053,.239+.034*Math.cos(i*2),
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
  function drape(time,wind,travel,recoil,kneel,tuck,air,settle,tumble,reduced,wet,shock,downwash,rush,tear){
    actor.updateMatrix();head.updateMatrix();
    clothFrame.multiplyMatrices(actor.matrix,torso.matrix);clothInv.copy(clothFrame).invert();
    hairFrame.multiplyMatrices(clothFrame,head.matrix);hairInv.copy(hairFrame).invert();
    const breeze=clamp(wind/9,-1.24,1.24);
    const gust=clamp((breeze-.71*travel+shock*.58)*(1-.24*wet),-1.47,1.47);
    const pressure=Math.abs(gust),still=reduced?0:1;
    const free=1-settle;
    if(cape){
    // Collision is solved in local space against the back plate and the
    // swept length of the rifle. Both spaces follow the animated joints.
    clothToGun.copy(gun.matrix).invert().multiply(torso.matrix);
    gunToCloth.copy(clothToGun).invert();
    let cx=0,cy=.492,cz=.191;
    for(let j=0;j<nr;j++){
      const u=lengths[j],phase=5.41*time-7.42*u;
      const lift=still*(1-.54*wet)*(.11*Math.sin(phase)+.047*Math.cos(time*8.21-u*12));
      if(j){
        // Integrate a unit tangent along the warp. Gusts lift the hem without
        // stretching the cloth. The collar clears the pack before bending.
        const ds=(u-lengths[j-1])*((mantle?.736:cloak?1.533:1.31)-.26*tuck);
        const opening=smooth(u,0,.36);
        const wake=shock*Math.cos(u*5.4+time*3.4);
        const dx=(gust*.97+lift*.83+recoil*.104+wake*.23)*opening;
        const dy=-.62+opening*(-.34+.34*pressure+.53*kneel+.67*air+lift+.168*recoil-.33*wet-.59*downwash+.74*rush+.78*Math.abs(shock));
        const dz=.93+opening*(-.63+.22*pressure+.38*kneel+.14*air+lift+.23*recoil+.55*rush+.39*downwash+.28*Math.abs(shock));
        const scale=ds/Math.sqrt(dx*dx+dy*dy+dz*dz);
        cx+=scale*dx;cy+=scale*dy;cz+=scale*dz;
      }
      const vent=smooth(u,.62,1),billow=smooth(u,.01,.71);
      const width=(.263+(cloak?.421:mantle?.189:.281)*Math.sqrt(u))*(1-.26*tuck);
      for(const s of sides)for(let i=0;i<nc;i++){
        const v=span[i]*s;
        const wave=10.9*v+1.37*Math.sin(phase+v*2)*still+u*1.9;
        const fold=Math.cos(wave)*(.017+.051*u)*(1-.52*wet);
        const ripple=still*Math.sin(phase+v*2.6)*billow;
        const notch=tear*hem[(i+(s>0?3:0))%nc]*smooth(u,.84,1);
        const point=vent*(.12*Math.abs(v)-.109*Math.sin(Math.PI*Math.abs(v)));
        vtx.set(cx+v*width+s*vent*.071+.037*ripple,
          cy+point+.054*ripple+.072*gust*v*billow+.44*settle*u+notch,
          cz-.068*v*v+fold+.056*ripple+vent*s*.056-.32*notch);
        if(j&&Math.abs(vtx.x)<.29&&vtx.y>-.2&&vtx.y<.49){
          const depth=.182+.156*smooth(vtx.y,0,.12)*(1-smooth(vtx.y,.39,.49));
          vtx.z=Math.max(vtx.z,depth*(1-smooth(Math.abs(vtx.x),.177,.29)));
        }
        if(j>1){
          nearGun.copy(vtx).applyMatrix4(clothToGun);
          const tubeZ=clamp(nearGun.z,muzzle.position.z,.05);
          const rad=tubeZ<-.76?.094:.165;
          const r2=nearGun.x**2+nearGun.y**2+(nearGun.z-tubeZ)**2;
          if(r2<rad*rad){
            nearGun.z-=tubeZ;
            nearGun.setLength(rad);
            nearGun.z+=tubeZ;
            vtx.copy(nearGun).applyMatrix4(gunToCloth);
          }
        }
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
    }
    for(let k=0;k<locks.length;k++){
      const strand=locks[k];
      for(let j=0;j<sections;j++){
        const u=j/(sections-1),bias=u*u,flex=free*bias;
        const phase=time*(6.3+.49*(k%5))+k*.93-u*(2.98+strand.length*3.2);
        const cling=wet*bias*.59, adjacent=locks[k%2?k-1:Math.min(k+1,locks.length-1)];
        const clump=Math.abs(adjacent.y-strand.y)<.11?cling:0;
        const flutter=still*(1-.6*wet)*(Math.sin(phase)+.39*Math.sin(phase*1.71));
        const x=mix(strand.x+strand.bend*u,adjacent.x+adjacent.bend*u,clump*.72)+flex*(.19*gust+.041*flutter);
        const y=mix(strand.y,adjacent.y,clump*.66)+mix(strand.lift,adjacent.lift,clump*.73)*Math.sin(u*2.29)+flex*(.038*flutter+.059*air+.058*recoil-.039*kneel-.114*wet-.091*downwash+.083*rush+.137*Math.abs(shock));
        const z=strand.z+u*strand.length+bias*(.108*rush-.041*pressure);
        const radius=strand.width*(1-.98*bias)*(1-.26*wet*u);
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
  const magazine=joint(gun,'magazine'),bolt=joint(gun,'bolt'),trigger=joint(gun,'trigger',0,-.05,-.292);
  box(bolt,steel,.057,.013,-.324,.033,.043,.128);
  tube(bolt,metal,.089,.026,-.266,.014,.014,.073,0,pi*.5);
  ball(bolt,rail,.127,.026,-.266,.029,.028,.029);
  box(trigger,rail,0,-.023,0,.019,.052,.015,.24);
  box(gun,ink,0,-.11,-.292,.034,.014,.106);
  box(gun,ink,0,-.084,-.338,.034,.061,.019);
  const heavy=weapon===2, light=weapon===1, precision=weapon===3, tactical=weapon===4;
  box(gun,ink,0,-.012,-.376,.089,.111,.741);
  box(gun,rubber,0,-.025,.007,.11,.155,.053);
  box(gun,body,0,-.002,-.119,.094,.079,.218);
  box(gun,rail,0,.046,-.104,.096,.028,.206);
  box(gun,ink,0,-.055,-.154,.096,.04,.157,-.33);
  box(gun,metal,0,-.099,-.237,.061,.155,.066,.19);
  box(magazine,ink,0,-.108,-.399,.07,.177,.096,-.14);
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
      box(magazine,ink,0,-.174,-.391,.131,.22,.166,-.092);
      box(magazine,rail,0,-.231,-.383,.139,.036,.171,-.092);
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
  // Edge breaks, rail teeth, knurling, and the recessed breech catch
  // specular light as the rifle crosses the body during its reload.
  for(const s of sides){
    const sideX=s*(heavy?.079:.057);
    box(gun,rail,sideX,-.037,-.553,.009,.011,.286);
    box(gun,metal,s*.049,-.004,-.129,.008,.066,.186);
    box(gun,ink,s*.054,-.005,-.129,.006,.051,.173);
    for(let i=0;i<2;i++){
      tube(gun,steel,s*.059,-.006,-.048-.162*i,.006,.006,.006,0,pi*.5);
      box(gun,rail,s*.06,.024,-.13+.029*i,.011,.009,.015,0,0,s*.35);
    }
    if(precision){
      box(gun,rubber,s*.051,-.078,-.947,.026,.028,.383,.124);
      box(gun,rail,s*.051,-.098,-1.117,.033,.036,.033,.124);
      tube(gun,steel,s*.066,-.056,-.772,.026,.026,.024,0,pi*.5);
    }else if(heavy){
      for(let j=0;j<4;j++)box(gun,ink,sideX,-.001,-.566-.056*j,.012,.053,.033,.31);
      box(gun,steel,sideX,.052,-.677,.015,.021,.303);
    }else if(light){
      box(gun,rail,s*.048,-.029,-.838,.018,.047,.146,-.17);
      box(gun,ink,s*.057,-.03,-.838,.008,.012,.112,-.17);
    }
    for(let i=0;i<4;i++)box(gun,lead,s*.031,-.057-.026*i,-.241-.005*i,.007,.011,.058,.19);
  }
  for(let i=0;i<7;i++)box(gun,metal,0,.071,-.475-i*.043,.103,.018,.024);
  for(let i=0;i<4;i++)box(bolt,i===0?rail:ink,.075,.013,-.342-i*.016,.007,.038,.007,-.21);
  if((!light&&!parts.scope)||parts.scope===2){
    const front=-.36-.297*(parts.scope===2?1.69:precision?1.46:tactical?.71:1);
    barrel(0x7b301d,front-.012,.051,.011,.15);
    barrel(0xd7501d,front-.019,.045,.006,.15);
    ball(gun,0xffeaad,.014,.167,front-.023,.019,.011,.006,0,0,-.451);
    tube(gun,steel,.047,.15,-.365,.027,.027,.07,0,pi*.5);
    tube(gun,rail,.079,.15,-.365,.032,.032,.021,0,pi*.5);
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
  const crownRadius=heavy&&!parts.suppressor?.062:.036;
  barrel(steel,muzzle.position.z+.006,crownRadius,.013);
  barrel(0x090c16,muzzle.position.z,crownRadius*.66,.003);
  if(parts.magazine){
    const y=heavy?-.289:-.209;
    box(magazine,parts.magazine===1?rail:metal,0,y,-.383,.128,.094,.151);
    if(parts.magazine===2)tube(magazine,ink,0,y,-.386,.123,.123,.161,0,pi/2);
  }
  for(const sign of sides)for(let j=0;j<3;j++)
    box(magazine,j===0?rail:steel,(heavy?.067:.036)*sign,-.144-.019*j,-.395,.008,.008,.073);
  if(parts.stock)box(gun,parts.stock===2?rubber:rail,0,.015,.051,.126,parts.stock===2?.202:.074,.047);
  if(parts.ammo)box(gun,parts.ammo===1?0x40e7ff:gold,.068,0,-.346,.019,.032,.071);
  // The plaque is painted once and shared by both sides of the stock.
  // Skip text in headless contexts that only supply a pixel blitter.
  const inscription=typeof kit?.name==='string'?kit.name.trim().slice(0,16):'';
  let engraving;
  if(inscription&&typeof document!=='undefined'){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=128;
    const ctx=canvas.getContext?.('2d');
    if(ctx?.fillText&&ctx?.fillRect){
      ctx.fillStyle='#0e1320';ctx.fillRect(0,0,512,128);
      ctx.fillStyle='#fff1bc';ctx.font='bold 84px system-ui, sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(inscription,256,63,486);
      const map=new T.CanvasTexture(canvas);
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=4;
      engraving=new T.MeshStandardMaterial({map,roughness:.44,metalness:.23,opacity:0});
      for(const s of sides){
        const plate=new T.Mesh(new T.PlaneGeometry(.15,.043),engraving);
        plate.rotation.y=s*pi/2;
        plate.name='engraving';
        plate.position.set(s*.058,-.006,-.129);
        plate.onBeforeRender=()=>{engraving.opacity=1};
        gun.add(plate);
      }
    }
  }
  const limbs=sides.map(s=>{
    // Separate hand joints allow the grip to break independently on either side.
    const hand=joint(actor,'glove');
    const gauntlet=[hide,0x271e2a,0xe8eff8,0x111724][gloves];
    const pads=[flap,trim,0x748398,0x36415a][gloves];
    const openTip=gloves===1||(!gloves&&style!==4&&style!==1);
    const nail=style===6||style===9?0xc03352:new T.Color(skin).lerp(new T.Color(0xffe2c4),.34).getHex();
    ball(hand,gauntlet,.017*s,-.009,.008,.071,.084,.086);
    box(hand,pads,.055*s,.006,0,.033,.074,.104);
    box(hand,gloves===3?accent:trim,.073*s,.009,.003,.008,.019,.058);
    for(let j=0;j<3;j++)box(hand,gauntlet,.072*s,-.031+j*.032,-.039,.021,.019,.028,0,-.29*s);
    ball(hand,gauntlet,-s*.027,.042,.022,.041,.039,.069);
    ball(hand,openTip?skin:pads,-s*.04,.047,-.022,.026,.028,.033,.19);
    if(openTip)box(hand,nail,-s*.057,.056,-.03,.008,.017,.02,.2,-.31*s);
    // A joint at each knuckle. Rotation opens the actual grip instead of
    // swapping in extra fingers for a gesture. Nails face the back of the hand.
    const digits=[];
    for(let i=0;i<4;i++){
      const len=[.092,.1,.09,.074][i];
      const digit=joint(hand,['index','middle','ring','pinky'][i],s*.036,.043-.03*i,-.043);
      digits.push(digit);
      ball(hand,pads,.042*s,.043-.03*i,-.042,.026,.02,.024);
      box(digit,gauntlet,0,0,-.021,.034,.029,.047);
      box(digit,pads,s*.014,0,-.019,.013,.024,.029);
      const finger=openTip?skin:gauntlet;
      box(digit,finger,-s*.004,0,-len*.66,.029,.026,len*.51,0,.18*s);
      ball(digit,finger,-s*.009,0,-len*.91,.016,.015,.017);
      box(digit,openTip?nail:pads,s*.006,0,-len*.851,.005,.017,.019,0,.18*s);
    }
    const upper=joint(actor,'sleeve'), lower=joint(actor,'forearm');
    const thigh=joint(actor,'thigh'), shin=joint(actor,'shin'), boot=joint(actor,'boot');
    shell(upper,cloth,[[-.339,.079,.078],[-.226,.095,.092],[-.093,.112,.115],[.03,.105,.099],[.085,.068,.058]]);
    if(style===4||style===11)for(let i=-2;i<=2;i++)ball(upper,pearl,.119*s,-.117,.045*i,.034,.044,.037);
    if(style===8||style===10){
      box(upper,edge,.121*s,-.027,0,.065,.165,.19);
      for(let k=0;k<3;k++)box(upper,trim,.157*s,.014-k*.04,0,.012,.019,.138,.16);
    }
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
    box(thigh,pad,s*.079,-.152,-.088,.033,.215,.036,0,0,s*.062);
    box(thigh,trim,s*.081,-.226,-.094,.033,.025,.04);
    shell(thigh,rubber,[[-.267,.117,.12],[-.214,.122,.129]]);
    box(thigh,lead,s*.097,-.169,.012,.082,.172,.143);
    box(thigh,ink,s*.105,-.126,.016,.091,.059,.148);
    box(thigh,trim,s*.151,-.131,.012,.011,.032,.044);
    shell(shin,cloth,[[-.39,.071,.078],[-.164,.098,.104],[.021,.091,.094]]);
    ball(shin,lead,0,0,-.053,.122,.132,.105);
    box(shin,rubber,0,0,-.133,.117,.113,.036);
    shell(shin,rubber,[[-.41,.089,.087],[-.244,.107,.111]]);
    shell(shin,steel,[[-.274,.106,.107],[-.235,.107,.112]]);
    shell(boot,hide,[[-.105,.115,.194,-.041],[-.055,.118,.197,-.041],[-.011,.109,.176,-.036],[.099,.094,.098,.002]]);
    shell(boot,lead,[[-.091,.119,.201,-.041],[-.066,.12,.202,-.041]]);
    box(boot,accent,0,-.022,.124,.094,.036,.026);
    box(lower,lead,s*.063,-.24,.006,.041,.087,.102);
    box(lower,ink,s*.088,-.24,.006,.011,.068,.081);
    box(lower,high,s*.095,-.24,.006,.008,.02,.06);
    // Bezel, watch crown, segmented kneecaps and reinforced boot soles.
    box(lower,steel,s*.092,-.198,-.024,.015,.022,.024);
    box(lower,trim,s*.096,-.255,-.013,.007,.007,.026);
    for(const dir of sides){
      box(shin,edge,.047*dir,.039,-.139,.022,.092,.03,0,0,-.37*dir);
      box(shin,steel,.061*dir,-.047,-.123,.023,.054,.026,0,0,.32*dir);
      box(boot,ink,.072*dir,-.047,-.136,.044,.038,.131,0,dir*.26);
    }
    box(shin,trim,0,-.031,-.154,.066,.012,.011);
    for(let i=0;i<4;i++)box(boot,rubber,0,-.097,.064-.074*i,.19,.016,.039);
    for(let i=0;i<3;i++)box(boot,steel,0,.004+i*.023,-.16+i*.018,.128,.009,.016,-.49,0,i%2?.08:-.08);
    for(const limb of [upper,lower,thigh,shin])limb.scale.x=limb.scale.z=Math.sqrt(build);
    return {s,hand,digits,upper,lower,thigh,shin,boot};
  });

  const points=new Map();
  for(const [group,{v,c}] of cache) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.computeVertexNormals();
    const surface=group===frame||group===gleam?glass:group===lens?filter:
      group===gun||group===bolt||group===magazine||group===trigger?alloy:
      group===harness||group.name==='glove'||group.name==='boot'?leather:
      group===torso||['sleeve','thigh','shin'].includes(group.name)?textileSurface:material;
    const mesh=new T.Mesh(geo,surface);
    if(group===lens)mesh.onBeforeRender=()=>{filter.opacity=.24};
    points.set(group,geo.attributes.position.array);
    mesh.castShadow=group!==lens;
    group.add(mesh);
  }
  cache.clear();

  // The flash and ejected case are attached to the animated barrel and breech.
  const flare=new T.Mesh(new T.OctahedronGeometry(.09),new T.MeshBasicMaterial({color:0xffec8c}));
  const casing=new T.Mesh(new T.CylinderGeometry(.013,.015,.083,8),new T.MeshLambertMaterial({color:0xffbc44}));
  casing.name='ejection';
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
  const lips=mouth.children.find(part=>part.isMesh).geometry.attributes.position;
  const neutral=lips.array.slice();
  lips.setUsage(T.DynamicDrawUsage);
  const naturalSmile=[0,.36,0,.08,.12,0,.21,0,0,.48,.56,.18][style];
  const relaxed={...entrance(style,0),signal:0};
  function update(t=0,crouch=0,stride=0,kick=0,fall=0,aim=0,hit=0,kind='body',side=1,motion={}) {
    // Authored impulses followed by two-link contact solves. Absolute time
    // makes a reverse seek reproduce the same boot placement and weapon bounce.
    const f=clamp(fall,0,1),region=motion.region||kind,skull=region==='head',blast=kind==='blast';
    const quiet=!!motion.reduced;
    const clock=quiet?0:(motion.windTime??t),alive=1-smooth(f,0,.14);
    const wet=clamp((motion.rain?.59:0)+(quiet?0:motion.water||0),0,1);
    const rotor=motion.map===6?.68+.3*Math.sin(clock*18):0;
    const rush=motion.map===13?.85+.14*Math.cos(clock*6):0;
    const shock=quiet?0:side*clamp(motion.blast||0,0,1);
    const gravity=motion.map===23?.11:motion.map===31?1.62:9.81;
    const gravityRatio=gravity/9.81;
    const bones=f>0&&!quiet?simulate(f,side,region,blast,crouch,gravity):null;
    const physical=bones?smooth(f,.091,.387)*(1-.84*smooth(f,.57,.943)):0;
    const victory=f?0:clamp(motion.victory||0,0,1),celebrate=motion.celebration||0;
    const v=quiet?(victory?1:0):smooth(victory,0,.44);
    const salute=celebrate===0?v:0,lift=celebrate===1?v:0,carry=celebrate===2?v:0;
    const sweepAway=look.glasses&&celebrate===1?(quiet?v:smooth(victory,.43,.9)):0;
    const pump=celebrate===3?v*(quiet?1:.68-.32*Math.cos(victory*4*pi+pi)):0,peace=celebrate===4?v:0;
    const point=celebrate===5?v:0,heart=celebrate===6?v:0,bow=celebrate===7?v:0;
    const kiss=celebrate===8?v:0,arms=celebrate===9?v:0;
    const blow=celebrate===8?(quiet?v:smooth(victory,.44,.83)):0;
    const enter=motion.intro>0&&motion.intro<1&&!f&&!v&&!quiet?entrance(style,motion.intro):relaxed;
    const gesture=enter.signal?enter.beat:0;
    const freeHand=salute+lift+peace+(celebrate===3?v:0)+point+heart+bow+kiss+arms+gesture;
    const strain=(1-v)*alive*(1-smooth(motion.health??1,.06,.47));
    const feedback=clamp(motion.feedback||0,-1,1)*alive*(1-v);
    const miss=Math.max(0,-feedback),success=Math.max(0,feedback);
    const balance=quiet?0:clamp(motion.balance||0,-.32,.32)*alive;
    const peek=clamp(motion.peek||0,-1,1)*alive*(1-v);
    const staggerStep=quiet?0:hop(f,.038,.283);
    const snatch=motion.edge&&!quiet?hop(f,.237,.727):0;
    const grabSide=-(motion.edgeDir||side);
    const reload=f||victory||enter.beat?0:clamp(motion.reload||0,0,1);
    const check=smooth(reload,0,light?.124:heavy?.238:.19)-smooth(reload,.78,1);
    const grip=smooth(reload,.05,.21)-smooth(reload,.73,.91);
    const remove=smooth(reload,light?.134:.21,heavy?.48:.421)-smooth(reload,light?.48:.52,heavy?.759:.73);
    const rack=hop(reload,.75,.94);
    aim=clamp(aim,0,1)*(1-check)*(1-v)*(1-enter.beat);
    if(quiet)t=0;
    material.roughness=.78-.44*wet;clothMaterial.color.setScalar(1-.24*wet);
    leather.roughness=.54-.27*wet;
    textileSurface.roughness=material.roughness;
    clothMaterial.roughness=.86-.48*wet;
    const blink=(t+style*.379+(enemy?.47:0))%3.73;
    const shut=quiet?0:Math.max(hop(blink,2.81,2.956),style%3?0:hop(blink,3.01,3.13));
    const scan=clamp(motion.gaze??Math.sin(t*1.47)*Math.cos(t*.71),-1,1)*(1-.72*aim)*(1-v);
    const wince=quiet?0:Math.max(smooth(hit,.33,.86),hop(f,0,.14));
    const grin=Math.max(success,v*(.31+.45*cue.sway),enter.beat*(style===9||style===10?.92:.1),
      naturalSmile*(1-strain)*(1-aim)*(1-miss)*(1-wince)*alive);
    const sigh=Math.sin(t*(cue.rate+1.74))*strain;
    const scowl=clamp(.37*aim+.43*hit+.22*miss+.17*strain,0,.87);
    eyes.scale.y=Math.max(.048,(1-scowl)*(1-shut)*(1-smooth(f,.08,.37))*(1-wince));
    brows.position.y=.009*grin-.012*aim+.004*scan-.012*hit+.002*sigh;
    for(const {brow,s} of eyebrows){
      brow.position.y=.062+.004*cue.sway+.014*miss*s+.007*grin*s-.017*strain;
      brow.rotation.z=s*(.19*scowl-.253*grin-.262*strain)+.133*miss;
    }
    for(const {pupil,s} of pupils){
      pupil.position.x=.084*s+.014*scan;
      pupil.position.y=-.007*check-.004*strain+.002*success;
      pupil.position.z=-.197+.006*scan*s;
    }
    // Bend the mouth corners up or down in the same mesh. Absolute offsets
    // avoid accumulating shape changes when scrubbing a shot in reverse.
    const curve=.024*grin-.018*miss-.013*strain-.012*wince;
    for(let i=0;i<neutral.length;i+=3){
      const x=neutral[i];
      lips.array[i+1]=neutral[i+1]+curve*(x/.072)**2+.069*x*grin*cue.sway;
    }
    lips.needsUpdate=true;
    mouth.scale.set(1+grin*.14-miss*.23-kiss*.4,1+.44*wince+.32*strain+.193*sigh,1);
    teeth.scale.y=Math.max(.02,.84*grin+.59*wince);
    teeth.visible=teeth.scale.y>.12;
    teeth.rotation.z=.069*grin*cue.sway;
    frame.position.set(-.271*sweepAway,.017+.143*lift-.435*sweepAway,-.082*lift-.273*sweepAway);
    frame.rotation.set(lift*.32-.76*sweepAway,.28*sweepAway,-.4*sweepAway);
    gleam.position.x=.006*Math.sin(t*1.9);
    const eject=heavy?.39:light?.258:precision?.321:.31;
    const tipMag=(tactical?.51:heavy?.226:precision?-.31:.126)*remove;
    const swingMag=(cue.sweep+(light?.34:heavy?-.11:precision?-.23:tactical?.235:0))*remove;
    // Rotate about the cartridge well, keeping the palm attached through
    // both magazine extraction and re-seating.
    magazine.rotation.set(tipMag,swingMag,(-.36+cue.sweep)*remove);
    magazine.position.set(0,.116,.397).applyQuaternion(magazine.quaternion);
    magazine.position.add(wrist.set((-.135+cue.sweep)*remove,-.116-eject*remove,-.397+.106*remove));
    const action=Math.max(rack,Math.sin(pi*clamp(kick,0,1)));
    bolt.position.z=(heavy?.158:precision?.146:light?.104:.114)*action;
    bolt.position.y=.016*rack;
    bolt.rotation.z=(precision?.72:light?.22:.46)*rack;
    trigger.rotation.x=-.49*Math.min(1,kick*2);
    const injury=quiet?0:Math.sin(pi*hit)*alive;
    const limp=region==='leg'?injury:0;
    const shoulder=region==='shoulder'?injury:0;
    const snap=skull?injury:0;
    const staggerX=side*(.074*injury+.109*limp+.04*shoulder);
    crouch=clamp(crouch+.212*limp+enter.bend+.115*strain+.06*miss+.157*Math.abs(peek),0,1)*(1-v);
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
    textileSurface.emissive.copy(material.emissive);
    const stagger=Math.sin(pi*hit)*hit;
    // Invert the recoil envelope used by the live match. At 190 ms the
    // world-space particle takes over and can bounce independently.
    const age=-Math.log(clamp(kick/recoilPeak,1e-5,1))/(enemy?9:10);
    const flight=Math.min(.19,age);
    casing.visible=!quiet&&age<=.19;
    casing.position.set(.071+1.84*flight,.033+1.31*flight-.5*gravity*flight*flight,-.341+.38*flight);
    casing.rotation.set(14*flight,18*flight,7*flight);
    kick*=mass;
    stride*=1-smooth(f,0,.203);

    const wind=motion.wind??costumeWind(0,1,clock,quiet)*(enemy?-1:1);
    const idle=quiet?0:(1-slack)*(1-aim)*Math.max(0,1-Math.abs(stride));
    const speed=Math.min(1,Math.abs(stride)), phase=t*cue.pace;
    const breath=quiet?0:Math.sin(t*cue.rate)*.01+.019*sigh;
    const rollWeight=(1-v)*(1-check)*(1-enter.beat);
    const tiltBody=cue.tilt*idle*rollWeight-.277*peek-.79*balance+enter.lean;
    const shift=.093*peek+.08*balance+side*.057*staggerStep;
    const pride=cue.chin*(1-aim)*(1-check)*(1-slack);
    const weight=.034*idle*Math.sin(t*(cue.rate*.52)+style*.33)*cue.sway;
    const dodge=f||quiet?0:T.MathUtils.clamp(motion.roll||0,0,1);
    const tuck=Math.sin(pi*dodge),skid=f?0:crouch*smooth(speed,.45,.95);
    const air=motion.air||0;
    crouch=mix(crouch,.93,tuck);
    actor.rotation.set(.199*tuck,-.249*tuck*(motion.dir||1),dodge===1?0:-2*pi*dodge*(motion.dir||1),'ZXY');
    // Rotate the tucked skeleton around its centre of mass.
    const pivot=.65*tuck;
    actor.position.set(Math.sin(actor.rotation.z)*pivot,(1-Math.cos(actor.rotation.z))*pivot+.179*tuck,0);
    const hip=.885-.68*crouch+.034*crouch*crouch+breath*(1-.73*aim)-.044*speed*Math.abs(Math.sin(phase))+.028*pump-.04*bow-.026*staggerStep;
    const startZ=.026+.131*crouch+.042*kick;
    const sink=1-(1-buckle)**.68;
    const altitude=mix(hip,.203,sink)+.052*bodyImpact+(blast?.123:.028)*hitPulse;
    const lean0=-.055-.181*crouch+.088*kick+.108*stagger-.117*speed+.094*v-.113*check+.158*injury
      -.53*bow-.107*heart+.139*arms-.12*strain-.111*miss-.208*tuck-.071*speed;
    const lean=mix(lean0,1.649,tip)+(skull?.104:blast?.325:.23)*hitPulse
      -(skull?.052:.242)*hop(f,.117,.423)-.108*bounce;
    const slide=mix(startZ,.649+.06*side,smooth(f,.062,.619))+(blast?.14:.057)*hitPulse+.054*roll;
    torso.position.set(shift+weight+staggerX+.061*stride+side*(.131*buckle+.027*hitPulse),altitude,slide);
    torso.rotation.set(lean,
      mix(-.05-.322*aim+.18*speed*Math.sin(phase)+.327*side*shoulder+.152*check+enter.turn+cue.cant*(1-aim)+.197*heart-.263*kiss,side*.215,slack)+side*(.181*hitPulse-.173*roll),
      tiltBody-.82*weight-side*(.208*shoulder+.111*limp)+.133*pump-.195*stride-.19*skid*stride+side*(.084*hitPulse+.205*slack-.256*roll),'YXZ');
    head.position.set(.054*aim*(1-slack),.805-.052*aim,-.044-.021*aim);
    // The online referee uses a fixed crouching silhouette. Blend out
    // excess spine tilt before solving arms and legs so a sprint on a
    // banked deck cannot carry the visible head outside that silhouette.
    if(motion.online&&!f&&!v&&!enter.beat&&crouch>.7&&tuck<.001){
      const blend=smooth(crouch,.7,.94);
      torso.rotation.x=mix(lean,Math.max(-.392,lean),blend);
      torso.rotation.z=mix(torso.rotation.z,.157*Math.tanh(torso.rotation.z/.157),blend);
      torso.position.x=mix(torso.position.x,.061*Math.tanh(torso.position.x/.061),blend);
      vtx.copy(head.position).applyQuaternion(torso.quaternion).add(torso.position).applyQuaternion(root.quaternion);
      const along=Math.cos(root.rotation.y);
      if(Math.abs(along)>.5)torso.position.x+=blend*(clamp(vtx.x,-.158,.158)-vtx.x)/along;
    }
    const neck=hop(f,.589,.726);
    head.rotation.set(mix(.053+.148*crouch+.027*kick+.24*snap-.234*check+.058*v,.034,slack)
      +(skull?.42:-.123)*hitPulse-.257*hop(f,.107,.385)+.184*neck-.091*bounce,
      mix(.063+.312*aim+.196*scan*idle+side*.339*snap-.109*peace,side*(.094+.459*roll),slack)
      +side*(skull?.28:.072)*hitPulse,-.132*aim*(1-slack)+.113*peace-side*(.14*slack+.111*neck));
    head.rotation.x+=pride+enter.nod-.232*bow+.115*point-.119*strain-.12*miss+.09*success-.173*tuck;
    head.rotation.y+=enter.look-.44*enter.turn-.087*peek+.15*miss*Math.sin(12*miss)+.08*point-.2*arms;
    head.rotation.z+=cue.tilt*(1-aim)*(1-slack)*1.18-.36*tiltBody+.13*kiss-.038*grin;
    if(bones){
      const pelvis=bones[0],chest=bones[1],skull=bones[2];
      torso.position.lerp(pelvis,.34*physical);
      torso.rotation.x=mix(lean,Math.atan2(Math.max(0,chest.z-pelvis.z),chest.y-pelvis.y),.32*physical);
      torso.rotation.z+=.63*(bones[9].y-bones[3].y)*physical;
      head.rotation.z+=physical*(chest.x-skull.x);
      head.rotation.y+=physical*.7*(skull.z-chest.z);
    }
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
    }else{
      if(crouch>.64)torso.position.y+=Math.max(0,.018-bottom(torso));
      torso.updateMatrix();
    }
    const gunX=mix(.334,.153,aim)+stride*.074+weight+staggerX+.043*carry
      +shift-.467*tiltBody+.225*arms+.214*bow-.063*tuck;
    const gunY=hip+mix(.189,.607-.062*crouch,aim)+.015*kick-.086*shoulder+.102*check+.248*carry-.047*freeHand
      +.138*enter.raise+.426*arms+.116*bow+.076*tuck+.052*point+.046*balance;
    const gunZ=-.179-.053*aim+.026*crouch+.089*kick+.349*carry+.064*tuck-.09*bow+.144*arms;
    // A low crouch releases nearer the deck. Roll the rifle onto its side,
    // letting the muzzle touch first and the stock skip twice.
    const dropRate=6.7*gravityRatio;
    const land=.132+Math.sqrt(Math.max(.08,gunY-.094)/dropRate);
    const free=Math.max(0,f-.132),tilt=smooth(f,.101,land+.087);
    const skip=hop(f,land,land+.126)+.24*hop(f,land+.126,land+.205);
    const restY=.088+.073*skip;
    gun.position.set(mix(gunX,.786,release)+.111*smooth(f,land,land+.228),
      mix(Math.max(restY,gunY-dropRate*free*free),restY,smooth(f,land-.02,land+.04))+.058*hitPulse,
      mix(gunZ,-.628,release)-.062*smooth(f,land,land+.175));
    gun.rotation.set(
      mix((.436-.319*crouch)*(1-aim)+.134*kick+.013*stride+.09*speed*Math.sin(phase)+.087*carry-.462*freeHand-.19*check
        +.407*arms+.344*bow+enter.raise+.262*point-.158*miss-.143*strain-.056*cue.sway*(1-aim),0,tilt)+.137*hitPulse-.177*hop(f,.145,land+.075)+.065*skip,
      mix(.942*(1-aim)-1.37*carry-.365*freeHand-1.71*arms-.643*bow+.46*tuck+.127*enter.turn,1.49,smooth(f,.078,land+.01))+.099*smooth(f,land,land+.173),
      mix(-.055*(1-aim)-.264*stagger-(.426+cue.sweep+(light?.28:heavy?-.18:0))*check
        +cue.cant*(1-aim)+enter.twist+.5*balance+.26*tuck+.193*arms,1.557,tilt)+.162*skip,'YXZ');
    if(f>0||crouch>.35||reload||v||enter.beat||strain||miss){
      gun.updateMatrix();
      const low=Math.min(bottom(magazine,gun.matrix),bottom(bolt,gun.matrix));
      gun.position.y+=Math.max(0,.022-Math.min(low,bottom(gun)));
    }
    if(motion.tumble){
      // The released rifle retains its own velocity, independent of body spin.
      const u=motion.tumble;
      gun.position.x+=side*u*.56;
      gun.position.z+=u*1.21;
      gun.position.y+=.46*u-1.51*gravityRatio*u*u;
      gun.rotation.z+=u*3.68;
      gun.rotation.x+=u*1.7;
    }
    gun.updateMatrix();
    for(const {s,hand,digits,upper,lower,thigh,shin,boot} of limbs) {
      const step=Math.sin(phase)*s,base=s<0?3:9;
      const spin=motion.tumble||0;
      const flail=spin*Math.sin(spin*6.5+s*2);
      const loose=smooth(f,s>0?.141:.086,s>0?.574:.502);
      const open=smooth(f,.242,s===side?.681:.816);
      const fling=hop(f,.144,s===side?.581:.645);
      const handHop=s===side?hop(f,.671,.783):hop(f,.768,.912);
      // Advancing the support shoulder keeps the forearm within reach
      // when the stock is seated against the opposite shoulder.
      const reach=(s<0?.091:.031)*aim+.031*crouch;
      start.set(s*.275*cue.shoulder,.441,-reach*(1-slack)).applyMatrix4(torso.matrix);
      end.set(s>0?.037:-.053,s>0?-.105:heavy?-.137:-.088,s>0?-.226:-.47+cue.grip*(1-.63*aim));
      if(s<0&&grip){
        wrist.set(heavy?-.083:-.06,heavy?-.205:-.145,-.397).applyQuaternion(magazine.quaternion).add(magazine.position);
        end.lerp(wrist,grip);
      }
      if(s>0&&rack)end.lerp(wrist.set(.128,.03,-.24).applyQuaternion(bolt.quaternion).add(bolt.position),rack);
      end.applyMatrix4(gun.matrix);
      hand.quaternion.copy(gun.quaternion);
      const reachEdge=s===grabSide?snatch:0;
      const openPalm=s<0?salute+arms+bow+kiss+gesture*(enter.signal===3?0:1):0;
      for(let n=0;n<digits.length;n++){
        const gestureFinger=s<0?(n<2?peace+lift:0)+(n===0?point:0):0;
        const stretch=Math.min(1,openPalm+gestureFinger+.89*reachEdge+.47*loose);
        const curl=(s>0&&!n?.71+.41*kick:1.19+.061*n)*s*(1-stretch);
        const spread=s<0&&n<2?(n?-.327:.327)*peace:0;
        digits[n].rotation.set((1.5-n)*.077*stretch-(s>0&&!n?.42*kick:0),curl+spread,0);
        digits[n].scale.z=1+.29*stretch;
      }
      if(s<0){
        if(carry){
          wrist.set(-.36,-.041,-.169).applyMatrix4(torso.matrix);
          end.lerp(wrist,Math.min(1,carry*1.75));
          resting.setFromEuler(rest.set(-1.15,-.4,-.43));
          hand.quaternion.slerp(resting,carry);
        }
        if(grip)hand.quaternion.multiply(magazine.quaternion);
        if(freeHand){
          wrist.set(-.284-.145*pump-.184*peace-.146*sweepAway,.864+.145*lift+.081*peace-.481*sweepAway,
            -.178-.109*lift-.029*peace-.131*sweepAway);
          if(celebrate===3)wrist.y=.746+.336*pump;
          if(point)wrist.set(-.463,1.027,-.228);
          if(heart)wrist.set(.011,.345,-.307);
          if(bow)wrist.set(-.176,.285,-.28);
          if(kiss)wrist.set(-.04-.164*blow,.669-.044*blow,-.37-.191*blow);
          if(arms)wrist.set(-.784,.733,-.054);
          switch(enter.signal){
            case 1:wrist.set(-.292,.884,-.152);break;
            case 2:wrist.set(-.067,.406,-.302);break;
            case 3:wrist.set(-.47,.831+enter.wave,-.225);break;
            case 4:wrist.set(-.535+enter.wave,.916,-.198);break;
            case 5:wrist.set(-.146,.933,-.251);break;
            case 6:wrist.set(-.78,.212,-.039);break;
          }
          wrist.applyMatrix4(torso.matrix);
          end.lerp(wrist,freeHand);
          resting.setFromEuler(rest.set(1.39+.123*peace,-.21-.83*salute,.13+.36*pump));
          if(heart||bow||enter.signal===2)resting.setFromEuler(rest.set(.08,-1.324,-.077));
          if(kiss)resting.setFromEuler(rest.set(.7-.55*blow,-1.31+.96*blow,.037));
          if(arms||enter.signal===6)resting.setFromEuler(rest.set(.053,1.4,-.5));
          if(enter.signal===4)resting.setFromEuler(rest.set(1.49,0,-enter.wave*4));
          hand.quaternion.slerp(resting,freeHand);
          if(openPalm&&!kiss&&!bow&&!arms&&enter.signal!==6&&enter.signal!==2){
            resting.setFromEuler(rest.set(1.455,enter.signal===4?.11:-.588,-1.439-enter.wave*4));
            hand.quaternion.slerp(resting,openPalm);
          }
        }
      }
      const clutch=s<0&&region!=='head'&&!blast?Math.max(injury*(1-v),hop(f,.046,.351)):0;
      if(clutch){
        wrist.set(region==='shoulder'?-.174:side*.081,region==='shoulder'?.405:.218,-.279).applyMatrix4(torso.matrix);
        end.lerp(wrist,clutch);
        resting.setFromEuler(rest.set(.39,-1.11,-.3));
        hand.quaternion.slerp(resting,clutch);
      }
      if(f>0){
        wrist.set(start.x+s*(.21+.267*open),mix(start.y-.505+.212*fling,.117,open)+.068*handHop,
          start.z-.27-.208*fling+open*(s===side?.338:-.057));
        if(bones)wrist.lerp(bones[base+2],physical*.64);
        wrist.y+=.43*spin+.21*flail;
        wrist.z+=.29*flail;
        if(s===grabSide&&snatch){
          wrist.lerp(direction.set(start.x+s*.488,.107,start.z-.464),snatch);
        }
        end.lerp(wrist,loose*(1-clutch));
        // Bound the wrist to the reachable sphere once the grip opens.
        direction.subVectors(end,start);
        if(direction.lengthSq()>.655**2)end.lerp(direction.setLength(.655).add(start),smooth(f,0,.081));
        end.y=Math.max(end.y,.119);
        resting.setFromEuler(rest.set(-.32+fling,s*.42,-1.26*s+.33*handHop));
        hand.quaternion.slerp(resting,loose*(1-clutch));
        if(s===grabSide&&snatch){
          resting.setFromEuler(rest.set(-.47,-s*.21,-s*1.56));
          hand.quaternion.slerp(resting,snatch);
        }
      }
      hand.position.copy(end);
      pole.set(s*mix(s>0?1.11:.33+1.47*freeHand,.231,loose),-1,.44+.551*loose+.17*shoulder);
      if(bones)pole.lerp(direction.subVectors(bones[base+1],bones[base]).normalize(),physical*.58);
      solve(.329);
      if(f>0)bend.y=Math.max(.135,bend.y);
      link(upper,start,bend,.33);
      link(lower,bend,end,.33);
      start.set(.117*s,-.006,0).applyMatrix4(torso.matrix);
      const sweep=smooth(f,s>0?.249:.323,s>0?.72:.819);
      const ankle=hop(f,s>0?.242:.361,s>0?.631:.734);
      // Constant travel across the supporting half-cycle. During swing
      // accelerate the toe, clear the deck, then roll onto the heel.
      const footPhase=((phase/(pi*2)+(s<0?.5:0))%1+1)%1;
      const swing=footPhase<.5?2*footPhase:0;
      const arch=Math.sin(pi*swing),cycle=footPhase<.5?2*smooth(swing,0,1)-1:3-4*footPhase;
      end.set(mix((cue.stance+.065*crouch)*s+cue.step*cycle*stride,side*.098+s*(s===side?.424:.333),sweep),
        .105+.131*speed*arch+.094*ankle,
        mix(.125*s+(s>0?.302:-.083)*crouch,s===side?.068:-.104,sweep));
      if(s*stride>0)end.x+=stride*skid*.348;
      if(s===side){end.x+=side*limp*.158;end.y+=limp*.103;end.z+=.11*limp;}
      end.z+=.072*speed*arch*(1-2*swing);
      if(s===side){
        end.z+=.226*staggerStep;
        end.x+=s*.093*staggerStep;
        end.y+=.093*staggerStep;
      }
      end.x+=s*.076*pump;
      end.y+=air*(.16+.079*Math.sin(4*t+s))*(1-sweep);
      end.z+=air*(.26+.13*Math.cos(t*4+s))*(1-sweep);
      if(bones)end.lerp(bones[base+5],.44*physical);
      end.y+=spin*.18+.104*flail;
      end.z+=flail*.364;
      boot.position.copy(end);
      boot.rotation.set(.411*speed*arch*(2*swing-1)+.682*sweep+.12*ankle,
        -s*(.22+crouch*.128+.388*sweep),-.125*stride*arch+s*.65*sweep,'YXZ');
      if(f>0||speed){
        boot.position.y+=Math.max(0,(f?.022:.003)-bottom(boot));
        end.copy(boot.position);
      }
      pole.set(s*(.496+.314*roll),mix(s>0?-.167:.185,1,buckle),-1+.559*roll);
      if(bones)pole.lerp(direction.subVectors(bones[base+4],bones[base+3]).normalize(),physical*.51);
      solve(.411);
      if(s>0) {
        const w=crouch*crouch*(1-smooth(f,.11,.53));
        bend.x=mix(bend.x,.301,w);
        bend.y=mix(bend.y,.161,w);
        bend.z=mix(bend.z,-.039,w);
      }
      if(f>0||crouch>.65)bend.y=Math.max(.197,bend.y);
      link(thigh,start,bend,.411);
      link(shin,bend,end,.411);
    }
    if(motion.tumble){
      const u=motion.tumble;
      const pitch=(blast?4.61:region==='leg'?3.74:2.7)*u;
      actor.rotation.set(pitch,(.69+.42*u)*side*u,side*(2.4*u+.22*Math.sin(5*u)),'YZX');
      // Orbit the pelvis, so an airborne half-somersault has no extra
      // translation. The dropped weapon remains on its ballistic path.
      direction.set(0,.24,.762);
      actor.position.copy(direction).sub(direction.applyQuaternion(actor.quaternion));
      gun.position.sub(actor.position);
      // Counter-rotate a released item into the actor's local frame.
      resting.copy(actor.quaternion).invert();
      gun.position.applyQuaternion(resting);gun.quaternion.premultiply(resting);
    }
    if(dodge>0&&dodge<1){
      // Project the rolled rig against the floor in actor space, including
      // high hair, extended optics and boots. Ignore world/replay transforms.
      actor.updateWorldMatrix(true,true);
      invTorso.copy(root.matrixWorld).invert();
      let lowest=.004;
      for(const [node,vertices] of points){
        const e=composed.multiplyMatrices(invTorso,node.matrixWorld).elements;
        for(let i=0;i<vertices.length;i+=3){
          lowest=Math.min(lowest,e[1]*vertices[i]+e[5]*vertices[i+1]+e[9]*vertices[i+2]+e[13]);
        }
      }
      actor.position.y+=.004-lowest;
    }
    const settle=motion.tumble||air?0:clothFall;
    const lateral=stride+tuck*(motion.dir||1)*.49;
    drape(clock,wind,lateral,kick+hitPulse,crouch,tuck,air,settle,motion.tumble,quiet,wet,shock,rotor,rush,Math.max(Math.abs(shock),blast&&f?.88:0));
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
            .565-u*(.118+j*.213-.14*speed-.12*kick+.114*wet+.113*rotor-.114*rush-.17*Math.abs(shock))+flutter*u*(.078*Math.sin(wave)+.025*Math.cos(clock*7+u*3))+v*width,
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
    engraving?.map.dispose();engraving?.dispose();
    points.clear();material.dispose();alloy.dispose();glass.dispose();filter?.dispose();
    clothMaterial.dispose();leather.dispose();textileSurface.dispose();
  }
  return {root,update,muzzle,dispose};
}
