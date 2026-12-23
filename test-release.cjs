// Controleer precies de inhoud van de web-zip onder een subpad, zonder een live kamer te openen.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const JSZip=require('jszip');
const sharp=require('sharp');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.svg':'image/svg+xml'};
async function check(){
  const flat=process.argv.includes('--herstel');
  const filename=flat?'../GitHub-zonder-mappen.zip':process.argv.includes('--github')?'../GitHub-upload.zip':'Are-You-Ready-webrelease-9.zip';
  const zip=await JSZip.loadAsync(fs.readFileSync(filename),{checkCRC32:true});
  const files=new Map();
  for(const entry of Object.values(zip.files)){
    if(entry.dir)continue;
    assert(!/database\.rules|\.cjs$|\.zip$/.test(entry.name));
    files.set('/party/'+entry.name,await entry.async('nodebuffer'));
  }
  if(flat){
    // Maak de bestaande upload zonder submappen na en vervang alleen de herstelbestanden.
    const original=await JSZip.loadAsync(fs.readFileSync('../GitHub-upload.zip'),{checkCRC32:true});
    const deployed=new Map();
    for(const entry of Object.values(original.files)){
      if(!entry.dir)deployed.set(path.posix.basename(entry.name),await entry.async('nodebuffer'));
    }
    const fixes=fs.readdirSync('../GitHub-herstel');
    for(const name of fixes)deployed.set(name,fs.readFileSync(path.join('../GitHub-herstel',name)));
    for(const [url,data] of files){
      const name=url.slice('/party/'.length);
      assert(!name.includes('/'));
      assert(deployed.get(name)?.equals(data),'Ontbreekt of wijkt af na herstel '+name);
      if(/\.(css|js|html|webmanifest)$/.test(name))assert.doesNotMatch(data.toString(),/(assets|layouts)\//);
    }
    console.log(fixes.length,'herstelbestanden bij de bestaande upload gecontroleerd.');
  }
  for(const name of ['slokkenrit.css','slokkenrit.js','race.css','race-controls.css','race-controls.js','race-circuits.js','kart-race.js','neon-race-art.js','assets/spotlight/karts.webp','assets/spotlight/rijders.webp',...Array.from({length:8},(_,i)=>'assets/spotlight/circuit-'+i+'.webp'),'tafel.css','kaarttafel.js','uitslag.js','assets/spotlight/kwartet-1.webp','assets/spotlight/kwartet-2.webp']){
    const key=flat?path.posix.basename(name):name;
    assert.ok(files.has('/party/'+key)&&files.get('/party/sw.js').toString().includes(key),key);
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
    p.setDefaultTimeout(15000);
    p.on('pageerror',err=>errors.push(err.message));
    await p.goto(url);
    if(flat){
      await p.setViewportSize({width:1911,height:922});
      await p.locator('.ready-art .sp-bomb').evaluate(img=>img.decode());
      assert.equal(await p.evaluate(()=>typeof window.installMenu),'function');
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.ready-art .sp-art')].every(el=>getComputedStyle(el).backgroundImage.includes('set-'))));
      await p.locator('#ready-play').click();
      await p.locator('#hub-screen.active').waitFor();
      await p.locator('#btn-home').click();
      await p.locator('#ready-join').click();
      await p.locator('#host-room-name').waitFor();
      await p.locator('#close-qr-ok-btn').click();
      await p.locator('#btn-home').click();
      await p.setViewportSize({width:390,height:844});
      console.log('Startillustratie en beide knoppen gecontroleerd op desktop.');
    }
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    assert.equal(await p.evaluate(()=>new Set(GAMES.map(g=>g.id)).size),61);
    const quizTest=await p.evaluate(()=>{
      const groups=new Set(QUIZ_THEMES.map(t=>t.group));
      const questions=makeQuizQuestions([],Infinity);
      return {total:questions.length,leaks:questions.filter(q=>!groups.has(q.theme)||
        q.theme.toLowerCase()===q.options[q.correct].toLowerCase()).length};
    });
    assert(quizTest.total>=408);
    assert.equal(quizTest.leaks,0);
    console.log(quizTest.total,'quizvragen gecontroleerd op een verklappend kopje.');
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
    await p.locator('.pick-head [data-topic=all]').click();
    await p.selectOption('.filters select','luck');
    await p.locator('[data-choose=paardenrace]').click();
    await p.locator('[data-play=paardenrace]').click();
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
    await p.locator('.pick-head [data-topic=all]').click();
    await p.selectOption('.filters select','party');
    await p.locator('[data-choose=vraagMaarRaak]').click();
    await p.locator('[data-play=vraagMaarRaak]').click();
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
