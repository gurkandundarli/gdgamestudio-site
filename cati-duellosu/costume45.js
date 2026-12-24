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
 const {joint,shell,plate,ball,box,tube,quad,tint,highlight,accent,ink,pearl,steel,gold}=tools;
 const {skin,hair,lock,streak,iris,trim,pad,edge,cloth,glasses,female,cut,mask,optic}=look;
 const sides=[-1,1],pi=Math.PI;
 const shade=(color,factor)=>(((color>>16)*factor|0)<<16)|((((color>>8)&255)*factor|0)<<8)|((color&255)*factor|0);
 const cheek=shade(skin,.86),lip=shade(skin,.57),brown=shade(hair,style===11||hair===0x8d8ba8?.42:.79);
 const blush=(skin&0xff0000)|(shade(skin,.76)&0x00ffff);
 const roundness=[.018,.012,.015,.009,.019,.005,.017,.009,.011,.025,.007,.012][style];
 const jaw=[.158,.156,.121,.143,.137,.17,.114,.123,.181,.129,.148,.118][style];
 const beard=style===8||style===5||style===0||style===10;
 shell(head,skin,[[-.216,.058+jaw*.13,.061,-.101],[-.182,jaw*.84,.122,-.06],[-.14,jaw+.011,.143,-.035],
   [-.064,.192,.173,-.015],[-.026,.194+roundness*.5,.177,-.012],[.038,.199,.188,-.005],
   [.127,.21,.182],[.197,.154,.138]],14);
 // Bevel each cheek into the jaw. Keep the warm side planes tiny so that
 // skin tones read consistently under blue fill light.
 for(const s of sides){
   const plane=(color,face,z,thickness=.008)=>plate(head,color,face.map(([x,y])=>[x*s,y]),z,thickness,.442);
   plane(skin,[[.05,-.059],[.08,-.026],[.151,-.009],[.176,-.045],[.133,-.085],[.087,-.088]],-.218,.034);
   plane(blush,[[.093,-.045],[.149,-.034],[.138,-.046],[.109,-.054]],-.221);
   plane(cheek,[[.064,-.038],[.095,-.042],[.143,-.016],[.102,-.031]],-.222);
   if(style===0||style===3||style===10){
     plane(cheek,[[.153,-.052],[.18,-.063],[.141,-.093],[.116,-.09]],-.213);
   }
 }
 // Model the temples, ear folds and hairline separately, leaving room for the eyes.
 shell(head,hair,[[.083,.202,.189],[.149,.215,.198,.004],[.204,.179,.177,.009],[.243,.105,.104,.023]],12);
 shell(head,hair,[[-.135,.139,.084,.099],[-.046,.195,.128,.082],[.128,.22,.169,.04],[.19,.176,.157,.04]],12);
 for(const s of sides){
   ball(head,skin,s*.201,-.036,.002,.051,.079,.049);
   ball(head,cheek,s*.22,-.036,-.019,.031,.05,.031);
   ball(head,skin,s*.212,-.051,-.034,.014,.024,.015);
   if(female||style===10){
     ball(head,trim,.222*s,-.092,.003,.022,.021,.022);
     if(style===7||style===9||style===10)box(head,gold,.226*s,-.131,.002,.016,.056,.022,.06,0,s*.1);
   }
   if(beard)box(head,hair,.18*s,-.04,-.071,.027,.153,.047,-.11);
 }
 if(beard){
   const long=style===8, narrow=style===10;
   shell(head,hair,[[-(long?.288:.236),.078,.084,-.078],[-.191,.133,.15,-.041],
     [-.14,jaw+.016,.167,-.021],[-.099,.186,.164,-.016]],12);
   for(const s of sides){
     const lens=(c,xy,z,d)=>plate(head,c,xy.map(([x,y])=>[x*s,y]),z,d,.24);
     lens(hair,[[0,-.083],[.074,-.094],[.107,-.147],[0,-.109]],-.216,.036);
     lens(lock,[[.006,-.086],[.074,-.096],[.087,-.121],[.035,-.102]],-.22,.018);
     if(!narrow)for(let j=0;j<3;j++){
       const x=.04+.039*j;
       shell(head,j===0?lock:hair,[[(-.24-(long?.048:0))+.022*j,.006,.007,-.135,x*s],
         [-.174,.039,.03,-.171+.014*j,x*s],[-.135,.026,.02,-.171+.011*j,x*s]],5);
     }
   }
 }
 // Cupid's bow, lower lip, soft cheek colour and a bridge with nostrils.
 const smile=beard?-.223:-.192;
 const mouth=joint(head,'expression',0,beard?-.125:-.115,smile);
 const upper=female?0xaa3346:lip;
 const lower=female?0xe45b67:shade(skin,.78);
 plate(mouth,upper,[[-.072,.002],[-.023,.012],[0,.009],[.023,.012],[.072,.002],[0,-.008]],0,.019,.168);
 plate(mouth,lower,[[-.067,0],[.067,0],[.034,-.017],[.003,-.021],[-.034,-.017]],-.001,.02,.168);
 plate(mouth,0x411723,[[-.068,.003],[.068,.003],[.038,-.008],[-.036,-.008]],-.004,.009,.168);
 if(female)box(mouth,0xffa298,-.008,-.014,-.003,.029,.004,.003);
 // The exposed strip of teeth scales separately on a grin or grimace.
 const teeth=joint(mouth,'smile');
 plate(teeth,pearl,[[-.055,.002],[0,.001],[.058,.002],[.029,-.014],[-.024,-.014]],-.006,.006,.168);

 const nose=female?.031:.042;
 shell(head,skin,[[-.078,.022,.023,-.189],[-.066,nose,.043,-.187],[-.053,nose*.81,.041,-.189],[-.019,.018,.022,-.184],[.034,.016,.011,-.18]],8);
 for(const s of sides){
   ball(head,skin,.026*s,-.066,-.199,.018,.012,.021);
   ball(head,lip,.021*s,-.073,-.215,.008,.004,.006);
   if(style===6||style===4)for(let i=0;i<4;i++)ball(head,0xb55f46,(.068+.014*i)*s,-.049+.009*Math.cos(i*5),-.191+.008*i,.005,.005,.006);
 }
 // Eye whites have a separate blink hinge. Each iris follows the gaze within
 // the plane of its eye even when the head turns or tips towards the scope.
 const eyes=joint(head,'eyelids',0,.008,0),pupils=[],brows=joint(head,'brows');
 const size=[.84,.88,.91,.96,1,.81,1,.92,.82,1.06,.91,.99][style];
 const arch=[.82,.98,.97,.66,.54,.74,1,.85,.89,.52,.79,.63][style];
 const eyebrows=[];
 for(const s of sides){
   const eye=(g,c,xy,z)=>plate(g,c,xy.map(([x,y])=>[s*x,y*size]),z,.008,.42);
   eye(eyes,0x391d2c,[[.024,-.002],[.047,.027],[.099,.04],[.135,.036],[.159,.025],[.135,-.012],[.09,-.034],[.05,-.026]],-.222);
   eye(eyes,0xfff5e4,[[.033,-.004],[.057,.017],[.096,.026],[.134,.019],[.124,-.008],[.088,-.028],[.052,-.019]],-.225);
   if(female)eye(eyes,0x261727,[[.086,.033],[.168,.055],[.139,.011]],-.225);
   const pupil=joint(eyes,'iris',.084*s,0,-.197);
   pupil.rotation.y=-s*.395;
   tube(pupil,ink,0,0,0,.032*size,.032*size,.009,pi/2);
   tube(pupil,iris,0,0,-.006,.027*size,.027*size,.006,pi/2);
   tube(pupil,0x191425,0,.003,-.01,.018*size,.019*size,.006,pi/2);
   ball(pupil,pearl,.011,.013,-.015,.009,.009,.005);
   ball(pupil,pearl,-.012,-.011,-.015,.004,.004,.004);
   pupils.push({pupil,s});
   const brow=joint(brows,'brow',s*.089,.066,-.195);
   const height=female?.019:.027;
   const outline=[[-.067,-.017],[-.059,height-.017],[.025,height+.012],[.077,.003],[.031,.011],[-.055,-.021]];
   plate(brow,brown,outline.map(([x,y])=>[x*s,y+(arch-.87)*x]),-.006,.016,.02);
   brow.rotation.y=-s*.406;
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
     const ring=(a,b,z,c)=>{
       for(let i=0;i<outline.length;i++){
         const p=outline[i],n=outline[(i+1)%outline.length];
         const vertices=[at(p,a,z),at(n,a,z),at(n,b,z),at(p,b,z)];
         if(s<0)vertices.reverse();
         quad(frame,c,...vertices);
       }
     };
     ring(1,.8,-.265,color);
     ring(.855,.8,-.267,tint);
     ring(.98,.93,-.268,highlight);
     // Facets catch the surrounding sky at slightly different angles.
     const center=[s*.102,.006,-.244];
     for(let i=0;i<outline.length;i++){
       const a=at(outline[i],.77,-.264),b=at(outline[(i+1)%outline.length],.77,-.264);
       tools.tri(lens,highlight,center,s<0?b:a,s<0?a:b);
     }
     const reflected=(g,c,xy)=>plate(g,c,xy.map(([x,y])=>[x*s,y]),-.27,.004,.37);
     reflected(frame,highlight,[[.019,.037],[.039,.052],[.136,.062],[.164,.05],[.093,.045]]);
     reflected(frame,tint,[[.055,-.036],[.172,-.023],[.15,-.039],[.082,-.053]]);
     reflected(gleam,pearl,[[.13,.002],[.161,.057],[.174,.053],[.143,.002]]);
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
   shell(head,clothTone,[[-.252,.156,.196,-.052],[-.15,.235,.231,-.037],[-.069,.229,.221,-.027]],12);
   for(const s of sides){
     const fold=(col,xy,z)=>plate(head,col,xy.map(([x,y])=>[x*s,y]),z,.045,.304);
     fold(clothTone,[[0,-.064],[.197,-.085],[.182,-.169],[0,-.27]],-.296);
     fold(edge,[[0,-.143],[.178,-.112],[.112,-.143],[0,-.17]],-.299);
     fold(trim,[[0,-.188],[.164,-.146],[.146,-.16],[0,-.208]],-.301);
   }
 }
 if(cut===1||cut===2||(!cut&&[0,6,7,11].includes(style))){
   const dir=style===7?-1:1;
   for(let i=0;i<4;i++){
     const x=(.13-.07*i)*dir;
     sweep(x,.143+.032*Math.sin(i),-.13,.085,.141,.094,dir*(-.58+.46*i),i%2?hair:lock);
   }
   for(const s of sides){
     const length=style===7?(s<0?.33:.199):style===11?.258:style===6?.16:.104;
     shell(head,hair,[[.124-length,.007,.007,-.123,.19*s],[.081-length*.44,.044,.051,-.086,.188*s],[.142,.051,.062,-.075,.163*s]],7);
   }
 }
 if(cut===2||(!cut&&style===6)){
   sweep(0,.2,.163,.133,.108,.116,0,hair);
   tube(head,trim,0,.231,.201,.1,.103,.065,.88);
 }else if(!cut&&style===7){
   shell(head,hair,[[-.196,.254,.13,.115],[-.056,.239,.17,.092],[.109,.227,.191,.061],[.21,.189,.16,.042]],10);
   for(let i=0;i<3;i++)sweep(-.177-i*.012,.031-.029*i,-.097,.04,.178,.062,.23,i===1?streak:lock);
   for(let i=0;i<2;i++)box(head,trim,.208,.086+.038*i,-.097,.021,.017,.116,-.4);
 }else if(!cut&&style===8){
   for(let i=0;i<6;i++)ball(head,i%2?lock:streak,0,.201-.012*i,-.141+i*.063,.094,.193,.096,.41);
   for(const s of sides)for(let i=0;i<2;i++)box(head,ink,s*.206,.093+i*.032,-.017,.029,.014,.142,-.22);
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
   for(let i=-3;i<=3;i++)ball(head,i%2?lock:hair,i*.055,.195-.008*i*i,-.024,.066,.118,.182,.3);
 }else if(!cut&&style===11){
   for(const s of sides){
     ball(head,edge,.208*s,-.014,.014,.066,.106,.092);
     tube(head,pad,.255*s,-.014,.014,.066,.066,.038,0,pi*.5);
     tube(head,trim,.276*s,-.014,.014,.04,.04,.012,0,pi*.5);
   }
 }
 return {eyes,brows,pupils,frame,gleam,lens,mouth,teeth,eyebrows};
}
