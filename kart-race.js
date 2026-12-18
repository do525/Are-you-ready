/* QR-kart race. The host simulates the race, phones send controls. */
(() => {
  const TRACKS = [
    { name: 'Neonkust', x: 190, z: 120, bend: .13, sky: '#102d52', ground: '#123c43', road: '#34374b', edge: '#00f5d4' },
    { name: 'Lavavallei', x: 165, z: 135, bend: .22, sky: '#562038', ground: '#4b2631', road: '#413342', edge: '#ff7950' },
    { name: 'Paarse pieken', x: 210, z: 105, bend: .25, sky: '#322357', ground: '#29254b', road: '#37364f', edge: '#b59aff' }
  ];
  const COLORS = ['#00f5d4','#ff4081','#ffca28','#60a5fa','#b388ff','#ff7043','#83e65c','#f472b6'];
  const LAPS = 2, HALF = 5.3;
  let active = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function trackGeometry(track) {
    const points = [], lengths = [0];
    for (let i = 0; i <= 600; i++) {
      const t = i / 600 * Math.PI * 2;
      points.push({ x: track.x * (Math.cos(t) + track.bend * Math.cos(3*t)), z: track.z * (Math.sin(t) + .12 * Math.sin(2*t)) });
      if (i) lengths.push(lengths[i-1] + Math.hypot(points[i].x-points[i-1].x, points[i].z-points[i-1].z));
    }
    const length = lengths[600];
    function pos(s) {
      s = ((s % length) + length) % length;
      let lo = 0, hi = 600;
      while (hi-lo > 1) { const mid = (lo+hi)>>1; if (lengths[mid] <= s) lo=mid; else hi=mid; }
      const a=points[lo], b=points[hi], f=(s-lengths[lo])/(lengths[hi]-lengths[lo] || 1);
      const d=Math.hypot(b.x-a.x,b.z-a.z) || 1, dx=(b.x-a.x)/d, dz=(b.z-a.z)/d;
      return { x:a.x+(b.x-a.x)*f, z:a.z+(b.z-a.z)*f, dx, dz, nx:dz, nz:-dx };
    }
    return { length, pos };
  }
  function stop() {
    if (!active) return;
    active.dead = true;
    cancelAnimationFrame(active.frame);
    active.cleanup?.();
    active = null;
  }
  function mountKartRace() {
    const stage = document.getElementById('game-stage');
    const room = window.roomEngine;
    if (!stage || !room?.connected) return;
    if (active && !active.dead && active.epoch === room.gameEpoch && active.canvas.isConnected) return;
    stop();
    stage.innerHTML = '<div class="kart-wrap"><div class="kart-head"><div><small>🏁 QR RACE</small><h2>Neon Kart Race</h2></div><div class="kart-status" aria-live="polite">Lobby</div></div><div class="kart-view"><canvas aria-label="Racebaan"></canvas><div class="kart-overlay"></div></div><div class="kart-lobby"></div><div class="kart-controls" hidden><div class="kart-steer"><button data-key="left" aria-label="Links sturen">◀</button><button data-key="right" aria-label="Rechts sturen">▶</button></div><div class="kart-pedals"><button data-key="brake">Rem</button><button data-key="boost">⚡ Turbo</button><button data-key="gas">Gas</button></div></div><div class="kart-motion" hidden><button type="button" class="sub-btn" data-tilt-toggle>📱 Kantel om te sturen</button><button type="button" class="sub-btn" data-tilt-center hidden>Kalibreren</button><span data-tilt-status></span></div><div class="kart-board"></div><p class="kart-help">Stuur met de pijltjes of kantel je telefoon. Houd gas, rem en turbo vast om ze te gebruiken.</p></div>';
    const wrap=stage.querySelector('.kart-wrap'), canvas=wrap.querySelector('canvas'), ctx=canvas.getContext('2d');
    const host=Boolean(window.roomSession.isHost), uid=room.authUid;
    const run={ epoch:room.gameEpoch, dead:false, canvas, frame:0, host, uid, selected:0, snap:null, previous:null, received:0, keys:{}, inputs:{}, lastTick:0, lastIO:0, busy:false, inputBusy:false, readBusy:false, seq:Date.now(), localLane:0, geometry:null, trackIndex:-1, phase:'', snapshotId:null, lastError:0 };
    active=run;
    const status=wrap.querySelector('.kart-status'), overlay=wrap.querySelector('.kart-overlay'), lobby=wrap.querySelector('.kart-lobby'), controls=wrap.querySelector('.kart-controls'), board=wrap.querySelector('.kart-board');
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
    const keyMap={ ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', ArrowUp:'gas', KeyW:'gas', ArrowDown:'brake', KeyS:'brake', Space:'boost', KeyB:'boost' };
    const pointers=new Map();
    const motion=wrap.querySelector('.kart-motion'), tiltToggle=motion.querySelector('[data-tilt-toggle]'), tiltCenter=motion.querySelector('[data-tilt-center]'), tiltStatus=motion.querySelector('[data-tilt-status]');
    let tiltEnabled=false, tiltPending=false, tiltDirection=0;
    function refreshKeys() {
      const next={left:false,right:false,gas:false,brake:false,boost:false};
      Object.values(run.keyboard || {}).forEach(k => { next[k]=true; });
      pointers.forEach(k => { next[k]=true; });
      if(tiltEnabled && tiltDirection<0)next.left=true;
      if(tiltEnabled && tiltDirection>0)next.right=true;
      run.keys=next;
      controls.querySelectorAll('button').forEach(b=>b.classList.toggle('pressed',!!next[b.dataset.key]));
    }
    run.keyboard={};
    const keyDown=e=>{ const k=keyMap[e.code]; if (!k || run.dead || !['racing','countdown'].includes(run.snap?.phase)) return; e.preventDefault(); run.keyboard[e.code]=k; refreshKeys(); };
    const keyUp=e=>{ if (run.keyboard[e.code]) { delete run.keyboard[e.code]; refreshKeys(); } };
    const clearKeys=()=>{ run.keyboard={}; pointers.clear(); tiltDirection=0; refreshKeys(); };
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
    run.cleanup=()=>{ stopTilt(); window.removeEventListener('keydown',keyDown); window.removeEventListener('keyup',keyUp); window.removeEventListener('blur',clearKeys); document.removeEventListener('visibilitychange',clearKeys); };
    controls.querySelectorAll('button').forEach(b=>{
      b.addEventListener('pointerdown',e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); pointers.set(e.pointerId,b.dataset.key); refreshKeys(); });
      const up=e=>{ pointers.delete(e.pointerId); refreshKeys(); };
      b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up); b.addEventListener('lostpointercapture',up);
    });
    function setSnapshot(s) {
      if (!s || Number(s.epoch)!==Number(run.epoch)) return;
      if (run.snap && run.snap.id===s.id && Number(s.tick)<Number(run.snap.tick)) return;
      run.previous=run.snap; run.snap=s; run.received=performance.now();
      if (run.trackIndex!==s.track) { run.trackIndex=s.track; run.geometry=trackGeometry(TRACKS[s.track] || TRACKS[0]); }
      if (run.phase!==s.phase || run.snapshotId!==s.id) {
        run.phase=s.phase; run.snapshotId=s.id; updatePanel();
      }
    }
    function updatePanel() {
      const s=run.snap, racing=s && ['racing','countdown'].includes(s.phase);
      controls.hidden=!racing || (host && !window.roomSession.hostParticipates) || !s?.cars?.some(c=>c.uid===uid);
      motion.hidden=controls.hidden;
      if(controls.hidden && (tiltEnabled || tiltPending))stopTilt();
      lobby.replaceChildren(); board.replaceChildren();
      if (racing) return;
      if (s?.phase==='finished') {
        const sorted=[...(s.cars || [])].sort((a,b)=>(a.finish || Infinity)-(b.finish || Infinity) || b.distance-a.distance);
        const title=document.createElement('h3'); title.textContent='🏆 Uitslag'; lobby.append(title);
        sorted.forEach((c,i)=>{ const row=document.createElement('p'); row.textContent=(i+1)+'. '+c.name+(c.dnf?' · Niet gefinisht':''); lobby.append(row); });
        if (host) { const b=document.createElement('button'); b.className='primary-btn cyan'; b.textContent='Nieuwe race'; b.onclick=()=>beginLobby(); lobby.append(b); }
        return;
      }
      const title=document.createElement('h3'); title.textContent=host?'Kies een racebaan':'Wachten op de host'; lobby.append(title);
      if (host) {
        const choices=document.createElement('div'); choices.className='kart-tracks'; lobby.append(choices);
        TRACKS.forEach((t,i)=>{ const b=document.createElement('button'); b.textContent=t.name; b.className=i===run.selected?'selected':''; b.onclick=()=>{run.selected=i;updatePanel();}; choices.append(b); });
        const start=document.createElement('button'); start.className='primary-btn cyan'; start.disabled=!s || s.phase!=='lobby'; start.textContent='🏁 Start race'; start.onclick=()=>startRace(start); lobby.append(start);
      }
    }
    function roster() {
      return (state.players || []).map(p=>({ uid:p.uid || (String(p.name).toLowerCase()===String(window.roomSession.hostName).toLowerCase()?uid:null), name:String(p.name || 'Rijder').slice(0,24) })).filter(p=>p.uid);
    }
    async function beginLobby() {
      if (!host || run.lobbyBusy) return;
      run.lobbyBusy=true; run.lastLobbyAttempt=Date.now();
      const s={ id:String(Date.now())+Math.random().toString(36).slice(2), epoch:run.epoch, phase:'lobby', track:run.selected, tick:0, cars:[] };
      try { await request('', 'PUT', {snapshot:s}); if (!run.dead) {run.inputs={};run.finishedPublished=false;setSnapshot(s);} } catch(e) {connectionError();} finally {run.lobbyBusy=false;}
    }
    async function startRace(button) {
      if (!host || button.disabled || run.snap?.phase!=='lobby') return;
      const players=roster();
      if (!players.length) {status.textContent='Wacht op een rijder';return;}
      button.disabled=true;
      const s={ id:String(Date.now())+Math.random().toString(36).slice(2), epoch:run.epoch, phase:'countdown', track:run.selected, tick:0, startAt:Date.now()+3500, cars:players.map((p,i)=>({ ...p, color:COLORS[i%COLORS.length], distance:0, lane:(i%3-1)*1.5, speed:0, energy:100, finish:0 })) };
      try { await request('', 'PUT', {snapshot:s}); if (!run.dead) { run.inputs={}; run.lastTick=performance.now(); setSnapshot(s); } }
      catch(e) {connectionError();button.disabled=false;}
    }
    function simulate(now) {
      const s=run.snap;
      if (!s || !host || !['countdown','racing'].includes(s.phase)) return;
      const dt=clamp((now-(run.lastTick || now))/1000,0,.06); run.lastTick=now;
      if (s.phase==='countdown') {
        if (Date.now()<s.startAt) return;
        s.phase='racing'; run.phase='racing'; updatePanel();
      }
      for (const car of s.cars) {
        if (car.finish) continue;
        const input=car.uid===uid && window.roomSession.hostParticipates ? run.keys : (Date.now()-(run.inputs[car.uid]?.seen || 0)<800 ? run.inputs[car.uid].keys : {});
        const off=Math.abs(car.lane)>HALF;
        const boost=!!input.boost && car.energy>1 && !off;
        const max=off?13:boost?43:29;
        car.speed=clamp(car.speed+(input.brake?-35:input.gas?18:-6)*dt,0,max);
        car.lane=clamp(car.lane+((input.right?1:0)-(input.left?1:0))*Math.min(5,car.speed*.25)*dt,-HALF-2,HALF+2);
        car.distance+=car.speed*dt;
        car.energy=clamp(car.energy+(boost?-35:7)*dt,0,100);
        if (car.distance>=run.geometry.length*LAPS) { car.distance=run.geometry.length*LAPS; car.finish=Date.now(); car.speed=0; }
      }
      s.tick++;
      if (Date.now() - s.startAt > 150000) s.cars.forEach(c=>{ if (!c.finish) { c.finish = Number.MAX_SAFE_INTEGER; c.dnf = true; } });
      if (s.cars.every(c=>c.finish)) { s.phase='finished'; run.phase='finished'; updatePanel(); }
    }
    async function network() {
      if (run.dead || !room.connected) return;
      if (host) {
        if (!run.snap) { if (!run.lobbyBusy && Date.now()-(run.lastLobbyAttempt || 0)>3000) beginLobby(); return; }
        if (run.busy || run.snap.phase==='lobby' || run.finishedPublished) return;
        run.busy=true;
        const s=run.snap;
        try {
          const sentPhase=s.phase;
          const [inputs]=await Promise.all([request('inputs'),request('snapshot','PUT',s)]);
          if (run.dead || run.snap!==s) return;
          for (const car of s.cars) {
            const v=inputs?.[car.uid];
            if (!v || v.id!==s.id || !Number.isFinite(v.seq)) continue;
            const old=run.inputs[car.uid];
            if (!old || v.seq>old.seq) run.inputs[car.uid]={ seq:v.seq, seen:Date.now(), keys:{left:v.left===true,right:v.right===true,gas:v.gas===true,brake:v.brake===true,boost:v.boost===true} };
          }
          if (sentPhase==='finished') run.finishedPublished=true;
        } catch(e) { connectionError(); } finally {run.busy=false;}
      } else {
        if (!run.readBusy) {
          run.readBusy=true;
          request('snapshot').then(s=>{if (!run.dead) setSnapshot(s);}).catch(connectionError).finally(()=>{run.readBusy=false;});
        }
        if (!run.inputBusy && run.snap && ['countdown','racing'].includes(run.snap.phase) && window.roomSession.myParticipates!==false) {
          run.inputBusy=true;
          const input={id:run.snap.id,seq:++run.seq,...run.keys};
          request('inputs/'+encodeURIComponent(uid),'PUT',input).catch(connectionError).finally(()=>{run.inputBusy=false;});
        }
      }
    }
    function projectFrame(now) {
      const rect=canvas.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio || 1);
      const w=Math.max(1,Math.round(rect.width*dpr)), h=Math.max(1,Math.round(rect.height*dpr));
      if (canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h;}
      const s=run.snap, geom=run.geometry, t=TRACKS[run.trackIndex] || TRACKS[0];
      const sky=ctx.createLinearGradient(0,0,0,h*.65); sky.addColorStop(0,t.sky);sky.addColorStop(1,'#55869a');
      ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      const horizon=h*.34;
      ctx.fillStyle=t.ground;ctx.fillRect(0,horizon,w,h-horizon);
      ctx.fillStyle='#18243b';
      for(let i=0;i<16;i++){const x=i*w/15;ctx.beginPath();ctx.moveTo(x-w*.07,horizon+2);ctx.lineTo(x,horizon-h*(.035+.05*Math.abs(Math.sin(i*2.7))));ctx.lineTo(x+w*.07,horizon+2);ctx.fill();}
      if (!s || !geom || !s.cars?.length) {
        status.textContent=host?'Lobby':'Verbinden met race…'; overlay.textContent='🏎️'; return;
      }
      const sorted=[...s.cars].sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.distance-a.distance);
      const mine=s.cars.find(c=>c.uid===uid), focus=mine || sorted[0];
      const delay=host?0:Math.min(.18,(now-run.received)/1000);
      function distance(c){return c.distance+(s.phase==='racing'&&!c.finish?c.speed*delay:0);}
      const focusD=distance(focus);
      const cam=geom.pos(focusD-14), ahead=geom.pos(focusD+3);
      let fx=ahead.x-cam.x, fz=ahead.z-cam.z, mag=Math.hypot(fx,fz)||1;fx/=mag;fz/=mag;
      const focal=w*.78, camX=cam.x, camZ=cam.z;
      function proj(x,z,y=0) {
        const dx=x-camX,dz=z-camZ, depth=dx*fx+dz*fz;
        if(depth<.8) return null;
        return {x:w/2+(dx*fz-dz*fx)*focal/depth,y:horizon+(6.4-y)*focal/depth,d:depth};
      }
      function poly(a,b,c,d,color) {
        if(!a||!b||!c||!d)return;
        ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.fill();
      }
      function edge(p,off){return proj(p.x+p.nx*off,p.z+p.nz*off);}
      for(let d=150;d>=-23;d-=3) {
        const p=geom.pos(focusD+d), q=geom.pos(focusD+d-3);
        const stripe=Math.floor((focusD+d)/6)%2===0;
        poly(edge(p,-HALF-1),edge(p,HALF+1),edge(q,HALF+1),edge(q,-HALF-1),stripe?t.edge:'#e9eef8');
        poly(edge(p,-HALF),edge(p,HALF),edge(q,HALF),edge(q,-HALF),stripe?t.road:'#3c4052');
        if(stripe) for(const lane of [-1.75,1.75]) poly(edge(p,lane-.045),edge(p,lane+.045),edge(q,lane+.045),edge(q,lane-.045),'#a2a8b7');
        if(Math.floor((focusD+d)/3)===0) poly(edge(p,-HALF),edge(p,HALF),edge(q,HALF),edge(q,-HALF),'#fff');
      }
      const sprites=[];
      for(const car of s.cars) {
        let delta=distance(car)-focusD;
        const len=geom.length;
        if(delta < -len/2)delta+=len; if(delta>len/2)delta-=len;
        if(delta < -12 || delta>130)continue;
        const p=geom.pos(focusD+delta);
        const lane=car.lane;
        const v=proj(p.x+p.nx*lane,p.z+p.nz*lane);
        if(v) sprites.push({v,car});
      }
      sprites.sort((a,b)=>b.v.d-a.v.d);
      for(const {v,car} of sprites) {
        const size=clamp(focal*2.5/v.d,5,w*.32), x=v.x,y=v.y;
        ctx.fillStyle='#111827';ctx.fillRect(x-size*.55,y-size*.25,size*.2,size*.32);ctx.fillRect(x+size*.35,y-size*.25,size*.2,size*.32);
        ctx.fillStyle=car.color;ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x-size*.43,y-size*.48,size*.86,size*.49,size*.12); else ctx.rect(x-size*.43,y-size*.48,size*.86,size*.49);
        ctx.fill();
        ctx.fillStyle='#e2e8f0';ctx.beginPath();ctx.arc(x,y-size*.55,size*.2,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#142033';ctx.fillRect(x-size*.16,y-size*.59,size*.32,size*.10);
        if(car.uid!==uid && v.d<65){ctx.font='bold '+Math.max(10,Math.min(19,size*.2))+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(car.name,x,y-size*.85);}
      }
      const lap=Math.min(LAPS,Math.floor(focusD/geom.length)+1);
      status.textContent=s.phase==='finished'?'🏆 Race afgelopen':'Ronde '+lap+'/'+LAPS+' · '+Math.round(focus.speed*3.6)+' km/u';
      overlay.textContent=s.phase==='countdown'?String(Math.max(1,Math.ceil((s.startAt-Date.now())/1000))):'';
      if(s.phase==='racing') {
        board.textContent=sorted.map((c,i)=>(i+1)+'. '+c.name+(c.finish?' 🏁':'')).join('  ·  ')+'  |  ⚡ '+Math.round(focus.energy)+'%';
      }
    }
    function frame(now) {
      if(run.dead)return;
      if(!canvas.isConnected || !document.getElementById('game-screen')?.classList.contains('active') || state.currentGameId!=='kartRace' || !room.connected) {run.cleanup();stop();return;}
      simulate(now);
      if(now-run.lastIO>120){run.lastIO=now;network();}
      projectFrame(now);run.frame=requestAnimationFrame(frame);
    }
    updatePanel();
    if(host) beginLobby();
    run.frame=requestAnimationFrame(frame);
  }
  window.mountKartRace=mountKartRace;
  window.initKartRace=mountKartRace;
  window.stopKartRace=stop;
})();
