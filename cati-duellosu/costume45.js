import {grooming,finery} from './tailor85.js';
import {headgear} from './trim75.js';
import {blend,sculpt} from './sculpt65.js';
// Public kit indices stay stable across enemy teams, replays and portraits.
// Jacket / yoke / shadows / piping, complexion, hair / midtone / glint, iris.
const looks=[
 [0x23355a,0x3f5676,0x1d2941,0xffa316,0xe39862,0x241b29,0x40293c,0x774858,0x56cbea],
 [0x3d2163,0x9549f8,0x281e4c,0xf37eff,0xb77050,0x160f29,0x62218a,0xe159ff,0xe074ff],
 [0xe0a05b,0xffdf90,0x875532,0xffedb6,0xb46643,0x2b1720,0x512930,0xad5543,0x7dffcc],
 [0x416538,0x86b946,0x2b4437,0xc2e677,0x975235,0x261b22,0x402530,0x813e36,0xffb348],
 [0xd8ecf8,0xfeffff,0x7899bc,0x5281cb,0xf1b894,0x865436,0xc88445,0xffce7b,0x268ea8],
 [0x151629,0x433650,0x212334,0xffcd49,0xc07b57,0x65647b,0xb6b2b0,0xffe6c9,0x449dc5],
 [0x952936,0xfa6040,0x531e38,0xffc12f,0xffb18b,0x881d21,0xe64323,0xff9532,0x28a983],
 [0x2d2453,0x7569ed,0x19172f,0xcab5ff,0xe8a47f,0x111329,0x332965,0x8774ec,0x997aff],
 [0x174854,0x188f96,0x162536,0xeabb7a,0x915239,0x606178,0xadaec0,0xf0efee,0xbbe1fa],
 [0xb01d54,0xf14682,0x411d45,0xffcb62,0x82412f,0x2c192d,0x64263e,0xb7475c,0xe99d39],
 [0x83432a,0xeba244,0x432a26,0xffefbf,0x9b5237,0x1d1722,0x422836,0xbe6137,0x67c68c],
 [0x304c80,0x82c8ff,0x182841,0xddfcff,0xf3b59e,0x989cc6,0xeee1f5,0xfffafa,0x4b9bff]
];
export function appearance(style,enemy,code){
 const [cloth,pad,edge,trim,skin,hair,lock,streak,iris]=looks[style];
 const female=[2,4,6,7,9,11].includes(style);
 const build=[1,1.04,.88,.93,.91,1.06,.86,.83,1.14,.93,.96,.88][style];
 const glasses=[0,1,2,5,8,11].includes(style);
 const colors={cloth,pad,edge,trim,skin,hair,lock,streak,iris,female,build,glasses};
 if(!style&&enemy)Object.assign(colors,{cloth:0xca1932,pad:0xff4038,edge:0x93152a,hair:0x645469,lock:0xbdb3c0,streak:0xffefe1});
 const bits=Number.isInteger(code)&&code>=0&&code<4096?code:0;
 const cut=bits&3,dye=(bits>>2)&3,mask=(bits>>4)&3,optic=(bits>>6)&3;
 const gloves=(bits>>8)&3,cape=(bits>>10)&3;
 if(dye)[colors.hair,colors.lock,colors.streak]=[
   null,[0x8d8ba8,0xd7daef,0xfffff8],[0x701b24,0xd74822,0xffab43],[0x2d1461,0x8032c9,0xeb89ff]
 ][dye];
 return {...colors,cut,mask,optic,gloves,cape,glasses:optic?optic!==1:glasses};
}

