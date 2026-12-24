import {blend,sculpt} from './sculpt65.js';
const {sin,cos,PI,abs}=Math;
const sides=[-1,1];

// The lower rim, the creases and the catchlight are painted directly into
// each volume. Small details share their parent's vertex and index buffers.
export function grooming(style,head,look,tools,skinZ){
 const {patch,joint,ball,box,ink,pearl,gold}=tools;
 const {hair,lock,streak,skin,trim,pad,cloth,edge,cut}=look;
 const strand=sculpt(patch),shadow=blend(skin,0x41162a,.57);
 const curl=joint(head,'temple lock',-.172,.139,-.111);
 const cap=joint(head,'peaked cap');
 for(const s of sides){
   // Eyelid crease, rounded tear duct and a reflected line on the lower rim.
   const aged=[0,5,8,10].includes(style);
   for(let i=0;i<(aged?3:1);i++){
     patch(head,11,3,(u,v)=>{
       const x=s*(.048+u*.101+.004*i);
       const y=-.028-.013*i+.019*u-.012*sin(PI*u)+(v-.5)*.005*sin(PI*u);
       return [x,y,skinZ(x,y)-.0021,blend(skin,v>.66?pearl:shadow,(aged?.69:.43)*sin(PI*u)/(1+i*.46))];
     },s<0);
   }
   if(aged){
     // Fan stubble along the masseter, with swept moustache tips.
     for(let i=0;i<9;i++){
       const x=(.041+i*.014)*s,y=-.161+.072*(i/8)**2;
       const z=skinZ(x,y)-.011;
       strand(head,i%2?lock:hair,i%3?lock:streak,[
         [x,y+.021,z+.011,.002],[x,y,z-.012,.007],
         [x-s*.014,y-.037,z-.026,.006],[x-s*.033,y-.067,z-.009,.0003]
       ],.63,5,5);
     }
     for(let i=0;i<5;i++){
       const wave=style===5?.038:style===8?.024:-.014;
       const k=i*.0046;
       strand(head,i%2?lock:hair,i===2?streak:lock,[
         [.003*s,-.076-k,-.206,.002],[.046*s,-.088-k,-.233,.009],
         [.081*s,-.136-k,-.199,.007],[(.122+.006*cos(i))*s,-.119-k+wave,-.168,.0006]
       ],.67,7,6);
     }
   }
   // Fill the gap between headdress and ear with tapered temple curls.
   if(!cut&&![1,4,7].includes(style))for(let i=0;i<4;i++){
     const x=.18+.011*i;
     strand(head,i%2?hair:lock,i===1?streak:lock,[
       [x*s,.133,-.099,.017],[(x+.024)*s,.074,-.119,.022],
       [(x-.03)*s,.021,-.132+.019*i,.018],[(x-.004)*s,-.059+.014*i,-.099+.021*i,.0003]
     ],.81,7,6);
   }
 }
 if(style===2)for(let i=0;i<7;i++){
   const x=(i-3)*.01;
   strand(curl,i%2?hair:lock,i===2?streak:lock,[
     [x,.029,-.053,.014],[x-.052,-.066,-.089,.026],
     [x+.042,-.169,-.078,.01],[x-.02,-.241+.021*sin(i),-.053,.001]
   ],.61,9,6);
 }
 if(style===5&&!cut){
   // A raised naval crown over a rolled leather peak and gold cord.
   patch(cap,32,8,(u,v,i,j)=>{
     const a=u*2*PI,c=cos(a),r=[.24,.251,.252,.255,.264,.302,.31,.255,.001][j];
     const y=[.074,.091,.128,.144,.163,.231,.253,.283,.301][j];
     const colors=[ink,edge,ink,gold,cloth,pad,trim,pearl,0xe9e5da];
     return [r*sin(a),y+c*.035*v,-r*c,colors[j]];
   },false,true);
   patch(cap,28,7,(u,v,i,j)=>{
     const a=(u-.5)*2.65,c=cos(a),r=.246+[0,.041,.073,.105,.108,.104,.071,.001][j]*c;
     return [.249*sin(a),.102-.037*(1-c)-.021*v+[0,.009,.007,.006,-.001,-.01,-.014,-.014][j],
       -r*c,[ink,edge,ink,ink,trim,gold,ink,ink][j]];
   },true);
   for(const s of sides){
     ball(cap,trim,s*.239,.117,-.099,.021,.021,.013);
     for(let i=0;i<5;i++){
       const x=.064+.02*i;
       ball(cap,trim,s*x,.168+.009*i,-.287+1.56*x*x,.01,.023,.011,0,-s*.31,-s*.72);
     }
   }
   box(cap,trim,0,.212,-.289,.094,.094,.019,-.37,0,.785);
   box(cap,ink,0,.212,-.303,.065,.065,.016,-.37,0,.785);
   ball(cap,pearl,0,.212,-.319,.022,.022,.008);
 }
 return {curl,cap};
}

