/* Optional phone sensors for QR controllers. Touch controls remain available. */
(() => {
  let listeners=null, generation=0, baseline=null, filtered={x:0,y:0};
  const angleDiff=(a,b)=>((a-b+540)%360)-180;
  function stop() {
    generation++;
    if (listeners) {
      window.removeEventListener('deviceorientation',listeners.orientation);
      window.removeEventListener('devicemotion',listeners.motion);
      document.removeEventListener('visibilitychange',listeners.visibility);
      clearTimeout(listeners.timer);
    }
    listeners=null; baseline=null; filtered={x:0,y:0};
  }
  async function start({onTilt,onShake,onUnavailable}={}) {
    stop();
    const id=generation;
    const type=onTilt?'orientation':'motion';
    const Sensor=type==='orientation'?window.DeviceOrientationEvent:window.DeviceMotionEvent;
    function fail(message) { if(id!==generation)return false; stop(); onUnavailable?.(message); return false; }
    if (!window.isSecureContext || !Sensor) return fail('Bewegingssensor niet beschikbaar. Gebruik de knoppen.');
    try {
      if (typeof Sensor.requestPermission==='function') {
        const permission=await Sensor.requestPermission();
        if(id!==generation)return false;
        if(permission!=='granted')return fail('Geen sensortoegang. Gebruik de knoppen.');
      }
    } catch(e) { return fail('Geen sensortoegang. Gebruik de knoppen.'); }
    if(id!==generation)return false;
    let lastAccel=null, lastShake=0, received=false;
    const info={};
    function ready() { if(!received){received=true;clearTimeout(info.timer);} }
    info.orientation=e=>{
      if(!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return;
      ready();
      const angle=(window.screen?.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180;
      if(!baseline)baseline={gamma:e.gamma,beta:e.beta};
      const g=angleDiff(e.gamma,baseline.gamma), b=angleDiff(e.beta,baseline.beta);
      const x=g*Math.cos(angle)+b*Math.sin(angle), y=b*Math.cos(angle)-g*Math.sin(angle);
      filtered.x=filtered.x*.65+x*.35; filtered.y=filtered.y*.65+y*.35;
      const normalize=v=>Math.abs(v)<3?0:Math.max(-1,Math.min(1,(v-Math.sign(v)*3)/24));
      onTilt?.({x:normalize(filtered.x),y:normalize(filtered.y)});
    };
    info.motion=e=>{
      const a=e.accelerationIncludingGravity;
      if(!a || ![a.x,a.y,a.z].every(Number.isFinite))return;
      ready();
      const v=[a.x,a.y,a.z];
      if(lastAccel && Math.hypot(...v.map((n,i)=>n-lastAccel[i]))>16 && Date.now()-lastShake>850) {
        lastShake=Date.now();onShake?.();
      }
      lastAccel=v;
    };
    info.visibility=()=>{if(document.hidden){baseline=null;filtered={x:0,y:0};onTilt?.({x:0,y:0});lastAccel=null;}};
    info.timer=setTimeout(()=>{if(!received)fail('Geen sensorgegevens ontvangen. Gebruik de knoppen.');},3000);
    listeners=info;
    if(onTilt)window.addEventListener('deviceorientation',info.orientation);
    if(onShake)window.addEventListener('devicemotion',info.motion);
    document.addEventListener('visibilitychange',info.visibility);
    return true;
  }
  function recenter(){baseline=null;filtered={x:0,y:0};}
  window.PhoneMotion={start,stop,recenter};

  let panel=null, mode=null, selected=0, choices=[], game=null, tiltArmed=true, lastStep=0, enabled=false, lastSignature='';
  function removePanel() {
    if(mode || enabled)stop();
    choices.forEach(b=>b.classList.remove('qr-tilt-selected'));
    panel?.remove();panel=null;mode=null;game=null;enabled=false;selected=0;choices=[];lastSignature='';tiltArmed=true;
  }
  function updatePanel() {
    const stage=document.getElementById('game-stage');
    const screen=document.getElementById('game-screen');
    const id=typeof state!=='undefined'?state.currentGameId:null;
    const supported=['kahoot','stemRonde','wieVanDeTwee','snelleVinger'];
    const dedicated=supported.includes(id);
    if(!stage || !screen?.classList.contains('active') || !window.roomEngine?.connected || window.roomSession?.isHost ||
      window.roomSession?.myParticipates===false || !id || id==='kartRace' || (!dedicated && stage?.dataset.turnLocked==='true')) {removePanel();return;}
    if(game!==id){removePanel();game=id;}
    const shake=id==='snelleVinger';
    const selector=id==='kahoot'?'button[onclick*="submitKahootPadChoice"]':
      shake?'button[onclick*="pressPhoneBuzzer"]':dedicated?'button[onclick*="sendRoomVote"]':'button,[onclick],[role="button"]';
    choices=Array.from(stage.querySelectorAll(selector)).filter(b=>!b.disabled && b.getAttribute('aria-disabled')!=='true' &&
      !b.closest('[data-room-host-only="true"]') && b.getClientRects().length && getComputedStyle(b).visibility!=='hidden');
    if(!dedicated && choices.length<2){removePanel();return;}
    if(!choices.length){removePanel();return;}
    const signature=choices.map(b=>b.textContent.trim()).join('|');
    if(signature!==lastSignature){selected=0;tiltArmed=true;lastSignature=signature;}
    selected=Math.min(selected,choices.length-1);
    if(!panel) {
      panel=document.createElement('div');panel.className='qr-motion-panel';
      stage.insertAdjacentElement('afterend',panel);
    }
    const answered=(id==='kahoot' && window.roomSession.myKahootChoice!==null) ||
      (['stemRonde','wieVanDeTwee'].includes(id) && Boolean(window.roomSession.myVote));
    panel.hidden=answered;
    if(answered){if(mode || enabled){stop();mode=null;enabled=false;} drawPanel();return;}
    drawPanel();
  }
  function drawPanel() {
    if(!panel)return;
    const shake=game==='snelleVinger';
    const dedicated=['kahoot','stemRonde','wieVanDeTwee','snelleVinger'].includes(game);
    choices.forEach((b,i)=>b.classList.toggle('qr-tilt-selected',enabled && !dedicated && i===selected));
    panel.replaceChildren();
    const toggle=document.createElement('button');toggle.type='button';toggle.className='sub-btn';
    toggle.textContent=enabled?'📱 Bewegingsbediening uit':shake?'📳 Kies schudbediening':'📱 Kies kantelbediening';
    toggle.onclick=async()=>{
      if(enabled){stop();mode=null;enabled=false;drawPanel();return;}
      mode='pending';
      const started=await start(shake?{onShake:()=>{
        if(window.roomSession?.buzzGo && !window.roomSession?.buzzWinner)choices[0]?.click();
      },onUnavailable:unavailable}:{onTilt:({x})=>{
        if(!enabled)return;
        if(Math.abs(x)<.18)tiltArmed=true;
        if(Math.abs(x)>.55 && tiltArmed && Date.now()-lastStep>250){
          selected=(selected+(x>0?1:-1)+choices.length)%choices.length;
          tiltArmed=false;lastStep=Date.now();drawPanel();
        }
      },onUnavailable:unavailable});
      if(started && panel && game){mode='active';enabled=true;drawPanel();} else {mode=null;}
    };
    panel.append(toggle);
    if(enabled) {
      const hint=document.createElement('span');hint.className='qr-motion-hint';
      hint.textContent=shake?'Schud zodra GO verschijnt. Tikken blijft mogelijk.':'Kantel links of rechts om te kiezen. Zet recht om opnieuw te kiezen.';
      panel.append(hint);
      if(!shake) {
        const confirm=document.createElement('button');confirm.type='button';confirm.className='primary-btn cyan';
        confirm.textContent='Bevestig: '+(choices[selected]?.getAttribute('aria-label') || choices[selected]?.textContent.trim().replace(/\s+/g,' ').slice(0,55) || 'Keuze');
        confirm.onclick=()=>choices[selected]?.click();panel.append(confirm);
        const calibrate=document.createElement('button');calibrate.type='button';calibrate.className='sub-btn';calibrate.textContent='Opnieuw kalibreren';
        calibrate.onclick=()=>{recenter();tiltArmed=true;};panel.append(calibrate);
      }
    }
  }
  function unavailable(message){mode=null;enabled=false;drawPanel();if(typeof showToast==='function')showToast(message);}
  function init() {
    const stage=document.getElementById('game-stage'),screen=document.getElementById('game-screen');
    if(!stage || !screen)return;
    const observer=new MutationObserver(updatePanel);
    observer.observe(stage,{childList:true,subtree:true,attributes:true,attributeFilter:['data-turn-locked']});
    observer.observe(screen,{attributes:true,attributeFilter:['class']});
    updatePanel();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
