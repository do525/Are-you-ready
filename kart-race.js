/* Eén race op de spelleider. De oefenstand gebruikt dezelfde baan en fysica zonder kamer. */
(()=>{
  const {tracks,types,LAPS,grid,ordered,clamp,tick}=Circuits;
  const {paint,preview,asset}=KartArt;
  const saved=(key,fallback=0)=>{
    try{return localStorage.getItem('ayr-kart-'+key)??fallback;}catch{return fallback;}
  };
  const save=(key,value)=>{try{localStorage.setItem('ayr-kart-'+key,value);}catch{}};
  const valid=(n,max,fallback=0)=>Number.isInteger(n)&&n>=0&&n<max?n:fallback;
  const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const time=s=>{
    const cs=Math.round(s*100);
    return Math.floor(cs/6000)+':'+(cs%6000/100).toFixed(2).padStart(5,'0');
  };
  const names=['Leeuw','Vos','Panda','Kikker','Tijger','Eenhoorn','Octopus','Draak','Wolf','Koala','Aap','Varken','Koe','Pinguïn','Uil','Haai','Dino','Robot','Spook','Alien','Cowboy','Ninja','Tovenaar','Held','Hond','Kat','Hamster','Konijn','Beer','Adelaar'];
  const head=i=>`<span class="nr-head" aria-hidden="true" style="--face-x:${(i%5)*200/9}%;--face-y:${Math.floor(i/5)*20}%"></span>`;
  const raceId=()=>Date.now()+'-'+Math.random().toString(36).slice(2);
  const write=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  let active=null;
  function stop(){
    if(!active)return;
    active.dead=true;cancelAnimationFrame(active.frame);active.cleanup?.();
    active.dialog?.remove();active=null;
  }
  function practice(){
    if(window.roomEngine?.connected||state.currentGameId!=='kartRace')return;
    document.getElementById('active-game-title').textContent=GAMES.find(g=>g.id==='kartRace').title.toUpperCase();
    showScreen('game-screen');mountKartRace(true);
  }
  function mountKartRace(local=false){
    local=local===true;
    const stage=document.getElementById('game-stage'),room=window.roomEngine;
    if(!stage||(!local&&!room?.connected))return;
    if(active&&!active.dead&&active.epoch===room.gameEpoch&&active.canvas.isConnected&&active.local===local)return;
    stop();
    const host=local||Boolean(window.roomSession.isHost),uid=local?'practice':room.authUid;
    const me=local?state.players[0]:state.players.find(p=>p.uid===uid);
    const participates=()=>local||(host?!!window.roomSession.hostParticipates:window.roomSession.myParticipates!==false);
    const nickname=String((local?saved('name',''):null)||me?.name||(host?roomSession.hostName:roomSession.myPlayerName)||'Speler 1').slice(0,24);
    const ownAvatar=Math.max(0,AVATARS.indexOf(me?.avatar));
    const choice={kart:valid(+saved('kart'),types.length),driver:local?valid(+saved('driver',ownAvatar),names.length,ownAvatar):ownAvatar,name:nickname};
    stage.innerHTML=`<div class="nr-wrap" data-phase="lobby">
      <section class="nr-lobby"></section>
      <section class="nr-live" hidden>
        <div class="nr-view">
          <canvas aria-label="Racebaan"></canvas>
          <div class="nr-hud"><strong class="nr-number"></strong><span class="nr-lap"></span><span class="nr-timer"></span></div>
          <div class="nr-speed"></div><div class="nr-tank"><b>⚡ TURBO</b><i></i></div>
          ${RaceControls.glass}
          <div class="nr-overlay"></div><div class="nr-hint"></div>
        </div>
        <div class="nr-foot">
          <div class="nr-board"></div>
          <div class="kart-controls" hidden>
            <div class="kart-steer"><button data-key="left" aria-label="Links sturen">❮</button><button data-key="right" aria-label="Rechts sturen">❯</button></div>
            ${RaceControls.wheel}
            <div class="kart-pedals"><button data-key="brake">Rem</button><button data-key="drift">Drift</button><button data-key="boost">⚡ Turbo</button><button data-key="gas">Gas</button></div>
          </div>
          <div class="kart-motion" hidden><button data-switch></button><button data-auto aria-pressed="true">Auto-gas aan</button><button data-tilt-toggle>Kantel om te sturen</button><button data-tilt-center hidden>Kalibreren</button><span data-tilt-status></span></div>
          <small class="nr-keyhelp">← → sturen · ↓ rem · ↑ gas · G stoppen, dan G vasthouden om te drinken · Shift drift · spatie turbo</small>
        </div>
      </section>
      <div class="nr-status" role="status"></div>
    </div>`;
    const wrap=stage.querySelector('.nr-wrap'),canvas=wrap.querySelector('canvas'),find=q=>wrap.querySelector(q);
    const status=find('.nr-status'),overlay=find('.nr-overlay'),lobby=find('.nr-lobby'),controls=find('.kart-controls'),board=find('.nr-board');
    const run={local,epoch:room.gameEpoch,dead:false,canvas,host,uid,selected:valid(+saved('track'),tracks.length),snap:null,received:0,
      keys:{},inputs:{},seq:Date.now(),lastError:0,lastIO:0,lastTick:0,carry:0,auto:saved('pedals')!=='on',choices:{},ready:false,phase:'',viewId:'',lastCount:0};
    active=run;wrap.dataset.local=String(local);
    run.steering=saved('steering')==='wheel'?'wheel':'arrows';
    const glass=find('.nr-glass'),paintGlass=RaceControls.gauge(glass);
    const wheel=RaceControls.connectWheel(find('.nr-wheel'),value=>{run.axis=value;refreshKeys();});
    function steeringMode(mode){
      run.steering=mode;wrap.dataset.control=mode;
      for(const b of wrap.querySelectorAll('[data-steering]'))b.setAttribute('aria-pressed',String(b.dataset.steering===mode));
      write(find('[data-switch]'),mode==='wheel'?'⇄ Pijltjes':'⇄ Stuur');
    }
    function chooseMode(mode){
      stopTilt();clearKeys();steeringMode(mode);save('steering',mode);
      Playfield.cue('move');
    }
    find('[data-switch]').onclick=()=>chooseMode(run.steering==='wheel'?'arrows':'wheel');
    steeringMode(run.steering);
    const endpoint=(path) => room.roomBaseRef + '/kartRace' + (path ? '/' + path : '') + '.json?auth=' + encodeURIComponent(room.authToken);
    async function request(path, method='GET', value) {
      await room.authenticate();
      const response=await roomFetch(endpoint(path), { method, cache:'no-store', ...(value === undefined ? {} : {headers:{'Content-Type':'application/json'},body:JSON.stringify(value)}) }, 4500);
      if (!response.ok) throw new Error('Raceverbinding geweigerd (' + response.status + ')');
      return response.json();
    }
    function connectionError() {
      if (!run.dead && Date.now()-run.lastError > 5000) { run.lastError=Date.now(); status.textContent='Verbinding herstellen…'; }
    }
    const keyMap={ ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', ArrowUp:'gas', KeyW:'gas', ArrowDown:'brake', KeyS:'brake', ShiftLeft:'drift',ShiftRight:'drift',KeyX:'drift',Space:'boost', KeyB:'boost',KeyG:'glass' };
    const pointers=new Map();
    const motion=wrap.querySelector('.kart-motion'), tiltToggle=motion.querySelector('[data-tilt-toggle]'), tiltCenter=motion.querySelector('[data-tilt-center]'), tiltStatus=motion.querySelector('[data-tilt-status]');
    let tiltEnabled=false, tiltPending=false, tiltDirection=0;
    function refreshKeys() {
      const next={left:false,right:false,gas:false,brake:false,boost:false,drift:false,drink:false,
        stop:!!run.stopWanted,steer:run.steering==='wheel'?run.axis||0:0};
      Object.values(run.keyboard || {}).forEach(k => { next[k]=true; });
      pointers.forEach(k => { next[k]=true; });
      next.resume=!!run.resume;
      next.gas=next.gas||run.auto||next.resume;
      if(tiltEnabled && tiltDirection<0)next.left=true;
      if(tiltEnabled && tiltDirection>0)next.right=true;
      run.keys=next;
      wheel.showKeys(Number(next.right)-Number(next.left));
      controls.querySelectorAll('button[data-key]').forEach(b=>b.classList.toggle('pressed',!!next[b.dataset.key]&&(b.dataset.key!=='gas'||!run.auto||next.resume)));
    }
    run.keyboard={};
    function press(key){
      const car=run.snap?.cars?.find(c=>c.uid===uid);
      if(key==='glass'){
        if(!car?.glass||car.finish||car.dnf||run.phase!=='racing')return;
        if(car.parked)return 'drink';
        run.stopWanted=true;run.resume=false;
        return 'stop';
      }
      if(key==='gas'&&car?.parked&&!car.blocked)run.resume=true;
      return key;
    }
    const keyDown=e=>{
      const key=keyMap[e.code];
      if(!key||run.dead||controls.hidden||!['racing','countdown'].includes(run.phase))return;
      e.preventDefault();
      if(e.repeat||run.keyboard[e.code])return;
      const k=press(key);
      if(k){run.keyboard[e.code]=k;refreshKeys();}
    };
    const keyUp=e=>{ if (run.keyboard[e.code]) { delete run.keyboard[e.code]; refreshKeys(); } };
    const clearKeys=()=>{
      run.keyboard={};pointers.clear();tiltDirection=0;
      run.stopWanted=run.resume=false;wheel.reset();
    };
    function stopTilt(){if(tiltEnabled || tiltPending)window.PhoneMotion?.stop();tiltEnabled=false;tiltPending=false;tiltDirection=0;tiltToggle.textContent='📱 Kantel om te sturen';tiltCenter.hidden=true;tiltStatus.textContent='';refreshKeys();}
    tiltToggle.onclick=async()=>{
      if(tiltEnabled || tiltPending){stopTilt();return;}
      if(!window.PhoneMotion){tiltStatus.textContent='Sensor niet beschikbaar.';return;}
      tiltPending=true;
      const ok=await window.PhoneMotion.start({onTilt:({x})=>{
        if(!tiltEnabled)return;
        const dir=x>.18?1:x<-.18?-1:0;
        if(dir!==tiltDirection){tiltDirection=dir;refreshKeys();}
      },onUnavailable:message=>{stopTilt();tiltStatus.textContent=message;}});
      if(!tiltPending)return;
      tiltPending=false;tiltEnabled=ok;
      if(ok){tiltToggle.textContent='Kantelbediening uit';tiltCenter.hidden=false;tiltStatus.textContent='Houd je telefoon recht voor kalibratie.';}
    };
    tiltCenter.onclick=()=>{window.PhoneMotion?.recenter();tiltDirection=0;refreshKeys();tiltStatus.textContent='Opnieuw gekalibreerd.';};
    window.addEventListener('keydown',keyDown); window.addEventListener('keyup',keyUp); window.addEventListener('blur',clearKeys);
    document.addEventListener('visibilitychange',clearKeys);
    // Een laag motorgeluid met een toonhoogte die de snelheid volgt.
    let engine;
    function silence(){
      if(!engine)return;
      engine.tone.stop();engine.tone.disconnect();engine.filter.disconnect();engine.volume.disconnect();engine=null;
    }
    function motor(car){
      if(!state.soundOn||document.hidden||car.finish||car.dnf||car.speed<1){silence();return;}
      if(typeof audioCtx==='undefined'||!audioCtx||audioCtx.state!=='running')return;
      if(!engine){
        const tone=audioCtx.createOscillator(),filter=audioCtx.createBiquadFilter(),volume=audioCtx.createGain();
        tone.type='sawtooth';filter.type='lowpass';volume.gain.value=0;
        tone.connect(filter);filter.connect(volume);volume.connect(Playfield.output());tone.start();
        engine={tone,filter,volume};
      }
      const time=audioCtx.currentTime;
      engine.tone.frequency.setTargetAtTime(38+car.speed*1.65+(car.speed%11)*1.6,time,.074);
      engine.filter.frequency.setTargetAtTime(car.turbo||car.push?485:220,time,.09);
      engine.volume.gain.setTargetAtTime(car.turbo?.035:.021,time,.12);
    }
    const hide=()=>{if(document.hidden)silence();};
    document.addEventListener('visibilitychange',hide);
    run.cleanup=()=>{ silence();document.removeEventListener('visibilitychange',hide);stopTilt(); window.removeEventListener('keydown',keyDown); window.removeEventListener('keyup',keyUp); window.removeEventListener('blur',clearKeys); document.removeEventListener('visibilitychange',clearKeys); };
    for(const b of [...controls.querySelectorAll('button[data-key]'),glass]){
      b.addEventListener('pointerdown',e=>{
        if(e.button!==0||controls.hidden)return;
        e.preventDefault();
        const key=press(b===glass?'glass':b.dataset.key);
        if(!key)return;
        b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,key);refreshKeys();
      });
      const up=e=>{if(pointers.delete(e.pointerId))refreshKeys();};
      b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
    }
    const auto=find('[data-auto]');
    function showPedals(){
      find('[data-pedals]')?.setAttribute('aria-pressed',String(!run.auto));
      auto.setAttribute('aria-pressed',String(run.auto));
      write(auto,'Auto-gas '+(run.auto?'aan':'uit'));
    }
    function togglePedals(){
      run.auto=!run.auto;
      save('pedals',run.auto?'off':'on');
      if(run.auto)press('gas');
      showPedals();refreshKeys();
    }
    auto.onclick=togglePedals;
    showPedals();
    function roster(){
      if(local)return [
        {uid,...choice,name:choice.name.trim()||nickname},
        ...['Nova','Mo','Pip'].map((name,i)=>({name,uid:'cpu'+i,bot:true,skill:[.98,.8,.68][i],driver:([1,3,2][i]+choice.driver)%30,kart:(choice.kart+1+i)%6}))
      ];
      return state.players.map((p,i)=>{
        const id=p.uid||(host&&p.name===roomSession.hostName?uid:null);
        const info=id===uid?choice:run.choices[id];
        return {uid:id,name:String(p.name||'Rijder').slice(0,24),kart:valid(info?.kart,6,i%6),driver:valid(info?.driver,30,Math.max(0,AVATARS.indexOf(p.avatar))),ready:id===uid?host||run.ready:!!info?.ready};
      }).filter(p=>p.uid&&(p.uid!==uid||participates()));
    }
    function selectDriver(){
      if(run.dialog?.open)return;
      const dialog=document.createElement('dialog');
      run.dialog=dialog;dialog.className='nr-picker';
      dialog.setAttribute('aria-label','Kies een figuurtje');
      dialog.innerHTML=`<header><h2>Kies je figuurtje</h2><button aria-label="Sluiten">×</button></header>
        <div>${names.map((name,i)=>`<button data-driver="${i}" aria-label="${name}" aria-pressed="${i===choice.driver}">${head(i)}</button>`).join('')}</div>`;
      dialog.onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        if(b.dataset.driver!==undefined){
          choice.driver=+b.dataset.driver;
          if(local)save('driver',choice.driver);
          refreshChoice();Playfield.cue('match');
        }
        dialog.close();
      };
      dialog.onclose=()=>dialog.remove();wrap.append(dialog);dialog.showModal();
    }
    function selectTrack(){
      const t=tracks[run.selected];
      find('.nr-showroom').style.setProperty('--place',`url("${asset('circuit-'+t.index)}")`);
      find('.nr-stage-title').textContent=t.name;
      find('.nr-distance').textContent=Math.round(t.length)+' m · '+LAPS+' rondes';
      for(const b of wrap.querySelectorAll('[data-track]'))b.setAttribute('aria-pressed',String(Number(b.dataset.track)===t.index));
      KartArt.image(t.index);
    }
    function refreshChoice(){
      const m=types[choice.kart];
      find('.nr-vehicle').innerHTML=paint(choice.driver,choice.kart);
      find('.nr-stat').innerHTML=`<div><b>${m.name}</b> <small>${m.style}</small></div>
        <span><b>${Math.round(m.speed*3.6)}</b> km/u</span>
        <div class="nr-bars">${[['Snelheid',(m.speed-22)/13],['Optrekken',m.accel/22],['Grip',m.grip/10]].map(([label,n])=>`<div>${label}<i style="--pct:${Math.round(n*100)}%"></i></div>`).join('')}</div>`;
      for(const b of wrap.querySelectorAll('[data-kart]'))b.setAttribute('aria-pressed',String(+b.dataset.kart===choice.kart));
      const b=find('[data-figure]');
      if(b)b.innerHTML=head(choice.driver)+'<b>'+names[choice.driver]+'</b> ▾';
      if(!host)run.ready=false;
      updateGrid();
    }
    function updateGrid(){
      const line=find('.nr-grid');if(!line)return;
      const people=host?roster():run.snap?.players||[];
      const html=people.map(p=>{
        const c=p.uid===uid?choice:p;
        return `<span>${head(c.driver)}${safe(p.name)}${!local&&p.ready?' ✓':''}</span>`;
      }).join('');
      if(line.dataset.value!==html){line.dataset.value=html;line.innerHTML=html;}
      const start=find('[data-start-race]');
      if(start){
        const waiting=people.filter(p=>!p.ready).length;
        start.disabled=!!run.starting||!run.snap||!people.length||(!local&&!!waiting);
        write(start,!run.snap?'Kamer laden…':!people.length?'Wacht op rijders':!local&&waiting?'Wacht op '+waiting+(waiting===1?' rijder':' rijders'):'Start race  ›');
      }
      const ready=find('[data-ready]');
      if(ready){ready.disabled=!run.snap;write(ready,run.ready?'✓ Klaar · keuze wijzigen':'Ik ben klaar  ›');}
      wrap.querySelectorAll('[data-kart],[data-figure]').forEach(b=>b.disabled=run.ready||!!run.starting);
    }
    function garage(){
      const rider=participates();
      const nameInput=local?`<input aria-label="Jouw racenaam" maxlength="24" placeholder="Jouw naam" value="${safe(choice.name)}">`:`<strong>${safe(rider?nickname:'Tribune')}</strong>`;
      lobby.innerHTML=`<div class="nr-left">
        <div class="nr-showroom">
          <div class="nr-badge"><strong class="nr-stage-title"></strong><small class="nr-distance"></small></div>
          <div class="nr-vehicle"></div>
          <div class="nr-id">${nameInput}${rider?'<button data-figure type="button" aria-label="Kies je figuurtje"></button>':''}</div>
        </div>
        <div class="nr-stat"></div>
        ${rider?`<div class="nr-cars" aria-label="Kies je kart">${types.map((m,i)=>`<button data-kart="${i}" aria-label="${m.name}" title="${m.name}">${paint(0,i)}</button>`).join('')}</div>`:''}
        ${rider?RaceControls.selector:''}
      </div>
      <div class="nr-right">
        <header><h2>${host?'Kies je circuit':'Startopstelling'}</h2><span>${local?'Oefenrace':'QR-race'}</span></header>
        ${host?`<div class="nr-tracks">${tracks.map(t=>`<button data-track="${t.index}" style="--place:url('${asset('circuit-'+t.index)}')" aria-label="${t.name}, niveau ${t.level}">
          <canvas width="240" height="176" aria-hidden="true"></canvas><i aria-hidden="true">${'★'.repeat(t.level)}</i><b>${t.name}</b></button>`).join('')}</div>`:
          `<p>${rider?'Kies je kart en figuurtje. Tik daarna op ‘Ik ben klaar’.':'Je kijkt mee vanaf de tribune.'} De spelleider kiest de baan en geeft het startsein.</p>`}
        <div class="nr-grid"></div>
        ${host?'<button class="primary-btn" data-start-race>Start race</button>':rider?'<button class="primary-btn" data-ready>Ik ben klaar</button>':''}
      </div>`;
      steeringMode(run.steering);showPedals();
      if(rider)find('[data-pedals]').onclick=togglePedals;
      for(const b of lobby.querySelectorAll('[data-steering]'))b.onclick=()=>chooseMode(b.dataset.steering);
      const input=find('.nr-id input');
      if(input)input.oninput=()=>{choice.name=input.value;save('name',input.value);updateGrid();};
      for(const b of wrap.querySelectorAll('[data-track]')){
        preview(b.querySelector('canvas'),Number(b.dataset.track));
        b.onclick=()=>{if(run.starting)return;run.selected=+b.dataset.track;save('track',run.selected);selectTrack();Playfield.cue('move');};
      }
      for(const b of wrap.querySelectorAll('[data-kart]'))b.onclick=()=>{
        choice.kart=+b.dataset.kart;save('kart',choice.kart);refreshChoice();Playfield.cue('swing');
      };
      if(rider)find('[data-figure]').onclick=selectDriver;
      if(host)find('[data-start-race]').onclick=startRace;
      else if(rider)find('[data-ready]').onclick=()=>{run.ready=!run.ready;updateGrid();run.lastIO=0;};
      selectTrack();refreshChoice();
    }
    function finish(s){
      const ranked=ordered(s.cars),winner=ranked.find(p=>p.finish);
      const mine=s.cars.find(c=>c.uid===uid);
      const key='best-glass-'+s.track;
      const best=local?Number(saved(key)):0;
      const record=local&&mine?.finish&&(!best||mine.finish<best);
      if(record)save(key,mine.finish);
      const hero=winner||ranked[0];
      lobby.innerHTML=`<div class="nr-podium" style="--place:url('${asset('circuit-'+s.track)}')">
        <div class="nr-showroom"><div class="nr-badge"><strong>${winner?'Gewonnen!':'Tijd om!'}</strong><small>${safe(tracks[s.track].name)}</small></div>
        <div class="nr-vehicle">${paint(hero.driver,hero.kart)}</div><div class="nr-id"><strong>${winner?safe(winner.name):'Geen finish'}</strong></div></div>
        <div class="nr-results"><h2>${record?'Persoonlijk record!':'Eindstand'}</h2>
          <div class="nr-ranking">${ranked.map((c,i)=>`<div class="${c.uid===uid?'mine':''}"><b>${i+1}</b>${head(c.driver)}<span>${safe(c.name)}<small>${types[c.kart].name}</small></span><b>${c.finish?time(c.finish):'DNF'}</b></div>`).join('')}</div>
          ${local&&(record||best)?`<p>Beste tijd op deze baan · ${time(record?mine.finish:best)}</p>`:''}
          ${host?'<button class="primary-btn" data-rematch>Terug naar garage</button>':'<p>Wacht op de volgende race.</p>'}
        </div></div>`;
      if(host)find('[data-rematch]').onclick=beginLobby;
      if(winner)Playfield.celebrate();else Playfield.cue('miss');
    }
    function setSnapshot(s){
      if(!s||Number(s.epoch)!==Number(run.epoch)||!tracks[s.track]||run.dead)return;
      if(run.snap?.id===s.id&&run.snap.tick>s.tick)return;
      if(s.phase!=='lobby'&&!s.cars?.length)return;
      const changed=run.phase!==s.phase||run.viewId!==s.id;
      run.snap=s;run.received=performance.now();
      if(!host)run.selected=s.track;
      if(!changed){
        if(s.phase==='lobby'){if(!host)selectTrack();updateGrid();}
        return;
      }
      run.phase=s.phase;run.viewId=s.id;run.dialog?.remove();
      const live=s.phase==='racing'||s.phase==='countdown';
      wrap.dataset.phase=s.phase;
      find('.nr-live').hidden=!live;lobby.hidden=live;
      controls.hidden=!live||!s.cars?.some(c=>c.uid===uid)||!participates();
      glass.hidden=motion.hidden=controls.hidden;
      find('.nr-keyhelp').hidden=controls.hidden;
      stage.scrollTop=0;write(status,'');
      if(!live){
        clearKeys();stopTilt();silence();
        if(s.phase==='finished')finish(s);
        else{run.ready=false;garage();}
      }else if(s.phase==='countdown'){
        lobby.replaceChildren();run.lastCount=0;run.lastPad=false;run.lastLap=1;run.lastRender=0;run.carry=0;
        run.emptied=false;wrap.dataset.stop='driving';
        clearKeys();
      }
    }
    function lobbyState(){
      return {id:raceId(),epoch:run.epoch,phase:'lobby',track:run.selected,tick:0,players:roster()};
    }
    async function beginLobby(){
      if(!host||run.lobbyBusy||run.dead)return;
      run.lobbyBusy=true;run.lastLobbyAttempt=Date.now();
      run.choices={};const s=lobbyState();
      try{
        if(!local){
          await run.lastWrite;
          if(run.dead)return;
          await request('','PUT',{snapshot:s});
        }
        run.inputs={};run.finishedPublished=false;run.starting=false;setSnapshot(s);
      }catch{connectionError();}finally{run.lobbyBusy=false;}
    }
    async function startRace(){
      if(!host||run.starting||run.snap?.phase!=='lobby')return;
      run.starting=true;updateGrid();
      try{
        if(!local){
          await run.lastWrite;
          if(run.dead)return;
          readGarage(await request('inputs'),run.snap);
        }
        const players=roster();
        if(!players.length||(!local&&players.some(p=>!p.ready)))return;
        const s={id:raceId(),epoch:run.epoch,phase:'countdown',track:run.selected,tick:0,startAt:Date.now()+3200,cars:grid(players),elapsed:0};
        if(!local)await request('','PUT',{snapshot:s});
        run.inputs={};run.lastTick=performance.now();setSnapshot(s);
      }catch{connectionError();}finally{run.starting=false;if(run.phase==='lobby')updateGrid();}
    }
    function readGarage(inputs,s){
      for(const p of roster()){
        const v=inputs?.[p.uid];
        if(p.uid===uid||v?.id!==s.id)continue;
        run.choices[p.uid]={driver:valid(v.driver,30,p.driver),kart:valid(v.kart,6,p.kart),ready:v.ready===true};
      }
    }
    function readControls(inputs,s){
      for(const c of s.cars){
        const v=inputs?.[c.uid];
        if(v?.id!==s.id||!Number.isFinite(v.seq)||v.seq<=(run.inputs[c.uid]?.seq??-1))continue;
        const keys={};
        for(const k of ['left','right','gas','brake','drift','boost','stop','drink','resume'])keys[k]=v[k]===true;
        keys.steer=Number.isFinite(v.steer)?clamp(v.steer,-1,1):0;
        run.inputs[c.uid]={seq:v.seq,seen:Date.now(),keys};
      }
    }
    async function syncHost(s){
      if(s.phase==='lobby'){
        const inputs=await request('inputs');
        if(run.dead||run.starting||run.snap!==s)return;
        readGarage(inputs,s);updateGrid();
        const players=roster();
        if(s.track!==run.selected||JSON.stringify(players)!==JSON.stringify(s.players)){
          const next={...s,players,track:run.selected,tick:s.tick+1};
          await request('snapshot','PUT',next);
          if(run.snap===s)run.snap=next;
        }
      }else{
        const phase=s.phase;
        const [inputs]=await Promise.all([request('inputs'),request('snapshot','PUT',s)]);
        if(run.dead||run.snap!==s)return;
        readControls(inputs,s);
        if(phase==='finished')run.finishedPublished=true;
      }
    }
    function network(){
      if(local||run.dead||!room.connected)return;
      const s=run.snap;
      if(host){
        if(run.starting||run.busy||run.lobbyBusy||run.finishedPublished)return;
        if(!s){if(Date.now()-run.lastLobbyAttempt>3000)beginLobby();return;}
        run.busy=true;
        run.lastWrite=syncHost(s).then(()=>write(status,'')).catch(connectionError).finally(()=>{run.busy=false;});
      }else{
        if(!run.readBusy){
          run.readBusy=true;
          request('snapshot').then(next=>{setSnapshot(next);if(next)write(status,'');}).catch(connectionError).finally(()=>{run.readBusy=false;});
        }
        if(!s||s.phase==='finished'||run.inputBusy||!participates())return;
        const input={id:s.id,seq:++run.seq,...run.keys};
        if(s.phase==='lobby'){
          Object.assign(input,{kart:choice.kart,driver:choice.driver,ready:run.ready});
          const stamp=[s.id,input.kart,input.driver,input.ready].join('/');
          if(stamp===run.sent)return;
          run.sent=stamp;
        }
        run.inputBusy=true;
        request('inputs/'+encodeURIComponent(uid),'PUT',input).catch(()=>{run.sent='';connectionError();}).finally(()=>{run.inputBusy=false;});
      }
    }
    function simulate(now){
      const s=run.snap;
      if(!host||!s||!['countdown','racing'].includes(s.phase))return;
      const dt=clamp((now-run.lastTick)/1000,0,.24);run.lastTick=now;
      if(s.phase==='countdown'){
        if(Date.now()<s.startAt)return;
        s.phase='racing';setSnapshot(s);
      }
      run.carry+=dt;
      const keys=c=>c.uid===uid?run.keys:Date.now()-(run.inputs[c.uid]?.seen||0)<850?run.inputs[c.uid].keys:{};
      while(run.carry>=1/60){
        run.carry-=1/60;
        if(tick(s,1/60,keys)){
          s.phase='finished';setSnapshot(s);break;
        }
      }
    }
    function glassHint(car,t){
      if(controls.hidden||run.phase==='countdown')return '';
      if((run.stopWanted&&car.parked)||(run.resume&&(!car.parked||car.blocked))){
        run.stopWanted=run.resume=false;refreshKeys();
      }
      const mode=car.blocked?'blocked':car.parked?'parked':'driving';
      if(wrap.dataset.stop!==mode)wrap.dataset.stop=mode;
      paintGlass(car,run.stopWanted,run.keys.drink);
      if(car.finish||car.dnf)return '';
      if(!car.glass){
        if(!run.emptied){run.emptied=true;Playfield.cue('splash');}
        return !run.auto&&car.speed===0?'Glas leeg · geef gas!':'';
      }
      if(!run.auto&&car.parked&&!run.keys.drink&&car.distance<=0)return 'Houd Gas vast om te rijden';
      if(car.parked)return run.keys.drink?'Blijf vasthouden…':car.blocked?'Finish dicht · houd Drinken vast':'Houd Drinken vast';
      if(car.stopping||run.stopWanted)return 'Remmen tot stilstand…';
      if(t.length*LAPS-car.distance<160)return 'Maak je glas leeg voor de finish!';
      return '';
    }
    function paintRace(now){
      const s=run.snap;
      const delay=host?0:clamp((now-run.received)/1000,0,.19);
      // Tussen twee updates blijft ook de zijwaartse beweging op de telefoon vloeiend.
      const display=delay&&s.phase==='racing'?{...s,cars:s.cars.map(c=>c.finish?c:{...c,lane:clamp(c.lane+c.side*delay,-8,8)})}:s;
      const car=KartArt.frame(canvas,display,uid,now,delay);
      motor(car);
      const lap=Math.min(LAPS,Math.max(1,Math.floor(car.distance/tracks[s.track].length)+1));
      const rank=ordered(display.cars),count=s.phase==='countdown'?clamp(Math.ceil((s.startAt-Date.now())/1000),1,3):0;
      if(count!==run.lastCount){Playfield.cue(count?'move':'start');run.lastCount=count;}
      if(car.push>0&&!run.lastPad)Playfield.cue('swing');
      run.lastPad=car.push>0;
      if(lap!==run.lastLap){Playfield.cue('goal');run.lastLap=lap;}
      const place=rank.indexOf(car)+1;
      write(overlay,count?String(count):s.elapsed<.75?'GO!':'');
      write(find('.nr-number'),place+' / '+rank.length);
      write(find('.nr-lap'),'Ronde '+lap+' / '+LAPS);
      write(find('.nr-timer'),time(Math.floor((car.finish||s.elapsed+delay)*10)/10).slice(0,-1));
      write(find('.nr-speed'),(car.speed>0?Math.max(1,Math.round(car.speed*3.6)):0)+' km/u');
      find('.nr-tank i').style.setProperty('--energy',Math.floor(car.energy)+'%');
      const t=tracks[s.track],bend=t.curve(car.distance+26);
      if(count&&!controls.hidden)paintGlass(car,false,false);
      const hint=glassHint(car,t)||(car.finish?'Finish! '+time(car.finish):car.air>0?'Sprong!':car.push>0?'Boost!':Math.abs(car.lane)>Circuits.HALF?'Terug de baan op':car.drift>.32?'Laat drift los!':car.turbo?'Turbo!':car.slip>.8?'Slipstream!':Math.abs(bend)>.016?(bend>0?'Bocht rechts  →':'←  Bocht links'):'');
      write(find('.nr-hint'),hint);
      const names=rank.map(c=>c.uid+(c.finish?'!':'')).join('/');
      if(board.dataset.order!==names){
        board.dataset.order=names;
        board.innerHTML=rank.map((c,i)=>`<span class="${c===car?'mine':''}">${i+1} ${head(c.driver)}${safe(c.name)}${c.finish?' ✓':''}</span>`).join('');
      }
    }
    function frame(now){
      if(run.dead)return;
      if(!canvas.isConnected||!document.getElementById('game-screen')?.classList.contains('active')||state.currentGameId!=='kartRace'||(!local&&!room.connected)){stop();return;}
      simulate(now);
      if(!local&&now-run.lastIO>(run.phase==='lobby'?270:92)){run.lastIO=now;network();}
      if(run.snap&&['racing','countdown'].includes(run.phase))paintRace(now);
      run.frame=requestAnimationFrame(frame);
    }
    clearKeys();
    if(!local){garage();write(status,host?'Kamer openen…':'Verbinden met de race…');}
    if(host)beginLobby();
    run.frame=requestAnimationFrame(frame);
  }
  window.mountKartRace=mountKartRace;
  window.initKartRace=mountKartRace;
  window.practiceKartRace=practice;
  window.stopKartRace=stop;
})();