export function tailoring(style,torso,look,tools){
 const {patch,box,ink,steel,pearl,accent,high,dark}=tools;
 const {cloth,pad,edge,trim}=look;
 const strand=sculpt(patch);
 // Two opposed wraps pinch into the brooch. A rounded selvage and
 // alternating bright and recessed folds replace the rigid collar.
 for(let k=0;k<2;k++){
   patch(torso,46,11,(u,v,i,j)=>{
     const a=2*PI*u,c=cos(a),s=sin(a);
     const ripple=sin(a*4.2+v*5+k*3),crest=sin(PI*v);
     const w=.237+.031*crest+.011*ripple+.011*sin(v*PI*3);
     const y=.426+.082*k+.107*v+(k?-.048:.054)*s-.051*(1-k)*c**6+.008*ripple;
     const colors=[dark,dark,accent,high,accent,dark,dark,accent,accent,high,accent,dark];
     return [w*s,y,-(w-.012)*c,blend(colors[j],k?edge:cloth,.12+.23*(1-crest)+.09*ripple)];
   },false,true);
 }
 for(const s of sides){
   // Bound seams and contrast thread, with worn fasteners and shadowed edges.
   strand(torso,ink,steel,[[s*.034,.244,-.23,.007],[s*.171,.289,-.224,.01],
     [s*.125,.353,-.219,.009],[s*.216,.424,-.19,.003]],.57,9,6);
   for(let j=0;j<9;j++){
     const x=.052+.013*j;
     box(torso,j%4===1?steel:trim,s*x,.248+.038*(j/8),-.231+.016*(j/8),.008,.004,.003,0,0,s*.29);
   }
   for(let i=0;i<4;i++){
     const x=.05+.031*i;
     box(torso,ink,s*x,.191,-.223,.023,.008,.003);
     box(torso,i===2?pearl:steel,s*x,.193,-.225,.016,.003,.002);
   }
   // Collar pin with the character's enamel colour.
   box(torso,edge,s*.072,.442,-.266,.094,.036,.02,0,-s*.28,s*.59);
   box(torso,pad,s*.073,.442,-.277,.085,.025,.016,0,-s*.28,s*.59);
   box(torso,trim,s*.067,.437,-.29,.062,.01,.006,0,-s*.28,s*.59);
 }
}

// Baked edge wear and seam shadowing. This pass runs only at construction,
// before frost captures the unweathered vertex colours for reversible snow.
export function patina(geometry,name,style){
 const {color,normal,position}=geometry.attributes;
 const leather=['glove','boot','harness','belt pouch'].includes(name);
 const armor=['sleeve','forearm','thigh','shin','torso'].includes(name);
 if(!leather&&!armor&&name!=='rifle')return;
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
   const grain=sin(938*x+622*y-58*z+style)*cos(141*y-326*z);
   const edge=abs(normal.getY(i));
   const wear=Math.max(0,grain-.36)*(.22+.78*edge);
   const shade=(.88+.104*normal.getY(i)+.091*grain)*(name==='torso'?1-.33*Math.exp(-((y-.4)**2)/.0022):1);
   const polish=wear*(leather?.049:armor?.064:.108);
   color.setXYZ(i,color.getX(i)*shade+polish,color.getY(i)*shade+polish*.88,color.getZ(i)*(shade+.036)+polish*.79);
 }
}

