/* Spellen met een eigen weergave en gedeelde, gecontroleerde beurten. */
(function(){
  const ids=['kopOfMunt','vierOpEenRij','boterKaasEieren','weetjes300','lingo','yahtzee','memory','impostor'];
  window.UPGRADED_GAME_IDS=ids;
  window.setMemoryCardCount=value=>{
    const n=Math.max(4,Math.min(100,Math.floor((Number(value)||24)/2)*2));state.memoryCardCount=n;
    const slider=document.getElementById("memory-count-slider"),label=document.getElementById("memory-count-val");
    if(slider)slider.value=n;if(label)label.textContent=n+" kaartjes";return n;
  };
  window.setMemoryCardCount(state.memoryCardCount||24);
  const has=id=>ids.includes(id);
  const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const room=()=>Boolean(window.roomEngine?.connected && window.liveRoom?.code);
  const host=()=>room()&&window.roomSession.isHost;
  const uid=()=>window.roomEngine?.authUid;
  const actorUid=i=>state.players[i]?.uid||((host()&&window.roomSession.hostParticipates&&state.players[i]?.name===window.roomSession.hostName)?uid():null);
  const mayAct=()=>{const d=window.upgradeState;if(!d||d.busy||d.done)return false;if(!room())return !(d.ai&&d.turn===1);return actorUid(d.turn)===uid()&&(host()?window.roomSession.hostParticipates:window.roomSession.myParticipates!==false);};
  const WORDS=`FEEST BLOEM SCHIP KLANK GROEN NACHT LICHT ZOMER TAART BLAUW WATER STOEL PLANT PAARD HAVEN KRANT KRAAN DROOM VOGEL STRAK GLANS PAREL SPEEL BRIEF KLOMP TAFEL KLEUR
    APPEL PEREN PLEIN BROOD BOTER FRUIT SALTO SMELT KRUID ZEEUW KLEIN ZWAAN BOCHT VREDE VRAAG PIANO VLEES MARKT WITTE VILLA BEELD STORM
    STAND SLANG UILEN KROON LEPEL PLANK STEEN KOKEN STUUR BEKER DROOG HEMEL AARDE HELFT SCHAT BUREN GROEP LUNCH WINST FIETS VLIEG TREIN WAGEN SCHIL SPORT TOETS SPELD ZEBRA SPIJT
    KAMER KLAAR PLAAT KADER SMAAK MANGO DAGEN GROOT NODIG STRIP VAART ZEGEN GROND SPEUR BREED BEEST DRAAK ZICHT STRIK VORST GRAAN SFEER
    HAREN LENIG LENTE ZEKER SCHOP ZONDE SPEER RADIO RONDE TAKEL VROEG TROTS BLAAS KABEL KOGEL OEVER DORST HOOFD KAARS KLUIS POTJE TOREN STAGE GELUK LEVEN`.split(/\s+/);
  const CATS=['Enen','Tweeën','Drieën','Vieren','Vijven','Zessen','3 gelijke','4 gelijke','Full house','Kleine straat','Grote straat','Dobbelkoorts','Kans'];
  const words=['Strandfeest','Karaoke','Nachtbus','Kapsalon','Snorkelen','Vuurwerk','Camping','Cocktail','Pretpark','Pannenkoek','Sneeuwpop','Picknick',
    'Luchtballon','Achtbaan','Rommelmarkt','Waterglijbaan','Dierentuin','Tandarts','Spiegel','Supermarkt','Bioscoop','Regenjas','Koffer','Vliegveld',
    'Bakkerij','Voetbalstadion','Fietspomp','Vuurtoren','Bergtop','Brandweer','Schatkaart','Rugzak','Piratenschip','Kasteel','Kerstboom','Ochtendspits',
    'Schaatsbaan','Slagroom','Speeltuin','Wasmachine','Zonnebril','Museum','Bibliotheek','Gitaarsolo','Pizzadoos','Escaperoom','Vuurtorenwachter','Surfplank'];
  const icons=['🍕','🍻','🎉','🔥','👑','💎','🚀','🦄','🎸','🍩','⚡','🏆','🐶','🐱','🐼','🦊','🐸','🐯','🦁','🐷','🐨','🐧','🦉','🦈','🦖','🤖','👻','👽','🤠','🥷','🎈','🧸','🎯','🎲','🃏','🎵','🌈','☀️','🌙','⭐','🍀','🍎','🍓','🍒','🥑','🍔','🍟','🌮','🍇','🐝','🦋','🐳','🌵','🍉','🎁','🪐','🎺','🧩','🛸','🏝️','🦀','🐢','🥨','🍋','🚲'];
  const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const clone=o=>JSON.parse(JSON.stringify(o));
  let lastCoinSerial=-1, peekKey='', draft='', scoreOpen=null, aiTimer=null, writeQueue=Promise.resolve();
  function playerCount(){return Math.max(1,state.players.length);}
  function next(d){const n=['vierOpEenRij','boterKaasEieren'].includes(d.id)?2:playerCount();d.turn=(d.turn+1)%n;state.turnIndex=d.turn;}
  function result4(grid,p){
    for(let r=0;r<6;r++)for(let c=0;c<7;c++)if(grid[r][c]===p)
      for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
        let n=1;while(n<4&&grid[r+dr*n]?.[c+dc*n]===p)n++;
        if(n===4)return [0,1,2,3].map(i=>(r+i*dr)*7+c+i*dc);
      }
    return false;
  }
  function drop(g,c,p){if(!Number.isInteger(c)||c<0||c>6)return false;for(let r=5;r>=0;r--)if(!g[r][c]){g[r][c]=p;return true;}return false;}
  function evaluate(g){
    let score=0;for(let r=0;r<6;r++)if(g[r][3]===2)score+=4;
    for(let r=0;r<6;r++)for(let c=0;c<7;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
      const a=[];for(let k=0;k<4;k++)a.push(g[r+dr*k]?.[c+dc*k]);
      if(a.some(x=>x===undefined))continue;
      const me=a.filter(x=>x===2).length,opp=a.filter(x=>x===1).length;
      if(!opp)score+=[0,1,8,55,10000][me];
      if(!me)score-=[0,1,10,75,10000][opp];
    }return score;
  }
  function best4(grid){
    const order=[3,2,4,1,5,0,6];
    function search(depth,max,alpha,beta){
      if(result4(grid,2))return 100000+depth;
      if(result4(grid,1))return -100000-depth;
      const legal=order.filter(c=>!grid[0][c]);
      if(!depth||!legal.length)return evaluate(grid);
      let best=max?-Infinity:Infinity;
      for(const c of legal){
        const p=max?2:1;drop(grid,c,p);
        let r=0;for(let row=0;row<6;row++)if(grid[row][c]===p){r=row;break;}
        const v=search(depth-1,!max,alpha,beta);grid[r][c]=0;
        best=max?Math.max(best,v):Math.min(best,v);
        if(max)alpha=Math.max(alpha,best);else beta=Math.min(beta,best);
        if(beta<=alpha)break;
      }return best;
    }
    let best=-Infinity,choice=-1;
    for(const c of order){if(!drop(grid,c,2))continue;let r=0;while(grid[r][c]!==2)r++;
      const v=search(4,false,-Infinity,Infinity);grid[r][c]=0;if(v>best){best=v;choice=c;}}
    return choice;
  }
  function winnerT(c){for(const [a,b,d] of lines)if(c[a]&&c[a]===c[b]&&c[a]===c[d])return c[a];return c.every(Boolean)?'draw':null;}
  function bestT(c,me=true){
    const w=winnerT(c);if(w)return w==='draw'?0:w==='O'?10:-10;
    let best=me?-Infinity:Infinity;for(let i=0;i<9;i++)if(!c[i]){c[i]=me?'O':'X';const v=bestT(c,!me);c[i]='';best=me?Math.max(best,v):Math.min(best,v);}return best;
  }
  function chooseT(c){let score=-Infinity,index=-1;for(let i=0;i<9;i++)if(!c[i]){c[i]='O';const v=bestT(c,false);c[i]='';if(v>score){score=v;index=i;}}return index;}
  function die(){return 1+Math.floor(Math.random()*6);}
  function scoreDice(cat,dice){
    const counts=Array(7).fill(0);dice.forEach(v=>counts[v]++);
    const sum=dice.reduce((a,b)=>a+b,0), max=Math.max(...counts);
    const straight=n=>{let k=0;for(let i=1;i<=6;i++){k=counts[i]?k+1:0;if(k>=n)return true;}return false;};
    if(cat<6)return counts[cat+1]*(cat+1);
    if(cat===6)return max>=3?sum:0;if(cat===7)return max>=4?sum:0;
    if(cat===8)return counts.includes(3)&&counts.includes(2)?25:0;
    if(cat===9)return straight(4)?30:0;if(cat===10)return straight(5)?40:0;
    if(cat===11)return max===5?50:0;return sum;
  }
  function totalScore(scores){const upper=Object.entries(scores||{}).filter(([i])=>Number(i)<6).reduce((a,[,v])=>a+Number(v),0);return Object.values(scores||{}).reduce((a,v)=>a+Number(v),0)+(upper>=63?35:0);}
  window.upgradeTotalScore=totalScore;
  function evalWord(word,target){
    const result=Array(5).fill('miss'),left={};
    for(let i=0;i<5;i++){if(word[i]===target[i])result[i]='good';else left[target[i]]=(left[target[i]]||0)+1;}
    for(let i=0;i<5;i++)if(result[i]!=='good'&&left[word[i]]>0){result[i]='near';left[word[i]]--;}
    return result;
  }
  function chooseFact(d){
    const bank=window.WEETJES_BANK||[];
    const f=d.remaining.pop();
    if(!f){d.fact=null;d.statement=null;d.done=true;return;}
    d.count++;d.answer=null;
    if(d.mode==='quiz'){
      let text=f.text,truth=true;
      if(f.falseText&&Math.random()<.5){text=f.falseText;truth=false;}
      const capital=/^De hoofdstad van (.+) is (.+)\.$/.exec(f.text);
      if(truth&&capital&&Math.random()<.5){
        const others=bank.filter(x=>x.id.endsWith('-capital')&&x.id!==f.id&&!x.text.endsWith('is '+capital[2]+'.'));
        if(others.length){const other=others[Math.floor(Math.random()*others.length)].text.match(/ is (.+)\.$/);
          if(other){text='De hoofdstad van '+capital[1]+' is '+other[1]+'.';truth=false;}}
      }
      d.fact=null;d.statement={text,truth,why:truth?'':f.text};
    }else{d.fact=f;d.statement=null;}
  }
  function publicState(d){
    if(!d)return null;
    const common={id:d.id,turn:d.turn,revision:d.revision,done:d.done,ai:d.ai};
    switch(d.id){
      case 'kopOfMunt':return {...common,pick:d.pick,result:d.result,serial:d.serial,message:d.message};
      case 'vierOpEenRij':return {...common,grid:d.grid,winner:d.winner,line:d.line||[],last:d.last??-1};
      case 'boterKaasEieren':return {...common,cells:d.cells,winner:d.winner,line:d.line||[]};
      case 'memory':return {...common,cards:d.cards.map(c=>({open:c.open,matched:c.matched,...(c.open||c.matched?{sym:c.sym}:{})})),pairs:d.pairs,byPlayer:d.byPlayer,locked:d.locked};
      case 'lingo':return {...common,rows:d.rows,first:d.target[0],...(d.done?{target:d.target}:{}),message:d.message};
      case 'yahtzee':return {...common,dice:d.dice,held:d.held,rolls:d.rolls,scores:d.scores,scoreOpen:d.scoreOpen,rolled:d.rolled};
      case 'weetjes300':return {...common,fact:d.fact?{text:d.fact.text}:null,count:d.count,mode:d.mode,answer:d.answer,
        statement:d.statement&&d.answer===null?{text:d.statement.text}:d.statement};
      case 'impostor':return {...common,phase:d.phase,ready:d.ready,voted:d.voted,results:d.done?d.results:null,impostor:d.done?d.impostor:null,word:d.done?d.word:null,privateVersion:d.privateVersion};
      default:return common;
    }
  }
  function init(id,revision=0){
    clearTimeout(aiTimer);peekKey='';draft='';scoreOpen=null;lastCoinSerial=-1;
    const d={id,turn:0,revision,done:false,ai:!room()&&(!state.vsAiMode||state.vsAiMode==='ai')&&['vierOpEenRij','boterKaasEieren'].includes(id)};
    if(id==='kopOfMunt')Object.assign(d,{pick:'kop',result:null,serial:0,message:'Kies kop of munt en tik op de munt.'});
    if(id==='vierOpEenRij')Object.assign(d,{grid:Array.from({length:6},()=>Array(7).fill(0)),winner:null});
    if(id==='boterKaasEieren')Object.assign(d,{cells:Array(9).fill(''),winner:null});
    if(id==='memory'){
      const total=Math.max(4,Math.min(100,Math.floor(Number(state.memoryCardCount||24)/2)*2));
      const symbols=shuffle(icons).slice(0,total/2);
      d.cards=shuffle([...symbols,...symbols]).map(sym=>({sym,open:false,matched:false}));
      d.pairs=0;d.byPlayer=state.players.map(()=>0);d.first=null;d.locked=false;
    }
    if(id==='lingo'){d.target=WORDS[Math.floor(Math.random()*WORDS.length)];d.rows=[];d.message='Raad het woord van vijf letters.';}
    if(id==='yahtzee')Object.assign(d,{dice:[1,2,3,4,5],held:Array(5).fill(false),rolls:0,rolled:false,scoreOpen:false,scores:state.players.map(()=>({}))});
    if(id==='weetjes300'){
      Object.assign(d,{remaining:shuffle(window.WEETJES_BANK||[]),count:0,mode:state.weetjesMode==='quiz'?'quiz':'read',answer:null,statement:null});
      chooseFact(d);
    }
    if(id==='impostor'){
      d.word=words[Math.floor(Math.random()*words.length)];d.impostor=Math.floor(Math.random()*playerCount());
      d.phase='peek';d.ready=[];d.voted=[];d.votes={};d.results=[];d.privateVersion=Date.now().toString(36)+Math.random().toString(36).slice(2);
    }
    state.turnIndex=0;window.upgradeState=d;window.upgradePrivate=null;render();
  }
  async function beforePublish(){
    const d=window.upgradeState;if(!host()||!d||d.id!=='impostor')return;
    await Promise.all(state.players.map((p,i)=>p.uid&&p.uid!==uid()?window.roomEngine.writePrivate(p.uid,{
      gameId:d.id,gameEpoch:window.roomEngine.gameEpoch,version:d.privateVersion,role:i===d.impostor?'impostor':'burger',word:i===d.impostor?null:d.word
    }):Promise.resolve()));
  }
  function render(){window.renderUpgradedGame?.(window.upgradeState);}
  function publish(d){
    if(!host()){render();scheduleAI(d);return;}
    d.busy=true;render();
    const r=window.roomEngine, epoch=r.gameEpoch;
    const task=writeQueue.catch(()=>{}).then(async()=>{
      if(!r.connected||r.gameEpoch!==epoch||window.upgradeState!==d)return;
      const turnNumber=++r.turnNumber;
      const playersSnapshot=state.players.map(p=>({name:p.name,avatar:p.avatar||'🦁',uid:p.uid||null,score:Number(p.score)||0}));
      await r.write({gameData:pack(d),turnIndex:d.turn,turnNumber,turnUid:actorUid(d.turn),playersSnapshot,privateHandsVersion:d.privateVersion||null});
    }).then(()=>{d.syncFailed=false;}).catch(()=>{d.syncFailed=true;showToast('⚠️ Spelstatus delen mislukt. Probeer opnieuw.');})
      .finally(()=>{d.busy=false;if(window.upgradeState===d)render();});
    writeQueue=task;return task;
  }
  window.retryUpgradedGame=()=>{const d=window.upgradeState;if(host()&&d&&!d.busy)publish(d);};
  function activeRound(d){
    return window.upgradeState===d&&state.currentGameId===d.id&&document.getElementById('game-screen')?.classList.contains('active');
  }
  function scheduleAI(d){
    if(!d.ai||d.turn!==1||d.done)return;
    clearTimeout(aiTimer);aiTimer=setTimeout(()=>{
      if(!activeRound(d))return;
      const value=d.id==='vierOpEenRij'?best4(d.grid):chooseT(d.cells);
      apply(d,{op:'place',value},true);
    },350);
  }
  function apply(d,a,bot=false){
    if(!d||!a||d.done||d.busy||(!bot&&d.ai&&d.turn===1))return false;
    const v=a.value;let changed=true;
    if(d.id==='vierOpEenRij'&&a.op==='place'){
      if(!drop(d.grid,Number(v),d.turn+1))return false;
      Playfield.cue('drop');
      d.last=d.grid.findIndex(row=>row[Number(v)])*7+Number(v);
      d.line=result4(d.grid,d.turn+1)||[];
      d.winner=d.line.length?d.turn+1:d.grid[0].every(Boolean)?'draw':null;
      if(d.winner)d.done=true;else next(d);
    }else if(d.id==='boterKaasEieren'&&a.op==='place'){
      const i=Number(v);if(!Number.isInteger(i)||i<0||i>8||d.cells[i])return false;
      d.cells[i]=d.turn===0?'X':'O';d.winner=winnerT(d.cells);
      Playfield.cue('move');
      if(d.winner){d.done=true;d.line=lines.find(line=>line.every(pos=>d.cells[pos]===d.winner))||[];}
      else next(d);
    }else if(d.id==='kopOfMunt'&&a.op==='pick'&&['kop','munt'].includes(v)){d.pick=v;
    }else if(d.id==='kopOfMunt'&&a.op==='flip'){
      Playfield.cue('coin');
      d.result=Math.random()<.5?'kop':'munt';d.serial++;
      const p=state.players[d.turn],hit=d.pick===d.result;
      if(hit&&state.mode==='punten'&&p)p.score=(Number(p.score)||0)+1;
      d.message=(p?.name||'Speler')+': '+d.result.toUpperCase()+(hit?(state.mode==='punten'?' · Goed! +1 punt.':' · Goed! Deel 2 slokken uit.'):' · Helaas, mis geraden.');
      next(d);
    }else if(d.id==='memory'&&a.op==='flip'){
      const i=Number(v),c=d.cards[i];if(d.locked||!Number.isInteger(i)||!c||c.open||c.matched)return false;
      Playfield.cue('card');
      c.open=true;if(d.first===null)d.first=i;
      else{
        const j=d.first;d.first=null;
        if(d.cards[j].sym===c.sym){
          c.matched=true;d.cards[j].matched=true;d.pairs++;d.byPlayer[d.turn]++;
          if(state.mode==='punten'&&state.players[d.turn])state.players[d.turn].score++;
          Playfield.cue('match');
          if(d.pairs===d.cards.length/2)d.done=true;
        }
        else{
          d.locked=true;
          setTimeout(()=>{
            if(!activeRound(d))return;
            d.cards[j].open=false;c.open=false;d.locked=false;next(d);d.revision++;publish(d);
          },850);
        }
      }
    }else if(d.id==='lingo'&&a.op==='guess'){
      const word=String(v).toUpperCase();if(!/^[A-Z]{5}$/.test(word)||d.rows.length>=6)return false;
      d.rows.push({word,marks:evalWord(word,d.target)});
      if(word!==d.target)Playfield.cue(d.rows.length===6?'miss':'move');
      if(word===d.target||d.rows.length===6){d.done=true;d.message=word===d.target?'🎉 Gevonden!':'Het woord was '+d.target+'.';}
      else{d.message='Volgende poging.';next(d);}
    }else if(d.id==='yahtzee'&&a.op==='roll'){
      if(d.rolls>=3||d.held.every(Boolean))return false;
      Playfield.cue('die');
      d.dice=d.dice.map((x,i)=>d.held[i]?x:die());d.rolls++;d.rolled=true;d.scoreOpen=d.rolls===3;
    }else if(d.id==='yahtzee'&&a.op==='hold'){
      const i=Number(v);if(!d.rolled||d.rolls>=3||!Number.isInteger(i)||i<0||i>=5)return false;
      d.held[i]=!d.held[i];d.scoreOpen=d.held.every(Boolean);
    }else if(d.id==='yahtzee'&&a.op==='score'){
      const i=Number(v);if(!d.rolled||!(d.held.every(Boolean)||d.rolls===3)||!Number.isInteger(i)||i<0||i>=CATS.length||d.scores[d.turn][i]!==undefined)return false;
      d.scores[d.turn][i]=scoreDice(i,d.dice);
      const p=state.players[d.turn];if(p)p.score=totalScore(d.scores[d.turn]);
      if(d.scores.every(s=>Object.keys(s).length===CATS.length)){d.done=true;d.scoreOpen=false;}
      else{next(d);d.dice=[1,2,3,4,5];d.held=Array(5).fill(false);d.rolls=0;d.rolled=false;d.scoreOpen=false;}
    }else if(d.id==='weetjes300'&&a.op==='fact'){
      if(d.mode==='quiz'&&d.answer===null)return false;
      chooseFact(d);if(!d.done)next(d);
    }else if(d.id==='weetjes300'&&a.op==='answer'&&d.mode==='quiz'&&d.statement&&d.answer===null&&typeof v==='boolean'){d.answer=v;
    }else if(d.id==='impostor'&&a.op==='ready'&&d.phase==='peek'){
      if(!d.ready.includes(d.turn))d.ready.push(d.turn);
      if(d.ready.length===playerCount()){d.phase='vote';d.turn=0;state.turnIndex=0;}else next(d);
    }else if(d.id==='impostor'&&a.op==='vote'&&d.phase==='vote'){
      const i=Number(v);if(!Number.isInteger(i)||i<0||i>=playerCount()||i===d.turn)return false;
      d.votes[d.turn]=i;d.voted.push(d.turn);
      if(d.voted.length===playerCount()){
        const tally=Array(playerCount()).fill(0);Object.values(d.votes).forEach(n=>tally[n]++);
        d.results=tally.map((n,i)=>({player:i,votes:n})).sort((a,b)=>b.votes-a.votes);d.done=true;d.phase='results';
      }else next(d);
    }else changed=false;
    if(!changed)return false;
    if(d.done&&d.line?.length){
      if(!bot&&state.players[d.turn])state.players[d.turn].score++;
    }
    if(d.done&&d.winner!=='draw'&&(d.id!=='lingo'||d.rows.at(-1)?.word===d.target))Playfield.celebrate();
    scoreOpen=null;d.revision++;state.turnIndex=d.turn;publish(d);return true;
  }
  window.startUpgradedGame=id=>{if(window.Festival?.has(id))return Festival.start(id);if(has(id))init(id);};
  window.newUpgradedRound=()=>{
    const d=window.upgradeState;
    if(!d?.done||d.busy||d.id!==state.currentGameId||(room()&&!host()))return;
    if(!['vierOpEenRij','boterKaasEieren'].includes(d.id))return openSetup(d.id);
    // Houd het versienummer oplopend zodat gekoppelde schermen het lege bord accepteren.
    init(d.id,d.revision+1);
    return publish(window.upgradeState);
  };
  const isFestival=()=>window.Festival?.has(state.currentGameId);
  window.upgradeBeforePublish=()=>isFestival()?Festival.beforePublish():beforePublish();
  const pack=d=>d&&has(d.id)&&d.id===state.currentGameId?{id:d.id,serialized:JSON.stringify(publicState(d))}:null;
  window.upgradeSnapshot=()=>isFestival()?Festival.snapshot():pack(window.upgradeState);
  window.upgradePrivateVersion=()=>isFestival()?Festival.version():window.upgradeState?.privateVersion||null;
  window.applyUpgradedRoomData=(data,priv)=>{
    if(isFestival())return Festival.receive(data,priv);
    if(data?.serialized){try{data=JSON.parse(data.serialized);}catch(_){return;}}
    if(!data||!has(data.id)||data.id!==state.currentGameId)return;
    const epoch=window.roomEngine?.gameEpoch;
    if(window.upgradeState?.id===data.id&&window.upgradeState.remote&&window.upgradeState.epoch===epoch&&Number(window.upgradeState.revision)>Number(data.revision))return;
    const old=window.upgradeState;
    if(!old||old.id!==data.id||old.revision!==data.revision){draft='';peekKey='';scoreOpen=null;}
    window.upgradeState={...clone(data),remote:true,epoch};window.upgradePrivate=priv;
    state.turnIndex=data.turn;render();
  };
  window.handleUpgradeRoomAction=a=>{
    if(isFestival())return Festival.remote(a);
    const d=window.upgradeState;if(!host()||!d||a?.id!==d.id||a.revision!==d.revision)return;
    apply(d,a);
  };
  window.upgradeAction=async(op,value)=>{
    const d=window.upgradeState;if(!mayAct())return;
    const a={id:d.id,revision:d.revision,op,...(value!==undefined?{value}:{})};
    if(room()&&!host()){
      try{const sent=await window.roomEngine.submitAction({type:'upgrade',payload:a});if(!sent)showToast('Wacht op de vorige zet.');}
      catch(_){showToast('⚠️ Zet verzenden mislukt. Probeer opnieuw.');}
    }else apply(d,a);
  };
  window.upgradeCanAct=mayAct;
  window.upgradePeek=()=>{const d=window.upgradeState;if(!d||d.id!=='impostor'||d.phase!=='peek')return;
    const i=room()?state.players.findIndex((p,j)=>actorUid(j)===uid()):d.turn;if(i<0)return;
    peekKey=peekKey===d.revision+':'+i?'':d.revision+':'+i;render();};
  window.upgradePeekInfo=()=>{
    const d=window.upgradeState;if(!d)return null;
    const i=room()?state.players.findIndex((p,j)=>actorUid(j)===uid()):d.turn;
    if(i<0||peekKey!==d.revision+':'+i)return null;
    if(!room()||host())return {role:i===d.impostor?'impostor':'burger',word:i===d.impostor?null:d.word};
    const p=window.upgradePrivate;return p?.gameId==='impostor'&&p.version===d.privateVersion&&Number(p.gameEpoch)===Number(window.roomEngine.gameEpoch)?p:null;
  };
  window.upgradeHasPeek=()=>Boolean(window.upgradePeekInfo());
  window.upgradeDraftKey=k=>{const d=window.upgradeState;if(!d||!mayAct())return;
    if(!draft&&d.rows?.length===0)draft=d.first||d.target?.[0]||'';
    if(k==='⌫')draft=d.rows?.length===0&&draft.length<=1?(d.first||d.target?.[0]||''):draft.slice(0,-1);else if(k==='OK'){if(draft.length===5){const w=draft;draft='';window.upgradeAction('guess',w);}return;}
    else if(/^[A-Z]$/.test(k)&&draft.length<5)draft+=k;render();};
  window.upgradeDraft=()=>draft||(window.upgradeState?.rows?.length===0?(window.upgradeState.first||window.upgradeState.target?.[0]||""):"");
  window.upgradeScoreDice=scoreDice;window.UPGRADE_CATEGORIES=CATS;
  window.upgradeMayOpenScore=()=>{scoreOpen=true;render();};
  window.upgradeCloseScore=()=>{scoreOpen=false;render();};
  window.upgradeScoreVisible=()=>scoreOpen===null?Boolean(window.upgradeState?.scoreOpen):scoreOpen;
  window.upgradeTurnUid=actorUid;
  window.UPGRADE_TRUTHS=[
    {text:'Een octopus heeft drie harten.',truth:true,why:'Twee harten pompen bloed naar de kieuwen en één naar het lichaam.'},
    {text:'Een spin heeft zes poten.',truth:false,why:'Een spin heeft acht poten.'},
    {text:'Bananen zijn botanisch bessen.',truth:true,why:'Aardbeien zijn verzamelvruchten.'},
    {text:'Mars draait om de aarde.',truth:false,why:'Mars draait om de zon.'},
    {text:'Een lichtjaar is een afstand.',truth:true,why:'Het is de afstand die licht in een jaar aflegt.'},
    {text:'Een volwassen mens heeft meestal 400 botten.',truth:false,why:'Het gebruikelijke aantal is 206.'},
    {text:'Geluid kan zich door water verplaatsen.',truth:true,why:'Geluid verspreidt zich door trillingen in het water.'},
    {text:'De maan heeft evenveel zwaartekracht aan het oppervlak als de aarde.',truth:false,why:'De zwaartekracht is ongeveer een zesde van die op aarde.'}
  ];
})();
