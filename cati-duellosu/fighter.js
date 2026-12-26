import {movement,retort,step,reflex,attention,slip,followThrough,catchStep,reply,guardPose,crewLoad} from './cast95.js';
import {tailoring,patina,epaulette} from './tailor85.js';
import {fieldKit,punctures,deposits} from './detail75.js';
import {blend} from './sculpt65.js';
import {props} from './props75.js';
import {character,entrance,arrival,flourish,footing} from './personality55.js';
import {ragdoll} from './ragdoll45.js';
import {appearance,portrait} from './costume45.js';
import * as T from './three.module.js';
import {weapons} from './rules.js';
import {gearParts,skyConditions,tuneGun} from './ballistics.js';

// Presentation only. The turn's authoritative wind determines the direction.
// A soft local breeze on sheltered roofs has no effect on projectiles.
export function costumeWind(map,turn,t,reduced=false){
  const wind=skyConditions(map,turn).wind||-3.35;
  return reduced?wind*.36:wind*(1+.23*Math.sin(t*2.21)+.12*Math.sin(t*4.57+.63));
}

// Animated textiles always use indexed Float32 XYZ data. Accumulate the same
// area-weighted normals as BufferGeometry, in the current (possibly torn)
// index order, without constructing temporary vectors each animation tick.
function fabricNormals(geometry){
  const p=geometry.attributes.position.array,idx=geometry.index.array;
  if(!geometry.attributes.normal)geometry.setAttribute('normal',
    new T.BufferAttribute(new Float32Array(p.length),3).setUsage(T.DynamicDrawUsage));
  const normals=geometry.attributes.normal,n=normals.array;
  n.fill(0);
  for(let i=0;i<idx.length;i+=3){
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    const u=p[c]-p[b],v=p[c+1]-p[b+1],w=p[c+2]-p[b+2];
    const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2];
    const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x;
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
  }
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2],inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
    n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv;
  }
  normals.needsUpdate=true;
}

// Sample immutable primitive templates. Clothing used to construct, transform
// and dispose hundreds of short-lived BufferGeometries on each actor swap.
const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,10,7);
const bead=new T.SphereGeometry(1,7,4),pipe=new T.CylinderGeometry(1,1,1,10);