// Separate materials and silhouettes for the twelve default head kits.
// Follow the contour above the brow so the animated lids stay unobstructed.
export function finery(style,head,hood,look,tools){
 const {patch,box,ball,tube,ink,pearl,steel,gold}=tools;
 const {hair,lock,streak,cloth,pad,edge,trim,cut}=look;
 const strand=sculpt(patch);
 if(cut)return;
 const filament=(base,col,path,w=1)=>strand(head,base,col,path,w,8,6);
 if([0,6,7,11].includes(style)){
   const side=style===0||style===7?-1:1;
   // Layer short side locks over long roots to break up the smooth fringe.
   for(let i=0;i<14;i++){
     const t=i/13,k=2*t-1,x=k*.174*side,h=1-k*k;
     const y=.127+.11*h+(style===0?.048:.003),z=-.16-.09*h;
     const light=blend(lock,streak,.26+.68*cos(i*4.3)**2);
     filament(i%3?hair:lock,light,[
       [x*.65-.095*side,y-.011,-.022,.011],
       [x-.059*side,y+.124,z+.012,.018],
       [x+.032*side,y-.009,z-.077,.009],
       [x+side*(.034+.023*sin(i*1.64)),.109-.05*h+.021*cos(i*1.71),z-.014,.0003]
     ],.49);
   }
 }
 if(style===1||style===3){
   const neon=style===1;
   // Raised impact plate, open vents and a night optic on the scout helmet.
   for(const s of sides){
     patch(head,10,6,(u,v,i,j)=>{
       const a=(.53+.93*u)*s,h=sin(v*1.17),r=(neon?.267:.25)*cos(v*1.17)+.012*sin(PI*u);
       return [r*sin(a),.144+.165*h-.029*u,-r*cos(a),
         j===1||i===0?ink:i===1?trim:j===4?edge:blend(cloth,pad,.23+.68*sin(PI*u))];
     },s<0);
     for(let i=0;i<3;i++){
       const a=.832+i*.173;
       box(head,ink,s*.274*sin(a),.181,-.274*cos(a),.022,.053,.014,-.42,-s*a,.14);
       box(head,i===2?pearl:trim,s*.283*sin(a),.179,-.283*cos(a),.006,.033,.007,-.42,-s*a,.14);
     }
   }
   if(neon){
     for(let i=0;i<4;i++){
       const x=(i-1.5)*.021;
       box(head,pearl,x,.243,-.194,.012,.091,.014,-.68);
     }
     for(const s of sides){
       tube(head,ink,s*.279,.014,-.029,.079,.073,.028,0,PI/2);
       tube(head,trim,s*.296,.014,-.029,.051,.057,.016,0,PI/2);
       tube(head,pad,s*.31,.014,-.029,.042,.036,.016,0,PI/2);
     }
   }else{
     box(head,ink,0,.198,-.241,.124,.112,.076,-.19);
     for(const [c,r,z] of [[steel,.049,-.285],[ink,.042,-.303],[0x458896,.032,-.316]]){
       tube(head,c,0,.195,z,r,r,.019,PI/2);
     }
     ball(head,pearl,.013,.208,-.328,.009,.009,.003);
   }
 }
 if(style===2||style===4||style===7||style===9){
   const winter=style===4,raven=style===7;
   const target=raven?hood:head;
   for(const s of sides){
     // Braided cord on a turban, filigree in the hood or a plaited hair tie.
     for(let i=0;i<3;i++){
       const a=.019*i;
       if(raven){
         strand(target,i?pad:trim,i?trim:pearl,[
           [s*(.221+a),-.177,-.164,.003],[s*(.253+a),.151,-.195,.007],
           [s*(.219+a),.319,-.217,.007],[s*.019,.305+a,-.18,.003]
         ],.79,12,6);
       }else if(winter){
         for(let j=0;j<7;j++){
           const b=j*.23-.32;
           const x=sin(b)*s,y=cos(b),r=.27+a*.71;
           filament(i%2?0xb4c9eb:0xe5edf9,pearl,[
             [r*x,r*y,-.156,.009],[r*x-.038*y,r*y+.038*x,-.234,.014],
             [(r+.033)*x-.044*y,(r+.033)*y+.04*x,-.23,.007],
             [(r+.048)*x-.06*y,(r+.048)*y+.052*x,-.214,.001]
           ],.61);
         }
       }else if(style===2){
         filament(i?edge:gold,i?trim:pearl,[
           [0,.129+a,-.292,.004],[s*.078,.161+a,-.309,.007],
           [s*.203,.096+a,-.271,.006],[s*.291,.117+a,-.014,.003]
         ]);
       }else{
         filament(i===1?trim:lock,i===1?pearl:streak,[
           [s*(.127+a),.165,-.133,.013],[s*(.151+a),.361,-.178,.012],
           [s*(.318+a),.256,-.161,.011],[s*(.318+a),.16,-.036,.006]
         ]);
       }
     }
   }
 }
 if(style===8||style===10){
   for(let j=-4;j<=4;j++){
     const k=j/4,x=style===8?.052*k:.18*k;
     const y=(style===8?.399:.316)-.049*k*k;
     filament(j%2?hair:lock,streak,[
       [x,.126,-.197+.082*k*k,.006],
       [x-.024,y,-.21,.012],[x+.046,y+.036,.086,.008],
       [x-.011,y-.076,.226,.001]
     ],.58);
   }
   for(const s of sides)for(let i=0;i<4;i++){
     const x=.033*s+.019*s*i;
     filament(hair,i%2?lock:streak,[
       [x,-.152,-.231+1.17*x*x,.006],[x,-.174,-.252+1.41*x*x,.01],
       [x+.033*s,-.205,-.224+1.36*x*x,.006],[x+s*.007,-.229+(style===8?-.022:.019),-.176,.001]
     ],.63);
   }
 }
}

