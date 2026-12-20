/* Lokale browsercontrole voor de vernieuwde spellen. */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const root=__dirname, wait=ms=>new Promise(r=>setTimeout(r,ms));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
  let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(file===root)file=path.join(root,'index.html');
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404).end();return;}
    if(path.basename(file)==='index.html')data=Buffer.from(data.toString('utf8').replace(/<link[^>]+(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/g,''));
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);
  });
});
function page(ws){
  return new Promise((resolve,reject)=>{
    const socket=new WebSocket(ws),pending=new Map();let id=0;const errors=[];
    socket.onerror=reject;
    socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
    socket.onopen=()=>{
      function send(method,params={}){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));});}
      async function evaluate(fn){const expression=typeof fn==='string'?fn:'('+fn.toString()+')()';const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
      resolve({send,evaluate,errors,close:()=>socket.close()});
    };
  });
}
function assert(ok,msg){if(!ok)throw Error(msg);}
async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const port=server.address().port,profile=fs.mkdtempSync(path.join(os.tmpdir(),'ary-test-'));
  const chrome=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const proc=spawn(chrome,['--headless=new','--disable-background-networking','--no-first-run','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true});
  let p1,p2;
  try{
    const debugPort=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Chrome startte niet')),20000);
      proc.on('error',reject);proc.stderr.on('data',b=>{const m=b.toString().match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);if(m){clearTimeout(timer);resolve(+m[1]);}});
    });
    const base='http://127.0.0.1:'+debugPort,url='http://127.0.0.1:'+port+'/';
    async function open(){
      const target=await (await fetch(base+'/json/new?about:blank',{method:'PUT'})).json();
      const p=await page(target.webSocketDebuggerUrl);
      await p.send('Runtime.enable');await p.send('Page.enable');await p.send('Page.navigate',{url});
      for(let i=0;i<120;i++){try{if(await p.evaluate('Boolean(window.startUpgradedGame && window.renderUpgradedGame && window.WEETJES_BANK && typeof state!=="undefined")'))return p;}catch(_){}await wait(150);}
      throw Error('App niet geladen: '+p.errors.join('\n'));
    }
    p1=await open();
    const local=await p1.evaluate(async function(){
      function start(id){state.vsAiMode="pvp";state.currentGameId=id;state.players=[{name:'Ada',avatar:'🦊'},{name:'Bo',avatar:'🐻'},{name:'Cleo',avatar:'🐸'}];state.turnIndex=0;showScreen('game-screen');startUpgradedGame(id);}
      const checks={bank:WEETJES_BANK.length,categories:new Set(WEETJES_BANK.map(x=>x.category)).size};
      document.getElementById('players-btn').click();
      document.getElementById('player-name-input').value='Charlie';
      document.getElementById('add-player-btn').click();
      checks.roster=state.players.at(-1).name==='Charlie'&&!document.querySelector('#setup-screen #player-chips');
      document.getElementById('players-done').click();
      openSetup('weetjes300');document.querySelector('[data-fact-mode="quiz"]').click();
      checks.quiz=upgradeState.mode==='quiz'&&!document.querySelector('#game-stage select')&&!!document.querySelector('.fact-answers');
      await upgradeAction('answer',false);
      checks.quiz=checks.quiz&&!!document.querySelector('.fact-result');
      openSetup('weetjes300');document.querySelector('[data-fact-mode="read"]').click();
      checks.read=upgradeState.mode==='read'&&!!document.querySelector('.fact-view.read');
      start('kopOfMunt');await upgradeAction('flip');checks.coin=!!document.querySelector('.coin-flip')&&!!upgradeState.result;
      start('boterKaasEieren');for(const i of [0,3,1,4,2])await upgradeAction('place',i);
      checks.ttt=upgradeState.winner==='X'&&document.getElementById('game-stage').textContent.includes('wint');
      document.querySelector('.up-game .primary').click();
      checks.rematch=!upgradeState.done&&!upgradeState.cells.some(Boolean)&&!!document.querySelector('#game-screen.active');
      start('memory');setMemoryCardCount(100);startUpgradedGame('memory');
      checks.memory=document.querySelectorAll('.up-mem-card').length;
      const first=upgradeState.cards[0].sym,match=upgradeState.cards.findIndex((c,i)=>i>0&&c.sym===first);
      await upgradeAction('flip',0);await upgradeAction('flip',match);checks.pair=upgradeState.pairs;
      start('lingo');await upgradeAction('guess','FEEST');checks.lingo=upgradeState.rows.length===1&&!!document.querySelector('.lingo-tile');
      start('yahtzee');await upgradeAction('roll');for(let i=0;i<5;i++)await upgradeAction('hold',i);
      checks.scorecard=!!document.querySelector('[role=dialog]');await upgradeAction('score',0);checks.scored=Object.keys(upgradeState.scores[0]).length;
      start('weetjes300');const ids=new Set([upgradeState.fact.id]);for(let i=0;i<20;i++){await upgradeAction('fact','*');ids.add(upgradeState.fact.id);}
      checks.unique=ids.size;checks.factVisible=!!document.querySelector('.up-fact-card h2');
      start('impostor');for(let i=0;i<3;i++){upgradePeek();if(!upgradePeekInfo())throw Error('Kaart niet geopend');await upgradeAction('ready');}
      for(let i=0;i<3;i++)await upgradeAction('vote',(i+1)%3);checks.impostor=upgradeState.done&&upgradeState.voted.length===3;
      start('vierOpEenRij');state.vsAiMode='ai';startUpgradedGame('vierOpEenRij');upgradeState.grid[5][0]=1;upgradeState.grid[5][1]=1;await upgradeAction('place',2);
      return checks;
    });
    for(let i=0;i<50&&await p1.evaluate(()=>upgradeState.turn===1);i++)await wait(100);
    const ai=await p1.evaluate(()=>({block:upgradeState.grid[5][3],turn:upgradeState.turn}));

    assert(local.bank>1000&&local.categories>=100,'Weetjesbank');assert(local.coin&&local.ttt,'Coin/ttt');
    assert(local.roster&&local.quiz&&local.read&&local.rematch,'Spelers, Weetjes of nieuw potje');
    assert(local.memory===100&&local.pair===1,'Memory');assert(local.lingo&&local.scorecard&&local.scored===1,'Lingo/dobbelkaart');
    assert(local.unique===21&&local.factVisible&&local.impostor,'Weetjes/impostor');assert(ai.block===2&&ai.turn===0,'AI blokkeert niet');
    p2=await open();
    async function setup(p,host){
      await p.evaluate('(function(){state.players=[{name:"Ada",avatar:"🦊",uid:"host"},{name:"Bo",avatar:"🐻",uid:"guest"}];state.turnIndex=0;state.vsAiMode="pvp";window.liveRoom.code="TEST";Object.assign(window.roomSession,{isHost:'+host+',hostParticipates:true,hostName:"Ada",myParticipates:true,myPlayerName:"Bo"});Object.assign(window.roomEngine,{connected:true,authUid:"'+(host?'host':'guest')+'",gameEpoch:7,turnNumber:0});window.testWrites=[];window.testPrivate={};window.roomEngine.write=async x=>{testWrites.push(x);};window.roomEngine.writePrivate=async (uid,x)=>{testPrivate[uid]=x;};window.roomEngine.submitAction=async x=>{window.testAction=x.payload;return true;};showScreen("game-screen");})()');
    }
    await setup(p1,true);await setup(p2,false);
    await p1.evaluate(()=>{state.currentGameId='vierOpEenRij';startUpgradedGame('vierOpEenRij');});
    await p1.evaluate(()=>upgradeAction('place',3));await wait(100);
    const snap=await p1.evaluate(()=>testWrites.at(-1).gameData);
    await p2.evaluate('state.currentGameId="vierOpEenRij";applyUpgradedRoomData('+JSON.stringify(snap)+',null)');
    assert(await p2.evaluate(()=>upgradeCanAct()),'Gast mag niet zetten');
    await p2.evaluate(()=>upgradeAction('place',2));
    const action=await p2.evaluate(()=>testAction);
    await p1.evaluate('handleUpgradeRoomAction('+JSON.stringify(action)+')');await wait(100);
    const snap2=await p1.evaluate(()=>testWrites.at(-1).gameData);
    await p2.evaluate('applyUpgradedRoomData('+JSON.stringify(snap2)+',null)');
    assert(await p2.evaluate(()=>upgradeState.grid[5][2]===2&&!upgradeCanAct()),'Beurt niet gesynchroniseerd');
    const rematch=await p1.evaluate(async()=>{
      for(const value of [3,2,3,2,3]){
        handleUpgradeRoomAction({id:upgradeState.id,revision:upgradeState.revision,op:'place',value});
        await new Promise(resolve=>setTimeout(resolve,10));
      }
      if(!upgradeState.done)throw Error('Geen winnaar bij vier op een rij');
      const finished=testWrites.at(-1).gameData;
      await newUpgradedRound();
      return [finished,testWrites.at(-1).gameData];
    });
    await p2.evaluate('applyUpgradedRoomData('+JSON.stringify(rematch[0])+')');
    assert(await p2.evaluate(()=>upgradeState.done),'Gast mist uitslag');
    await p2.evaluate('applyUpgradedRoomData('+JSON.stringify(rematch[1])+')');
    assert(await p2.evaluate(()=>!upgradeState.done&&!upgradeState.grid.flat().some(Boolean)&&upgradeState.turn===0),'Gast mist nieuw potje');
    await p1.evaluate(async()=>{state.players.push({name:'Cleo',avatar:'🐸',uid:'third'});state.currentGameId='impostor';startUpgradedGame('impostor');await upgradeBeforePublish();});
    const privateData=await p1.evaluate(()=>testPrivate.guest);
    const packed=await p1.evaluate(()=>upgradeSnapshot());
    assert(!JSON.stringify(packed).includes('"impostor":')&&!JSON.stringify(packed).includes('"word":'),'Geheim in openbare staat');
    await p2.evaluate('state.players.push({name:"Cleo",avatar:"🐸",uid:"third"});state.currentGameId="impostor";applyUpgradedRoomData('+JSON.stringify(packed)+','+JSON.stringify(privateData)+');upgradePeek()');
    assert(await p2.evaluate(()=>Boolean(upgradePeekInfo())&&!document.getElementById('game-stage').textContent.includes('undefined')),'Eigen kaart ontbreekt');
    await p1.evaluate(async()=>{state.players=[{name:'Ada',avatar:'🦊',uid:'host'},{name:'Bo',avatar:'🐻',uid:'guest'}];state.currentGameId='presidential';initPresidential();await window.extraPublishQueue;extraGameData.currentIdx=1;extraGameData.actorIndex=1;extraGameData.mustPlayThree=false;extraPublish();await window.extraPublishQueue;});
    const pres=await p1.evaluate(()=>({shared:testWrites.at(-1).gameData,private:testPrivate.guest}));
    assert(!pres.shared.hands&&pres.private.hand.length>0&&Array.isArray(pres.shared.handCounts),'Presidential privéhand');
    await p2.evaluate('state.players=[{name:"Ada",avatar:"🦊",uid:"host"},{name:"Bo",avatar:"🐻",uid:"guest"}];state.currentGameId="presidential";window.applyPrivateRoomGameData('+JSON.stringify(pres.shared)+','+JSON.stringify(pres.private)+');revealExtraPrivateCards();toggleExtraPresidentCard(0);extraPresidentialAction("play")');
    const presAction=await p2.evaluate(()=>testAction);
    await p1.evaluate('handlePrivateRoomGameAction('+JSON.stringify(presAction)+')');await p1.evaluate(async()=>{await window.extraPublishQueue;});
    const presNext=await p1.evaluate(()=>({shared:testWrites.at(-1).gameData,private:testPrivate.guest}));
    assert(presNext.shared.actorIndex===0&&presNext.private.hand.length===pres.private.hand.length-1,'Presidential beurtwissel');
    await p2.evaluate('window.applyPrivateRoomGameData('+JSON.stringify(presNext.shared)+','+JSON.stringify(presNext.private)+')');
    assert(await p2.evaluate(()=>extraGameData.currentIdx===0&&extraGameData.hands[1].length>0),'Presidential hand ververst');
    assert(!p1.errors.length&&!p2.errors.length,'Browserfouten: '+p1.errors.concat(p2.errors).join('\n'));
    console.log('Geslaagd: '+local.bank+' weetjes / '+local.categories+' categorieën, 100 memorykaarten, 3D-munt, AI, winnaar, Lingo, dobbelkaart, impostor en twee gesimuleerde kamerschermen.');
  }finally{
    p1?.close();p2?.close();proc.kill();server.close();
    if(path.dirname(profile)===os.tmpdir()&&path.basename(profile).startsWith('ary-test-')){
      await wait(400);try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200});}catch(_){}
    }
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