export function portrait(style,head,look,tools){
 const {joint,patch,shell,plate,ball,box,tube,tint,highlight,ink,pearl,steel,gold}=tools;
 const {skin,hair,lock,streak,iris,trim,pad,edge,cloth,glasses,female,cut,mask,optic}=look;
 const sides=[-1,1],pi=Math.PI,{sin,cos,exp,sqrt,abs}=Math;
 const strand=sculpt(patch);
 const cheek=blend(skin,0x991f32,.24),shadow=blend(skin,0x401323,.47);
 const browTone=blend(hair,0x231221,style===11||hair===0x8d8ba8?.73:.38);
 const cheekWidth=[1,.98,.95,.988,.974,1.039,.98,.942,1.076,1.027,.97,.957][style];
 const jaw=[.158,.147,.121,.135,.132,.165,.114,.117,.172,.128,.144,.115][style];
 const beard=[0,5,8,10].includes(style);
 const size=[.88,.93,.96,.98,1,.87,1,.96,.89,1.06,.95,1][style];
 // Chin, mandible, cheekbones, temples and crown. The front is slightly
 // flatter than the back of the skull. Eye sockets and nose share the
 // surrounding skin so a raking key light travels across them continuously.
 const sections=[
   [-.222,.021,-.146,-.109],[-.214,.067,-.169,-.064],[-.199,.105,-.181,-.012],
   [-.177,jaw*.94,-.186,.029],[-.155,jaw,-.187,.069],[-.13,jaw+.009,-.19,.089],
   [-.111,.5*jaw+.091,-.192,.119],[-.092,.55*jaw+.094,-.192,.143],
   [-.078,.56*jaw+.098,-.19,.154],[-.07,.57*jaw+.099,-.189,.158],
   [-.062,.58*jaw+.099,-.188,.162],[-.054,.47*jaw+.119,-.187,.167],
   [-.041,.2*jaw+.165,-.185,.173],[-.024,.198,-.184,.183],[-.006,.198,-.182,.192],
   [.018,.197,-.182,.197],[.043,.198,-.187,.2],[.064,.2,-.19,.2],
   [.094,.204,-.192,.195],[.142,.198,-.184,.184],[.194,.178,-.147,.153],
   [.231,.12,-.106,.126],[.252,.045,-.03,.061],[.257,.001,.014,.015]
 ];
 // Preserve the orbital spacing while varying the zygoma and muzzle.
 for(const row of sections){
   const y=row[0];
   row[1]*=1+(cheekWidth-1)*exp(-((y+.034)**2)/.011);
   if(beard)row[2]-=.005*exp(-((y+.154)**2)/.005);
 }
 const gaussian=x=>exp(-x*x);
 function surface(x,row){
   const [y,w,z,back]=row;
   const r=abs(x),lift=sqrt(Math.max(0,1-(r/w)**2));
   const nose=[.061,.055,.047,.058,.041,.065,.043,.052,.067,.046,.049,.044][style]*gaussian((y+.056)/.024)*gaussian(r/(female?.028:.034))
     +.024*gaussian((y+.013)/.045)*gaussian(r/.019);
   const socket=.011*gaussian((r-.081)/.052)*gaussian((y-.012)/.036);
   const cheekbone=(female?.018:.024)*gaussian((r-.107)/.054)*gaussian((y+.047)/.04);
   const chin=.013*gaussian(r/.046)*gaussian((y+.174)/.034);
   const ridge=.012*gaussian((r-.079)/.063)*gaussian((y-.056)/.023);
   const pout=.006*gaussian(r/.052)*gaussian((y+.114)/.028);
   return -chin-ridge-pout+(z+back)*.5-(back-z)*.5*lift*(1+.136*(1-lift*lift))+socket-nose-cheekbone;
 }
 function skinZ(x,y){
   let i=1;
   while(i<sections.length-1&&sections[i][0]<y)i++;
   const a=sections[i-1],b=sections[i];
   return surface(x,a)+(surface(x,b)-surface(x,a))*(y-a[0])/(b[0]-a[0]);
 }
 patch(head,64,sections.length-1,(u,v,i,j)=>{
   const row=sections[j],[y,w,z,back]=row,a=u*2*pi,r=cos(a),x=w*sin(a);
   const depth=r>=0?surface(x,row):(z+back)*.5-(back-z)*.5*r;
   const flush=gaussian((abs(x)-.122)/.059)*gaussian((y+.056)/.039);
   let color=blend(skin,cheek,r>0?1.6*flush:0);
   color=blend(color,shadow,.31*gaussian((y-.018)/.032)*gaussian((abs(x)-.08)/.052)+.28*gaussian((y+.074)/.008)*gaussian(x/.042));
   color=blend(color,shadow,.64*Math.max(0,(-y-.153)/.074)+.19*Math.max(0,1-r));
   if(r>0){
     const temple=gaussian((abs(x)-.161)/.029);
     const lid=gaussian((abs(x)-.087)/.063);
     const bridge=gaussian(x/.031);
     const warm=blend(skin,0xffb296,.48);
     const light=blend(skin,0xffedde,.53);
     const hollow=gaussian((abs(x)-.146)/.036)*gaussian((y+.108)/.032);
     const freckle=.053*sin(i*12.81+j*9.21)*sin(j*4.32+i);
     color=blend(color,shadow,.54*hollow+.091*gaussian((y+.12)/.078)+freckle);
     color=blend(color,warm,.36*lid*gaussian((y+.037)/.032)+.29*bridge);
     color=blend(color,shadow,.47*lid*gaussian((y-.031)/.037)+.32*temple+.42*gaussian((y-.134)/.039));
     color=blend(color,light,.54*bridge*gaussian((y+.052)/.011)+.54*flush*gaussian((y+.032)/.021)+.29*bridge*gaussian((y+.16)/.02));
   }
   // Match the roots beneath the parted hair over the temples.
   if(y>.141&&abs(x)>.091)color=blend(hair,lock,.19);
   return [x,y,depth,color];
 },false,true);
 for(const s of sides){
   ball(head,skin,s*.195,-.028,.002,.048,.071,.043,0,0,-.26*s);
   ball(head,cheek,s*.213,-.028,-.016,.027,.048,.027);
   ball(head,shadow,s*.211,-.032,-.025,.016,.029,.021);
   ball(head,skin,s*.201,-.047,-.04,.013,.019,.012);
   if(female||style===10){
     ball(head,trim,.213*s,-.085,-.017,.016,.017,.016);
     if([7,9,10].includes(style))tube(head,gold,.216*s,-.119,-.017,.004,.011,.052,0,s*.09);
   }
   const x=(female?.026:.032)*s;
   ball(head,blend(skin,cheek,.29),x,-.064,-.201,.016,.012,.016);
   ball(head,shadow,x*.84,-.07,-.214,.008,.0038,.005);
   if(style===6||style===4||style===9)for(let i=0;i<7;i++){
     const x=s*(.057+.012*i),y=-.052+.009*cos(i*4+s);
     ball(head,blend(skin,0x591424,.48),x,y,skinZ(x,y)-.0007,.003,.003,.002);
   }
 }
 if([0,3,8,10].includes(style)){
   const x=style===3?-.132:.131;
   patch(head,2,10,(u,v)=>{
     const px=x-.043*v+.006*u*sin(pi*v),y=-.034-.071*v;
     return [px,y,skinZ(px,y)-.002,u<.5?shadow:blend(skin,pearl,.27)];
   },true);
 }
 // Sloping hairline leaves room for the orbital ridge and the ears.
 patch(head,36,12,(u,v)=>{
   const a=u*2*pi,t=(-.069+.486*cos(a))*(1-v)+v*1.57;
   const grade=.08+.062*sin(a*29+v*6)+.067*sin(v*pi);
   return [.222*sin(a)*cos(t),.036+.245*sin(t),.007-.237*cos(a)*cos(t),blend(hair,lock,grade)];
 },false,true);
 if(beard){
   const long=style===8,trimmed=style===10;
   patch(head,36,9,(u,v)=>{
     const a=(u-.5)*3.82,r=cos(a),s=sin(a);
     const top=-.145+.154*Math.pow(abs(s),3);
     const y=-.233-(long?.044:0)+.112*s*s;
     const w=(jaw+.024)*(.52+.54*sin(v*2.3))+.026*v*s*s;
     const depth=.074+.119*v+.057*sin(pi*v);
     return [w*s,y+(top-y)*v,-.066+.054*v-depth*r-.023*sin(v*pi)*r,
       blend(hair,lock,(.21+.12*cos(24*a))*sin(pi*v))];
   });
   for(const s of sides){
     strand(head,hair,lock,[[.183*s,.103,-.056,.019],[.197*s,.007,-.067,.036],[.169*s,-.118,-.085,.025],[.116*s,-.168,-.143,.013]]);
     strand(head,hair,lock,[[0,-.09,-.201,.007],[.056*s,-.091,-.21,.023],[.079*s,-.105,-.191,.018],[.105*s,-.145,-.169,.002]]);
     if(!trimmed)for(let i=0;i<3;i++){
       const x=.021+.038*i;
       strand(head,hair,lock,[[x*s,-.153,-.198+x*.23,.015],[x*s,-.18,-.212+x*.18,.031],
         [x*s,-.222,-.185+x*.21,.028],[(x-.012)*s,-.242-(long?.043:0)+.012*i,-.135,.001]]);
     }
   }
 }
 // Curved vermilion surfaces separate the cupid's bow, seam and gloss.
 const mouth=joint(head,'expression',0,-.117,0),teeth=joint(mouth,'smile');
 const lip=female?blend(0xbd3448,skin,.17):blend(skin,0x651c29,.56);
 const lower=female?blend(lip,0xffafa1,.51):blend(lip,skin,.61);
 const width=[.057,.063,.057,.061,.056,.061,.059,.055,.069,.07,.072,.059][style];
 patch(mouth,18,6,(u,v,i,j)=>{
   const k=u*2-1,x=k*width,r=1-k*k,arch=.005*gaussian((abs(k)-.32)/.23);
   const y=[-.018,-.012,-.004,-.0007,.002,.008+.45*arch,.01+arch][j]*r;
   const z=skinZ(x,y-.117)-.0015-.0016*r-[0,.006,.004,.003,.005,.008,.001][j]*r;
   return [x,y,z,[cheek,lower,lower,0x391525,0x541729,lip,lip][j]];
 });
 patch(teeth,14,2,(u,v)=>{
   const k=2*u-1,x=k*.051;
   return [x,(v-.7)*.014*(1-k*k),-.21+2.37*x*x,blend(0xe8b5a7,pearl,v)];
 });
 // Almond eye aperture. Near the canthus, the upper and lower lashes join
 // and follow the curvature of the cheek. Each eye can close separately.
 const eyes=joint(head,'eyelids',0,.008,0),pupils=[],brows=joint(head,'brows'),eyebrows=[];
 const arch=[.99,.98,1.08,.76,.67,.74,1.11,1.12,.99,.52,.79,.76][style];
 const narrow=[.81,.95,.78,.99,.96,.79,.93,.76,.74,1.03,.97,.91][style];
 for(const s of sides){
   const eye=joint(eyes,'lid');
   patch(eye,20,8,(u,v,i,j)=>{
     const k=2*u-1,r=Math.max(.002,1-k*k)**.68,x=s*(.088+.06*k);
     const tilt=((female?.011:.004)+.017*(arch-.85))*k;
     const y=tilt+size*r*[-.036,-.029,-.026,-.016,.009,.023,.025,female?.039:.036,.049][j]*(j<5?.88:narrow);
     const z=-.219+2.45*x*x+6.5*y*y-(j===6||j===7?.012:0);
     const col=[cheek,shadow,0xf2d6c2,0xfff7ea,0xfffdf9,0xdfd4d5,0x261a2c,0x281328,cheek][j];
     return [x,y,z,col];
   },s<0);
   if(female)for(let i=0;i<2;i++){
     strand(eye,0x241327,0x241327,[[.109*s,.029,-.184,.003],[.127*s,.028,-.179,.006],[.143*s,.024,-.169,.007],[(.162-.006*i)*s,.042-.013*i,-.158,.0003]],.75,4,5);
   }
   patch(eye,16,4,(u,v,i,j)=>{
     const k=u*2-1,x=s*(.087+.065*k),r=Math.sqrt(Math.max(0,1-k*k));
     const y=((female?.011:.004)+.017*(arch-.85))*k+size*r*(.03*narrow+.031*v);
     return [x,y,-.225+2.47*x*x+.04*v*v,[browTone,shadow,cheek,blend(skin,pearl,.13),skin][j]];
   },s<0);
   const pupil=joint(eye,'iris',.086*s,0,-.207);
   pupil.rotation.y=-s*.392;
   patch(pupil,24,7,(u,v,i,j)=>{
     const a=u*pi*2,r=[.0001,.015,.017,.018,.022,.026,.027,.03][j]*size*1.12;
     const x=r*sin(a),y=Math.max(-.024*size,Math.min(.025*size*narrow,r*cos(a)));
     const glow=blend(iris,0xffefa4,.22);
     const color=j<2?0x090b18:j>5?0x231934:blend(0x21102c,glow,(.81-.5*cos(a))*(.91+.19*sin(11*a))*(j===2?.46:1));
     return [x,y,-.008+7*r*r,color];
   },false,true);
   ball(pupil,0xffffff,.009,.012,-.008,.0076,.0076,.003);
   ball(pupil,0xfff8dd,-.01,-.012,-.007,.0032,.0032,.002);
   ball(pupil,0xffffff,.016,.006,-.008,.0026,.0026,.0014);
   pupils.push({pupil,s,eye});
   const brow=joint(brows,'brow',s*.089,.066,-.193);
   patch(brow,12,2,(u,v)=>{
     const k=u*2-1,x=k*.063;
     const y=(v-.5)*(female?.021:.029)*(1-.72*u**3)+(.026-.013*arch)*sin(u*2.93)-.013+(arch-.73)*x;
     return [x*s,y,.42*x+2.6*x*x-.01*sin(pi*v),v<.8?browTone:blend(browTone,skin,.27)];
   },s<0);
   for(let i=0;i<9;i++){
     const x=-.064+.013*i,gloss=blend(browTone,lock,.33);
     const y=(.026-.013*arch)*sin(i*.31)-.013+(arch-.73)*x;
     const z=.42*x+2.6*x*x-.011;
     strand(brow,browTone,gloss,[
       [s*x,y-.011,z,.0035],[s*(x+.003),y+.008,z-.002,.006],
       [s*(x+.016),y+.014,z+.003,.003],[s*(x+.024),y+.015,z+.006,.0004]
     ],.57,4,5);
   }
   eyebrows.push({brow,s});
 }
 const frame=joint(head,'goggles',0,.017,0);
 const gleam=joint(frame,'lens reflection'),lens=joint(frame,'polarized lenses');
 if(glasses){
   const color=optic===2||(!optic&&(style===5||style===2))?gold:ink;
   const round=optic?optic===2:style===2||style===8||style===11;
   const outline=optic===3?[[.001,.065],[.164,.075],[.233,.043],[.207,-.051],[.067,-.063],[.001,-.022]]:round?[[.005,.004],[.035,.063],[.121,.083],[.192,.062],[.213,.012],[.177,-.054],[.084,-.078],[.025,-.049]]:
     [[.002,.009],[.008,.061],[.153,.084],[.22,.047],[.199,-.033],[.077,-.066]];
   for(const s of sides){
     const at=([x,y],q,z)=>[s*(.103+q*(x-.103)),q*y,z+.37*(.103+q*(x-.103))];
     // Continuous inlaid frame, one topology for every colour boundary.
     patch(frame,outline.length,5,(u,v,i,j)=>{
       const p=at(outline[i],[1,1,.966,.924,.88,.88][j],[-.25,-.267,-.269,-.269,-.267,-.253][j]);
       return [...p,[color,color,highlight,tint,color,color][j]];
     },s<0,true);
     // Facets catch the surrounding sky at slightly different angles.
     const center=[s*.102,.006,-.244];
     for(let i=0;i<outline.length;i++){
       const a=at(outline[i],.77,-.264),b=at(outline[(i+1)%outline.length],.77,-.264);
       tools.tri(lens,highlight,center,s<0?b:a,s<0?a:b);
     }
     const reflected=(g,c,xy)=>plate(g,c,xy.map(([x,y])=>[x*s,y]),-.27,.004,.37);
     reflected(gleam,pearl,[[.144,.021],[.159,.052],[.168,.05],[.153,.019]]);
     box(frame,color,s*.203,.013,-.082,.028,.042,.234,.08);
     box(frame,trim,s*.219,.02,-.127,.012,.026,.057,.08);
   }
   if(optic===3){
     box(frame,ink,0,.071,-.264,.126,.032,.026);
     box(frame,highlight,0,.068,-.281,.08,.012,.009);
   }
   box(frame,color,0,.019,-.25,.052,.033,.028);
   box(frame,highlight,0,.025,-.266,.026,.01,.007);
 }
 // Crown silhouettes, layered bangs, buns and tied locks.
 const sweep=(x,y,z,w,h,d,a,c)=>ball(head,c,x,y,z,w,h,d,0,0,a);
 const wrap=joint(head,'neck wrap');
 if(mask===2||(!mask&&style===1)){
   shell(head,ink,[[-.253,.088,.102,-.1],[-.183,.17,.17,-.075],[-.128,.208,.214,-.043],[-.067,.212,.206,-.032]],12);
   plate(head,edge,[[-.096,-.119],[0,-.056],[.096,-.119],[.067,-.212],[0,-.239],[-.067,-.212]],-.29,.075,.22);
   for(let j=0;j<4;j++)box(head,j?steel:trim,0,-.12-j*.023,-.297,.122-.014*j,.011,.009);
   for(const s of sides){
     for(const [col,rad,d] of [[ink,.066,0],[steel,.06,.021],[edge,.047,.033],[trim,.025,.04]]){
       tube(head,col,s*(.154+d*.416),-.147,-.197-d,rad,rad,.025,pi*.5,s*.43);
     }
   }
 }else if(mask===3||(!mask&&(style===2||style===4))){
   const clothTone=mask?pad:style===4?ink:cloth;
   patch(wrap,32,10,(u,v,i,j)=>{
     const a=u*2*pi,k=cos(a),r=.21+.022*sin(pi*v)+.009*cos(a*3+v*11);
     return [sin(a)*r,-.251+.18*v-.025*sin(pi*v)*k+.012*cos(a*3)*v,-.036-k*r,
       j===3?trim:blend(clothTone,edge,.34+.27*sin(v*13-a*2))];
   },false,true);
 }
 // Five shaped locks form the swept fringe. Keep the roots behind the
 // hairline and gather tips asymmetrically, with a small free temple curl.
 const hood=joint(head,'cowl');
 if(cut===1||cut===2||(!cut&&[0,6,7,11].includes(style))){
   const dir=style===7||style===0?-1:1;
   const tied=cut===2||style===6,short=!female||cut===1;
   for(let i=-3;i<=3;i++){
     const k=i/3,q=1-k*k,x=.175*k*dir;
     const x0=x*.72,y=.143+.097*q,z=-.072-.091*q;
     const sweep=[.136,.1,.087,.111,.092,.111,.063,.15,.098,.075,.103,.126][style];
     const endY=(short?.091:tied?.064:.034)+.059*abs(k+.33);
     strand(head,i%2?hair:blend(hair,lock,.56),i===-1?streak:lock,[
       [x0-.065*dir,y,.093,.047],
       [x0-sweep*dir,y+.039+(style===0?.11:.04)*q,-.072,.078],
       [x-.024*dir,y+(short?.069:.009),z-.093,.064],
       [x+(.033+.014*cos(i*4))*dir,endY+.022*cos(i*2.2),z-.058,.001]
     ],.72,10,10);
   }
   for(const s of sides){
     const length=style===7?(s<0?.33:.199):style===11?.258:style===6?.17:.143;
     strand(head,hair,lock,[[.139*s,.208,-.046,.052],[.2*s,.162,-.128,.06],
       [.172*s,.154-length,-.155,.039],[.213*s,.098-length,-.111,.001]]);
     strand(head,lock,streak,[[.161*s,.191,-.089,.008],[.202*s,.154,-.163,.014],
       [.149*s,.181-length,-.168,.009],[.197*s,.122-length,-.162,.0003]]);
   }
 }
 if(cut===2||(!cut&&[0,6,8,10,11].includes(style))){
   // Sweep the temple into the nape and keep a solid base under the
   // moving locks, including the silhouette at three-quarter angles.
   for(const s of sides)for(let i=0;i<6;i++){
     const y=.045+.031*i;
     if(i>=4){
       const x=.187-.026*(i-4);
       strand(head,hair,i===4?lock:blend(lock,streak,.36),[
         [s*(x-.064),y+.062,-.127,.025],[s*(x+.064),y+.032,-.032,.048],
         [s*(x+.021),y-.019,.116,.041],[s*.061,y-.08,.212,.002]
       ],.71,9,7);
       continue;
     }
     strand(head,i%2?hair:blend(hair,lock,.41),lock,[
       [.168*s,y+.045,-.107,.016],[.238*s,y+.008,-.046,.033],
       [.211*s,y-.042,.114,.036],[.091*s,y-.102,.213,.002]
     ],.66,9,7);
   }
 }
 if(cut===2||(!cut&&style===6)){
   sweep(0,.2,.163,.133,.108,.116,0,hair);
   tube(head,trim,0,.231,.201,.1,.103,.065,.88);
 }else if(!cut&&style===7){
   // Hood opening follows an arch around the fringe. The edge rolls
   // forward when Raven reaches up to pull the cowl down.
   patch(hood,30,12,(u,v,i,j)=>{
     const a=(u-.5)*4.38,r=.259+.024*sin(v*pi)-.172*v**7;
     return [r*sin(a),-.238+.552*v+.015*cos(3*a),.057+r*cos(a),blend(edge,cloth,.51+.43*cos(a*6))];
   },true);
   ball(hood,cloth,0,.209,.068,.261,.142,.226);
   for(const s of sides)strand(hood,cloth,pad,[[.212*s,-.235,-.109,.064],[.281*s,.12,-.084,.071],[.258*s,.354,-.096,.067],[0,.307,-.108,.043]],.89,12,9);
   for(let i=0;i<2;i++)box(head,trim,.208,.086+.038*i,-.097,.021,.017,.116,-.4);
 }else if(!cut&&style===8){
   for(let i=0;i<6;i++){
     const z=-.124+i*.055;
     strand(head,lock,streak,[[0,.105,z,.068],[-.028,.312,z-.128,.097],[.043,.399,z+.045,.051],[.012,.311,z+.159,.001]],.91,8,9);
   }
   for(const s of sides){
     strand(head,hair,lock,[[.065*s,.092,-.181,.013],[.112*s,.161,-.208,.059],[.168*s,.259,-.018,.062],[.183*s,.104,.151,.002]]);
     for(let i=0;i<2;i++)box(head,ink,s*.206,.093+i*.032,-.017,.029,.014,.142,-.22);
   }
 }else if(cut===3||(!cut&&style===9)){
   for(const s of sides){
     ball(head,hair,.2*s,.209,.055,.145,.131,.149);
     for(let i=0;i<8;i++)ball(head,i%3?hair:lock,s*(.208+.074*Math.cos(i*.785)),.221+.078*Math.sin(i*.785),.03,.081,.08,.107);
     box(head,trim,s*.155,.167,-.053,.111,.023,.032,0,0,-s*.77);
   }
   for(let i=-3;i<=3;i++)ball(head,i%2?hair:lock,.052*i,.121+.027*Math.cos(i),-.146+.006*i*i,.067,.061,.065);
 }else if(!cut&&style===10){
   shell(head,edge,[[.103,.221,.213],[.135,.226,.216],[.155,.219,.206]],12);
   shell(head,trim,[[.11,.223,.216],[.124,.226,.218]],12);
   for(let i=-3;i<=3;i++){
     const x=i*.055;
     strand(head,hair,lock,[[x,.13,-.171+.008*i*i,.037],[x+.028,.301-.006*i*i,-.159,.043],
       [x-.022,.327-.008*i*i,.132,.043],[x,.141,.229,.035]],1,12,8);
   }
 }else if(!cut&&style===11){
   for(const s of sides){
     ball(head,edge,.208*s,-.014,.014,.066,.106,.092);
     tube(head,pad,.255*s,-.014,.014,.066,.066,.038,0,pi*.5);
     tube(head,trim,.276*s,-.014,.014,.04,.04,.012,0,pi*.5);
   }
 }
 headgear(style,head,hood,look,tools,skinZ);
 finery(style,head,hood,look,tools);
 return {hood,eyes,brows,pupils,frame,gleam,lens,mouth,teeth,eyebrows,wrap,...grooming(style,head,look,tools,skinZ)};
}
