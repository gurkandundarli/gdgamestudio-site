import {blend,sculpt} from './sculpt65.js';

// All ornament is modelled in head space. Ribbons follow the curvature of
// the skull or the cloth and share the face draw call.
export function headgear(style,head,hood,look,tools,skinZ){
 const {ball,box,tube,patch,steel,ink,pearl,gold,accent}=tools;
 const {cloth,trim,hair,lock,streak,pad,skin,edge,cut}=look;
 const {sin,cos,PI}=Math,sides=[-1,1],strand=sculpt(patch);
 const pale=blend(trim,pearl,.52);
 const piping=(g,y,w,d,h,r,col,light,start=-1.68,end=1.68)=>{
   patch(g,28,4,(u,v)=>{
     const a=start+(end-start)*u,k=r*sin(PI*v);
     return [(w+k)*sin(a),y+h*(v-.5),-(d+k)*cos(a),blend(col,light,sin(PI*v)*.81)];
   });
 };
 const sweep=(g,col,x,y,z,w,h,d,a)=>ball(g,col,x,y,z,w,h,d,0,0,a);
 const browMarks=[3,6,7,9,10,11];
 for(const s of sides){
   if(browMarks.includes(style)){
     const stripe=style===3||style===10;
     const paint=style===7?pad:stripe?blend(edge,skin,.15):style===9?0xffdc92:trim;
     const count=stripe?2:style===6?2:1;
     if(stripe||s<0)for(let k=0;k<count;k++){
       patch(head,9,3,(u,v)=>{
         const x=s*((stripe?.083:.112)+u*(stripe?.082:.033)+k*.006);
         const y=-.049-.023*k+u*.025+(v-.5)*(stripe?.018:.012)*sin(u*PI)**.41;
         return [x,y,skinZ(x,y)-.003,blend(paint,skin,v*.29)];
       },s<0);
     }
   }
   if(style===2||style===4||style===6||style===9||style===11){
     tube(head,trim,.219*s,-.106,-.022,.003,.004,.047);
     const x=.221*s;
     for(let i=0;i<2;i++)
       box(head,i?accent:trim,x,-.149,-.023-i*.009,.029-i*.013,.029-i*.013,.012,0,.24*s,.785);
   }
   if([0,5,8,10].includes(style)){
     // Short, overlapping tufts follow the line of the jaw and upper lip.
     for(let i=0;i<12;i++){
       const x=.012+i*.013,k=i/12,z=-.188+.088*k*k;
       const y=-.145+.089*k**3-.008*sin(i*2.6);
       const len=.071+.028*sin(i*2.7)+(style===8?.037:0);
       strand(head,i%2?hair:blend(hair,lock,.48),i%3?lock:streak,[
         [x*s,y,z,.008],[(x+.009)*s,y-.019,z-.012,.018],
         [(x+.011)*s,y-.042,z-.016,.009],[(x-.014)*s,y-len,z+.009,.0003]
       ],.72,5,6);
     }
   }
 }
 if(cut)return;
 if(style===0||style===6||style===7||style===11){
   const dir=style===0||style===7?-1:1;
   // Fine flyaways split the smooth fringe above the eyes.
   for(let i=-4;i<=4;i++){
     const k=i/4,q=1-k*k,x=.171*k*dir,z=-.153-.089*q;
     strand(head,i%2?lock:hair,i%2?streak:lock,[
       [x*.8-.068*dir,.222+.076*q,-.077,.003],
       [x-.065*dir,.236+.097*q,z-.024,.014],
       [x+.022*dir,.122+.03*q,z-.029,.007],
       [x+(.051+.019*cos(i*3))*dir,(style===0?.099:.071)+.045*Math.abs(k)+.019*sin(i*2.6),z+.004,.0005]
     ],.54,9,6);
   }
 }
 if(style===0){
   for(const s of sides){
     tube(head,edge,s*.228,-.003,.012,.071,.063,.049,0,PI*.5);
     tube(head,trim,s*.255,-.003,.012,.047,.047,.014,0,PI*.5);
     tube(head,ink,s*.264,-.003,.012,.035,.035,.012,0,PI*.5);
   }
 }
 if(style===1){
   piping(head,.136,.264,.263,.053,.012,ink,edge);
   piping(head,.144,.274,.275,.013,.005,0xc953eb,0xffe8ff);
   for(const s of sides){
     for(let k=0;k<3;k++){
       box(head,ink,s*(.104+.043*k),.212-.017*k,-.227+.016*k,.029,.083,.019,-.54,s*-.34,s*.35);
       box(head,k?trim:pearl,s*(.104+.043*k),.212-.017*k,-.239+.016*k,.011,.063,.009,-.54,s*-.34,s*.35);
     }
     strand(head,edge,pad,[[s*.208,.083,-.072,.031],[s*.244,.106,-.081,.058],[s*.272,.238,.024,.028],[s*.277,.278,.094,.001]]);
     tube(head,trim,s*.283,.006,.014,.048,.048,.016,0,PI*.5);
   }
   box(head,ink,0,.163,-.269,.066,.054,.017,0,0,PI*.25);
   box(head,accent,0,.163,-.283,.037,.037,.008,0,0,PI*.25);
 }
 if(style===2){
   // Wrapped turban with a gold cord and pendant fringe.
   for(let k=0;k<3;k++)patch(head,35,5,(u,v)=>{
     const a=2*PI*(u-.5),r=.291-.013*k-.021*v+.013*sin(PI*v);
     const y=.124+k*.041+.074*v+.031*sin(a+k*.87);
     return [r*sin(a),y,-r*cos(a),blend(k%2?cloth:pad,trim,.84*sin(PI*v))];
   });
   for(const s of sides)for(let i=0;i<5;i++){
     const a=.61+i*.2;
     const y=.127+.031*sin(s*a);
     ball(head,trim,s*.29*sin(a),y-.008,-.29*cos(a),.011,.019,.011);
   }
 }
 if(style===3){
   piping(head,.15,.253,.249,.044,.006,edge,cloth);
   piping(head,.128,.256,.251,.008,.003,trim,pad);
   for(const s of sides){
     box(head,ink,.105*s,.145,-.227,.033,.058,.031,0,-s*.47);
     tube(head,ink,s*.269,-.014,.009,.084,.087,.041,0,PI*.5);
     tube(head,pad,s*.294,-.014,.009,.062,.062,.015,0,PI*.5);
     tube(head,edge,s*.305,-.014,.009,.043,.043,.011,0,PI*.5);
     for(let i=0;i<4;i++)box(head,pad,.149*s,.169+.019*i,-.187+i*.009,.069,.008,.012,-.41,-s*.57);
   }
 }
 if(style===0||style===3||style===11){
   strand(head,ink,steel,[[-.264,-.021,-.021,.011],[-.284,-.142,-.072,.008],[-.141,-.128,-.221,.008],[-.087,-.119,-.222,.009]]);
   ball(head,ink,-.087,-.119,-.222,.036,.02,.019);
   ball(head,accent,-.072,-.115,-.241,.009,.006,.004);
 }
 if(style===4){
   for(let i=0;i<39;i++){
     const a=-.81+i*.132,s=sin(a),c=cos(a),length=.045+.034*cos(2.64*i);
     strand(head,i%2?0xc8ddee:0xe4eff9,pearl,[
       [.237*c,.23*s,-.16,.02],[.265*c,.267*s,-.215,.046],
       [.301*c,.301*s,-.19,.029],[(.28+length)*c-.052*s,(.27+length)*s+.054*c,-.17,.006]
     ],.82,5,6);
   }
   piping(head,.119,.225,.252,.039,.007,0x516f93,0x91afcf,-.84,.84);
   for(let i=-4;i<=4;i++)box(head,pearl,.034*i,.122,-.262+.0028*i*i,.016,.016,.011,0,-.17*i,.785);
 }
 if(style===5){
   piping(head,.079,.251,.25,.026,.004,gold,trim);
   for(const s of sides){
     for(let i=0;i<5;i++){
       const x=.053*s+.044+s*.019*i;
       sweep(head,trim,x,.182+.003*i,-.266+1.79*x*x,.009,.024,.011,-s*.65);
     }
     for(let i=0;i<3;i++)box(head,trim,.151*s,.138+i*.023,-.217,.09,.009,.014,0,-s*.63,-s*.15);
   }
   box(head,trim,.044,.191,-.29,.084,.084,.009,0,0,.785);
   box(head,edge,.044,.191,-.297,.061,.061,.009,0,0,.785);
   box(head,pale,.044,.191,-.304,.036,.036,.008,0,0,.785);
 }
 if(style===6){
   for(let i=0;i<3;i++)box(head,trim,-.182,.129+i*.029,-.154,.075,.014,.021,0,.423,.45);
 }
 if(style===7){
   for(const s of sides){
     strand(hood,pad,trim,[[.224*s,-.214,-.171,.007],[.249*s,.138,-.154,.012],[.243*s,.339,-.161,.015],[0,.305,-.153,.011]],.83,13,7);
     for(let k=0;k<3;k++)box(hood,trim,s*.241,.079+.032*k,-.166,.034,.012,.011,0,-s*.27,-s*.44);
   }
 }
 if(style===8){
   for(const s of sides){
     for(let i=0;i<4;i++){
       const x=.033+.026*i;
       strand(head,hair,streak,[[s*x,.132,-.189,.009],[s*x,.211,-.251,.022],[s*(x+.032),.308,-.146,.021],[s*(x+.05),.251,.025,.001]]);
     }
   }
 }
 if(style===9){
   for(const s of sides)for(let i=0;i<15;i++){
     const a=i*2.4,x=.213*s+.104*cos(a),y=.224+.087*sin(a),z=-.057+.033*sin(i*4.2);
     strand(head,hair,i%3?lock:streak,[[x,y,z,.024],[x+.052,y+.054,z-.048,.022],[x-.037,y+.078,z-.073,.013],[x-.012,y+.02,z-.077,.002]],.86,6,6);
     if(i%4===0)ball(head,trim,x,y,z-.025,.012,.013,.012);
   }
 }
 if(style===10){
   for(let i=-3;i<=3;i++)for(let j=0;j<2;j++){
     const x=.055*i;
     strand(head,lock,j?streak:hair,[[x,.14,-.19+.006*i*i,.008],[x-.04,.307,-.188,.01],[x+.021,.306,.091,.007],[x,.181,.186,.002]],.68,7,6);
   }
   piping(head,.121,.229,.222,.029,.009,edge,trim);
   for(let i=-4;i<=4;i++)box(head,trim,.039*i,.122,-.234+.0037*i*i,.019,.019,.009,0,-.17*i,.785);
 }
}