export function epaulette(style,s,upper,lower,hand,look,tools){
 const {patch,box,ink,steel,pearl,hide,flap}=tools;
 const {cloth,pad,trim,edge}=look;
 const plated=[0,1,5,8,10].includes(style);
 const strand=sculpt(patch);
 for(let i=0;i<(plated?3:2);i++){
   // Nested shoulder cups, with the top plate overlapping the lower two.
   patch(upper,15,6,(u,v,a,b)=>{
     const angle=(u-.5)*2.97;
     const ridge=cos(2*angle);
     const y=-.113+.056*i+.065*v+.022*ridge;
     const r=.161+.008*i+.011*sin(PI*v)-.042*Math.max(0,10*y)**2;
     const shade=plated?blend(pad,cloth,.23+.45*i/3):cloth;
     return [s*r*cos(angle),y,r*sin(angle),
       b===0?ink:b===1?trim:b===2?edge:a===1||a===14?steel:blend(shade,pad,.24+.47*sin(PI*v))];
   },s<0);
 }
 for(let i=0;i<5;i++){
   // A hand-sewn leather cuff and raised textile ridge behind the elbow.
   const x=(i-2)*.022;
   box(hand,i%3?flap:trim,.078*s,.046-.003*(i-2)**2,x,.011,.004,.012,.04,-x*6,0);
   box(lower,i===2?trim:pearl,s*.089,-.193,.019*(i-2),.008,.005,.01);
 }
 for(const d of sides){
   strand(upper,edge,cloth,[[s*.09,-.25,d*.031,.003],[s*.136,-.245,d*.063,.017],
     [s*.061,-.262,d*.111,.018],[s*.018,-.249,d*.1,.002]],.73,5,6);
   strand(hand,hide,flap,[[s*.075,d*.036,.064,.003],[s*.102,d*.051,.017,.007],
     [s*.101,d*.043,-.043,.006],[s*.068,d*.039,-.058,.002]],.84,6,5);
 }
}
