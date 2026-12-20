/* Spelweergaven voor de vernieuwde spellen. */
(function(){
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const name=i=>esc(state.players[i]?.name||'Speler '+(i+1));
  const avatar=i=>esc(state.players[i]?.avatar||'🦁');
  const actor=i=>avatar(i)+' '+name(i);
  const act=(op,value)=>'window.upgradeAction('+JSON.stringify(op)+(value===undefined?'':','+JSON.stringify(value))+')';
  const btn=(label,op,value,disabled=false,cls='up-button')=>'<button type="button" class="'+cls+'" '+(disabled?'disabled':'')+' onclick="'+esc(act(op,value))+'">'+label+'</button>';
  const can=()=>window.upgradeCanAct();
  const head=(label,d)=>'<div class="up-head"><span>'+label+'</span><strong>'+(d.done?'🏁 Afgelopen':'Beurt: '+(d.ai&&d.turn===1?'🤖 Computer':actor(d.turn)))+'</strong></div>';
  const note=text=>'<div class="up-note" role="status">'+text+'</div>';
  function coin(d){
    const animate=d.serial>0&&d.serial!==window._lastUpCoinSerial;
    window._lastUpCoinSerial=d.serial;
    const edge=Array.from({length:24},(_,i)=>'<i style="transform:rotateY('+(i*15)+'deg) translateZ(78px)"></i>').join('');
    return head('🪙 Kop of Munt',d)+'<div class="up-coin-arena"><div class="up-coin '+(d.result==='munt'?'tails':'')+' '+(animate?'coin-flip':'')+'"><div class="coin-edge">'+edge+'</div><div class="coin-face coin-head"><small>✦ GOUD ✦</small><b>👑</b><strong>KOP</strong></div><div class="coin-face coin-tail"><small>✦ ZILVER ✦</small><b>★</b><strong>MUNT</strong></div></div></div>'+
      '<div class="up-actions">'+btn('👑 Kop','pick','kop',!can(),d.pick==='kop'?'up-button active':'up-button')+btn('🪙 Munt','pick','munt',!can(),d.pick==='munt'?'up-button active':'up-button')+'</div>'+
      btn('🪙 Gooi de munt','flip',undefined,!can(),'up-button primary')+note(esc(d.message));
  }
  function four(d){
    const cols=Array.from({length:7},(_,i)=>btn('▼','place',i,!can()||!!d.grid[0][i],'up-col')).join('');
    const cells=d.grid.flat().map(v=>'<div class="up-four-hole"><i class="'+(v===1?'yellow':v===2?'red':'')+'"></i></div>').join('');
    const winner=d.winner==='draw'?'🤝 Gelijkspel!':d.winner?'🏆 '+(d.ai&&d.winner===2?'Computer':name(d.winner-1))+' wint!':'Kies een kolom om een schijf te laten vallen.';
    return head('🔴 Vier op een rij',d)+'<div class="up-four-controls">'+cols+'</div><div class="up-four-board">'+cells+'</div>'+note(winner);
  }
  function ttt(d){
    const winner=d.winner==='draw'?'🤝 Gelijkspel!':d.winner?'🏆 '+(d.ai&&d.winner==='O'?'Computer':name(d.winner==='X'?0:1))+' wint!':'Maak drie op een rij.';
    return head('❌ Boter, Kaas & Eieren',d)+'<div class="up-ttt">'+d.cells.map((v,i)=>btn(v==='X'?'✕':v==='O'?'○':'·','place',i,!can()||!!v,'up-ttt-cell '+(v==='X'?'x':v==='O'?'o':''))).join('')+'</div>'+note(winner);
  }
  function memory(d){
    const n=d.cards.length;
    return head('🃏 Memory',d)+'<div class="up-memory" style="--mem-cols:'+(n<=16?4:n<=36?6:n<=64?8:10)+'">'+
      d.cards.map((c,i)=>btn(c.open||c.matched?esc(c.sym):'<span class="mem-back">✦</span>','flip',i,!can()||d.locked||c.open||c.matched,'up-mem-card '+(c.matched?'matched':c.open?'opened':'closed'))).join('')+
      '</div>'+note('🎯 '+d.pairs+' / '+n/2+' paren · '+n+' kaarten'+(d.done?' · Spel afgelopen!':''));
  }
  function lingo(d){
    const draft=window.upgradeDraft(),rows=d.rows||[];
    let tiles='';
    for(let r=0;r<6;r++)for(let c=0;c<5;c++){
      const row=rows[r],ch=row?row.word[c]:(r===rows.length?(draft[c]||(!r&&c===0?(d.first||d.target?.[0]||''):'')):'');
      const mark=row?.marks[c]||(r===0&&c===0?'hint':'');
      tiles+='<div class="lingo-tile '+mark+'"><span>'+esc(ch)+'</span></div>';
    }
    const keys=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(row=>'<div class="lingo-keyrow">'+[...row].map(k=>'<button type="button" '+(!can()?'disabled':'')+' onclick="upgradeDraftKey(\''+k+'\')">'+k+'</button>').join('')+'</div>').join('');
    return head('📺 Woordenjacht',d)+'<div class="lingo-cabinet"><div class="lingo-marquee">★ L I N G O ★</div><div class="lingo-board">'+tiles+'</div></div>'+
      (!d.done?'<div class="lingo-keys">'+keys+'<div class="lingo-keyrow"><button type="button" '+(!can()?'disabled':'')+' onclick="upgradeDraftKey(\'⌫\')">⌫</button><button type="button" '+(!can()||draft.length!==5?'disabled':'')+' onclick="upgradeDraftKey(\'OK\')">OK</button></div></div>':'')+
      note(esc(d.message)+' · Groen = goed geplaatst, geel = andere plek.');
  }
  function die(v,i,held,disabled,rolled){
    const pips={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[v]||[];
    return btn('<span class="die-face">'+Array.from({length:9},(_,j)=>'<i class="'+(pips.includes(j)?'pip':'')+'"></i>').join('')+'</span><small>'+(held?'VAST':'LOS')+'</small>','hold',i,disabled,'up-die '+(held?'held':'')+(rolled?' rolled':''));
  }
  function yahtzee(d){
    const visible=window.upgradeScoreVisible(),ready=d.rolled&&(d.held.every(Boolean)||d.rolls>=3);
    const dice=d.dice.map((v,i)=>die(v,i,d.held[i],!can()||!d.rolled||d.rolls>=3,d.rolled)).join('');
    const scores=(d.scores[d.turn]||{});
    const sheet=visible&&ready&&can()?'<div class="up-modal"><div class="up-sheet" role="dialog" aria-label="Scorekaart"><div class="up-head"><strong>📋 Scorekaart</strong><button class="up-button" onclick="upgradeCloseScore()">Sluiten</button></div><div class="up-score-grid">'+
      window.UPGRADE_CATEGORIES.map((cat,i)=>btn(esc(cat)+' <b>'+(scores[i]!==undefined?scores[i]:window.upgradeScoreDice(i,d.dice))+'</b>','score',i,!can()||scores[i]!==undefined,'up-score-cell')).join('')+'</div></div></div>':'';
    const totals=d.scores.map((s,i)=>'<span class="up-chip">'+actor(i)+' · '+window.upgradeTotalScore(s)+' p</span>').join('');
    return head('🎲 Dobbelkoorts',d)+'<div class="up-dice-table"><div class="up-dice">'+dice+'</div><small>Worp '+d.rolls+' / 3 · tik op een dobbelsteen om hem vast te zetten</small></div>'+
      '<div class="up-actions">'+btn('🎲 Gooi losse dobbelstenen','roll',undefined,!can()||d.rolls>=3||d.held.every(Boolean),'up-button primary')+
      '<button class="up-button" '+(!can()||!ready?'disabled':'')+' onclick="upgradeMayOpenScore()">📋 Open scorekaart</button></div><div class="up-chips">'+totals+'</div>'+sheet;
  }
  function facts(d){
    const categories=[...new Set((window.WEETJES_BANK||[]).map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'nl'));
    const groups=new Map();
    categories.forEach(c=>{const parts=c.split(' · ');if(parts.length>1){if(!groups.has(parts[0]))groups.set(parts[0],[]);groups.get(parts[0]).push(c);}});
    const option=(value,label)=>'<option value="'+esc(value)+'" '+(d.category===value?'selected':'')+'>'+esc(label)+'</option>';
    const opts=option('*','Alle categorieën')+[...groups].map(([group,items])=>'<optgroup label="'+esc(group)+'">'+option('@'+group,'Alle '+group.toLowerCase())+items.map(c=>option(c,c.split(' · ').slice(1).join(' · '))).join('')+'</optgroup>').join('')+
      categories.filter(c=>!c.includes(' · ')).map(c=>option(c,c)).join('');
    const quiz=d.mode==='quiz',q=d.statement;
    const card=d.empty?'<div class="up-fact-card"><b>🏁</b><h2>Alle weetjes in deze keuze zijn geweest!</h2><p>Kies een andere categorie of start een nieuw potje.</p></div>':
      quiz?'<div class="up-fact-card"><b>🧠</b><small>RAAD HET WEETJE</small><h2>'+esc(q?.text)+'</h2>'+
        (d.answer===null?'<div class="up-actions">'+btn('✅ Waar','answer',true,!can())+btn('❌ Niet waar','answer',false,!can())+'</div>':'<p>'+((d.answer===q?.truth)?'🎉 Goed geraden!':'💡 Het juiste antwoord is gemarkeerd.')+' '+esc(q?.truth?'Waar.':'Niet waar.')+' '+esc(q?.why||'')+'</p>')+'</div>':
      '<div class="up-fact-card"><b>💡</b><small>WIST JE DAT...</small><h2>'+esc(d.fact?.text)+'</h2><p>'+esc(d.fact?.category)+'</p></div>';
    return '<div class="up-head"><span>💡 Leuke weetjes</span><strong>'+(d.count??d.used?.length??0)+' gezien</strong></div>'+
      '<div class="up-fact-tools"><label>Categorie <select '+(!can()?'disabled':'')+' onchange="upgradeAction(\'fact\',this.value)">'+opts+'</select></label>'+
      '<div class="up-actions">'+btn('🎲 Willekeurig uit alles','fact','*',!can())+
      btn(quiz?'💡 Gewoon weetje':'🧠 Raad het weetje','mode',quiz?'read':'quiz',!can())+'</div></div>'+card+
      btn('Volgend weetje →','fact',d.category,!can()||d.empty,'up-button primary')+
      '<small class="up-source">Landenfeiten uit <a href="https://github.com/mledoze/countries" target="_blank" rel="noopener">mledoze/countries</a> · <a href="countries-LICENSE.txt" target="_blank" rel="noopener">ODbL 1.0</a></small>';
  }
  function impostor(d){
    const info=window.upgradePeekInfo(),inRoom=Boolean(window.roomEngine?.connected);
    const myIndex=inRoom?state.players.findIndex((p,i)=>window.upgradeTurnUid(i)===window.roomEngine.authUid):d.turn;
    if(d.phase==='peek'){
      const ready=d.ready.includes(myIndex);
      return head('🕵️ Impostor',d)+'<div class="up-private-card"><b>'+(info?(info.role==='impostor'?'🕵️':'🤫'):'🔒')+'</b><h2>'+
        (info?(info.role==='impostor'?'Jij bent de Impostor':'Jouw woord: '+esc(info.word)):'Open jouw eigen kaart')+'</h2>'+
        '<button class="up-button" '+(myIndex<0?'disabled':'')+' onclick="upgradePeek()">'+(info?'Verberg kaart':'👁️ Open mijn kaart')+'</button></div>'+
        note(d.ready.length+' / '+state.players.length+' spelers klaar')+
        btn('Verder naar volgende speler →','ready',undefined,!can()||!info||ready,'up-button primary');
    }
    if(d.phase==='vote')return head('🗳️ Stemronde',d)+'<div class="up-private-card"><h2>Wie is de Impostor?</h2><p>Iedere speler kiest één andere speler. '+d.voted.length+' / '+state.players.length+' stemmen uitgebracht.</p></div>'+
      '<div class="up-votes">'+state.players.map((p,i)=>btn(actor(i),'vote',i,!can()||i===d.turn)).join('')+'</div>';
    return '<div class="up-private-card"><b>🏆</b><h2>De Impostor was '+actor(d.impostor)+'</h2><p>Het woord was '+esc(d.word)+'.</p></div>'+
      '<div class="up-votes">'+(d.results||[]).map(r=>'<div class="up-chip">'+actor(r.player)+' · '+r.votes+' stemmen</div>').join('')+'</div>';
  }
  const views={kopOfMunt:coin,vierOpEenRij:four,boterKaasEieren:ttt,memory,lingo,yahtzee,weetjes300:facts,impostor};
  window.renderUpgradedGame=d=>{
    const stage=document.getElementById('game-stage');if(!stage||!d||!views[d.id])return;
    const memoryScroll=stage.querySelector('.up-memory')?.scrollTop||0;
    stage.innerHTML='<div class="up-game">'+(d.syncFailed?'<button class="up-button" onclick="retryUpgradedGame()">🔄 Synchroniseer opnieuw</button>':'')+views[d.id](d)+(d.done&&(!window.roomEngine?.connected||window.roomSession?.isHost)?'<button class="up-button primary" onclick="openSetup(state.currentGameId)">Nieuw potje</button>':'')+'</div>';
    const memory=stage.querySelector('.up-memory');if(memory)memory.scrollTop=memoryScroll;
  };
})();
