/* Eén beurtmodel voor lokale partijen en gekoppelde telefoons. Alleen d gaat naar de hele kamer. */
window.Festival=(()=>{
  const games=new Map(), stage=()=>document.getElementById('game-stage');
  const room=()=>Boolean(window.roomEngine?.connected && window.liveRoom?.code);
  const host=()=>!room()||window.roomSession.isHost;
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
  const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const range=n=>Array.from({length:n},(_,i)=>i);
  const btn=(label,op,value='',style='',off=false)=>`<button type="button" class="fp-btn ${style}" data-op="${op}" data-v="${esc(value)}" ${off?'disabled':''}>${label}</button>`;
  const name=i=>esc(state.players[i]?.name||'Speler '+(i+1));
  const person=i=>d?.ai&&i===1?'🤖 Computer':`${esc(state.players[i]?.avatar)} ${name(i)}`;
  const uid=i=>window.upgradeTurnUid(i);
  const live=()=>d&&state.currentGameId===d.id&&document.getElementById('game-screen').classList.contains('active');
  let d=null, secrets, priv, temp={}, busy=false, failed=false, beforeLeave, generation=0, stopEffect;
  function register(id,game){
    games.set(id,game);
    UPGRADED_GAME_IDS.push(id);
    PRIVATE_ROOM_GAME_IDS.push(id);
  }
  function check(id){
    const game=games.get(id), n=state.players.length;
    const min=game.min||2;
    if(n<min||n>(game.max||Infinity)){
      showToast(game.max?`Kies ${min} tot ${game.max} spelers via Spelers.`:`Voeg eerst minstens ${min} spelers toe.`);return false;
    }
    return true;
  }
  function finish(data,winners,title,detail=''){
    const unique=[...new Set(winners)];
    if(state.mode!=='drank')for(const i of unique)state.players[i].score=(Number(state.players[i].score)||0)+1;
    data.result={winners:unique,title,detail};
    if(unique.length&&data.id!=='tijdbom')Playfield.celebrate();
    data.cover=false;
  }
  function setup(id,rev,round){
    stopEffect?.();stopEffect=null;
    const game=games.get(id);
    d={id,rev,round,turn:0,n:Math.min(game.limit||Infinity,state.players.length),epoch:window.roomEngine?.gameEpoch||0};
    d.roster=range(d.n).map(uid);
    secrets={seats:[]};temp={};priv=null;failed=false;busy=false;
    game.init(d,secrets);
    state.turnIndex=d.turn;
  }
  function start(id){
    generation++;
    setup(id,0,1);
    if(room())busy=true;
    render();
  }
  const version=()=>d?d.epoch+'-'+d.id+'-'+d.rev:null;
  const snapshot=()=>d?{id:d.id,serialized:JSON.stringify(d)}:null;
  const ownsTurn=()=>!room()||uid(d.turn)===window.roomEngine.authUid&&(host()?window.roomSession.hostParticipates:window.roomSession.myParticipates!==false);
  const canAct=()=>live()&&!busy&&!failed&&!d.result&&ownsTurn()&&!(d.ai&&d.turn===1)&&
    (host()||priv?.version===version())&&(!d.cover||room()||temp.shown);
  function cleanup(){stopEffect?.();stopEffect=null;}
  function leave(){
    cleanup();generation++;
    if(host()&&room()&&d&&state.currentGameId===d.id){
      const r=window.roomEngine;
      beforeLeave=Promise.resolve(r.turnWriteQueue).catch(()=>{}).then(()=>r.prepareGameStart()).catch(()=>{});
    }
    d=null;secrets=null;priv=null;temp={};
  }
  function render(){
    if(!live())return;
    cleanup();
    const game=games.get(d.id), can=canAct(), actor=ownsTurn(), container=stage();
    const p=(host()?secrets.seats[d.turn]:priv?.seat)||{};
    const hidden=d.cover&&!d.result&&!can;
    const wait=busy?'Even wachten…':!actor?'Wacht op '+name(d.turn):'Beurt ophalen…';
    let body;
    if(failed)body=`<h2>Delen is niet gelukt</h2>${btn('Opnieuw proberen','retry','','main')}`;
    else if(hidden&&game.cover)body=game.cover(d,room()?wait:null);
    else if(hidden){
      body=`<div class="fp-lock"><b>🔒</b><h2>${person(d.turn)}</h2>${room()?`<p>${wait}</p>`:`<p>Geef het scherm aan ${name(d.turn)}.</p>${btn('Toon mijn beurt','show','','main')}`}</div>`;
    }else{
      body=game.view(d,can?p:{},temp,can);
      if(d.result){
        const {title,detail,winners}=d.result;
        body+=`<section class="fp-result" role="status"><div class="end-medal">${Spotlight.art(winners.length?'prijs':d.id)}</div><h2>${esc(title)}</h2>${detail?`<p>${esc(detail)}</p>`:''}
          ${winners.length?`<strong>${winners.map(person).join(' · ')} · ${state.mode==='drank'?'1 slok uitdelen':'+1 punt'}</strong>`:''}
          ${host()?btn('Opnieuw spelen','again','','main'):'De spelleider kiest de volgende ronde.'}</section>`;
      }
    }
    container.innerHTML=`<div class="fp" data-pack="${d.id}">
      <header><span>${d.result?'Uitslag':person(d.turn)}</span><b>${esc(d.label||'Ronde '+d.round)}</b></header>
      <section class="fp-panel">${body}</section>
      ${!hidden&&!can&&!d.result&&!failed?`<div class="fp-note" role="status">${d.ai?'De computer denkt…':wait}</div>`:''}</div>`;
    const root=container.firstElementChild;
    root.onclick=e=>{
      const b=e.target.closest('button[data-op]');
      if(!b||b.disabled)return;
      const {op,v}=b.dataset;
      if(op==='show'&&!room()){temp.shown=true;return render();}
      if(op==='retry'&&host())return publish();
      if(op==='again'&&d.result&&host()&&!busy){
        setup(d.id,d.rev+1,d.round+1);return publish();
      }
      if(!canAct())return;
      if(game.local?.(d,p,temp,op,v,root))return;
      act(op,v);
    };
    if(!hidden&&!failed){
      stopEffect=game.mount?.(d,can?p:{},temp,can,root);
      if(!can)root.querySelectorAll('button[data-op]:not([data-op=again]),input,textarea,select').forEach(el=>el.disabled=true);
    }
    if(d.result)container.scrollTop=0;
  }
  // Sleutels en de huidige hand gaan uitsluitend naar de actieve telefoon.
  const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  const base64=a=>{let s='';for(const b of new Uint8Array(a))s+=String.fromCharCode(b);return btoa(s);};
  async function sendSeat(){
    const to=uid(d.turn), r=window.roomEngine;
    if(!room()||!to||to===r.authUid)return;
    const key=base64(crypto.getRandomValues(new Uint8Array(32)));
    secrets.key=key;
    await r.writePrivate(to,{gameId:d.id,version:version(),gameEpoch:d.epoch,key,seat:JSON.stringify(secrets.seats[d.turn]||{})});
  }
  async function beforePublish(){
    const now=d;
    try{await sendSeat();}finally{if(d===now){busy=false;render();}}
  }
  function publish(){
    const sameHand=temp.shown&&state.turnIndex===d.turn&&d.cover;
    state.turnIndex=d.turn;temp={shown:sameHand};failed=false;
    if(!room())return render();
    busy=true;render();
    const now=d,r=window.roomEngine,stamp=generation;
    const task=(async()=>{
      await sendSeat();
      if(now!==d||generation!==stamp||!r.connected||r.gameEpoch!==d.epoch)return;
      const playersSnapshot=state.players.map(({uid,name,avatar,score})=>({uid:uid||null,name,avatar:avatar||'🦁',score:Number(score)||0}));
      await r.write({gameData:snapshot(),turnIndex:d.turn,turnNumber:++r.turnNumber,turnUid:uid(d.turn),playersSnapshot,privateHandsVersion:version()});
    })().catch(()=>{if(now===d)failed=true;}).finally(()=>{
      if(now===d&&generation===stamp){busy=false;render();}
      if(r.turnWriteQueue===task)r.turnWriteQueue=null;
    });
    r.turnWriteQueue=task;return task;
  }
  function receive(data,privateData){
    if(!room()||host()||data?.id!==state.currentGameId||!data.serialized)return;
    const next=JSON.parse(data.serialized);
    if(next.epoch!==window.roomEngine.gameEpoch)return;
    const same=d?.id===next.id&&d.epoch===next.epoch;
    if(same&&next.rev<d.rev)return;
    const key=next.epoch+'-'+next.id+'-'+next.rev;
    const valid=privateData?.version===key;
    if(same&&next.rev===d.rev&&(!valid||priv?.version===key))return;
    d=next;temp={};failed=false;busy=false;state.turnIndex=d.turn;
    priv=valid?{...privateData,seat:JSON.parse(privateData.seat||'{}')}:null;
    render();
  }
  function advance(op,v){
    if(!live()||!host()||busy||d.result||failed)return;
    if(!games.get(d.id).play(d,secrets,op,v))return;
    d.rev++;publish();
  }
  async function act(op,v){
    if(!canAct())return;
    if(host())return advance(op,v);
    if(!window.crypto?.subtle)return showToast('Open de QR-kamer via HTTPS voor privébeurten.');
    const stamp=version();
    try{
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const key=await crypto.subtle.importKey('raw',bytes(priv.key),'AES-GCM',false,['encrypt']);
      const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify([op,v])));
      if(stamp===version())await window.roomEngine.submitAction({type:'upgrade',payload:{stamp,iv:base64(iv),body:base64(body)}});
    }catch{showToast('Verzenden mislukt. Probeer het nog eens.');}
  }
  async function remote(a){
    if(!live()||!room()||!host()||a?.stamp!==version()||busy||!secrets.key||typeof a.body!=='string'||a.body.length>250000)return;
    try{
      const key=await crypto.subtle.importKey('raw',bytes(secrets.key),'AES-GCM',false,['decrypt']);
      const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(a.iv)},key,bytes(a.body));
      const [op,v]=JSON.parse(new TextDecoder().decode(raw));
      if(a.stamp===version()&&typeof op==='string'&&op!=='land'&&op!=='time')advance(op,v);
    }catch{showToast('Beurt niet ontvangen. Laat de speler opnieuw proberen.');}
  }
  return {register,has:id=>games.has(id),check,start,leave,active:()=>!!d,waitForLeave:()=>beforeLeave,receive,version,snapshot,beforePublish,remote,
    host,room,render,act,advance,finish,btn,esc,person,name,range,shuffle,rosterChanged(){
      if(live()&&host()&&d.roster.some((v,i)=>uid(i)!==v)){
        showToast('De spelersgroep is gewijzigd. Start opnieuw met je huidige spelers.');showScreen('hub-screen');
      }
    }};
})();
