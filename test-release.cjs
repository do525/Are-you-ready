// Controleer precies de inhoud van de web-zip onder een subpad, zonder een live kamer te openen.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const JSZip=require('jszip');
const sharp=require('sharp');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.svg':'image/svg+xml'};
async function check(){
  const zip=await JSZip.loadAsync(fs.readFileSync('Are-You-Ready-webrelease.zip'),{checkCRC32:true});
  const files=new Map();
  for(const entry of Object.values(zip.files)){
    if(entry.dir)continue;
    assert(!/database\.rules|\.cjs$|\.zip$/.test(entry.name));
    files.set('/party/'+entry.name,await entry.async('nodebuffer'));
  }
  const manifest=JSON.parse(files.get('/party/manifest.webmanifest'));
  for(const icon of manifest.icons){
    const meta=await sharp(files.get('/party/'+icon.src)).metadata();
    assert.equal(meta.width+'x'+meta.height,icon.sizes);
  }
  assert.equal(files.get('/party/favicon.ico').readUInt16LE(4),4);
  const errors=[];
  const server=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    const key=pathname==='/party/'?pathname+'index.html':pathname;
    const file=files.get(key);
    if(!file){errors.push('Niet aanwezig '+key);res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':mime[path.extname(key)]||'text/plain'});res.end(file);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/party/';
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    await context.route('https://**',r=>{errors.push('Onverwacht extern verzoek');return r.abort()});
    const p=await context.newPage();
    p.setDefaultTimeout(5000);
    p.on('pageerror',err=>errors.push(err.message));
    await p.goto(url);
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    assert.equal(await p.evaluate(()=>new Set(GAMES.map(g=>g.id)).size),61);
    assert.equal(await p.evaluate(()=>document.querySelectorAll('link[rel=icon]').length),3);
    assert(await p.evaluate(async()=>{
      await document.fonts.ready;
      return [...document.fonts].filter(font=>font.status==='loaded').length>=2;
    }));
    await p.locator('.ready-foot button').click();
    assert(await p.locator('#about').isVisible());
    await p.keyboard.press('Escape');
    await p.locator('#ready-join').click();
    await p.locator('#join-room-code-input').fill('X2B4C5');
    await p.locator('#join-room-code-input').press('Enter');
    await p.locator('#cancel-guest-join').click();
    assert.equal(await p.locator('#qr-modal').isVisible(),false);
    await p.locator('#btn-home').click();
    await p.locator('#ready-play').focus();
    await p.keyboard.press('Enter');
    await p.locator('[data-filter=luck]').click();
    await p.locator('[data-start=paardenrace]').click();
    await p.locator('#start-game-btn').click();
    await p.locator('.gok-mode button:last-child').click();
    assert.match(await p.locator('.gok-stake').innerText(),/slok/);
    await p.evaluate(async url=>{
      if(roomJoinLink('X2B4C5')!==url+'?r=X2B4C5'||!ROOM_CODE.test(newRoomCode()))throw Error('QR-pad');
      const stage=document.createElement('section');
      showRoomSnapshot(stage,roomStageSnapshot());
      if(!stage.querySelector('.gok-form button[data-room-click]')||stage.querySelector('[onclick]'))throw Error('Gedeelde spelbediening');
      if(!stage.querySelector('.gok-mode button:disabled'))throw Error('Kamerbeheer');
      const engine=window.roomEngine;
      const requests=[];
      engine.authenticate=async()=>{engine.dbUrl='https://test.invalid';engine.authUid='gast';engine.authToken='voorbeeld'};
      window.roomFetch=async(input,opts)=>{
        requests.push([new URL(input).pathname,opts.method||'GET']);
        return {ok:true,json:async()=>123};
      };
      engine.startLiveStream=()=>{};
      engine.poll=async()=>{requests.push(['poll'])};
      await engine.connect('X2B4C5',false);
      if(engine.connected||requests.length!==1||!requests[0][0].endsWith('createdAt.json'))throw Error('Voorcontrole');
      await engine.join('Sam','🦊',true);
      if(!engine.connected||requests[1][1]!=='PUT'||requests[2][0]!=='poll')throw Error('Gast aanmelden');
      clearInterval(engine.pollTimer);
    },url);
    await context.setOffline(true);
    await p.goto(url+'?r=X2B4C5');
    await p.locator('#cancel-guest-join').click();
    await p.reload();
    await p.locator('#ready-play').click();
    await p.locator('[data-filter=party]').click();
    await p.locator('[data-start=vraagMaarRaak]').click();
    await p.locator('[data-vmr-group=themas]').click();
    await p.locator('#vmr-clear').click();
    await p.locator('[data-vmr-cat=groepsapp]').click();
    await p.locator('#start-game-btn').click();
    assert.match(await p.locator('#game-stage .prompt-category').innerText(),/groepsapp/i);
    const unexpected=await p.evaluate(async()=>{
      const cache=await caches.open((await caches.keys())[0]);
      return (await cache.keys()).some(r=>new URL(r.url).searchParams.has('r') || new URL(r.url).origin!==location.origin);
    });
    assert.equal(unexpected,false);
    assert.deepEqual(errors,[]);
    console.log('Webpakket gecontroleerd. Logo, lettertypen, toetsenbord, QR-weergave en offline spelen geslaagd.');
  }finally{await browser.close();server.close()}
}
check().catch(e=>{console.error(e);process.exit(1)});
