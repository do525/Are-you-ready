/* Eén gedeelde uitgang voor de bestaande speltonen en de korte actie-effecten.
   De geluiden worden bij de interactie opgebouwd, er worden geen audiobestanden opgehaald. */
window.Playfield=(()=>{
  const $=id=>document.getElementById(id);
  let master,noise,volume=70;
  const last=new Map();
  const active=()=>$('game-screen').classList.contains('active');
  function output(){
    if(!master&&audioCtx){
      master=audioCtx.createGain();
      master.gain.value=state.soundOn?volume/100:0;
      master.connect(audioCtx.destination);
    }
    return master;
  }
  function sync(){
    if(master)master.gain.setTargetAtTime(state.soundOn?volume/100:0,audioCtx.currentTime,.009);
    const sound=$('sound-toggle-btn'),range=$('sp-volume');
    if(sound){
      sound.textContent=state.soundOn?'🔊':'🔇';
      sound.setAttribute('aria-pressed',String(state.soundOn));
    }
    if(range){
      range.value=volume;
      $('sp-level').textContent=volume+'%';
    }
    try{localStorage.setItem('ayr-effects',JSON.stringify({on:state.soundOn,volume}));}catch{}
  }
  function cue(key){
    if(!state.soundOn||!volume||document.hidden)return;
    const time=performance.now();
    if(time-(last.get(key)??-Infinity)<(key==='tick'?44:key==='win'?480:75))return;
    last.set(key,time);
    try{
      ensureAudio();
      if(!audioCtx||audioCtx.state!=='running')return;
      const ctx=audioCtx,now=ctx.currentTime;
      const play=(source,node,level,length,delay)=>{
        const gate=ctx.createGain(),start=now+delay;
        gate.gain.setValueAtTime(.0001,start);
        gate.gain.exponentialRampToValueAtTime(level,start+.005);
        gate.gain.exponentialRampToValueAtTime(.0001,start+length);
        node.connect(gate);gate.connect(output());
        source.start(start);source.stop(start+length+.01);
      };
      // Kort contactgeluid. De aflopende frequentie bepaalt het materiaal.
      const hit=(f,to,len,level,delay=0,type='sine')=>{
        const src=ctx.createOscillator();src.type=type;
        src.frequency.setValueAtTime(f,now+delay);
        src.frequency.exponentialRampToValueAtTime(to,now+delay+len);
        play(src,src,level,len,delay);
      };
      const brush=(f,to,len,level,delay=0)=>{
        if(!noise){
          noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.5),ctx.sampleRate);
          const data=noise.getChannelData(0);
          for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        }
        const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();src.buffer=noise;
        filter.type='bandpass';filter.Q.value=1.6;
        filter.frequency.setValueAtTime(f,now+delay);
        filter.frequency.exponentialRampToValueAtTime(to,now+delay+len);
        src.connect(filter);play(src,filter,level,len,delay);
      };
      switch(key){
        case 'card':
          brush(900,6200,.13,.28);brush(4900,1100,.11,.14,.045);hit(290,110,.08,.075,.075);break;
        case 'die':
          for(const [i,t] of [0,.054,.1,.152,.19,.218].entries()){
            hit(i%2?1080:810,350,.047,.085-i*.008,t,'triangle');brush(2500,1000,.054,.12,t);
          }break;
        case 'coin': hit(2440,2320,.3,.052);hit(3715,3590,.28,.033,.06);brush(4000,710,.18,.13);break;
        case 'drop':hit(790,180,.135,.09);hit(330,120,.09,.11,.14,'triangle');brush(2700,900,.08,.12,.14);break;
        case 'move':hit(570,255,.073,.095,0,'triangle');hit(274,134,.06,.085,.026);brush(1800,680,.075,.14);break;
        case 'swing':brush(2350,710,.085,.19);hit(1380,560,.074,.12);hit(680,420,.105,.055,.01);break;
        case 'splash':brush(3100,380,.31,.16);hit(338,820,.135,.07,.07);hit(190,680,.11,.08,.13);break;
        case 'slice':brush(5300,520,.17,.4);hit(470,1290,.086,.055,.03);break;
        case 'goal':brush(500,1560,.35,.19);hit(295,885,.19,.08);hit(775,775,.4,.06,.12);break;
        case 'win':brush(640,3140,.34,.19);hit(400,920,.19,.083);hit(1060,1110,.4,.061,.113);hit(2130,2120,.45,.026,.13);break;
        case 'match':hit(650,1050,.145,.083);hit(1110,1110,.23,.05,.077);break;
        case 'miss':hit(350,132,.18,.08,0,'triangle');break;
        case 'tick':hit(1540,1080,.036,.049);break;
        case 'start':hit(265,666,.145,.062);brush(760,2150,.15,.13);break;
        default:hit(710,465,.062,.047);break;
      }
    }catch{/* Zonder audiotoegang blijft het spel bestuurbaar. */}
  }
  function celebrate(sound='win'){
    if(!active())return;
    if(sound)cue(sound);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return;
    const stage=$('game-stage').getBoundingClientRect();
    const layer=document.createElement('div');
    layer.className='play-sparks';layer.setAttribute('aria-hidden','true');
    layer.style.cssText='left:'+stage.left+'px;top:'+stage.top+'px;width:'+stage.width+'px;height:'+stage.height+'px';
    document.querySelector('.play-sparks')?.remove();
    $('game-screen').append(layer);
    const colors=['#ffdf45','#ff5585','#51ffd1','#fff5dc','#ff8a36'];
    for(let i=0;i<32;i++){
      const piece=document.createElement('i'),dir=i%2?1:-1;
      piece.style.background=colors[i%colors.length];piece.style.left=dir>0?'1%':'99%';
      const x=dir*stage.width*(.1+Math.random()*.75),h=stage.height*(.21+Math.random()*.45);
      layer.append(piece);
      piece.animate([{transform:'scale(.42)',opacity:0},{opacity:1,offset:.12},
        {transform:`translate(${x*.47}px,${-h}px) rotate(${dir*175}deg)`,offset:.46,easing:'ease-in'},
        {transform:`translate(${x}px,70px) rotate(${dir*430}deg)`,opacity:0}],
        {duration:640+Math.random()*380,delay:i*3,fill:'both'});
    }
    setTimeout(()=>layer.remove(),1200);
  }
  function interaction(e){
    if(!active()||!e.target.closest('#game-stage')||e.target.closest('[disabled],[aria-disabled=true]'))return;
    const el=e.target.closest('button,[onclick],[role=button],.playing-card,.mini-card,.wheel-stage,.vk-tile');
    if(!el)return;
    const op=el.dataset.op;
    if(op==='swing'||op==='ignite'||el.matches('.up-ttt-cell,.up-col,.up-mem-card,.up-four-hole,.wheel-stage'))return;
    if(el.matches('.fp-ocean button'))return cue('splash');
    if(el.matches('.goose-board-frame,.mejn-board-frame,.triviant-board-wrap,.mex-die,.mex-dice-row'))return cue('die');
    if(el.matches('.chess-sq,.fp-draughts button,.up-die,.tafelruzie-tile,.fp-domino')||op==='place')return cue('move');
    if(el.matches('.prompt-card,.mini-card,.playing-card,.wiebenik-card,.vk-tile')||['show','draw','pass','reveal','take','pick','group','confirm','ask','spread','suit'].includes(op))return cue('card');
    if(el.matches('.lingo-keyrow button,[onclick^="guessHangman"]'))return cue('tick');
    if(el.matches('.up-button.primary')&&['kopOfMunt','yahtzee'].includes(state.currentGameId))return;
    cue('tap');
  }
  function init(){
    try{
      const data=JSON.parse(localStorage.getItem('ayr-effects'));
      if(typeof data?.on==='boolean')state.soundOn=data.on;
      if(Number.isFinite(data?.volume))volume=Math.max(1,Math.min(100,data.volume));
    }catch{}
    const range=$('sp-volume');
    if(range){
      range.oninput=()=>{
        volume=+range.value;
        if(!state.soundOn)$('sp-sound').click();else sync();
      };
      range.onchange=()=>cue('tap');
    }
    sync();
    const unlock=()=>{if(state.soundOn&&(!audioCtx||audioCtx.state==='suspended'))try{ensureAudio();}catch{}};
    document.addEventListener('pointerdown',unlock,{passive:true,capture:true});
    document.addEventListener('keydown',unlock,true);
    document.addEventListener('click',interaction,true);
  }
  return {init,output,sync,cue,celebrate};
})();
