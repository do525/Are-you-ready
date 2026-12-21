// Lokale Chrome-test. De twee QR-vensters praten via geheugen, zonder externe kamer.
const assert=require('node:assert/strict');
const path=require('node:path');
const vm=require('node:vm');
const fs=require('node:fs');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'index.html')).href;
const range=n=>Array.from({length:n},(_,i)=>i);
const pack={};
const state={players:range(6).map(i=>({name:'Test'+i})),vsAiMode:'pvp'};
const ctx={state,Festival:{range,register:(id,game)=>pack[id]=game,room:()=>false,shuffle:a=>[...a].sort(()=>Math.random()-.5),
  finish:(d,winners,title)=>{d.result={winners,title};}}};
for(const file of ['festival-board.js','minigolf.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,file),'utf8'),ctx);
function round(id,n){
  const d={n,turn:0,round:1},s={seats:[]};pack[id].init(d,s);
  const play=(op,v)=>assert.ok(pack[id].play(d,s,op,v),id+' ongeldige zet '+op+' '+JSON.stringify(v));
  return {d,s,play};
}
function gameTests(){
  {
    const {d,s,play}=round('zeeslag',2),ships=[[0,1,2,3],[8,9,10],[16,17,18],[24,25]];
    assert.ok(!pack.zeeslag.play(d,s,'deploy',[[0,1,2,3],[0,1,2],[8,9,10],[11,12]]));
    play('deploy',ships);play('deploy',ships);play('fire',63);play('fire',62);
    ships.flat().forEach(k=>play('fire',k));assert.equal(d.result.winners[0],0);
  }
  {
    const {d,s,play}=round('dammen',2);
    d.board=Array(100).fill(0);d.board[61]=1;d.board[52]=-1;d.board[34]=-1;
    assert.ok(!pack.dammen.play(d,s,'move',{from:61,path:[43]}));
    play('move',{from:61,path:[43,25]});assert.equal(d.result.winners[0],0);
    const king=round('dammen',2);king.d.board=Array(100).fill(0);king.d.board[10]=1;king.d.board[87]=-1;
    king.play('move',{from:10,path:[1]});assert.equal(king.d.board[1],2);
  }
  for(const n of [2,3,4]){
    for(let i=0;i<12;i++){
      const {d,s,play}=round('domino',n);
      for(let j=0;j<180&&!d.result;j++){
        const a=s.seats[d.turn].hand,row=d.row;
        const l=a.findIndex(t=>!row.length||t.includes(row[0][0])),r=a.findIndex(t=>row.length&&t.includes(row.at(-1)[1]));
        if(l!==-1)play('left',l);else if(r!==-1)play('right',r);else play('draw');
        assert.equal(d.counts.reduce((a,b)=>a+b,0)+s.stock.length+d.row.length,28);
        assert.ok(row.every((t,k)=>!k||t[0]===row[k-1][1]));
      }
      assert.ok(d.result);
    }
  }
  for(const n of [2,3,4,5,6]){
    const {d,s,play}=round('kwartet',n);
    for(let j=0;j<100&&!d.result;j++){
      const first=s.seats[d.turn].hand[0],other=s.seats.findIndex((a,k)=>k!==d.turn&&a.hand.some(x=>(x>>2)===(first>>2)));
      play('request',[other,s.seats[other].hand.find(x=>(x>>2)===(first>>2))]);
    }
    assert.equal(d.sets.flat().length,8);
  }
  const golf=round('minigolf',2);
  for(let i=0;i<80&&!golf.d.result;i++){
    golf.play('shot',[i%5,90]);assert.ok(golf.d.flight.points.every(([x,y])=>x>=9.9&&x<=590.1&&y>=9.9&&y<=390.1));golf.play('land');
  }
  assert.ok(golf.d.result);
  const direct=round('minigolf',2);direct.d.ball=[475,82];direct.play('shot',[0,24]);direct.play('land');assert.equal(direct.d.turn,1);
}
async function run(){
  gameTests();
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    const errors=[];
    async function page(){
      const p=await b.newPage({viewport:{width:390,height:844}});
      p.on('pageerror',e=>errors.push(e.message));await p.route('https://**',r=>r.abort());
      await p.goto(url);await p.addStyleTag({content:'*,*::after,*::before{transition:none!important;animation:none!important}'});
      await p.evaluate(()=>{
        state.soundOn=false;enterHub();state.vsAiMode='pvp';
        window.game=id=>{showScreen('hub-screen');openSetup(id);window._baseStartCurrentGame();};
        window.board=()=>JSON.parse(Festival.snapshot().serialized);
        window.tap=(op,v)=>{
          const e=[...document.querySelectorAll('#game-stage [data-op]')].find(e=>e.dataset.op===op&&(v===undefined||e.dataset.v===String(v))&&!e.disabled);
          if(!e)throw new Error('Knop ontbreekt '+op+' '+v+' '+document.querySelector('#game-stage').innerText);e.click();
        };
        window.typeAnswer=text=>{document.querySelector('#game-stage .fp-input').value=text;tap('submit');};
      });return p;
    }
    const p=await page();
    assert.equal(await p.locator('[data-start],#library-search,[data-lucky]').count(),0);
    assert.equal(await p.locator('.lib-topics [data-filter]').count(),8);
    await p.locator('[data-filter=party]').click();
    await p.locator('[data-start=vraagMaarRaak]').click();
    await p.evaluate(async()=>{
      const el=q=>document.querySelector(q);
      const click=q=>el(q).click();
      const themes=VMR_CATEGORIES.filter(c=>c.group==='themas');
      if(themes.length!==12||VMR_CATEGORIES.length!==22||el('#custom-q-cat-select').length!==22)throw Error('Thema’s ontbreken');
      const originals=new Set(VMR_CATEGORIES.filter(c=>!c.group).flatMap(c=>VMR_POOL[c.id]).map(questionIdentity));
      const defaults=[...state.vmrSelectedCats];
      click('#vmr-clear');
      if(!el('#start-game-btn').disabled)throw Error('Lege keuze mogelijk');
      click('[data-vmr-cat=grappigeVragen]');
      click('[data-vmr-group=themas]');
      click('[data-vmr-cat=groepsapp]');
      click('[data-vmr-group=basis]');
      if(el('#vmr-count').innerText!=='2 gekozen'||!el('[data-vmr-cat=grappigeVragen].active'))throw Error('Mix verloren');
      click('#vmr-toggle-all-btn');
      if(state.vmrSelectedCats.length!==22)throw Error('Niet alle categorieën geselecteerd');
      click('[data-vmr-group=themas]');
      const seen=new Set();
      for(const c of themes){
        click('#vmr-clear');
        click('[data-vmr-cat='+c.id+']');
        await startCurrentGame();
        for(let i=0;i<20;i++){
          const text=el('#game-stage .prompt-text').textContent;
          const key=questionIdentity(text);
          if(!VMR_POOL[c.id].includes(text)||originals.has(key)||seen.has(key))throw Error('Verkeerde of dubbele vraag '+text);
          seen.add(key);
          click('#game-stage .prompt-card');
        }
        if(!state.questionGameEnded)throw Error('Geen einde na twintig kaarten '+c.id);
        openSetup('vraagMaarRaak');
      }
      if(seen.size!==240)throw Error('Vragen ontbreken');
      state.vmrSelectedCats=defaults;
      click('#setup-back-btn');
      click('.lib-back');
    });
    await p.evaluate(()=>{
      const all=new Set();
      const categories=[...document.querySelectorAll('.lib-topics [data-filter]')].map(b=>b.dataset.filter);
      for(const id of categories){
        document.querySelector('[data-filter='+id+']').click();
        const choices=[...document.querySelectorAll('[data-start]')];
        if(!choices.length)throw Error('Lege categorie '+id);
        choices.forEach(b=>all.add(b.dataset.start));
        document.querySelector('.lib-back').click();
        if(document.querySelector('[data-start]'))throw Error('Spellen op het categoriescherm');
      }
      if(all.size!==61)throw Error('Mist categorie '+GAMES.filter(g=>!all.has(g.id)).map(g=>g.id));
      document.querySelector('[data-filter=all]').click();
    });
    assert.equal(await p.locator('[data-start]').count(),61);
    await p.locator('#library-search').fill('Roulette');
    assert.deepEqual(await p.locator('[data-start]').evaluateAll(list=>list.map(b=>b.dataset.start)),['roulette']);
    await p.locator('.lib-back').click();
    await p.locator('[data-filter=luck]').click();
    await p.evaluate(async()=>{
      const ids=Object.keys(GOKSPELLEN);
      if(ids.length!==9)throw Error('Geen negen losse gokspellen');
      for(const id of ids){
        document.querySelector('[data-start='+id+']').click();
        const title=GOKSPELLEN[id].title;
        if(document.querySelector('#setup-title').textContent!==title)throw Error('Instellingen '+id);
        await startCurrentGame();
        if(document.querySelector('#active-game-title').textContent!==title.toUpperCase() ||
          !document.querySelector('.gok[data-gok-phase=bets]'))throw Error('Los starten '+id);
        document.querySelector('.gok-mode button:last-child').click();
        if(!document.querySelector('.gok-stake').textContent.includes('slok'))throw Error('Slokken '+id);
        document.querySelector('#game-back-btn').click();
        if(document.querySelector('.lib-row h1').innerText!=='Gokspellen')throw Error('Terug naar gokspellen');
      }
    });
    await p.locator('.lib-back').click();
    await p.locator('[data-filter=all]').click();
    await p.locator('#library-search').fill('teken');
    assert.equal(await p.locator('[data-start]').count(),2);
    await p.locator('.lib-back').click();
    await p.locator('[data-filter="new"]').click();
    assert.equal(await p.locator('[data-start]').count(),15);
    await p.locator('[data-heart="minigolf"]').click();
    await p.locator('.lib-back').click();
    await p.locator('[data-filter="fav"]').click();
    assert.equal(await p.locator('[data-start]').count(),1);
    assert.ok(await p.evaluate(()=>localStorage.getItem('ayr.favorieten.v1').includes('minigolf')));
    await p.locator('[data-start=minigolf]').click();
    await p.locator('#setup-back-btn').click();
    assert.equal(await p.locator('.lib-row h1').innerText(),'Favorieten');
    await p.locator('#btn-home').click();
    await p.locator('#splash-screen').click();
    assert.equal(await p.locator('[data-start]').count(),0);
    await p.locator('[data-filter=arcade]').click();
    await p.locator('[data-start=minigolf]').click();await p.locator('#start-game-btn').click();
    await p.locator('[data-op=swing]').click();await p.waitForFunction(()=>board().shots===1&&!board().flight);
    await p.evaluate(()=>{
      const done=()=>{if(!board().result)throw new Error('Uitslag ontbreekt '+board().id);tap('again');if(board().result)throw Error('Geen herstart');};
      game('plinko');gokActie('sips');gokActie('confirm');gokActie('confirm');
      if(!document.querySelector('.fp-plinko animateMotion')||!document.querySelector('.gok header').innerText.includes('Slokken'))throw Error('Geen Plinko-animatie');
      state.mode='drank';game('wieZou');tap('show');tap('vote',1);tap('show');tap('vote',1);
      if(state.players[1].score!==0||!document.querySelector('.fp-result').innerText.includes('slok'))throw Error('Geen slokkenmodus');
      done();state.mode='punten';
      game('tweeWaarheden');tap('show');document.querySelectorAll('.fp-input').forEach((el,i)=>el.value='Zin '+i);
      document.querySelectorAll('[name=lie]')[1].click();tap('write');tap('show');tap('guess',1);done();
      game('tijdbom');tap('ignite');tap('pass');const now=Date.now;Date.now=()=>now()+50000;tap('pass');Date.now=now;done();
      game('rangschik');tap('show');tap('down',0);tap('save');tap('show');tap('save');done();
      game('geheimeMissie');for(let i=0;i<2;i++){tap('show');tap('ready');}
      game('emojiQuiz');for(let i=0;i<6;i++){tap('answer',2);tap('next');}done();
      game('geheimeMissie');tap('review');for(let i=0;i<2;i++){tap('show');tap('mark',1);}done();
      game('wieSchreef');for(let i=0;i<2;i++){tap('show');document.querySelector('.fp-input').value='Verhaal '+i;tap('write');}
      for(let i=0;i<4;i++){tap('show');tap('guess',Number(board().answer.at(-1)));}done();
      game('zeeslag');for(let i=0;i<2;i++){tap('show');tap('ready');}tap('show');tap('fire',3);
      game('domino');tap('show');tap('pick',0);tap('left');
      game('kwartet');tap('show');tap('ask');
      game('dammen');tap('square',61);tap('square',50);
      if(board().turn!==1)throw Error('Dammen beurt');
      state.vsAiMode='ai';game('dammen');tap('square',61);tap('square',50);
    });
    await p.waitForFunction(()=>board().steps===2);
    async function draw(p){
      const c=p.locator('.fp-pad');await c.waitFor({timeout:3000});const r=await c.boundingBox();
      await p.mouse.move(r.x+12,r.y+12);await p.mouse.down();await p.mouse.move(r.x+120,r.y+85,{steps:10});await p.mouse.up();
      await p.evaluate(()=>tap('send'));
    }
    await p.evaluate(()=>{game('tekenen');tap('show');});await draw(p);
    await p.evaluate(()=>{tap('show');typeAnswer('test');if(!board().result)throw Error('Tekening niet ontvangen');game('tekenketting');});
    for(let i=0;i<2;i++){await p.evaluate(()=>tap('show'));await draw(p);await p.evaluate(()=>{tap('show');typeAnswer('kat');});}
    assert.equal(await p.locator('.fp-story figure').count(),5);
    const guest=await page();
    for(const [index,tab] of [p,guest].entries())await tab.evaluate(index=>{
      state.players=['Alex','Sam'].map((name,i)=>({name,avatar:AVATARS[i],score:0,uid:'u'+i}));
      showScreen('hub-screen');
      Object.assign(window.roomSession,{isHost:index===0,hostName:'Alex',hostParticipates:true,myParticipates:true,myPlayerName:state.players[index].name});
      Object.assign(window.roomEngine,{connected:true,authUid:'u'+index,gameEpoch:42,sessionRef:'mock',turnNumber:1,write:async data=>Object.assign(window.session,data),
        writePrivate:async (uid,data)=>window.secret=data,submitAction:async a=>{window.sent=a;return true;}});
      window.liveRoom.code='ABCD';window.session={players:{u0:state.players[0],u1:state.players[1]}};
    },index);
    const share=async()=>{
      const session=await p.evaluate(async()=>{await roomEngine.turnWriteQueue;return {...window.session,privateGameData:window.secret};});
      await guest.evaluate(s=>window.roomEngine.apply(s),session);return session;
    };
    const relay=async()=>{
      const a=await guest.evaluate(()=>window.sent);assert.equal(a.type,'upgrade');
      await p.evaluate(a=>{
        window.relayRevision=board().rev;
        const action={...a,name:'Sam',playerId:'u1',ts:Date.now(),turnNumber:window.session.turnNumber};
        roomEngine.applyGuestActions({...window.session,actions:{u1:action}});
      },a);
      await p.waitForFunction(()=>board().rev>window.relayRevision,null,{timeout:3500});
      await p.evaluate(async()=>{await roomEngine.turnWriteQueue;});
      await guest.evaluate(()=>{window.sent=null;});await share();
    };
    await p.evaluate(async()=>{game('tekenen');await roomEngine.publishGame();});
    const opening=await share();assert.ok(!opening.stageHtml&&!opening.gameData.serialized.includes('word'));
    await draw(p);await share();
    await guest.evaluate(()=>typeAnswer('zeer geheime gok'));
    await guest.waitForFunction(()=>window.sent);
    assert.ok(!(await guest.evaluate(()=>JSON.stringify(window.sent))).includes('geheime gok'));
    await relay();assert.equal(await guest.evaluate(()=>board().answers[0].text),'zeer geheime gok');
    await p.evaluate(()=>tap('again'));await share();await draw(guest);await guest.waitForFunction(()=>window.sent);await relay();
    await p.evaluate(()=>typeAnswer('ok'));await share();assert.ok(await guest.evaluate(()=>board().result));
    // Controleer ook een afgeschermde groepstem, een doorgegeven tekening en een kaartverzoek.
    for (const id of ['wieSchreef','tekenketting','kwartet']){
      await p.evaluate(async id=>{
        window.roomEngine.connected=false;showScreen('hub-screen');window.roomEngine.connected=true;
        roomEngine.gameEpoch++;
        openSetup(id);window._baseStartCurrentGame();await roomEngine.publishGame();
      },id);
      await share();
      if(id==='wieSchreef'){
        await p.evaluate(()=>{document.querySelector('.fp-input').value='Allereerst';tap('write');});
        const s=await share();assert.ok(!s.gameData.serialized.includes('Allereerst'));
        await guest.evaluate(()=>{document.querySelector('.fp-input').value='Nog een antwoord';tap('write');});
        await guest.waitForFunction(()=>window.sent);await relay();
        assert.ok(await p.evaluate(()=>board().answer));
      }
      if(id==='tekenketting'){
        await draw(p);const s=await share();assert.ok(!s.gameData.serialized.includes('lines'));
        assert.ok(await guest.locator('.fp-sketch').count());
        await guest.evaluate(()=>typeAnswer('appeltaart'));await guest.waitForFunction(()=>window.sent);await relay();
        assert.match(await p.locator('.fp-panel').innerText(),/appeltaart/);
      }
      if(id==='kwartet'){
        await p.evaluate(()=>tap('ask'));const s=await share();
        assert.ok(!s.gameData.serialized.includes('hand'));
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Geslaagd voor het menu, 240 nieuwe vragen, negen losse gokspellen, spelrondes, dam-AI, tekenbord en gekoppelde privébeurten.');
  }finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
