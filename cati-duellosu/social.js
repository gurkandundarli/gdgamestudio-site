import {apiURL} from './endpoint.js';

const socialText=(tr,en)=>document.documentElement.lang==='en'?en:tr;
const socialMessages={
  unknown:['Bu kimlikte oyuncu bulunamadı.','No player has this friend ID.'],
  self:['Kendi kimliğini kullanamazsın.','You cannot use your own ID.'],
  unauthorized:['Profilini yeniden aç ve tekrar dene.','Reopen your profile and try again.'],
  friend:['Önce arkadaşlık isteğini kabul edin.','Accept the friend request first.'],
  invalid:['Kodu kontrol et.','Check your code.'],
  full:['Oda dolu veya maç başladı.','The room is full or play has started.'],
  limit:['Arkadaş listesi dolu.','The friends list is full.'],
  expired:['Oda kapandı.','The room has closed.'],
  not_found:['Bu kodla oda bulunamadı.','No room found with that code.'],
  offline:['Bağlantını kontrol edip tekrar dene.','Check your connection and try again.']
};
export function createSocial({enter,account,loadout,beep,quick}){
  const t=socialText;
  function el(tag,text,css){
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(css)node.className=css;
    return node;
  }
  const box=el('dialog',null,'socialBox'),head=el('div',null,'socRow'),
    title=el('h2'),tabs=el('nav'),content=el('div',null,'socBody'),notice=el('div',null,'socNotice');
  title.id='socialTitle';box.setAttribute('aria-labelledby',title.id);
  notice.setAttribute('role','status');
  document.body.append(box);box.append(head,tabs,content,notice);
  let page,session=0,pending=false,profile,data,refresh,watch,existing,mode,linksBox;
  let selected=new Set();
  function button(text,run,css=''){
    const b=el('button',text,css);
    b.type='button';
    b.onclick=()=>{beep?.();run()};
    return b;
  }
  const close=button('×',()=>box.close(),'socClose');
  head.append(title,close);
  box.addEventListener('close',()=>{session++;clearTimeout(refresh);clearTimeout(watch)});
  box.addEventListener('cancel',e=>{if(pending)e.preventDefault()});
  box.addEventListener('click',e=>{
    if(e.target!==box||pending)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
  });
  async function post(op,extra={}){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7500);
    try{
      const res=await fetch(apiURL('/api/social'),{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({op,key:op==='watch'?undefined:profile?.key,...extra}),cache:'no-store',signal:controller.signal});
      const result=await res.json();
      if(!res.ok)throw new Error(result.error);
      return result;
    }finally{clearTimeout(timer)}
  }
  const current=n=>n===session&&box.open;
  function error(e){
    notice.textContent=t(...(socialMessages[e.message]||socialMessages.offline));
  }
  function lock(value){
    pending=value;close.disabled=value;content.inert=tabs.inert=value;
    box.toggleAttribute('data-working',value);
  }
  async function run(fn){
    if(pending)return;
    const n=++session;
    clearTimeout(refresh);clearTimeout(watch);
    lock(true);notice.textContent=t('Bağlanıyor…','Connecting…');
    try{
      const message=await fn();
      if(current(n))notice.textContent=message||'';
    }catch(e){if(current(n))error(e)}
    finally{
      if(current(n)){lock(false);poll(n)}
      else lock(false);
    }
  }
  function poll(n){
    if(page!=='friends'||!data)return;
    refresh=setTimeout(async()=>{
      if(!current(n))return;
      try{
        const newer=await post('list');
        if(!current(n))return;
        if(JSON.stringify(data)!==JSON.stringify(newer)){
          data=newer;renderContacts();
        }
      }catch{}
      if(current(n))poll(n);
    },4500);
  }
  function codeForm(label,size,action,submit){
    const form=el('form'),input=el('input');
    input.setAttribute('aria-label',label);input.placeholder=label;input.autocomplete='off';
    input.autocapitalize='characters';input.spellcheck=false;
    input.oninput=()=>{
      if(page==='watch'){clearTimeout(watch);notice.textContent=''}
      input.value=input.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,size);
    };
    const b=button(action,()=>{},'socGold');b.type='submit';
    form.append(input,b);
    form.onsubmit=e=>{
      e.preventDefault();
      if(input.value.length!==size){notice.textContent=t(...socialMessages.invalid);input.focus();return}
      submit(input.value,input);
    };
    return form;
  }
  function go(room){box.close();enter({code:room.code,token:room.token})}
  function join(code){run(async()=>go(await post('join',{code,loadout:loadout()})))}
  function contact(op,tag,input){
    run(async()=>{
      data=await post(op,{tag});
      if(input)input.value='';
      renderContacts();
      if(op==='add')return data.links.find(r=>r.tag===tag)?.received?
        t('Artık arkadaşsınız.','You are now friends.'):t('İstek gönderildi.','Request sent.');
    });
  }
  function identity(link){
    const label=el('div',link.name,'socName');
    label.append(el('small',link.country+'  ·  '+link.tag));
    return label;
  }
  function renderContacts(){
    linksBox.replaceChildren();
    for(const r of data.links){
      if(r.code){
        const row=el('div',null,'socRow socInvite');
        row.append(identity(r),button((r.mode==='team'?'2v2':'1v1')+t(' KATIL',' JOIN'),()=>join(r.code),'socGold'),
          button(t('Geç','Dismiss'),()=>contact('decline',r.tag)));
        linksBox.append(row);
      }
    }
    if(!data.links.length)linksBox.append(el('p',t('Kimliğini paylaş. Gelen istekler ve maç davetleri burada görünür.',
      'Share your ID. Friend requests and match invitations appear here.')));
    for(const r of data.links){
      const row=el('div',null,'socRow socContact');
      row.append(identity(r));
      if(r.sent && r.received){
        row.append(button(t('Davet et','Invite'),()=>{
          selected=new Set([r.tag]);show('team');
        }));
        const remove=button(t('Sil','Remove'),()=>{
          const yes=button(t('Onayla','Confirm'),()=>contact('remove',r.tag),'socRed');
          const no=button(t('Vazgeç','Cancel'),renderContacts);
          row.replaceChildren(identity(r),yes,no);
        },'socQuiet');
        row.append(remove);
      }else if(r.received){
        row.append(button(t('Kabul et','Accept'),()=>contact('add',r.tag),'socGold'),
          button(t('Reddet','Decline'),()=>contact('remove',r.tag)));
      }else{
        row.append(el('small',t('Bekliyor','Pending')),button(t('İptal','Cancel'),()=>contact('remove',r.tag)));
      }
      linksBox.append(row);
    }
  }
  function friends(){
    const row=el('div',null,'socRow socID'),tag=el('strong',data.tag);
    row.append(el('span',t('Arkadaş kimliğin','Your friend ID')),tag,button(t('Kopyala','Copy'),async()=>{
      try{await navigator.clipboard.writeText(data.tag);notice.textContent=t('Kopyalandı.','Copied.')}
      catch{notice.textContent=t('Kimliğin ','Your ID is ')+data.tag}
    }));
    linksBox=el('div',null,'socContacts');
    content.replaceChildren(row,codeForm(t('Arkadaş kimliği • 8 hane','Friend ID • 8 characters'),8,t('EKLE','ADD'),
      (tag,input)=>contact('add',tag,input)),linksBox);
    renderContacts();
  }
  function privateRoom(){
    const team=mode==='team',max=team?3:1;
    const options=el('div',null,'socOptions');
    for(const [k,label] of [['team','2v2'],['friend','1v1']]){
      const b=button(label,()=>{
        mode=k;
        if(k==='friend')selected=new Set([...selected].slice(0,1));
        privateRoom();
      },k===mode?'socActive':'');
      b.setAttribute('aria-pressed',String(k===mode));options.append(b);
    }
    content.replaceChildren();
    if(!existing){
      content.append(options);
      if(quick){
        content.append(button(t('HIZLI EŞLEŞME','QUICK MATCH'),()=>{
          box.close();quick({mode:team?'team':'classic'});
        },'socGold socQuick'));
        content.append(el('p',team?
          t('Tek başına veya arkadaşınla katıl. Sırayla oynayın, canı ve siperi paylaşın. 5 saniyede boş kalan yerlere botlar katılır.',
            'Join solo or with a friend. Take turns and share health and cover. Bots fill empty spots after 5 seconds.'):
          t('5 saniye içinde rakip bulunmazsa botla oynarsın.',
            'If no opponent joins in 5 seconds, you’ll face a bot.')));
      }
      if(team&&quick){
       const pair=code=>{box.close();quick({mode:'pair',party:code})};
       content.append(el('h3',t('AYNI TAKIMDA OYNA','PARTY UP'),'socPrivate'),
        button(t('GRUP KODU AL','GET PARTY CODE'),()=>pair(null),'socGroup'),
        codeForm(t('Grup kodu • 8 hane','Party code • 8 characters'),8,t('KATIL','JOIN'),pair));
      }
      content.append(el('h3',t('ÖZEL ODA','PRIVATE ROOM'),'socPrivate'),
        codeForm(t('Oda kodu • 6 hane','Room code • 6 characters'),6,t('KATIL','JOIN'),join));
    }else content.append(el('p',t('Oda ','Room ')+existing.code));
    const mutual=data.links.filter(r=>r.sent&&r.received);
    selected=new Set(mutual.filter(r=>selected.has(r.tag)).map(r=>r.tag));
    const submit=button('',()=>run(async()=>{
      const tags=[...selected];
      if(existing){
        await post('invite',{tags,token:existing.token,code:existing.code});
        box.close();return;
      }
      go(await post('create',{tags,mode,loadout:loadout()}));
    }),existing||!quick?'socGold socWide':'socWide');
    function update(){
      submit.disabled=!!existing&&!selected.size;
      submit.textContent=existing?t('DAVET ET','INVITE'):selected.size?
        t('ODA KUR VE DAVET ET','CREATE AND INVITE')+' ('+selected.size+')':
        (team?'2v2':'1v1')+t(' ODA KUR',' CREATE ROOM');
    }
    if(mutual.length){
      const choices=el('div',null,'socChoices');
      for(const r of mutual){
        const b=button('',()=>{
          if(selected.has(r.tag))selected.delete(r.tag);
          else if(selected.size<max)selected.add(r.tag);
          else {notice.textContent=t('En fazla ','Invite up to ')+max+t(' arkadaş davet edebilirsin.',' friends.');return}
          notice.textContent='';mark();update();
        });
        const tick=el('span');
        function mark(){
          tick.textContent=selected.has(r.tag)?'✓':'+';
          b.setAttribute('aria-pressed',String(selected.has(r.tag)));
        }
        b.append(identity(r),tick);mark();choices.append(b);
      }
      content.append(choices);
    }
    update();content.append(submit);
  }
  function watchMatch(code){
    run(async()=>{
      const n=session;
      const result=await post('watch',{code});
      if(!result.waiting){go(result);return}
      watch=setTimeout(()=>{if(current(n))watchMatch(code)},2800);
      return t('Oyuncular bekleniyor. Maç başlayınca izlemeye katılacaksın.',
        'Waiting for players. You will join when play starts.');
    });
  }
  function show(next){
    page=next;session++;clearTimeout(refresh);clearTimeout(watch);notice.textContent='';
    content.replaceChildren();content.scrollTop=0;tabs.replaceChildren();
    const nav=[['friends',t('Arkadaşlar','Friends')],['team',t('Takım 2v2','Team 2v2')],['watch',t('İzle','Watch')]];
    tabs.hidden=!!existing;
    if(!existing)for(const [k,label] of nav){
      const b=button(label,()=>show(k),k===page?'socActive':'');
      b.setAttribute('aria-pressed',String(k===page));tabs.append(b);
    }
    if(page==='watch'){
      content.append(el('p',t('Özel bir maçı tribünden izle. Oda sahibinin 10 haneli izleyici kodunu gir.',
        'Watch a private match. Enter the host’s 10-character spectator code.')),
        codeForm(t('İzleyici kodu','Spectator code'),10,t('İZLE','WATCH'),watchMatch));
      return;
    }
    const render=()=>page==='team'?privateRoom():friends();
    if(data){render();poll(session);return}
    run(async()=>{
      try{
        const result=await account();
        profile=result?.profile||result;
        data=await post('list');render();
      }catch(e){
        content.replaceChildren(button(t('Tekrar dene','Retry'),()=>show(page)));
        throw e;
      }
    });
  }
  function open(next='friends',room=null){
    if(box.open)return;
    data=null;profile=null;existing=room;mode=room?.mode||'team';selected=new Set();
    title.textContent=t('SOSYAL','SOCIAL');
    close.setAttribute('aria-label',t('Kapat','Close'));
    box.showModal();show(room?'team':next);
  }
  return {open};
}