// Articulated duellist, in metres. The caller owns the transform of root.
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
  const material = new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.012});
  const alloy = new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.46});
  const leather=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.03});
  leather.name='leather';
  alloy.name='alloy';
  const textileSurface=material.clone();
  textileSurface.name='cloth';
  const parts=gearParts(kit?.gear);
  const timing=tuneGun(weapons[weapon]||weapons[0],kit?.gear);
  const recoilPeak=enemy?1:timing.recoil;
  const cycleTime=Math.min(.94,timing.bolt*.00094);
  const follow={},plant={};
  const cache=new Map(), colour=new T.Color();
  function batch(group) {
    if (!cache.has(group)) cache.set(group,{v:[],c:[],indices:[]});
    return cache.get(group);
  }
  function tri(group,c,a,b,d) {
    const data=batch(group);
    const k=data.v.length/3;
    data.indices.push(k,k+1,k+2);
    data.v.push(...a,...b,...d);
    colour.setHex(c);
    for(let i=0;i<3;i++) data.c.push(colour.r,colour.g,colour.b);
  }
  function quad(g,c,a,b,d,e) {tri(g,c,a,b,d);tri(g,c,a,d,e);}
  const basis=new T.Matrix4(),rot=new T.Euler();
  function solid(g,c,geo,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const p=geo.attributes.position.array,idx=geo.index.array,out=batch(g);
    const matrix=basis.makeRotationFromEuler(rot.set(rx,ry,rz,'ZYX')).elements;
    colour.setHex(c);
    const first=out.v.length/3;
    for(let i=0;i<p.length;i+=3){
      const top=geo===pipe&&p[i+1]>0;
      const a=p[i]*(top?d:w),b=p[i+1]*h,f=p[i+2]*(geo===pipe&&!top?w:d);
      out.v.push(x+matrix[0]*a+matrix[4]*b+matrix[8]*f,
                 y+matrix[1]*a+matrix[5]*b+matrix[9]*f,
                 z+matrix[2]*a+matrix[6]*b+matrix[10]*f);
      out.c.push(colour.r,colour.g,colour.b);
    }
    for(let k=0;k<idx.length;k++)out.indices.push(first+idx[k]);
  }
  const box=(g,c,x,y,z,w,h,d,rx,ry,rz)=>solid(g,c,cube,x,y,z,w,h,d,rx,ry,rz);
  const ball=(g,c,x,y,z,w,h,d,rx,ry,rz)=>solid(g,c,Math.max(w,h,d)<.047?bead:orb,x,y,z,w,h,d,rx,ry,rz);
  const tube=(g,c,x,y,z,rt,rb,len,rx=0,rz=0)=>solid(g,c,pipe,x,y,z,rb,len,rt,rx,0,rz);
  const barrel=(c,z,r,len,y=0)=>tube(gun,c,0,y,z,r,r,len,pi/2);
  // Continuous parametric patches share vertices along both axes. Separate
  // patches preserve hard seams, such as the front and side faces of a lid.
  function patch(g,cols,rows,vertex,reverse=false,loop=false){
    const {v,c,indices}=batch(g),n=cols+(loop?0:1),first=v.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
      const [x,y,z,color]=vertex(i/cols,j/rows,i,j);
      v.push(x,y,z);
      colour.setHex(color);c.push(colour.r,colour.g,colour.b);
      if(j<rows&&i<cols){
        const a=first+j*n+i,b=first+j*n+(i+1)%n;
        if(reverse)indices.push(a,b,a+n,b,b+n,a+n);
        else indices.push(a,a+n,b,b,a+n,b+n);
      }
    }
  }
  // Successive elliptical sections, ordered bottom-up. Optional centre offset in z,x.
  function shell(g,c,rows,n=12) {
    patch(g,n,rows.length-1,(u,v,i,j)=>{
      const [y,w,d,z=0,x=0]=rows[j],a=(u+.5/n)*2*pi;
      return [x+w*Math.sin(a),y,z-d*Math.cos(a),c];
    },false,true);
    for(const j of [0,rows.length-1]){
      const [y,w,d,z=0,x=0]=rows[j];
      const p=i=>[x+w*Math.sin((i+.5)*2*pi/n),y,z-d*Math.cos((i+.5)*2*pi/n)];
      for(let i=0;i<n;i++)tri(g,c,[x,y,z],p(j?i+1:i),p(j?i:i+1));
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
  const gait=movement(style),foot={},whiz={},restingPose={},wake={},answer={},ready={},corner={};
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.19,metalness:.6,side:T.DoubleSide});
  const accent=enemy?0xff3931:0x00d2dc, high=enemy?0xff7950:0x6dfff1, dark=enemy?0xa70d27:0x007590;
  const sides=[-1,1];
  const [tint,highlight]=[
    [0xf86b00,0xffb000],[0x8028ff,0xff58ee],[0x016877,0x22dedc],
    [0x28652a,0xabe52c],[0x0143b0,0x08dbff],[0xa0540b,0xffdf44]
  ][optic===2?0:optic===3?4:style%6]||[0xf86b00,0xffb000];

  const {hood,eyes,brows,pupils,frame,gleam,lens,mouth,teeth,eyebrows,wrap,curl,cap}=portrait(style,head,look,
    {joint,patch,shell,plate,ball,box,tube,tri,quad,tint,highlight,accent,ink,pearl,steel,gold});
  // A single coloured batch follows the skull. The ear seals tuck under
  // the hair and the boom wraps around the cheek, clear of the scope.
  const intercom=joint(head,'pillion intercom');
  const ear=(!cut&&style===4)?.302:(!cut&&[1,2,3,7,11].includes(style))?.26:.224;
  for(const s of sides){
    const housing=ear*s;
    tube(intercom,ink,housing,-.034,-.005,.089,.098,.061,0,pi*.5);
    tube(intercom,accent,housing+s*.033,-.034,-.005,.079,.079,.017,0,pi*.5);
    tube(intercom,lead,housing+s*.044,-.034,-.005,.062,.062,.012,0,pi*.5);
    for(let i=-1;i<=1;i++)box(intercom,i?ink:high,housing+s*.053,-.034+.019*i,-.005,.009,.009,.063-.014*Math.abs(i),.24*s);
  }
  patch(intercom,7,12,(u,v)=>{
    const a=2*pi*u,r=.009+.003*Math.cos(v*pi*2);
    const x=-(ear+.024)*Math.cos(v*1.22);
    return [x+r*Math.cos(a)*Math.cos(v*1.22),-.079-.062*v+r*Math.sin(a),
      -.046-.196*Math.sin(v*1.34)+r*Math.cos(a)*Math.sin(v*1.22),v>.79?accent:rubber];
  },false,true);
  ball(intercom,ink,-.086,-.139,-.236,.047,.028,.032,0,.04,.27);
  box(intercom,high,-.099,-.139,-.266,.023,.007,.005);
  intercom.visible=false;
  // The CPU rasterizer draws only opaque geometry. It keeps the coloured
  // rims and glints. WebGL enables the partially silvered layer as well.
  const filter=look.glasses?new T.MeshStandardMaterial({
    vertexColors:true,roughness:.19,metalness:.6,transparent:true,opacity:0,depthWrite:false
  }):null;
  torso.scale.x=build;
  head.scale.set(.941*(female?.953:1)/build,.954,.944);
  if(!cut){
  if(style===1) {
    shell(head,edge,[[.081,.261,.247],[.19,.25,.249],[.29,.121,.121]],18);
    shell(head,pad,[[.099,.259,.269],[.158,.264,.261],[.227,.228,.221],[.281,.16,.161],[.309,.058,.055]],18);
    box(head,ink,0,.211,-.092,.082,.051,.397,-.41);
    for(const s of sides){
      box(head,rubber,.233*s,.013,0,.076,.219,.193,-.23);
      box(head,trim,.273*s,.021,0,.016,.047,.152,-.23);
    }
    for(const d of sides)for(let i=0;i<3;i++)
      box(head,i===1?trim:edge,d*(.088+i*.047),.193-i*.017,-.213+i*.017,.022,.066,.02,-.47,d*.43,d*.33);
  } else if(style===2) {
    shell(head,cloth,[[-.235,.246,.159,.093],[-.087,.239,.17,.103],[.12,.257,.183,.062],[.263,.149,.119]],10);
    shell(head,pad,[[.079,.23,.224],[.104,.265,.252],[.154,.285,.279],[.236,.248,.24],[.281,.184,.16],[.306,.082,.075]],24);
    shell(head,edge,[[.117,.281,.274],[.147,.295,.289]],24);
    box(head,edge,.091,.149,-.253,.084,.084,.024,0,-.27,pi/4);
    box(head,trim,.09,.149,-.267,.054,.054,.019,0,-.27,pi/4);
    ball(head,0x12b7ca,.089,.149,-.277,.023,.023,.016);
  } else if(style===3) {
    shell(head,cloth,[[.081,.249,.242],[.161,.248,.24],[.219,.222,.209],[.268,.163,.155],[.295,.067,.075]],20);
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
  }
  }
  // Torso, layered ballistic vest, belt and rear equipment.
  const harness=joint(torso,'harness');
  const pelvis=joint(torso,'pelvis');
  const gearSwing=sides.map(s=>joint(torso,'belt pouch',.222*s,.183,.018));
  const coattails=[];
  const hide=[2,5,6,8,10].includes(style)?0x673528:0x242338;
  const flap=[2,5,6,8,10].includes(style)?0x9d5733:lead;
  const waist=.18*cue.waist,shoulders=.326*cue.shoulder;
  shell(pelvis,edge,[[-.134,.138,.109],[-.088,.208,.151],[-.025,.223,.157],[.051,waist,.14]]);
  shell(pelvis,cloth,[[-.052,.224,.156],[-.039,.228,.159],[-.021,.224,.156]]);
  shell(torso,cloth,[[-.047,.178,.129],[.051,waist,.137],[.209,waist+.043,.149],[.349,shoulders-.024,.181],[.449,shoulders+.013,.152],[.504,shoulders-.036,.139],[.554,.145,.107]],16);
  shell(torso,ink,[[.103,.208,.149],[.335,.272,.186],[.471,.244,.162]]);
  shell(torso,skin,[[.48,.106,.104],[.591,.116,.117],[.714,.109,.111,-.029]]);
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
  const aerial=joint(torso,'aerial',.187,.344,.209);
  tube(aerial,ink,0,.026,0,.018,.021,.058);
  tube(aerial,steel,0,.101,0,.005,.009,.133);
  tube(aerial,trim,0,.171,0,.009,.009,.018);
  const tags=joint(torso,'dog tags',-.079,.417,-.237);
  tube(tags,steel,0,-.041,0,.003,.003,.088);
  for(const s of sides){
    box(tags,lead,s*.011,-.081,0,.039,.066,.008,0,.06*s,s*.23);
    box(tags,steel,s*.012,-.079,-.005,.033,.056,.006,0,.06*s,s*.23);
    for(let i=0;i<3;i++)box(tags,ink,s*(.011+i*.002),-.069-i*.009,-.01,.019,.004,.002,0,.06*s,s*.23);
  }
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
  tailoring(style,torso,look,{patch,box,ink,steel,pearl,accent,high,dark});
  ball(torso,accent,-.1,.571,.198,.118,.087,.106);
  // Topstitching follows both webbing straps. Opposing tabs close the
  // chest pouches, with reinforced seams and a raised central insignia.
  for(const s of sides){
    for(let i=0;i<6;i++)box(torso,trim,s*(.139+i*.007),.218+i*.028,-.177,.008,.015,.009,0,0,-s*.25);
    box(harness,hide,s*.108,.14,-.21,.045,.068,.014);
    box(torso,steel,s*.108,.15,-.222,.048,.032,.014);
    box(torso,trim,s*.108,.15,-.23,.02,.012,.006);
    if(style===8||style===1||style===5)box(torso,pad,s*.254,.462,0,.144,.09,.297,0,0,-s*.24);
    if([2,4,5,7,8,11].includes(style)){
      const hem=joint(torso,'coat',s*.161,.03,.052);
      coattails.push({s,hem});
      const length=style===7?.403:style===5?.284:.231;
      patch(hem,12,9,(u,v,i,j)=>{
        const a=(u-.4)*3.47,flare=1+.36*(1-v),drop=1-v;
        const tone=j===0||i===0?edge:j===1||i===1?trim:blend(cloth,pad,.34+.19*Math.cos(a*4));
        return [s*(.086*flare*Math.cos(a)+.043*drop),-length*drop*(.61+.53*u),.177*flare*Math.sin(a),tone];
      },s<0);
    }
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
    const wallet=gearSwing[s<0?0:1];
    shell(wallet,flap,[[-.142,.036,.063],[-.127,.048,.082],[-.053,.05,.083],[0,.035,.072]]);
    shell(wallet,hide,[[-.077,.053,.085],[-.026,.056,.086],[.004,.043,.074]]);
    box(wallet,steel,.054*s,-.057,0,.014,.034,.032);
    box(wallet,trim,.062*s,-.057,0,.009,.013,.022);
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
    const geometry=new T.BufferGeometry(), cols=[], pos=new T.BufferAttribute(new Float32Array(9*9),3).setUsage(T.DynamicDrawUsage);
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
    // Keep the undamaged indices. Split the outer hem only along its
    // woven seams and restore it exactly when replaying before an impact.
    let ripped=0;
    const cuts=[];
    if(name==='cape')for(let i=0;i<indices.length;i+=3){
      const a=source[indices[i]]%(nc*nr),row=Math.floor(a/nc),col=a%nc;
      if((row===8&&col===6)||(row===12&&col===3)||(row===13&&col===8)){
        cuts.push([i,.13+(row-8)*.105]);
      }
      if(row>=16&&[2,5,9].includes(col))cuts.push([i,(21-row)*.148+.05*(col%3)]);
    }
    const mesh=new T.Mesh(geo,clothMaterial);
    mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=true;parent.add(mesh);
    return {
      point(i,v){v.toArray(data,3*i)},
      tear(amount){
        const level=Math.floor(10*amount);
        if(level===ripped)return;
        ripped=level;
        for(const [i,threshold] of cuts)geo.index.array[i]=level*.1>threshold?indices[i+1]:indices[i];
        geo.index.needsUpdate=true;
      },
      flush(){
        for(let i=0;i<source.length;i++){
          const p=source[i]*3;pos.setXYZ(i,data[p],data[p+1],data[p+2]);
        }
        pos.needsUpdate=true;fabricNormals(geo);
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
  const locks=[],hairFaces=[],ringSize=8,sections=8;
  const ringX=Array.from({length:ringSize},(_,i)=>Math.cos(i*2*pi/ringSize));
  const ringY=Array.from({length:ringSize},(_,i)=>Math.sin(i*2*pi/ringSize));

  function tuft(x,y,z,width,length,lift,bend,shade){
    const first=locks.length*ringSize*sections;
    locks.push({x,y,z,width,length,lift,bend,first});
    const highlight=blend(shade,streak,locks.length%3?.36:.68);
    const occlusion=blend(shade,ink,.29);
    for(let i=0;i<sections-1;i++)for(let j=0;j<ringSize;j++){
      const a=first+i*ringSize+j,b=first+i*ringSize+(j+1)%ringSize;
      // Inlaid highlight twists with the upper facet. The underside stays
      // dark even in the software renderer, which has no specular term.
      const color=j===1&&i>0&&i<6?highlight:j===5?occlusion:j===0&&i>1?lock:j===2?hair:shade;
      hairFaces.push([a,b,a+ringSize,color],[b,b+ringSize,a+ringSize,color]);
    }
  }
  if(cut===1||(!style&&!cut)){
    for(let k=-3;k<=3;k++){
      const u=k/3;
      tuft(.146*u,.173-.045*u*u,-.095+.044*u*u,.059,.312-.06*u*u,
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
    const hooded=!cut&&[2,4].includes(style);
    tuft(x,(cut?.024:tuftY)+.024*Math.sin(i*3),hooded?.125:cut?.147:tuftZ,.053,(hooded?.051:.154)+.034*Math.cos(i*2),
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
  const slipstream=new V(),flowHead=new V(),flowTorso=new V();
  const spine=Array.from({length:sections},()=>new V());
  const tangent=new V(),wide=new V(),thin=new V();
  function drape(time,wind,travel,recoil,kneel,tuck,air,settle,tumble,reduced,wet,shock,downwash,rush,tear,mounted,turn,stepBeat){
    if(mounted){
      // World-space slipstream converted to each moving attachment.
      slipstream.set(0,0,1).applyQuaternion(saddle);
      flowTorso.copy(slipstream).applyQuaternion(resting.copy(torso.quaternion).invert());
      flowHead.copy(flowTorso).applyQuaternion(resting.copy(head.quaternion).invert());
    }
    actor.updateMatrix();head.updateMatrix();
    clothFrame.multiplyMatrices(actor.matrix,torso.matrix);clothInv.copy(clothFrame).invert();
    hairFrame.multiplyMatrices(clothFrame,head.matrix);hairInv.copy(hairFrame).invert();
    const breeze=clamp(wind/9,-1.24,1.24);
    const gust=clamp((breeze-.71*travel+shock*.58)*(1-.24*wet),-1.47,1.47);
    const pressure=Math.abs(gust),still=reduced?0:1;
    const free=1-settle;
    const response=still*free*(1-.51*wet);
    const massLag=.43+.72*gait.cloth;
    const stream=response*(.16+.38*pressure+.66*wake.air+.27*rush+.32*Math.abs(shock));
    const cross=mounted?flowTorso.x:gust;
    if(cape){
    // Collision is solved in local space against the back plate and the
    // swept length of the rifle. Both spaces follow the animated joints.
    clothToGun.copy(gun.matrix).invert().multiply(torso.matrix);
    gunToCloth.copy(clothToGun).invert();
    let cx=0,cy=.492,cz=.191;
    for(let j=0;j<nr;j++){
      const u=lengths[j],phase=5.41*time-(6.47+1.32*massLag)*u;
      // A travelling fold follows each change of direction. Keep the
      // collar pinned while the hem overruns the body, then settles.
      const sweep=turn*response*u*Math.sin((1.82+massLag)*u);
      const pulse=stepBeat*response*u*Math.cos(4.58*u*massLag);
      const lift=still*(1-.54*wet)*(.11*Math.sin(phase)+.047*Math.cos(time*8.21-u*12)
          +wake.air*.082*Math.sin(time*13.41-u*13));
      if(j){
        // Integrate a unit tangent along the warp. Gusts lift the hem without
        // stretching the cloth. The collar clears the pack before bending.
        const ds=(u-lengths[j-1])*((mantle?.736:cloak?1.533:1.31)-.26*tuck);
        const opening=smooth(u,0,.36);
        const blastWave=shock*Math.cos(u*5.4+time*3.4);
        const dx=.46*sweep+(mounted?flowTorso.x*opening+(1-opening)*.08*gust:(gust*.97+lift*.83+recoil*.104+blastWave*.23)*opening);
        const dy=.16*pulse+(mounted?-.581+.52*wake.air+lift*(.79+.65*wake.air)-.19*wet:-.62+opening*(-.34+.34*pressure+.53*kneel+.67*air+lift+.168*recoil-.33*wet-.59*downwash+.74*rush+.78*Math.abs(shock)));
        const dz=mounted?mix(.76,.212+.76*flowTorso.z,opening):.93+opening*(-.63+.22*pressure+.38*kneel+.14*air+lift+.23*recoil+.55*rush+.39*downwash+.28*Math.abs(shock));
        const scale=ds/Math.sqrt(dx*dx+dy*dy+dz*dz);
        cx+=scale*dx;cy+=scale*dy;cz+=scale*dz;
      }
      const vent=smooth(u,.62,1),billow=smooth(u,.01,.71);
      const width=(.263+(cloak?.421:mantle?.189:.281)*Math.sqrt(u))*(1-.26*tuck);
      // A travelling roll lifts the two selvedges at different phases.
      // The free vent flares, but the seam above the split remains joined.
      for(const s of sides){
       const curl=stream*billow*(.42+.58*Math.sin(phase*1.42+1.18*s+.85*cross))
         *(1-.31*s*cross)*(1-.21*massLag);
       const fan=vent*stream*Math.sin(.88*phase-1.71*s);
       for(let i=0;i<nc;i++){
        const v=span[i]*s;
        const edgeRoll=curl*v*v*v*v;
        const wave=10.9*v+1.37*Math.sin(phase+v*2)*still+u*1.9+sweep;
        const fold=Math.cos(wave)*(.017+.051*u)*(1-.52*wet);
        const ripple=still*Math.sin(phase+v*2.6)*billow;
        const notch=tear*hem[(i+(s>0?3:0))%nc]*smooth(u,.84,1);
        const point=vent*(.12*Math.abs(v)-.109*Math.sin(Math.PI*Math.abs(v)));
        vtx.set(cx+v*width+s*(vent*.071-.062*edgeRoll+.047*fan)+.037*ripple,
          cy+point+.054*ripple+.108*sweep*v+.072*gust*v*billow+.44*settle*u+notch+.083*edgeRoll+.062*fan,
          cz-.068*v*v+fold-.111*sweep*v+.056*ripple+vent*s*.056-.32*notch+.118*edgeRoll);
        if(mounted){
          const unwind=smooth(u,0,.49);
          vtx.x+=unwind*v*width*(.44*flowTorso.z-.84);
          vtx.z-=unwind*v*width*flowTorso.x;
        }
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
    }
    cape.tear(tear);cape.flush();
    }
    for(let k=0;k<locks.length;k++){
      const strand=locks[k];
      for(let j=0;j<sections;j++){
        const u=j/(sections-1),bias=u*u,flex=free*bias;
        const phase=time*(6.3+.49*(k%5))+k*.93-u*(2.98+strand.length*3.2);
        const cling=wet*bias*.59, adjacent=locks[k%2?k-1:Math.min(k+1,locks.length-1)];
        const clump=Math.abs(adjacent.y-strand.y)<.11?cling:0;
        const flutter=still*(1-.6*wet)*(Math.sin(phase)+.39*Math.sin(phase*1.71)
          +.63*wake.air*Math.sin(time*14-u*5+.83*k));
        // Long hair lags behind the head turn while wet locks clump.
        const lag=response*flex*(.58+strand.length)*Math.sin(2.84*u+.17*k);
        const x=.18*turn*lag+mix(strand.x+strand.bend*u,adjacent.x+adjacent.bend*u,clump*.72)+flex*(.19*gust+.041*flutter);
        const y=.084*stepBeat*lag+mix(strand.y,adjacent.y,clump*.66)+mix(strand.lift,adjacent.lift,clump*.73)*Math.sin(u*2.29)+flex*(.038*flutter+.059*air+.058*recoil-.039*kneel-.114*wet-.091*downwash+.083*rush+.137*Math.abs(shock));
        const z=strand.z+u*strand.length+bias*(.108*rush-.041*pressure);
        const swing=stream*bias*strand.length*Math.sin(phase*.83+.5*k);
        const center=spine[j].set(x+.089*swing,y+.137*swing,z);
        if(mounted){
          center.x+=bias*(strand.length*flowHead.x-.19*gust);
          center.y+=bias*(.18*wake.air-.06)*strand.length;
          center.z+=bias*strand.length*(flowHead.z-.51);
        }
      }
      // Transport a flattened ring along each lock. Fixed XY sections
      // used to collapse to a sheet when the GS blew the hair sideways.
      wide.set(1,0,0);
      for(let j=0;j<sections;j++){
        const u=j/(sections-1),bias=u*u,center=spine[j];
        tangent.subVectors(spine[Math.min(j+1,sections-1)],spine[Math.max(j-1,0)]).normalize();
        thin.crossVectors(tangent,wide);
        if(thin.lengthSq()<1e-6)thin.set(0,1,0).cross(tangent);
        thin.normalize();
        wide.crossVectors(thin,tangent);
        const twist=.38*strand.bend+.61*u*Math.sin(1.55*k+2*u)
          +.42*stream*bias*Math.sin(6.19*time+.89*k-2.7*u);
        const ct=Math.cos(twist),st=Math.sin(twist);
        const radius=strand.width*(.13+.87*smooth(u,0,.247))*(1-.98*bias)*(1-.26*wet*u);
        for(let m=0;m<ringSize;m++){
          const a=radius*ringX[m],b=radius*ringY[m]*(.89-.26*u);
          vtx.copy(center).addScaledVector(wide,ct*a-st*b).addScaledVector(thin,st*a+ct*b);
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
  // Frayed seams and chipped enamel on the struck knee or chest panel.
  // Each patch uses the underlying articulation and the original palette.
  function scuff(parent,name,x,y,z){
    const scar=joint(parent,name,x,y,z);
    for(let i=0;i<3;i++){
      const cut=i*.021-.019;
      patch(scar,4,8,(u,v,j)=>{
        const w=Math.sin(pi*v),dx=(v-.5)*(.059+i*.012);
        const fray=.002*Math.cos(v*31+i)*w;
        return [dx,cut+.49*dx+(u-.5)*.012*w+fray,
          -.001-.005*w*Math.sin(pi*u),[flap,ink,ink,steel,pearl][j]];
      });
    }
    return scar;
  }
  const chestScar=scuff(torso,'chipped armor',0,.282,-.231);
  const limbs=sides.map(s=>{
    // Separate hand joints allow the grip to break independently on either side.
    const hand=joint(actor,'glove');
    hand.scale.set(.94,.944,.951);
    const gauntlet=[hide,0x271e2a,0xe8eff8,0x111724][gloves];
    const pads=[flap,trim,0x748398,0x36415a][gloves];
    const openTip=gloves===1||(!gloves&&style!==4&&style!==1);
    const nail=style===6||style===9?0xc03352:new T.Color(skin).lerp(new T.Color(0xffe2c4),.34).getHex();
    ball(hand,gauntlet,.017*s,-.009,.008,.071,.084,.086);
    ball(hand,pads,.064*s,.006,0,.028,.057,.062);
    ball(hand,gauntlet,.075*s,.006,0,.019,.041,.054);
    box(hand,gloves===3?accent:trim,.094*s,.009,.003,.006,.012,.046);
    const tab=joint(hand,'cuff strap',s*.054,-.006,.048);
    if(style===0&&s>0){
      box(tab,hide,0,0,.019,.042,.073,.058,.04);
      box(tab,flap,s*.022,0,.022,.013,.067,.06,.04);
      box(tab,trim,s*.032,.001,.024,.008,.018,.053,.04);
    }
    const thumb=joint(hand,'thumb',-s*.027,.042,.045);
    const thumbTip=joint(thumb,'thumb tip',-s*.013,.006,-.053);
    ball(thumb,gauntlet,0,0,-.023,.041,.036,.062);
    ball(thumbTip,openTip?skin:pads,0,0,-.017,.024,.025,.035,.19);
    ball(thumbTip,openTip?nail:trim,-s*.02,.009,-.022,.005,.014,.017,.2,-.31*s);
    // A joint at each knuckle. Rotation opens the actual grip instead of
    // swapping in extra fingers for a gesture. Nails face the back of the hand.
    const digits=[],middleJoints=[],tips=[];
    for(let i=0;i<4;i++){
      const len=[.092,.1,.09,.074][i];
      const digit=joint(hand,['index','middle','ring','pinky'][i],s*.036,.043-.03*i,-.043);
      digits.push(digit);
      ball(hand,pads,.042*s,.043-.03*i,-.042,.026,.02,.024);
      // Three phalanges curl around the stock. The index can straighten
      // independently to reach the trigger while the palm remains planted.
      const middle=joint(digit,'intermediate',0,0,-len*.46);
      middleJoints.push(middle);
      const tip=joint(middle,'distal',0,0,-len*.294);
      tips.push(tip);
      const finger=openTip?skin:gauntlet;
      // Continuous tapered phalanges overlap slightly around each pivot.
      // Keep a small crease at the knuckle and a flat bed for the nail.
      const phalanx=(part,start,end,width,c,finish)=>{
        const crease=blend(c,hide,.29),tip=blend(c,pearl,.103);
        patch(part,8,6,(u,v,j,k)=>{
          const radius=width*[.013,.73,.96,1,.981,.76,.006][k];
          const x=radius*Math.cos(2*pi*u),y=radius*.897*Math.sin(2*pi*u);
          const t=[0,.076,.154,.47,.78,.92,1][k];
          const tone=k===0||k===1?crease:k===4&&finish?tip:c;
          return [x,y,-mix(start,end,t),tone];
        },false,true);
      };
      phalanx(digit,-.012,len*.46+.009,.0162,gauntlet,false);
      phalanx(middle,-.009,len*.294+.008,.0151,finger,false);
      phalanx(tip,-.008,len*.294+.004,.0142,finger,true);
      ball(digit,pads,.012*s,0,-len*.219,.007,.011,len*.228);
      ball(tip,openTip?nail:pads,s*.012,0,-len*.164,.0035,.008,.01,0,.18*s);
    }
    const upper=joint(actor,'sleeve'), lower=joint(actor,'forearm');
    const thigh=joint(actor,'thigh'), shin=joint(actor,'shin'), boot=joint(actor,'boot');
    shell(upper,cloth,[[-.382,.048,.046],[-.341,.078,.08],[-.279,.101,.094],[-.23,.105,.103],[-.174,.115,.119],[-.099,.113,.102],[.025,.113,.112],[.092,.068,.058]]);
    if(style===4||style===11)for(let i=-2;i<=2;i++)ball(upper,pearl,.119*s,-.117,.045*i,.034,.044,.037);
    if(style===8||style===10){
      box(upper,edge,.121*s,-.027,0,.065,.165,.19);
      for(let k=0;k<3;k++)box(upper,trim,.157*s,.014-k*.04,0,.012,.019,.138,.16);
    }
    shell(upper,pad,[[-.126,.132,.123],[-.097,.146,.136],[-.034,.151,.145],[.028,.144,.135],[.081,.113,.104],[.109,.075,.069],[.122,.032,.03]],16);
    patch(upper,14,7,(u,v,i,j)=>{
      const a=(u-.5)*2.16,r=.159-.012*v*v;
      const tone=i===0||i===14||j===0?edge:j===1?trim:blend(pad,cloth,.12+.42*(1-v));
      return [s*r*Math.cos(a),-.094+.142*v+.022*Math.cos(2*a),r*Math.sin(a),tone];
    },s<0);
    shell(upper,trim,[[-.131,.136,.127],[-.106,.147,.137]],16);
    const scratches=joint(upper,'scratches');
    const kneeScar=scuff(shin,'scuffed knee',0,.008,-.167);
    for(let k=0;k<3;k++){
      patch(scratches,2,6,(u,v)=>{
        const a=-1.53+.51*v+.158*k+.049*u*Math.sin(pi*v);
        const y=-.081+.089*v-.011*k,r=.164;
        return [s*r*Math.cos(a),y,r*Math.sin(a),u>.5?pearl:edge];
      },s<0);
    }
    shell(upper,edge,[[-.309,.098,.094],[-.253,.106,.102]]);
    shell(upper,accent,[[-.226,.109,.113],[-.213,.116,.12],[-.181,.118,.124],[-.17,.116,.122]]);
    shell(upper,edge,[[-.239,.108,.108],[-.226,.11,.115]]);
    if(style===1||style===4){
      shell(upper,trim,[[-.255,.101,.105],[-.24,.103,.108]]);
    }
    box(upper,accent,0,-.053,.122,.095,.054,.019);
    shell(lower,style===4?cloth:style===1?edge:skin,[[-.312,.057,.054],[-.156,.076,.073],[-.088,.091,.087],[-.002,.083,.082]]);
    if([0,3,6,7,8,9,10].includes(style)){
      patch(lower,18,6,(u,v,i,j)=>{
        const a=2*pi*u,r=.089-.006*v+.001*Math.cos(a*4);
        const tone=j===3?skin:blend(skin,ink,.76);
        return [s*r*Math.cos(a),-.108-.039*v+.011*Math.cos(a*6),.967*r*Math.sin(a),tone];
      },s>0,true);
    }
    ball(lower,edge,0,-.021,0,.093,.094,.094);
    shell(lower,rubber,[[-.346,.059,.058],[-.31,.072,.069],[-.211,.083,.078],[-.182,.079,.076]]);
    shell(lower,trim,[[-.232,.083,.08],[-.211,.087,.082]]);
    shell(thigh,edge,[[-.448,.076,.081],[-.387,.096,.106],[-.337,.105,.114],[-.275,.109,.119],[-.2,.117,.132],[-.132,.127,.137],[-.052,.134,.141],[.054,.114,.124]]);
    patch(thigh,10,6,(u,v,i,j)=>{
      const a=(u-.5)*1.89,r=.111+.024*v;
      return [s*r*Math.sin(a),-.339+.267*v+.027*Math.cos(a*3),-r*1.107*Math.cos(a),
        j===0?pad:j===1||i<1?edge:blend(cloth,pad,.21+.17*Math.sin(a*4))];
    },s<0);
    box(thigh,pad,s*.079,-.152,-.088,.033,.215,.036,0,0,s*.062);
    box(thigh,trim,s*.081,-.226,-.094,.033,.025,.04);
    shell(thigh,rubber,[[-.267,.117,.12],[-.214,.122,.129]]);
    box(thigh,lead,s*.097,-.169,.012,.082,.172,.143);
    box(thigh,ink,s*.105,-.126,.016,.091,.059,.148);
    box(thigh,trim,s*.151,-.131,.012,.011,.032,.044);
    shell(shin,cloth,[[-.399,.075,.078],[-.237,.09,.094],[-.154,.105,.113,.012],[-.097,.106,.112,.009],[.044,.087,.096]]);
    shell(shin,edge,[[-.212,.098,.103],[-.196,.105,.109],[-.183,.104,.111]]);
    shell(shin,pad,[[-.186,.105,.112],[-.17,.107,.113]]);
    ball(shin,lead,0,0,-.053,.122,.132,.105);
    box(shin,rubber,0,0,-.133,.117,.113,.036);
    shell(shin,rubber,[[-.41,.089,.087],[-.244,.107,.111]]);
    shell(shin,steel,[[-.274,.106,.107],[-.235,.107,.112]]);
    shell(boot,hide,[[-.105,.115,.194,-.041],[-.055,.118,.197,-.041],[-.019,.113,.193,-.041],[.012,.109,.157,-.026],[.081,.099,.107,.002],[.119,.093,.093,.008]]);
    shell(boot,rubber,[[.053,.103,.116],[.089,.109,.111],[.12,.098,.101]]);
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
    for(let i=0;i<3;i++)box(boot,steel,0,.003+i*.023,-.183+i*.026,.127,.01,.018,-.49,0,i%2?.08:-.08);
    for(const limb of [upper,lower,thigh,shin])limb.scale.x=limb.scale.z=Math.sqrt(build)*(limb===upper||limb===lower?.948:.962);
    boot.scale.set(.904,1,.911);
    fieldKit(style,s,look,{hand,upper,lower,thigh,shin,boot},
      {patch,box,ball,ink,steel,pearl,lead,rubber,flap,hide,high,accent});
    epaulette(style,s,upper,lower,hand,look,{patch,box,ink,steel,pearl,hide,flap});
    punctures(scratches,s,look,{patch,ink});
    return {s,hand,digits,middleJoints,tips,thumb,thumbTip,tab,scratches,kneeScar,upper,lower,thigh,shin,boot};
  });

  // Brass rims and a recessed glass front on each barrel.
  const binoculars=joint(head,'binoculars');
  if(style===5||style===10){
    for(const s of sides){
      tube(binoculars,rubber,s*.085,0,0,.072,.063,.179,pi/2);
      tube(binoculars,trim,s*.085,0,-.068,.074,.074,.02,pi/2);
      tube(binoculars,ink,s*.085,0,-.094,.071,.071,.027,pi/2);
      tube(binoculars,0x15507a,s*.085,0,-.109,.054,.054,.009,pi/2);
      ball(binoculars,high,s*.085+.015,.025,-.115,.017,.01,.002);
    }
    box(binoculars,lead,0,.013,.025,.092,.049,.104);
  }
  const fx=props(style,head,look,{joint,ball,box,patch,steel,ink,pearl,high});
  const vapor=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false});
  const frost=[];
  const points=new Map(),bounds=new Map();
  for(const [group,{v,c,indices}] of cache) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setIndex(indices);
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.computeVertexNormals();
    patina(geo,group.name,style);
    if(group===head||group===hood||group===cap||group===torso||group.name==='sleeve'||group===gun)
      frost.push(deposits(geo,group.name));
    const surface=group.name==='cold breath'?vapor:group===frame||group===gleam?glass:group===lens?filter:
      group===gun||group===bolt||group===magazine||group===trigger?alloy:
      group===harness||group.name==='belt pouch'||group.name==='glove'||group.name==='boot'?leather:
      group===torso||['sleeve','thigh','shin','coat','cowl','neck wrap','peaked cap'].includes(group.name)?textileSurface:material;
    const mesh=new T.Mesh(geo,surface);
    if(group===lens)mesh.onBeforeRender=()=>{filter.opacity=.15};
    points.set(group,geo.attributes.position.array);
    geo.computeBoundingBox();
    bounds.set(group,geo.boundingBox);
    mesh.castShadow=group!==lens&&surface!==vapor;
    group.add(mesh);
  }
  cache.clear();
  // The discarded box shares a mesh with the fresh magazine. They
  // coexist during the change and the old one tumbles past the belt.
  const spent=magazine.children[0].clone();
  spent.name='empty magazine';
  gun.add(spent);
  const spentMatrix=new T.Matrix4();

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
  const saddle=new T.Quaternion(),upAxis=new V(0,1,0);
  const down=new V(0,-1,0), direction=new V(), axis=new V();
  const start=new V(), end=new V(), bend=new V(), pole=new V();
  function link(group,a,b,length) {
    direction.subVectors(b,a);
    group.position.copy(a);
    group.scale.y=direction.length()/length;
    group.quaternion.setFromUnitVectors(down,direction.normalize());
  }
  function solve(length,floor=-Infinity) {
    axis.subVectors(end,start);
    const half=axis.length()*.5;
    axis.normalize();
    pole.addScaledVector(axis,-axis.dot(pole)).normalize();
    const radius=Math.sqrt(Math.max(0,length*length-half*half));
    bend.lerpVectors(start,end,.5);
    if(bend.y+pole.y*radius>=floor){
      bend.addScaledVector(pole,radius);
      return;
    }
    // Intersect the knee/elbow circle with the clearance plane. Moving
    // the joint straight upward would shorten one bone and stretch the other.
    const span=Math.sqrt(axis.x*axis.x+axis.z*axis.z);
    if(span<1e-6){bend.addScaledVector(pole,radius);return}
    const rise=Math.min(radius,(floor-bend.y)/span);
    const sideways=Math.sqrt(Math.max(0,radius*radius-rise*rise))*(axis.x*pole.z-axis.z*pole.x<0?-1:1);
    bend.x+=(-axis.x*axis.y*rise-axis.z*sideways)/span;
    bend.y+=rise*span;
    bend.z+=(-axis.z*axis.y*rise+axis.x*sideways)/span;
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
  let previousCurve,previousGrin;
  const naturalSmile=[.1,.36,0,.34,.12,0,.55,0,0,.87,.71,.27][style];
  const relaxed={...entrance(style,0),signal:0};
  function update(t=0,crouch=0,stride=0,kick=0,fall=0,aim=0,hit=0,kind='body',side=1,motion={}) {
    // Authored impulses followed by two-link contact solves. Absolute time
    // makes a reverse seek reproduce the same boot placement and weapon bounce.
    const f=clamp(fall,0,1),region=motion.region||kind,skull=region==='head',blast=kind==='blast';
    const quiet=!!motion.reduced;
    const mounted=motion.mounted&&!f;
    const seatWeight=motion.mounted?1-smooth(f,.013,.329):0;
    intercom.visible=!!motion.mounted;
    const aero=mounted?clamp(motion.tuck||0,0,1):0;
    const saddleAngle=motion.saddleYaw??(-pi*.5-root.rotation.y);
    if(seatWeight){
      saddle.setFromAxisAngle(upAxis,saddleAngle);
      stride=0;
    }
    const clock=quiet?0:(motion.windTime??t),alive=1-smooth(f,0,.14);
    const saturation=quiet?.59:.33+.39*smooth(clock,0,17);
    const wet=clamp((motion.rain?saturation:0)+(quiet?0:motion.water||0),0,1);
    const deck=quiet?{}:footing(motion.map,clock);
    const rotor=deck.rotor||0,rush=deck.rush||0;
    const dodgeShot=quiet?0:clamp(motion.nearMiss||0,-1,1)*alive;
    const surprise=quiet?0:clamp(Math.abs(motion.surprise||0),0,1)*alive;
    const evade=quiet?0:clamp(motion.dodge||0,-1,1)*alive;
    reflex(whiz,gait,quiet?0:motion.whizPhase||0,quiet?0:motion.whizDir||0);
    const reflexWeight=alive*(1-(motion.victory?1:0));
    const guard=whiz.guard*reflexWeight,duck=whiz.duck*reflexWeight;
    const glance=whiz.turn*reflexWeight,rise=whiz.rise*reflexWeight;
    const flinch=Math.max(Math.abs(dodgeShot),surprise*.78,Math.abs(evade)*.58);
    // The pelvis belongs to the pillion. Upper-body inertia is expressed
    // in saddle axes and projected into the actor's independent aim frame.
    const accel=quiet?0:seatWeight*clamp(motion.accel??-Math.abs(motion.stop||0),-1,1);
    const bank=quiet?0:seatWeight*clamp(motion.bank??motion.balance??0,-.38,.38);
    const ripple=quiet?0:seatWeight*(Math.sin(14*clock-.41)+.43*Math.sin(21*clock-.83));
    const airSpeed=clamp(motion.rideSpeed??20,0,65);
    slip(wake,clock,airSpeed,quiet?0:seatWeight,motion.brace||0,motion.radio||0);
    crewLoad(corner,bank,accel,airSpeed,!quiet&&motion.crew?seatWeight:0);
    const along=seatWeight?Math.sin(saddleAngle):0;
    const across=seatWeight?Math.cos(saddleAngle):0;
    const pull=(.137*accel+.012*ripple)*(1-.42*wake.clamp)-.103*wake.air-.047*wake.clamp+.012*wake.buffet;
    const inertiaX=along*pull-across*.49*bank;
    const inertiaZ=across*pull+along*.49*bank;
    const astonished=clamp(motion.lastLook||0,0,1);
    const relief=clamp(motion.dodgeSmile||0,0,1)*alive;
    const damage=clamp(motion.damage??1-(motion.health??1),0,1);
    const shock=quiet?0:side*clamp(motion.blast||0,0,1);
    const gravity=motion.map===23?.11:motion.map===31?1.62:motion.map===42?3.71:9.81;
    const gravityRatio=gravity/9.81;
    const bones=f>0&&!quiet?simulate(f,side,region,blast,crouch,gravity,!!motion.rain):null;
    const physical=bones?smooth(f,.091,.387)*(1-.84*smooth(f,.57,.943)):0;
    const victory=f?0:clamp(motion.victory||0,0,1),celebrate=motion.celebration||0;
    const v=quiet?(victory?1:0):smooth(victory,0,.44);
    const salute=celebrate===0?v:0,lift=celebrate===1?v:0,carry=celebrate===2?v:0;
    const sweepAway=look.glasses&&celebrate===1?(quiet?v:smooth(victory,.43,.9)):0;
    const pump=celebrate===3?v*(quiet?1:.68-.32*Math.cos(victory*4*pi+pi)):0,peace=celebrate===4?v:0;
    const point=celebrate===5?v:0,heart=celebrate===6?v:0,bow=celebrate===7?v:0;
    const kiss=celebrate===8?v:0,arms=celebrate===9?v:0;
    const blow=celebrate===8?(quiet?v:smooth(victory,.44,.83)):0;
    const u=motion.intro||motion.gesture||0;
    const variant=motion.variant===1||motion.variant===2?motion.variant:0;
    const finish=variant&&v?smooth(quiet?1:victory,.18,.61):0;
    const enter=u>0&&u<1&&!f&&!v&&!quiet?arrival(style,u,variant):finish?flourish(style,quiet?1:victory,variant):relaxed;
    if(motion.gesture&&!motion.intro&&u>0&&u<1&&!f&&!v&&!quiet)retort(enter,style,u);
    if(finish)for(const key in enter)if(key!=='signal'&&key!=='spin')enter[key]*=finish;
    const presenting=enter.beat;
    const scanGlass=enter.signal===8?presenting:0;
    const strap=enter.strap||0;
    binoculars.visible=scanGlass>.014||strap>.014;
    binoculars.scale.setScalar(smooth(scanGlass,0,.46)+strap*.69);
    binoculars.position.set(-.251*(1-scanGlass)+.138*strap,.011-.524*(1-scanGlass),-.36);
    binoculars.rotation.set(.31*strap,0,-.23*strap);
    const brush=enter.brush||0,brim=enter.brim||0;
    curl.rotation.set(-.65*brush,.72*brush,-.43*brush+.06*Math.sin(clock*3.5));
    // The loose veil folds inward as it disappears inside the scarf.
    const tucked=enter.veil||0;
    wrap.position.y=-.192*tucked;
    wrap.scale.set(1-.31*tucked,1-.396*tucked,1-.53*tucked);
    wrap.rotation.x=.106*tucked;
    cap.rotation.set(.153*brim,0,-.073*brim);
    cap.position.y=.015*brim;
    hood.position.set(0,-.065*presenting,-.042*presenting);
    glass.emissive.setHex(0xb442ff).multiplyScalar(.87*enter.visor);
    if(filter)filter.emissive.copy(glass.emissive);
    const gesture=enter.signal?enter.beat:0;
    const freeHand=Math.max(salute+lift+peace+(celebrate===3?v:0)+point+heart+bow+kiss+arms,gesture);
    const warm=enter.signal===14?presenting:0;
    const tension=clamp(motion.lowAmmo||0,0,1)*alive*(1-v)*(1-presenting);
    const braking=quiet||mounted?0:clamp(motion.stop||0,-1,1)*alive*(1-v);
    const snow=clamp(Number(motion.snow)||0,0,1);
    for(const cover of frost)cover(snow*(1-.31*wet));
    const strain=(1-v)*alive*(1-smooth(motion.health??1,.06,.47));
    // Nonlethal wounds persist as a guarded shoulder, shortened step
    // or shallow breathing. The kick and recovery have different timing.
    const hurt=quiet?0:smooth(damage,.12,.86)*(1-v)*alive;
    const tenderLeg=region==='leg'?hurt:0;
    const tenderArm=region==='shoulder'?hurt:0;
    const ribs=region==='body'?hurt:0;
    const recoilPain=quiet?0:hop(hit,.49,1)*alive;
    const guardChest=quiet?0:hop(hit,.012,.65)*alive;
    const feedback=clamp(motion.feedback||0,-1,1)*alive*(1-v);
    const miss=Math.max(0,-feedback),success=Math.max(0,feedback);
    const balance=quiet?0:clamp((motion.balance||0)+(deck.bank||0),-.32,.32)*alive;
    const peek=clamp(motion.peek||0,-1,1)*alive*(1-v);
    const staggerStep=quiet?0:hop(f,.038,.283);
    const snatch=motion.edge&&!quiet?hop(f,.237,.727):0;
    const grabSide=-(motion.edgeDir||side);
    const reload=f||victory?0:enter.reload??(enter.beat?0:clamp(motion.reload||0,0,1));
    const check=smooth(reload,0,light?.124:heavy?.238:.19)-smooth(reload,.78,1);
    const grip=smooth(reload,.05,.21)-smooth(reload,.73,.91);
    const fetch=smooth(reload,.307,.434)-smooth(reload,.471,.637);
    const remove=smooth(reload,light?.134:.21,heavy?.48:.421)-smooth(reload,light?.48:.52,heavy?.759:.73);
    // Recover shot age from the same envelope as ejection. Cooldown is
    // determined by the weapon and its fitted parts, including fast kits.
    const fireAge=-Math.log(clamp(kick/recoilPeak,1e-5,1))/(enemy?9:10);
    const freePose=quiet||motion.mounted||f||v||motion.air||motion.roll?0:(1-presenting)*(1-flinch)*(1-hit);
    const manual=!light&&!tactical;
    followThrough(follow,fireAge/cycleTime,manual,reload?0:freePose);
    catchStep(plant,braking,gait,freePose*(1-crouch)*(1-Math.min(1,Math.abs(stride))));
    const rack=hop(reload,.75,.94);
    const workBolt=Math.max(follow.hand,smooth(reload,.713,.796)-smooth(reload,.893,.982));
    const openGrip=hop(reload,.294,.457)+hop(reload,.69,.841);
    aim=clamp(aim,0,1)*(1-check)*(1-v)*(1-enter.beat);
    const hold=clamp(motion.hold??smooth(aim,.76,1),0,1)*alive*(1-check);
    if(quiet)t=0;
    const stillness=quiet||motion.mounted||f||v?0:(1-presenting)*(1-check)*(1-hold)*(1-Math.abs(stride))*
      (1-aim)**2*(1-flinch)*(1-hit)*(1-crouch*.78)*(1-duck*.7);
    const calm=attention(restingPose,style,t,clamp(stillness,0,1));
    const atRest=clamp(stillness,0,1)*(1-smooth(crouch,.21,.68))*(1-smooth(Math.abs(braking),0,.5))*
      (1-smooth(kick,0,.14))*(1-smooth(Math.abs(feedback),0,.37))*(1-plant.drop);
    guardPose(ready,style,t,clamp(motion.gaze||0,-1,1),atRest);
    // Keep eye, shoulder and finger acting local to the rig. A combo uses
    // the same rhythm as a shot reaction but looks towards the driver.
    const sync=mounted?clamp(motion.sync||0,0,1):0;
    const respond=quiet||f||v?0:(1-presenting)*(1-check)*(1-hit)*(1-flinch)*(1-aero)*(1-.79*aim)*(1-.39*hold);
    reply(answer,style,feedback,sync,along,respond);
    // Bring the support elbow in before raising the eyepiece. The cheek
    // settles last. Timelines are absolute so reverse seeks retrace the arc.
    const liftArc=quiet||f?0:4*aim*(1-aim)*(1-check)*(1-presenting);
    const strike=quiet||f?0:(smooth(hit,.48,.85)-smooth(hit,.85,1));
    const recoilBack=quiet||f?0:(smooth(hit,.024,.274)-smooth(hit,.274,.51));
    const counter=side*(.62*strike-.27*recoilBack);
    material.roughness=.67-.35*wet;
    textileSurface.color.setScalar(1-.26*wet);
    leather.color.setScalar(1-.17*wet);
    alloy.roughness=.32-.14*wet;clothMaterial.color.setScalar(1-.24*wet);
    leather.roughness=.54-.27*wet;
    textileSurface.roughness=.78-.42*wet;
    clothMaterial.roughness=.86-.48*wet;
    const blink=(t+style*.379+(enemy?.47:0))%3.73;
    const shut=quiet?0:Math.max(hop(blink,2.81,2.956),style%3?0:hop(blink,3.01,3.13));
    const scan=clamp((motion.gaze??Math.sin(t*1.47)*Math.cos(t*.71))+.8*calm.gaze,-1,1)*(1-.72*aim)*(1-v)*(1-hold);
    const scanY=clamp(motion.gazeY||0,-1,1)*(1-hold);
    const wince=quiet?0:Math.max(smooth(hit,.33,.86),hop(f,0,.14),smooth(flinch,.13,.91),.79*surprise);
    const grin=Math.max(answer.smile,relief,.13*flinch,success,v*(.31+.45*cue.sway),enter.grin,
      naturalSmile*(1-strain)*(1-aim)*(1-miss)*(1-wince)*alive);
    const sigh=Math.sin(t*(cue.rate+1.74))*strain;
    const scowl=clamp(.22*aero+.22*follow.compress+.12*wake.air+.15*tension+.28*aim+.43*hit+.22*miss+.21*strain+.091*hold,0,.87);
    eyes.scale.y=Math.max(.048,(1-scowl)*(1-shut)*(1-smooth(f,.08,.37))*(1-wince));
    eyes.scale.y=mix(eyes.scale.y,1.24,astonished*(1-smooth(f,0,.09)));
    eyes.scale.y=Math.max(.042,eyes.scale.y*(1-.79*(enter.pop||0)));
    brows.position.y=.029*astonished+.009*grin-.012*aim+.004*scan-.012*hit+.002*sigh;
    for(const {brow,s} of eyebrows){
      brow.position.y=.062+.021*s*answer.brow+.017*s*calm.brow+.014*wake.speech-.016*strike*(s===side)+.019*surprise-.016*wince+.005*dodgeShot*s+.004*cue.sway+.014*miss*s+.007*grin*s-.017*strain-.008*tension-.009*duck-.009*guard*s;
      brow.rotation.z=-.16*answer.brow-.12*calm.brow+.053*counter+s*(.19*scowl-.253*grin-.262*strain)+.133*miss;
    }
    for(const {pupil,s,eye} of pupils){
      const squint=ready.squint*(s<0?.83:.34)+answer.lid*(miss?.76:s*answer.brow>0?.18:1);
      eye.scale.y=Math.max(.043,1-squint-(s<0?enter.wink+.53*aim:.09*strain));
      pupil.visible=eye.scale.y*eyes.scale.y>.14;
      // Rotate the iris onto the curved sclera during lateral eye travel.
      // The glints remain embedded at the same depth through a sidelong look.
      pupil.position.x=.081*s+.012*clamp(scan+answer.gaze+ready.eyes,-1,1)-.009*dodgeShot-.008*evade-.015*glance;
      pupil.scale.setScalar(1+.11*astonished-.09*hold+.083*surprise);
      pupil.position.y=-.006*check-.003*strain+.002*success+.006*scanY+.009*ready.up;
      pupil.position.z=-.208+2.45*(pupil.position.x**2-.081**2);
      pupil.rotation.y=-Math.atan(4.9*pupil.position.x);
      pupil.rotation.x=.2*pupil.position.y;
      eye.position.y=-.008*(1-eyes.scale.y*eye.scale.y);
    }
    // Bend the mouth corners up or down in the same mesh. Absolute offsets
    // avoid accumulating shape changes when scrubbing a shot in reverse.
    const curve=.019*grin-.018*miss-.013*strain-.009*wince-.011*tension;
    if(curve!==previousCurve||grin!==previousGrin){
      for(let i=0;i<neutral.length;i+=3){
        const x=neutral[i];
        lips.array[i+1]=neutral[i+1]+curve*(x/.072)**2+.069*x*grin*cue.sway;
      }
      lips.needsUpdate=true;
      previousCurve=curve;previousGrin=grin;
    }
    const speech=Math.max(answer.call,enter.speech||0,wake.speech,.45*follow.breathe);
    mouth.position.y=-.117-.008*speech-.005*astonished;
    mouth.rotation.z=.132*answer.brow+.052*calm.brow+.078*counter;
    mouth.position.x=.004*counter;
    mouth.scale.set(1-.19*speech-.31*astonished+grin*.08-miss*.11-kiss*.4-.19*surprise,
      1+1.09*speech+.85*astonished+.44*wince+.32*strain+.193*sigh+.65*surprise+.27*Math.abs(evade),1);
    teeth.scale.y=Math.max(.02,.84*grin+.59*wince+.46*speech);
    teeth.visible=teeth.scale.y>.12;
    teeth.rotation.z=.069*grin*cue.sway;
    const adjust=enter.signal===2?.023*presenting:0;
    frame.position.set(-.271*sweepAway,.017+adjust+.143*lift-.435*sweepAway,-.082*lift-.273*sweepAway);
    frame.rotation.set(lift*.32-.76*sweepAway,.28*sweepAway,-.4*sweepAway);
    gleam.position.x=.006*Math.sin(t*1.9)-.009*calm.turn-.017*counter;
    gleam.position.y=.003*wake.nod-.003*calm.pitch;
    const eject=heavy?.39:light?.258:precision?.321:.31;
    const tipMag=(tactical?.51:heavy?.226:precision?-.31:.126)*remove;
    const swingMag=(cue.sweep+(light?.34:heavy?-.11:precision?-.23:tactical?.235:0))*remove;
    // Rotate about the cartridge well, keeping the palm attached through
    // both magazine extraction and re-seating.
    magazine.rotation.set(tipMag,swingMag,(-.36+cue.sweep)*remove);
    magazine.position.set(0,.116,.397).applyQuaternion(magazine.quaternion);
    magazine.position.add(wrist.set((-.135+cue.sweep)*remove,-.116-eject*remove,-.397+.106*remove));
    const discard=clamp((reload-.307)/(heavy?.55:.447),0,1);
    spent.visible=discard>0&&discard<1;
    if(spent.visible){
      const release=smooth(.307,light?.134:.21,heavy?.48:.421);
      spent.rotation.set((tactical?.51:heavy?.226:precision?-.31:.126)*release+discard*3.6,
        (cue.sweep+(light?.34:heavy?-.11:precision?-.23:tactical?.235:0))*release,(-.36+cue.sweep)*release-discard*1.64);
      spent.position.set(0,.116,.397).applyQuaternion(spent.quaternion);
      spent.position.add(wrist.set((-.135+cue.sweep)*release-.31*discard,-.116-eject*release-.115*discard,-.397+.106*release+.142*discard));
      // A fresh magazine comes from the belt while the old one falls.
      magazine.visible=discard>.17;
    }else magazine.visible=true;
    const action=Math.max(rack,follow.slide,manual&&freePose&&!reload?0:Math.sin(pi*clamp(kick,0,1)));
    const seat=hop(reload,heavy?.725:.69,heavy?.805:.773);
    bolt.position.z=(heavy?.158:precision?.146:light?.104:.114)*action;
    bolt.position.y=.016*(rack+follow.latch);
    bolt.rotation.z=(precision?.72:light?.22:.46)*(rack+follow.latch);
    trigger.rotation.x=-.49*Math.min(1,kick*2);
    const injury=quiet?0:Math.sin(pi*hit)*alive;
    const limp=region==='leg'?injury:0;
    const shoulder=region==='shoulder'?injury:0;
    const snap=skull?injury:0;
    const staggerX=side*(.074*injury+.109*limp+.04*shoulder);
    const planted=clamp(crouch+enter.bend,0,1)*(1-v);
    crouch=clamp(crouch+.46*limp+.066*duck+.039*tenderLeg+.033*guardChest+enter.bend+.14*flinch+(deck.bend||0)*alive+.115*strain+.06*miss+.157*Math.abs(peek),0,1)*(1-v);
    const hitPulse=hop(f,0,skull?.149:.205), slack=smooth(f,.035,.29);
    const whip=quiet?0:hop(f,.077,.267)-.38*hop(f,.265,.396);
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
    const age=f?-Math.log(clamp(kick/recoilPeak,1e-5,1))/(enemy?9:10):fireAge;
    const flight=Math.min(.19,age);
    casing.visible=!quiet&&age<=.19;
    casing.position.set(.071+1.84*flight,.033+1.31*flight-.5*gravity*flight*flight,-.341+.38*flight);
    casing.rotation.set(14*flight,18*flight,7*flight);
    kick*=mass;
    stride*=1-smooth(f,0,.203);

    const wind=motion.wind??costumeWind(0,1,clock,quiet)*(enemy?-1:1);
    fx(enter,clock,quiet||f?0:(motion.cold||snow||warm?1-hold:0),wind,scan);
    const idle=quiet?0:(1-slack)*(1-aim)*Math.max(0,1-Math.abs(stride));
    const speed=Math.min(1,Math.abs(stride));
    // Lock the supporting sole to the deck using travelled metres. A
    // reversed strafe retraces the same path. In the studio walk in place.
    const walking=Number.isFinite(motion.travelX)&&!quiet&&!seatWeight;
    const distance=cue.step+.029;
    const phase=walking?motion.travelX*pi/(2*distance):t*cue.pace;
    const support=Math.sin(phase);
    // Evaluate the weight just ahead of the approaching foot, and
    // sample the opposite side of the step for the slower rifle and pack.
    // Travelling backwards must exchange these samples at identical x.
    const push=freePose*speed*(1-aim)*(1-check)*(1-smooth(crouch,.22,.71));
    const signStride=Math.sign(stride);
    const reachStep=push*Math.sin(phase+.58*signStride);
    const trailStep=push*Math.sin(phase-.46*signStride);
    const footImpact=push*Math.cos(2*phase-.38*signStride);
    const transfer=-gait.shift*support*speed*(1-.79*crouch);
    const loading=speed*(.29+.71*support*support);
    const loadedStep=quiet?0:speed*strain*Math.max(0,side*Math.sin(phase));
    const breath=quiet?0:(Math.sin(t*cue.rate*(1+.35*tension))*(.01+.009*tension)+.019*sigh)*(1-hold);
    const inhale=quiet?0:Math.sin(t*cue.rate*(1+.35*tension)-.37)*(1-hold)*(1-slack)*(1-v);
    const liftChest=inhale*(.013+.009*strain+.008*ribs);
    const breathing=liftChest*(1-aim*.87);
    const rollWeight=(1-v)*(1-check)*(1-enter.beat);
    const tiltBody=.066*guard-.41*transfer+.16*evade+.086*loadedStep*side-.138*braking+cue.tilt*idle*rollWeight-.277*peek-.79*balance+enter.lean+.16*dodgeShot;
    const shift=transfer-.046*evade+.056*braking-.065*dodgeShot+.093*peek+.08*balance+side*.057*staggerStep;
    const pride=cue.chin*(1-aim)*(1-check)*(1-slack);
    const weight=.034*idle*Math.sin(t*(cue.rate*.52)+style*.33)*cue.sway;
    const dodge=f||quiet||mounted?0:T.MathUtils.clamp(motion.roll||0,0,1);
    const tuck=Math.sin(pi*dodge),skid=f?0:crouch*smooth(speed,.45,.95);
    const air=motion.air||0;
    crouch=mix(crouch,.93,tuck);
    const pivotTurn=enter.pivot||0,whirl=enter.whirl||0;
    actor.rotation.set(.199*tuck,mounted?0:pivotTurn-.249*tuck*(motion.dir||1),dodge===1?0:-2*pi*dodge*(motion.dir||1),'ZXY');
    // Rotate the tucked skeleton around its centre of mass.
    const pivot=.65*tuck;
    actor.position.set(Math.sin(actor.rotation.z)*pivot,(1-Math.cos(actor.rotation.z))*pivot+.179*tuck,0);
    const hip=mix(.885+rise-.052*Math.abs(evade)+enter.jump-.68*crouch+.034*crouch*crouch+breath*(1-.73*aim)-.046*loadedStep-gait.compress*loading-.046*speed*(1-crouch)+.028*pump-.04*bow-.026*staggerStep,.91,seatWeight);
    const startZ=.026+.131*crouch+.042*kick;
    const sink=1-(1-buckle)**.68;
    const altitude=mix(hip,.203,sink)+.052*bodyImpact+(blast?.123:.028)*hitPulse;
    const lean0=breathing-.052*duck-.055-.043*ribs+.097*recoilPain-.057*guardChest-.059*tension+(deck.lean||0)*alive-.09*flinch-.181*crouch+.088*kick+.108*stagger-.117*speed+.094*v-.113*check+.158*injury
      -.53*bow-.107*heart+.139*arms-.12*strain-.111*miss-.208*tuck-.071*speed;
    const lean=mix(lean0,1.649,tip)+(skull?.104:blast?.325:.23)*hitPulse
      -(skull?.052:.242)*hop(f,.117,.423)-.108*bounce;
    const slide=mix(startZ,.649+.06*side,smooth(f,.062,.619))+(blast?.14:.057)*hitPulse+.054*roll;
    torso.position.set(shift+weight+staggerX+.061*stride+side*(.131*buckle+.027*hitPulse),altitude,slide);
    torso.rotation.set(lean,
      mix(-.05-.322*aim+.18*speed*Math.sin(phase)+side*(.086*recoilPain+.079*tenderArm)+.327*side*shoulder+.152*check+enter.turn+cue.cant*(1-aim)+.197*heart-.263*kiss,side*.215,slack)+side*(.181*hitPulse-.173*roll),
      tiltBody-.82*weight-side*(.208*shoulder+.111*limp)+.133*pump-.195*stride-.19*skid*stride+side*(.084*hitPulse+.205*slack-.256*roll),'YXZ');
    torso.rotation.z-=side*(.064*recoilPain+.038*tenderLeg);
    torso.rotation.y+=.134*peek*(1-aim)+.24*calm.ribs-.056*liftArc+.105*counter;
    torso.rotation.z+=.36*calm.tilt+.038*liftArc-.092*counter;
    torso.position.x+=.018*calm.ribs;
    torso.position.y-=.22*calm.low+ready.low+.008*footImpact;
    torso.position.x+=ready.side+.018*reachStep;
    torso.rotation.z+=.92*ready.side+.044*reachStep;
    torso.rotation.y+=.47*ready.turn+.093*reachStep;
    torso.rotation.x+=ready.lean-.018*footImpact;
    const drive=follow.compress*mass;
    const lag=plant.roll-.47*plant.return;
    // The weapon pushes the shoulder first. Absorb it at the hips and
    // counter-rotate the rib cage before the sight returns to the eye.
    torso.position.y-=plant.drop+.027*drive*(1-crouch);
    torso.position.x+=.036*plant.load-.016*plant.return;
    torso.position.z+=.019*drive-.017*follow.recover;
    torso.rotation.z+=-.067*lag+.046*follow.set;
    torso.rotation.y+=.178*follow.set-.069*follow.recover-.165*plant.load;
    torso.rotation.x+=.069*drive-.058*follow.recover-1.26*plant.drop;
    if(seatWeight){
      torso.position.lerp(wrist.set(0,.91,0),seatWeight);
      const twist=seatWeight*along*(.48-.23*aim+.066*accel-.093*flinch);
      torso.rotation.y+=twist;
      const sa=Math.sin(torso.rotation.y),ca=Math.cos(torso.rotation.y);
      const pitch=clamp(lean,-.157,.185)-.043*crouch+sa*inertiaX+ca*inertiaZ;
      const roll=clamp(torso.rotation.z,-.155,.155)-ca*inertiaX+sa*inertiaZ;
      torso.rotation.x=mix(lean,pitch,seatWeight);
      torso.rotation.z=mix(torso.rotation.z,roll,seatWeight);
    }
    head.position.set(.054*aim*(1-slack),.805-.052*aim,-.044-.021*aim);
    torso.scale.y=1;
    head.scale.y=.954;
    if(mounted){
      vtx.copy(head.position).applyQuaternion(torso.quaternion);
      vtx.y=clamp(vtx.y+.006*ripple-.028*flinch,.743,.789);
      vtx.x=.128*Math.tanh((vtx.x-.081*evade-.056*dodgeShot)/.128);
      vtx.z=.142*Math.tanh((vtx.z+.108*surprise)/.142);
      // Rotate around the planted hips. Solving back into neck space
      // below keeps the moving passenger exactly on the sampled head.
      const solveCrew=corner.transfer||corner.press;
      if(aero||solveCrew)vtx.applyQuaternion(resting.copy(torso.quaternion).invert()).multiply(torso.scale).applyQuaternion(torso.quaternion);
      if(solveCrew){
        torso.rotation.y+=.112*corner.turn-.092*along*corner.press;
        const angle=saddleAngle-torso.rotation.y;
        const lateral=.123*corner.transfer,forward=.109*corner.press;
        torso.rotation.x-=lateral*Math.sin(angle)+forward*Math.cos(angle);
        torso.rotation.z+=lateral*Math.cos(angle)+forward*Math.sin(angle);
      }
      if(aero){
        // The rider looks across the road. Fold in motorcycle axes, then
        // solve the neck to match the server's head travel at any heading.
        // The hips slide towards the tail of the seat as the rider folds.
        // Compress the jacket vertically and keep the head full-sized.
        torso.position.x+=.102*along*aero;
        torso.position.z+=.102*across*aero;
        torso.position.y-=.043*aero;
        torso.scale.y=1-.184*aero;
        head.scale.y=.954/torso.scale.y;
        vtx.x-=(.16+.102)*along*aero;
        vtx.y-=(.27-.043)*aero;
        vtx.z-=(.16+.102)*across*aero;
        const rel=saddleAngle-torso.rotation.y;
        torso.rotation.x-=.45*Math.cos(rel)*aero;
        torso.rotation.z+=.45*Math.sin(rel)*aero;
      }
      head.position.copy(vtx).applyQuaternion(resting.copy(torso.quaternion).invert());
      if(aero||solveCrew)head.position.divide(torso.scale);
    }
    // The online referee uses a fixed crouching silhouette. Blend out
    // excess spine tilt before solving arms and legs so a sprint on a
    // banked deck cannot carry the visible head outside that silhouette.
    if(motion.online&&!mounted&&!f&&!v&&!enter.beat&&crouch>.7&&tuck<.001){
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
    head.rotation.x+=.114*scanY-.102*tension+pride+enter.nod-.232*bow+.115*point-.119*strain-.12*miss+.09*success-.173*tuck;
    head.rotation.y+=.09*braking+enter.look-.44*enter.turn-.087*peek+.15*miss*Math.sin(12*miss)+.08*point-.2*arms;
    head.rotation.z+=enter.neck+.19*dodgeShot+cue.tilt*(1-aim)*(1-slack)*1.18-.36*tiltBody+.13*kiss-.038*grin;
    // Counter-rotate the chin to track the target while the ribs twist.
    head.rotation.x-=.116*flinch+.078*Math.abs(evade)+.068*surprise+.019*ripple;
    head.rotation.z+=.19*evade+.08*dodgeShot+.046*side*surprise+side*.216*whip;
    head.rotation.x+=-.77*breathing-.09*duck+.69*rise-.073*guardChest+.091*recoilPain;
    head.rotation.y+=glance+.71*calm.turn+.081*liftArc-.131*counter;
    head.rotation.x+=calm.pitch+.059*liftArc-.095*wake.nod+.097*strike-.042*recoilBack;
    head.rotation.z+=.69*calm.tilt-.048*liftArc+.159*counter-.035*wake.nod;
    head.rotation.z+=.094*guard-side*.064*tenderArm;
    head.rotation.x+=answer.pitch;
    head.rotation.z+=answer.tilt;
    head.rotation.y+=answer.turn+ready.look-.47*ready.turn-.065*reachStep;
    head.rotation.x+=ready.pitch-.77*ready.lean+.014*footImpact;
    head.rotation.z-=.49*ready.side+.061*trailStep;
    // The pillion turns to brace against the driver, while the head
    // holds the horizon. Looking through the turn yields to the scope.
    head.rotation.y+=.223*corner.lead*(1-.82*aim)-.12*corner.turn+.105*along*corner.trail*(1-aim);
    head.rotation.z+=.084*corner.press*along-.056*across*corner.transfer;
    head.rotation.x+=.078*corner.press*across+.051*along*corner.transfer;
    head.rotation.x+=whip*(skull?.22:-.11);
    head.rotation.y+=.226*dodgeShot+.151*evade+.15*side*surprise;
    if(seatWeight){
      head.rotation.y-=seatWeight*along*(.39-.134*aim+.071*accel);
      head.rotation.z+=.55*inertiaX;
      head.rotation.x-=.6*inertiaZ;
    }
    head.rotation.x+=.11*drive-.126*follow.slide-.087*follow.set+.061*follow.recover-.193*aero;
    head.rotation.y+=.154*plant.load-.113*follow.set-.285*along*aero;
    head.rotation.z+=.057*lag+.136*follow.set-.24*Math.sin(saddleAngle-torso.rotation.y)*aero;
    if(bones){
      const pelvis=bones[0],chest=bones[1],skull=bones[2];
      torso.position.lerp(pelvis,.34*physical);
      torso.rotation.x=mix(lean,Math.atan2(Math.max(0,chest.z-pelvis.z),chest.y-pelvis.y),.32*physical);
      torso.rotation.z+=.63*(bones[9].y-bones[3].y)*physical;
      torso.rotation.y+=.57*(bones[3].z-bones[9].z)*physical;
      // On contact the shoulder and hip skid together. The head lags
      // behind and the lower arm cushions the final roll.
      const drag=smooth(f,.39,.94)*(motion.rain?.21:.093);
      torso.position.x+=side*drag*(blast?1.4:region==='leg'?.5:1);
      torso.position.z+=drag*(blast?1.61:.84);
      torso.rotation.z+=side*(.13*bodyImpact-.09*bounce);
      head.rotation.x-=.156*bodyImpact;
      head.rotation.z+=physical*(chest.x-skull.x);
      head.rotation.y+=physical*.7*(skull.z-chest.z);
    }
    const waistTwist=Math.atan2(Math.sin(saddleAngle-torso.rotation.y),Math.cos(saddleAngle-torso.rotation.y));
    pelvis.rotation.set(-.39*seatWeight*torso.rotation.x,
      mix((.147*stride*Math.cos(phase)-.45*enter.turn-.096*side*staggerStep)*(1-slack),waistTwist,seatWeight),
      -.58*seatWeight*torso.rotation.z-1.38*transfer);
    pelvis.rotation.y+=.149*plant.load-.163*follow.set-.49*ready.turn-.18*trailStep;
    pelvis.rotation.z-=1.59*ready.side+.074*reachStep;
    pelvis.rotation.z+=.075*plant.roll-.033*follow.set;
    if(f>0){
      // Hips land first. The pack then takes the weight, followed by the
      // shoulder and the back of the head, with a smaller trailing recoil.
      torso.position.y+=Math.max(0,.022-bottom(torso));
      torso.updateMatrix();
      torso.position.y+=Math.max(0,.022-bottom(pelvis,torso.matrix));
      torso.updateMatrix();
      invTorso.copy(torso.matrix).invert();
      let clearance=bottom(head,torso.matrix);
      hairFrame.multiplyMatrices(torso.matrix,head.matrix);
      for(const part of [hood,cap,curl,wrap]){
        if(points.has(part))clearance=Math.min(clearance,bottom(part,hairFrame));
      }
      const dy=Math.max(.022-clearance, Math.min(.07,.022-clearance)*roll)+.046*hop(f,.699,.816);
      head.position.y+=dy*invTorso.elements[5];
      head.position.z+=dy*invTorso.elements[6];
      head.position.x+=dy*invTorso.elements[4];
    }else{
      if(!mounted&&crouch>.64){
        torso.position.y+=Math.max(0,.018-bottom(torso));
        torso.updateMatrix();
        torso.position.y+=Math.max(0,.018-bottom(pelvis,torso.matrix));
      }
      torso.updateMatrix();
    }
    const twirl=enter.signal===9?presenting:0;
    const gunX=.348*twirl+mix(.334,.153,aim)+stride*.074+weight+staggerX+.043*carry
      +shift-.467*tiltBody+.225*arms+.214*bow-.063*tuck;
    const gunY=hip+breathing-.048*duck-.032*tenderArm+.024*seat+.241*twirl-.032*(mass-1)+mix(.189,.607-.062*crouch,aim)+.015*kick-.086*shoulder+.102*check+.248*carry-.047*freeHand
      +.138*enter.raise+.426*arms+.116*bow+.076*tuck+.052*point+.046*balance;
    const gunZ=-.179+.046*rack-.183*twirl-.053*aim+.026*crouch+.089*kick+.349*carry+.064*tuck-.09*bow+.144*arms;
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
    // Keep the cheek above the eyepiece. The stock follows the moving
    // shoulder socket in a crouch or bank, with a short recoil stroke.
    if(aim&&alive){
      wrist.copy(head.position).applyMatrix4(torso.matrix);
      wrist.x+=.063;wrist.y-=.144-.019*kick;
      wrist.z-=.184-.063*kick;
      gun.position.lerp(wrist,.89*aim*alive);
    }
    gun.position.y+=-.92*calm.low+.037*liftArc+ready.high-.022*footImpact;
    gun.position.x+=.57*ready.side-.028*trailStep;
    gun.rotation.x+=.59*ready.high-.019*footImpact;
    gun.rotation.y+=ready.turn-.123*trailStep;
    gun.rotation.z+=ready.cant+.083*trailStep;
    gun.position.x+=.052*calm.ribs+.028*liftArc;
    gun.rotation.y+=.28*calm.ribs-.081*liftArc;
    gun.rotation.z-=.14*guard+side*.091*tenderArm+.132*liftArc+.144*counter+.094*calm.ribs;
    gun.rotation.x-=.147*duck+.084*guardChest;
    // The receiver rolls in towards the support hand. Avoid pointing the
    // barrel at the floor during a low crouch or passing through the cheek.
    gun.rotation.x-=.136*follow.set*(1-crouch)+.088*follow.slide*(1-crouch)-.026*follow.recover;
    gun.rotation.y+=.168*follow.set+.13*lag*(1-aim);
    gun.rotation.z-=.34*follow.set+.121*follow.slide+.16*lag;
    gun.position.x+=.066*follow.set+.054*plant.load;
    gun.position.y-=.113*follow.set*(1-.73*crouch)+.031*follow.slide+.58*plant.drop;
    gun.position.z+=.059*follow.set;
    const sling=warm||scanGlass;
    if(sling){
      // Both hands are busy. Hang the rifle behind the right shoulder.
      wrist.set(.33,.142,.187).applyMatrix4(torso.matrix);
      gun.position.lerp(wrist,sling);
      gun.rotation.x=mix(gun.rotation.x,scanGlass?2.79:2.57,sling);
      gun.rotation.y=mix(gun.rotation.y,.28,sling);
      gun.rotation.z=mix(gun.rotation.z,-.23,sling);
    }
    if(enter.inspect)gun.position.y+=.169*enter.inspect;
    if(seatWeight){
      gun.position.x+=.38*inertiaX;
      gun.position.z+=.34*inertiaZ;
      gun.position.y+=.009*ripple+.064*seatWeight*(1-aim);
      gun.rotation.z+=.31*inertiaX-.16*bank;
      gun.rotation.x+=.232*inertiaZ+.022*wake.buffet*(1-.83*wake.clamp);
      gun.position.y+=.009*wake.ripple*(1-.79*wake.clamp);
      if(aero){
        // Fold the stock across the chest and off the line of the visor.
        gun.position.lerp(wrist.set(.157-.025*along,1.135,-.15-.025*across),aero);
        gun.rotation.x=mix(gun.rotation.x,-.244,aero);
        gun.rotation.y=mix(gun.rotation.y,.46,aero);
        gun.rotation.z=mix(gun.rotation.z,-.56,aero);
      }
    }
    if(twirl){
      // Spin about the grip, not the butt. The wrist stays in place.
      wrist.set(0,-.105,-.226).applyQuaternion(gun.quaternion);
      gun.rotation.y*=1-twirl;
      gun.rotation.x+=enter.spin;
      gun.position.add(wrist).sub(direction.set(0,-.105,-.226).applyQuaternion(gun.quaternion));
    }
    if(alive&&!sling){
      // Correct the grip target before solving either arm. This allows a
      // wide victory + spin combination without stretching the weapon arm.
      start.set(.275*cue.shoulder,.441,-.031*crouch).applyMatrix4(torso.matrix);
      wrist.set(.037,-.105,-.226).applyQuaternion(gun.quaternion).add(gun.position);
      direction.subVectors(wrist,start);
      if(direction.lengthSq()>.654**2)gun.position.addScaledVector(direction.setLength(.654).add(start).sub(wrist),alive);
    }
    if(f>0&&!quiet){
      // A shoulder strike imparts more roll. A blast sends the receiver
      // further along the deck, and a wet surface lengthens the skid.
      const send=hop(f,.119,land),slide=smooth(f,land,land+.217);
      const momentum=blast?1.62:region==='shoulder'?1.27:region==='leg'?.76:1;
      // The grip opens progressively. Follow the struck wrist first,
      // then carry angular momentum into the stock's first contact.
      gun.rotation.x+=(skull?.37:blast?.61:.23)*whip;
      gun.rotation.z+=side*(.63*send-.37*skip+.31*whip)*momentum;
      gun.rotation.y+=side*(.48*send+.107*skip+.115*slide)*momentum;
      gun.position.y+=(.136*send+.052*skip+.089*whip)*momentum;
      gun.position.z-=(.098+.17*wet)*slide*momentum;
      gun.position.x+=(.074+.21*wet)*slide*momentum;
      if(motion.mounted){
        const launch=smooth(f,.097,.87);
        gun.position.y+=.21*hop(f,.121,.637);
        gun.rotation.x+=.62*hop(f,.183,.747);
        gun.position.x-=Math.cos(root.rotation.y)*1.19*launch;
        gun.position.z-=Math.sin(root.rotation.y)*1.19*launch;
        gun.rotation.z+=side*2*pi*launch;
      }
    }
    if(fetch){
      // Interpolate the cartridge well itself into the belt pouch. Solving
      // the relative transform keeps the hand on the box as the ribs turn.
      gun.updateMatrix();
      invTorso.copy(gun.matrix).invert().multiply(torso.matrix);
      resting.setFromRotationMatrix(invTorso);
      magazine.quaternion.slerp(resting,fetch);
      wrist.set(-.233,.185+.067*smooth(reload,.459,.591),-.093).applyMatrix4(invTorso);
      direction.set(0,-.116,-.397).applyQuaternion(magazine.quaternion).add(magazine.position);
      magazine.position.addScaledVector(wrist.sub(direction),fetch);
    }
    if(f>0||crouch>.35||reload||v||enter.beat||strain||miss){
      gun.updateMatrix();
      const low=Math.min(bottom(magazine,gun.matrix),bottom(bolt,gun.matrix));
      const gap=Math.min(low,bottom(trigger,gun.matrix),bottom(gun));
      gun.position.y+=Math.max(0,.022-gap)-Math.max(0,gap-.009)*smooth(f,land+.196,land+.289);
    }
    if(motion.deckTravel&&f){
      // A released weapon can remain on the roof even as the pelvis
      // travels beyond it. Undo the parent translation in actor space.
      gun.position.addScaledVector(motion.deckTravel,smooth(f,.132,.328));
    }else if(motion.tumble){
      // The released rifle retains its own velocity, independent of body spin.
      const u=motion.tumble;
      gun.position.x+=side*u*.56;
      gun.position.z+=u*1.21;
      gun.position.y+=.46*u-1.51*gravityRatio*u*u;
      gun.rotation.z+=u*3.68;
      gun.rotation.x+=u*1.7;
    }
    gun.updateMatrix();
    if(spent.visible){
      // The rifle is canted during a reload. Gravity is deck vertical,
      // independent of the roll of the magazine well.
      resting.copy(gun.quaternion).invert();
      spent.position.add(direction.set(0,-.97*gravityRatio*discard*discard,0).applyQuaternion(resting));
      spent.updateMatrix();
      const e=spentMatrix.multiplyMatrices(gun.matrix,spent.matrix).elements;
      let low=Infinity;
      const p=points.get(magazine);
      for(let k=0;k<p.length;k+=3)low=Math.min(low,e[1]*p[k]+e[5]*p[k+1]+e[9]*p[k+2]+e[13]);
      if(low<.006){
        const rise=.006-low+.041*hop(discard,.72,.94);
        spent.position.add(direction.set(0,rise,0).applyQuaternion(resting.copy(gun.quaternion).invert()));
      }
    }
    chestScar.visible=(region==='body'||blast)&&(damage>.14||hit>.1||f>0);
    chestScar.position.x=.083*side;
    for(const {s,hand,digits,middleJoints,tips,thumb,thumbTip,tab,scratches,kneeScar,upper,lower,thigh,shin,boot} of limbs) {
      kneeScar.visible=s===side&&region==='leg'&&(damage>.1||hit>.1||f>0);
      scratches.visible=damage>(s===side?.21:.57)||Math.abs(shock)>.13||blast&&f>0;
      const base=s<0?3:9;
      const spin=motion.tumble||0;
      const flail=spin*Math.sin(spin*6.5+s*2);
      const loose=smooth(f,s>0?.132:.076,s>0?.548:.461);
      const letGo=smooth(f,s>0?.084:.041,s>0?.27:.221);
      const recoilHand=hop(f,s>0?.092:.073,s>0?.443:.397);
      const open=smooth(f,.242,s===side?.681:.816);
      const fling=hop(f,.144,s===side?.581:.645);
      const handHop=s===side?hop(f,.671,.783):hop(f,.768,.912);
      // Advancing the support shoulder keeps the forearm within reach
      // when the stock is seated against the opposite shoulder.
      const reach=(s<0?.091:.062)*aim+.031*crouch;
      const shrug=(enter.shrug||0)*s;
      const brace=Math.max(0,guard*s);
      const shrugY=.039*corner.trail+.029*s*corner.transfer+.38*ready.high+.021*trailStep*s+.054*answer.shrug*s+.039*follow.slide*s-.026*aero+.018*plant.roll*s+liftChest+.024*liftArc+.018*wake.clamp+.015*calm.brow*s
        +.013*wake.buffet*(1-.71*wake.clamp)-.025*strike*(s===side)+.047*brace+.023*duck+.019*kick*(s>0?1:.34)
        -(s===side?.049*tenderArm:0)+.068*shrug+.04*wince+.027*flinch+.02*surprise-.045*shoulder*(s===side);
      const rollIn=.034*corner.squeeze+.026*answer.shrug*s+.032*brace+.016*(s<0?grip:workBolt)+.042*shrug+.04*seatWeight*(s<0?1:-.42)+.028*flinch;
      start.set(s*(.275*cue.shoulder-.022*aim),.441+shrugY,
        -reach*(1-slack)-rollIn+.046*side*s*hitPulse).applyMatrix4(torso.matrix);
      end.set(s>0?.037:-.053,s>0?-.105:heavy?-.137:-.088,s>0?-.226:-.47+cue.grip*(1-.63*aim));
      if(s<0&&grip){
        wrist.set(heavy?-.083:-.06,heavy?-.205:-.145,-.397).applyQuaternion(magazine.quaternion).add(magazine.position);
        end.lerp(wrist,grip);
      }
      if(s>0&&workBolt)end.lerp(wrist.set(.151,.026,-.249).applyQuaternion(bolt.quaternion).add(bolt.position),workBolt);
      end.applyMatrix4(gun.matrix);
      hand.quaternion.copy(gun.quaternion);
      const reachEdge=s===grabSide?snatch:0;
      const openPalm=s<0?Math.max(salute+arms+bow+kiss,gesture*([1,3,7,8,11,14].includes(enter.signal)?0:1)):0;
      const tightening=enter.signal===1?presenting:0;
      tab.rotation.z=-s*.53*tightening;
      tab.scale.z=.74+tightening*(1.07+5*enter.wave);
      const palm=Math.max(s<0?.81*openGrip:Math.max(.66*workBolt,.84*follow.fingers),openPalm,warm*.89,.77*letGo,.51*reachEdge);
      thumb.rotation.set(.135+.59*palm,s*(.05-.76*palm+.19*kick),s*(.32-.39*palm));
      thumbTip.rotation.y=s*(-.46+.52*palm-.18*grip);
      for(let n=0;n<digits.length;n++){
        const gestureFinger=s<0?(n<2?peace+lift:0)+(n===0?point:0):0;
        const relax=s<0?openGrip*(.38+.085*n)+(n===0?(enter.beckon||0)*.54:0):Math.max(follow.fingers*(.88-.09*n),workBolt*(n===0?.23:.57)*(1-.81*follow.latch));
        // Lift the trigger finger as the shoulder relaxes. The palm
        // stays locked, and a manual bolt action takes precedence.
        const indexLift=s>0&&!n?Math.max(ready.relax,.72*answer.release)*(1-workBolt):0;
        const stretch=Math.min(1,Math.max(indexLift,relax)+(s<0&&enter.signal===3&&n===0?presenting*(.67+enter.wave*3):0)+openPalm+gestureFinger+.89*reachEdge+
          .83*warm+letGo*(.91-.075*n)-.18*open);
        const curl=(s>0&&!n?.69+.49*kick+.14*tension:1.29+.069*n+.081*tension)*s*(1-stretch);
        const spread=(s<0&&n<2?(n?-.327:.327)*peace:0)+s*recoilHand*(n-1.5)*.13;
        digits[n].rotation.set((1.5-n)*.077*stretch-(s>0&&!n?.42*kick:0),curl*.64+spread,0);
        middleJoints[n].rotation.y=curl*.68;
        tips[n].rotation.y=curl*.46;
        digits[n].scale.z=1+.29*stretch;
      }
      if(s>0&&workBolt){
        resting.setFromEuler(rest.set(.16,-.08,-.67+.42*follow.latch)).premultiply(gun.quaternion);
        hand.quaternion.slerp(resting,workBolt);
      }
      if(s<0){
        if(carry){
          wrist.set(-.36,-.041,-.169).applyMatrix4(torso.matrix);
          end.lerp(wrist,Math.min(1,carry*1.75));
          resting.setFromEuler(rest.set(-1.15,-.4,-.43));
          hand.quaternion.slerp(resting,carry);
        }
        if(grip)hand.quaternion.slerp(resting.multiplyQuaternions(gun.quaternion,magazine.quaternion),grip);
        if(freeHand){
          wrist.set(-.284-.145*pump-.184*peace-.146*sweepAway,.864+.145*lift+.081*peace-.481*sweepAway,
            -.178-.109*lift-.029*peace-.131*sweepAway);
          if(celebrate===3)wrist.y=.746+.336*pump;
          if(point)wrist.set(-.463,1.027,-.228);
          if(heart)wrist.set(.011,.345,-.307);
          if(bow)wrist.set(-.176,.285,-.28);
          if(kiss)wrist.set(-.04-.164*blow,.669-.044*blow,-.37-.191*blow);
          if(arms)wrist.set(-.784,.733,-.054);
          wrist.applyMatrix4(torso.matrix);
          const toHead=()=>wrist.applyQuaternion(head.quaternion).add(head.position).applyMatrix4(torso.matrix);
          const baseX=wrist.x,baseY=wrist.y,baseZ=wrist.z;
          switch(enter.signal){
            case 1:wrist.set(.041,-.149,-.11+enter.wave*.74).applyMatrix4(gun.matrix);break;
            case 2:wrist.set(-.231,.064,-.151);toHead();break;
            case 3:wrist.set(-.43,.735+enter.wave,-.289).applyMatrix4(torso.matrix);break;
            case 4:wrist.set(-.535+enter.wave,.916,-.198).applyMatrix4(torso.matrix);break;
            case 5:wrist.set(-.053,.156,-.48+enter.wave).applyMatrix4(gun.matrix);break;
            case 6:wrist.set(-.186+.48*enter.wave,.127+enter.wave,-.19);toHead();break;
            case 7:wrist.set(-.22,.127-.044*presenting,-.134);toHead();break;
            case 8:wrist.set(-.145,-.051,-.36);toHead();break;
            case 10:wrist.set(-.259,.113+.032*brim,-.194-.06*brim);toHead();break;
            case 15:wrist.set(-.217-.046*brush,-.058+.114*brush,-.223+.169*brush);toHead();break;
            case 11:wrist.set(.033,.403,-.332).applyMatrix4(torso.matrix);break;
            case 12:wrist.set(-.092,.114,-.324);toHead();break;
            case 13:wrist.set(-.068+enter.wave,-.07,-.319);toHead();break;
            case 9:wrist.set(-.328,.049,-.095).applyMatrix4(torso.matrix);break;
          }
          if(finish)wrist.lerp(direction.set(baseX,baseY,baseZ),1-finish);
          end.lerp(wrist,freeHand);
          resting.setFromEuler(rest.set(1.39+.123*peace,-.21-.83*salute,.13+.36*pump));
          if(heart||bow||[1,11].includes(enter.signal))resting.setFromEuler(rest.set(.08,-1.324,-.077));
          if(kiss)resting.setFromEuler(rest.set(.7-.55*blow,-1.31+.96*blow,.037));
          if(arms||enter.signal===5)resting.setFromEuler(rest.set(.053,1.4,-.5));
          if([2,6,7,8].includes(enter.signal))resting.setFromEuler(rest.set(.97,-.47,-1.35));
          if(enter.signal===9)resting.setFromEuler(rest.set(-1.1,-.43,-.16));
          if(enter.signal===4)resting.setFromEuler(rest.set(1.49,0,-enter.wave*4));
          if(enter.signal===10)resting.setFromEuler(rest.set(.16,-1.23,-.27));
          if(enter.signal===15)resting.setFromEuler(rest.set(1.2,-.3,-1.12));
          hand.quaternion.slerp(resting,freeHand);
          if(openPalm&&!kiss&&!bow&&!arms&&![2,5,6,9,10,15].includes(enter.signal)){
            resting.setFromEuler(rest.set(1.455,enter.signal===4?.11:-.588,-1.439-enter.wave*4));
            hand.quaternion.slerp(resting,openPalm);
          }
        }
      }
      if(scanGlass){
        wrist.set(.164*s,-.037,-.364).applyQuaternion(head.quaternion).add(head.position).applyMatrix4(torso.matrix);
        end.lerp(wrist,scanGlass);
        resting.setFromEuler(rest.set(.18,s*.16,-s*.92));
        hand.quaternion.slerp(resting,scanGlass);
      }
      if(warm){
        wrist.set(.071*s,-.16+s*enter.wave,-.36).applyQuaternion(head.quaternion).add(head.position).applyMatrix4(torso.matrix);
        end.lerp(wrist,warm);
        resting.setFromEuler(rest.set(1.04,s*.43,s*.44));
        hand.quaternion.slerp(resting,warm);
      }
      const clutch=(region==='shoulder'?s===-side:s<0)&&region!=='head'&&!blast?Math.max(injury*(1-v),hop(f,.046,.351)):0;
      if(clutch){
        wrist.set(region==='shoulder'?side*.208:side*.081,region==='shoulder'?.459:region==='leg'?-.071:.218,region==='shoulder'?-.144:-.243).applyMatrix4(torso.matrix);
        end.lerp(wrist,clutch);
        resting.setFromEuler(rest.set(.39,-1.11,-.3));
        hand.quaternion.slerp(resting,clutch);
      }
      if(f>0){
        wrist.set(start.x+s*(.21+.267*open),mix(start.y-.505+.212*fling,.117,open)+.068*handHop,
          start.z-.27-.208*fling+open*(s===side?.338:-.057));
        if(bones)wrist.lerp(bones[base+2],physical*.64);
        wrist.y+=.43*spin+.21*flail+.159*recoilHand;
        wrist.z+=.29*flail-.112*recoilHand;
        wrist.x+=s*.16*recoilHand;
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
      // Protract the clavicle as a wrist approaches full extension.
      // The forearm remains on the grip while the humerus swivels.
      if(alive){
        direction.subVectors(end,start);
        const advance=alive*Math.min(.103,Math.max(0,direction.length()-.584));
        if(advance)start.addScaledVector(direction.normalize(),advance);
      }
      if((s<0&&freeHand)||scanGlass){
        direction.subVectors(end,start);
        if(direction.lengthSq()>.656**2)end.copy(direction.setLength(.656).add(start));
      }
      hand.position.copy(end);
      // Draw the elbows in near cover. Open the support elbow for the
      // magazine and let the firing elbow rise while working the bolt.
      const flare=ready.elbow+.16*s*trailStep-.21*corner.press+.11*corner.transfer*s+gait.elbow-.57*aero+.34*follow.slide*(s>0)-.12*lag*s-.23*wake.clamp-.12*wake.air-.18*liftArc+.27*strike*(s===side)+.55*(s<0?grip:workBolt)+.21*brace+.12*kick-.18*crouch-.12*aim;
      pole.set(s*mix(Math.max(.13,(s>0?1.11:.33+1.47*freeHand)+flare),.231,loose),
        -1+.24*brace+.27*workBolt,.44+.551*loose+.17*shoulder+.09*s*peek);
      if(bones)pole.lerp(direction.subVectors(bones[base+1],bones[base]).normalize(),physical*.58);
      solve(.329,.135);
      link(upper,start,bend,.33);
      link(lower,bend,end,.33);
      // Decompose relative wrist rotation into twist about the forearm.
      // A bounded sine avoids a wrap at the half-turn in rifle flourishes.
      resting.copy(lower.quaternion).invert().multiply(hand.quaternion);
      const twist=2*resting.y*resting.w;
      upper.rotateY((.49*torso.rotation.y+.34*twist+s*(.12*aim+.25*flinch))*(1-slack));
      lower.rotateY((.98*twist-.19*s*grip)*(1-slack));
      start.set(.117*s,-.006,0).applyQuaternion(pelvis.quaternion).applyMatrix4(torso.matrix);
      const sweep=smooth(f,s>0?.249:.323,s>0?.72:.819);
      const ankle=hop(f,s>0?.242:.361,s>0?.631:.734);
      // Constant travel across the supporting half-cycle. During swing
      // accelerate the toe, clear the deck, then roll onto the heel.
      const {swing,cycle,arch}=step(foot,phase,s);
      const travel=walking?distance*smooth(speed,.015,.55)*cycle:cue.step*cycle*stride;
      const yaw=walking?Math.atan2(Math.sin(root.rotation.y),Math.abs(Math.cos(root.rotation.y)))*(enemy?-1:1):0;
      const width=mix(cue.stance,.17+.13*cue.stance,speed)+(deck.stance||0)+.065*planted;
      end.set(mix(width*s+Math.cos(yaw)*travel,side*.098+s*(s===side?.424:.333),sweep),
        .105+enter.jump+gait.lift*speed*arch+.094*ankle,
        mix(.125*s+Math.sin(yaw)*travel+(s>0?.302:-.083)*planted,s===side?.068:-.104,sweep));
      if(s<0&&enter.step){
        end.y+=.138*enter.step;
        end.z-=.09*enter.step;
        end.x-=.04*enter.step;
      }

      if(s===side&&(strain||tenderLeg)){
        const drag=Math.max(strain,tenderLeg);
        end.x-=.078*drag*cycle*stride*arch;
        end.y-=.55*gait.lift*speed*arch*drag;
        end.z+=.112*speed*arch*drag;
      }
      if(s*stride>0)end.x+=stride*skid*.115;
      if(s===side){end.x+=side*limp*.083;end.z+=.29*limp;}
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
      boot.rotation.set(-.312*speed*foot.roll+.682*sweep+.12*ankle,
        -s*(gait.splay+planted*.128+.388*sweep+.084*arch*speed),-.125*stride*arch+s*.65*sweep,'YXZ');
      if(s*plant.roll<0){
        // Peel just the trailing heel. Cancel the ankle's orbit around
        // the front of the sole so the toe stays on its planted spot.
        const z=-.235*boot.scale.z;
        wrist.set(0,-.105,z).applyQuaternion(boot.quaternion);
        boot.rotation.x-=plant.heel;
        boot.position.add(wrist.sub(direction.set(0,-.105,z).applyQuaternion(boot.quaternion)));
        end.copy(boot.position);
      }
      if(walking&&!f&&speed&&arch){
        // Roll over the toe at lift-off, then the heel as the shoe lands.
        // Cancel the orbit about the ankle in sole space before solving IK,
        // including the boot's outward yaw and the lateral edge on a strafe.
        const edge=smooth(Math.abs(foot.roll),0,.57);
        const pivotZ=mix(-.208,.117,smooth(swing,.39,.61));
        const yaw=boot.rotation.y;
        const x=.074*Math.sign(stride),y=-.105;
        const c=Math.cos(yaw),q=Math.sin(yaw);
        wrist.set(x,y,pivotZ).applyQuaternion(boot.quaternion);
        boot.position.x+=edge*(c*x+q*pivotZ-wrist.x);
        boot.position.y+=edge*(y-wrist.y);
        boot.position.z+=edge*(c*pivotZ-q*x-wrist.z);
      }
      if(!seatWeight&&(f>0||speed&&arch)){
        boot.position.y+=Math.max(0,(f?.022:0)-bottom(boot));
        end.copy(boot.position);
      }
      pole.set(s*(.496+.314*roll),mix(s>0?-.167:.185,1,buckle),-1+.559*roll);
      if(bones)pole.lerp(direction.subVectors(bones[base+4],bones[base+3]).normalize(),physical*.51);
      const kneeling=crouch*crouch*(1-smooth(f,.11,.53));
      if(s>0)pole.lerp(direction.set(.38,-.085,-1),kneeling);
      if(s===side&&limp)pole.lerp(direction.set(s*.17,-.39,-1),limp);
      solve(.411,.196);
      if(seatWeight){
        // The thighs follow the saddle and both soles sit on the pegs.
        // Release the feet progressively as a rider is thrown clear.
        start.lerp(wrist.set(.117*s,.904,0).applyQuaternion(saddle),seatWeight);
        end.lerp(wrist.set(.32*s,.395,-.08).applyQuaternion(saddle),seatWeight);
        // Project the knee pole onto the intersection of the two equal
        // length leg segments. The boots stay on their pegs when bracing.
        const brace=.116*Math.max(0,-accel)+.057*flinch;
        const outside=Math.max(0,-s*corner.turn);
        pole.set((.39+brace-.222*corner.squeeze-.126*outside)*s+.31*bank,-.12*accel-.09*bank*s+.034*ripple,-1).applyQuaternion(saddle);
        wrist.copy(bend);
        solve(.411);
        bend.lerp(wrist,1-seatWeight);
        boot.position.copy(end);
        resting.setFromAxisAngle(upAxis,saddleAngle-s*.09);
        boot.quaternion.slerp(resting,seatWeight);
      }
      link(thigh,start,bend,.411);
      link(shin,bend,end,.411);
      if(seatWeight){
        thigh.rotateY(seatWeight*Math.atan2(Math.sin(saddleAngle),Math.cos(saddleAngle)));
        shin.rotateY(seatWeight*Math.atan2(Math.sin(saddleAngle),Math.cos(saddleAngle)));
      }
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
    const vibration=quiet?0:Math.sin(13*clock)*(.034+.09*speed+.066*rush);
    aerial.rotation.set(.14+.41*rush+.52*kick+.31*shock+vibration,0,
      -.035*wind+.52*braking+.29*stride-vibration);
    tags.rotation.x=.13+.27*speed+.29*kick+.39*tuck;
    tags.rotation.z=.012*wind-.43*stride-.37*braking+.23*balance+.74*vibration;
    for(let i=0;i<2;i++){
      const s=sides[i],bag=gearSwing[i];
      const reachPouch=i===0?fetch:0;
      bag.rotation.x=-.68*reachPouch+(1-slack)*(.22*speed*Math.sin(phase+s)+.19*kick-.23*skid+.19*shock);
      bag.rotation.z=.119*trailStep-.22*reachPouch+.23*braking+s*(.056+.28*crouch+.15*Math.abs(shock));
    }
    for(const {hem,s} of coattails){
      hem.rotation.x=-(.099+.71*speed+.26*Math.sin(phase+s)*speed+.087*wind*s+.27*shock)*(1-.48*wet);
      hem.rotation.z=s*(.078+1.49*crouch+.39*skid+.053*speed);
      if(f||crouch>.4){
        torso.updateMatrix();
        hem.position.set(s*.161,.03,.052);
        const lift=Math.max(0,.017-bottom(hem,torso.matrix));
        invTorso.copy(torso.matrix).invert();
        hem.position.set(s*.161+lift*invTorso.elements[4],.03+lift*invTorso.elements[5],.052+lift*invTorso.elements[6]);
      }else hem.position.set(s*.161,.03,.052);
    }
    if(dodge>0&&dodge<1){
      // Project the rolled rig against the floor in actor space, including
      // high hair, extended optics and boots. Ignore world/replay transforms.
      actor.updateWorldMatrix(true,true);
      invTorso.copy(root.matrixWorld).invert();
      let lowest=.004;
      for(const [node,vertices] of points){
        if(!node.visible)continue;
        const e=composed.multiplyMatrices(invTorso,node.matrixWorld).elements;
        // Reject whole parts whose bounding box clears the lowest contact.
        const {min,max}=bounds.get(node);
        const low=e[13]+e[1]*(e[1]<0?max.x:min.x)+e[5]*(e[5]<0?max.y:min.y)+e[9]*(e[9]<0?max.z:min.z);
        if(low>=lowest)continue;
        for(let i=0;i<vertices.length;i+=3){
          lowest=Math.min(lowest,e[1]*vertices[i]+e[5]*vertices[i+1]+e[9]*vertices[i+2]+e[13]);
        }
      }
      actor.position.y+=.004-lowest;
    }

    const settle=motion.tumble||air?0:clothFall;
    const lateral=stride-.52*braking+tuck*(motion.dir||1)*.49+1.56*whirl+.64*evade;
    const gust=wind+2.2*whirl*Math.sin(pivotTurn);
    const turnWake=.47*ready.turn+.42*trailStep+.39*corner.transfer+.75*answer.turn-.49*answer.tilt+.64*follow.slide-.35*follow.recover-.62*lag+.34*calm.turn+.21*counter+.22*liftArc+.116*wake.ripple+.79*braking+.55*guard-.47*glance+.49*whirl+.73*side*recoilPain-.46*peek-.51*side*whip;
    const stepBeat=.55*answer.shrug+.29*wake.ripple+.87*speed*Math.cos(phase*2-.5)+.68*duck-.48*bodyImpact+.61*bounce;
    drape(clock,gust,lateral,kick+hitPulse+(enter.toss||0)*1.56+1.43*whirl,crouch,tuck,air,settle,motion.tumble,quiet,wet,shock,rotor,rush,Math.max(Math.abs(shock),blast&&f?.88:0,smooth(damage,.23,.94)),mounted,turnWake,stepBeat);
    for(let j=0;j<2;j++) {
      const {geometry,pos}=tails[j];
      const reach=.685-.193*j;
      for(let i=0;i<9;i++) {
        const u=i/8, wave=clock*5.6-u*7+j, flutter=quiet?0:1-settle;
        const cross=clamp(wind*.139-.67*lateral,-1,1);
        const width=(j?.051:.079)*(1-.31*u);
        // Turn the ribbon about the airflow, so one face catches light
        // while the other curls under. The knot remains pinned.
        const twist=u*flutter*(1-.69*wet)*(.37+.52*wake.air+.23*Math.abs(cross))
          *Math.sin(wave*1.34+.77*j);
        const sideCurl=width*Math.sin(twist),height=width*Math.cos(twist);
        const sideFlow=mounted?flowTorso.x:cross;
        const lag=flutter*u*u*(1-.49*wet)*Math.sin(u*(2.19+j*.72));
        for(let k=0;k<3;k++){
          const v=k-1;
          vtx.set(-.104+.17*lag*turnWake+u*(reach*cross+.066*flutter*Math.sin(wave))+v*(u*.045+sideCurl*(mounted?flowTorso.z:1)),
            .565+.073*lag*stepBeat-u*(.118+j*.213-.14*speed-.12*kick+.114*wet+.113*rotor-.114*rush-.17*Math.abs(shock))+flutter*u*(.078*Math.sin(wave)+.025*Math.cos(clock*7+u*3))+v*height,
            .212+u*(.63+.163*j-.18*Math.abs(cross))+.114*Math.sin(u*pi*1.3)+v*(.018*Math.cos(wave)*flutter-sideCurl*sideFlow)+(k===1?.014:0));
          if(mounted){
            vtx.x+=u*reach*(flowTorso.x-cross);
            vtx.y+=u*u*(.214*wake.air-.126+.038*wake.ripple*(1-.4*wet));
            vtx.z+=u*(.55*flowTorso.z-.43+.18*Math.abs(cross));
          }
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
      fabricNormals(geometry);
    }
  }
  update();
  function dispose(){
    root.traverse(part=>{ if(part.isMesh)part.geometry.dispose() });
    flare.material.dispose();flameColor.dispose();casing.material.dispose();
    engraving?.map.dispose();engraving?.dispose();
    vapor.dispose();points.clear();bounds.clear();material.dispose();alloy.dispose();glass.dispose();filter?.dispose();
    clothMaterial.dispose();leather.dispose();textileSurface.dispose();
  }
  return {root,update,muzzle,dispose};
}
