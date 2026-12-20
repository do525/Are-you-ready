/* Browsercontrole voor de taalkeuze en gedeelde speltekst. Vereist Chrome. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const root=__dirname,wait=ms=>new Promise(r=>setTimeout(r,ms));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404).end();return;}
    if(path.basename(file)==='index.html')data=Buffer.from(data.toString('utf8').replace(/<link[^>]+(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/g,''));
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  });
});
function page(ws){
  return new Promise((resolve,reject)=>{
    const socket=new WebSocket(ws),pending=new Map();let id=0;socket.onerror=reject;
    socket.onmessage=e=>{const m=JSON.parse(e.data);if(!m.id)return;const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);};
    socket.onopen=()=>{
      function send(method,params={}){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));});}
      async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
      resolve({send,evaluate,close:()=>socket.close()});
    };
  });
}
function assert(ok,msg){if(!ok)throw Error(msg);}
async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'party-language-test-'));
  const chrome=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const proc=spawn(chrome,['--headless=new','--disable-background-networking','--no-first-run','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true});
  let p;
  try{
    const debugPort=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Chrome startte niet')),20000);
      proc.on('error',reject);proc.stderr.on('data',b=>{const m=b.toString().match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);if(m){clearTimeout(timer);resolve(+m[1]);}});
    });
    const target=await (await fetch('http://127.0.0.1:'+debugPort+'/json/new?about:blank',{method:'PUT'})).json();
    p=await page(target.webSocketDebuggerUrl);await p.send('Runtime.enable');await p.send('Page.enable');
    await p.send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
    let ready=false;
    for(let i=0;i<120;i++){try{ready=await p.evaluate('Boolean(window.GameLanguage && window.startUpgradedGame && document.readyState==="complete")');if(ready)break;}catch(_){}await wait(150);}
    assert(ready,'App niet geladen');
    await p.evaluate("document.querySelector('[data-language-button]').click()");
    assert(await p.evaluate("document.getElementById('language-picker').classList.contains('open') && document.getElementById('splash-screen').classList.contains('active')"),'Taalvenster op startscherm');
    await p.evaluate("document.querySelector('[data-language-choice=en]').click()");
    for(let i=0;i<120;i++){if(await p.evaluate("GameLanguage.current()==='en'"))break;await wait(100);}
    assert(await p.evaluate("GameLanguage.current()==='en' && document.documentElement.lang==='en' && localStorage.getItem('partyGameLanguage')==='en'"),'Engels en opslag');
    assert(await p.evaluate("document.querySelector('.splash-tap-hint').textContent.includes('START') && !document.getElementById('language-picker').classList.contains('open')"),'Startscherm vertaald');
    assert(await p.evaluate("GameLanguage.displayWord('Vuurwerk')==='Fireworks' && GameLanguage.translate('🐯 Do komt op een gans en loopt 4 vakjes extra vooruit!').includes('moves 4 extra spaces')"),'Bordmelding en geheim woord vertaald');
    await p.evaluate("enterHub(); renderCarousel();");
    await wait(100);
    assert(await p.evaluate("document.querySelector('.game-card:nth-child(2) .play-card-btn').textContent.startsWith('PLAY')"),'Spelkaart vertaald');
    const fact=await p.evaluate("window.sampleNl=VMR_POOL.grappigeVragen.find(x=>x.length>35); document.getElementById('game-stage').replaceChildren(); var el=document.createElement('p');el.id='language-test-sample';el.textContent=sampleNl;document.getElementById('game-stage').append(el);sampleNl");
    await wait(100);
    assert(await p.evaluate("document.getElementById('language-test-sample').textContent!==sampleNl && GameLanguage.originalText(document.getElementById('language-test-sample'))===sampleNl"),'Vraag vertaald met origineel behouden');
    assert(await p.evaluate("roomStageSnapshot().includes(sampleNl)"),'Kamer behoudt de oorspronkelijke vraag');
    for(const code of ['de','fr']){
      assert(await p.evaluate("GameLanguage.select('"+code+"')"),'Taal laden '+code);
      await wait(100);
      assert(await p.evaluate("document.documentElement.lang==='"+code+"' && document.getElementById('language-test-sample').textContent!==sampleNl"),'Vraag vertaald '+code);
    }
    await p.evaluate("GameLanguage.select('nl')");
    assert(await p.evaluate("document.getElementById('language-test-sample').textContent===sampleNl"),'Nederlands hersteld');
    await p.evaluate("GameLanguage.select('en')");
    const lingo=await p.evaluate("state.currentGameId='lingo';startUpgradedGame('lingo');upgradeState.target");
    assert(/^[A-Z]{5}$/.test(lingo),'Lingo-woord');
    await p.evaluate("upgradeAction('guess',upgradeState.target)");
    assert(await p.evaluate("upgradeState.done===true"),'Lingo controleert het vertaalde woord');
    console.log('Geslaagd: taalkeuze, Engels/Duits/Frans, vragen, kamersnapshot en Lingo ('+fact.length+' tekens).');
  }finally{
    p?.close();proc.kill();server.close();await wait(600);
    const real=fs.realpathSync(profile),tmp=fs.realpathSync(os.tmpdir());
    if(path.dirname(real)===tmp&&path.basename(real).startsWith('party-language-test-'))try{fs.rmSync(real,{recursive:true,force:true,maxRetries:3,retryDelay:200});}catch(_){}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
