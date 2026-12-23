// QR-afbeelding uitlezen met Pillow en zxing-cpp. Alleen --live opent een tijdelijke Firebase-kamer.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const JSZip=require('jszip');
const live=process.argv.includes('--live');
const base='https://spellentest.github.io/Are-You-Ready/';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp'};
async function test(){
  const files=new Map();
  if(process.argv.includes('--original')||process.argv.includes('--herstel')){
    const file=process.argv.includes('--herstel')?'../GitHub-zonder-mappen.zip':'Are-You-Ready-webrelease-9.zip';
    const zip=await JSZip.loadAsync(fs.readFileSync(path.join(__dirname,file)));
    for(const entry of Object.values(zip.files))if(!entry.dir)files.set(entry.name,await entry.async('nodebuffer'));
  }else{
    const root=path.resolve(__dirname,'../GitHub-upload');
    for(const name of fs.readdirSync(root,{recursive:true})){
      const f=path.join(root,name);
      if(fs.statSync(f).isFile())files.set(name.replaceAll('\\','/'),fs.readFileSync(f));
    }
    assert.ok(files.size<=100);
    assert.ok(files.has('index.html')&&files.has('sw.js')&&files.has('.nojekyll'));
    for(const name of files.keys())assert.doesNotMatch(name,/database\.rules|\.cjs$|\.zip$|\.env$|\.md$/);
    const zip=await JSZip.loadAsync(fs.readFileSync(root+'.zip'),{checkCRC32:true});
    const entries=Object.values(zip.files).filter(file=>!file.dir);
    assert.equal(entries.length,files.size);
    for(const entry of entries)assert.ok(files.get(entry.name)?.equals(await entry.async('nodebuffer')),entry.name);
  }
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const failures=[];
  async function tab(){
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(18000);
    page.on('pageerror',err=>failures.push(err.message));
    page.on('requestfailed',req=>{
      const host=new URL(req.url()).hostname;
      if(req.failure()?.errorText!=='net::ERR_ABORTED')console.log(host,req.failure()?.errorText);
    });
    page.on('response',res=>{
      if(res.status()>=400)console.log(new URL(res.url()).hostname,res.request().method(),res.status());
    });
    // Speel de echte bestanden onder een Pages-pad af zonder naar GitHub te publiceren.
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.href.startsWith(base)){
        const key=decodeURIComponent(url.pathname.slice(new URL(base).pathname.length))||'index.html';
        if(!files.has(key)){failures.push('Ontbreekt '+key);return route.fulfill({status:404});}
        return route.fulfill({contentType:mime[path.extname(key)]||'text/plain',body:files.get(key)});
      }
      if(live&&['identitytoolkit.googleapis.com','securetoken.googleapis.com','are-you-ready-74b77-default-rtdb.europe-west1.firebasedatabase.app'].includes(url.hostname))return route.continue();
      return route.abort();
    });
    return page;
  }
  const host=await tab(),guest=await tab();
  let created=false;
  try{
    await host.goto(base+'index.html?layout=spotlight');
    assert.equal(await host.evaluate(()=>GAMES.length),61);
    await host.evaluate(()=>{state.soundOn=false;});
    await host.locator('#ready-join').click();
    if(!live)await host.evaluate(()=>{roomEngine.connect=async()=>{roomEngine.connected=true;};});
    await host.locator('#host-room-name').fill('Testleider');
    await host.locator('#host-room-setup button').click();
    await host.waitForFunction(()=>!roomEngine.connecting);
    created=await host.evaluate(()=>roomEngine.connected);
    if(!created)throw Error('Kamer openen mislukt. '+(await host.locator('#qr-connection-status').textContent()).slice(0,125));
    const code=await host.evaluate(()=>liveRoom.code);
    assert.match(code,/^[A-Z2-9]{6}$/);
    const png=await host.locator('#qr-image-box').screenshot();
    const decoded=execFileSync(process.env.QR_PYTHON||'python',['-c',
      'import sys,io,zxingcpp;from PIL import Image;print(zxingcpp.read_barcode(Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB")).text)'],{input:png,encoding:'utf8'}).trim();
    assert.equal(decoded,base+'?r='+code);
    await guest.goto(decoded);
    await guest.locator('#guest-join-name-input').waitFor();
    assert.equal(await guest.locator('#guest-join-room-label').textContent(),code);
    console.log(files.size+' bestanden. QR uit schermbeeld gelezen en kamerprofiel op tweede toestel geopend.');
    if(live){
      await guest.locator('#guest-join-name-input').fill('Testgast');
      await guest.locator('#confirm-guest-join-btn').click();
      await guest.waitForFunction(()=>roomEngine.connected&&!document.getElementById('guest-join-profile-modal').classList.contains('open'));
      await host.waitForFunction(()=>state.players.some(p=>p.name==='Testgast'));
      console.log('Firebase-kamer aangemaakt en tweede speler verbonden.');
      await host.locator('#close-qr-ok-btn').click();
      await host.evaluate(()=>openSetup('vierkant'));
      await host.locator('#start-game-btn').click();
      await guest.locator('.vk-actions>.primary-btn').waitFor();
      await host.locator('.vk-actions>.primary-btn').click();
      await guest.waitForFunction(()=>state.turnIndex===1);
      await guest.locator('.vk-actions>.primary-btn').click();
      await host.waitForFunction(()=>state.turnIndex===0);
      console.log('Spel en beurtwissel in beide richtingen geslaagd.');
    }
    assert.deepEqual(failures,[]);
  }finally{
    try{
      if(live&&created){
        await host.evaluate(()=>leaveRoomFromDevice());
        assert.equal(await host.evaluate(()=>roomEngine.connected),false);
        console.log('Tijdelijke kamer afgesloten.');
      }
    }finally{await browser.close();}
  }
}
test().catch(e=>{console.error(e.message.replace(/(key|auth)=[^ &]+/g,'$1=...').slice(0,460));process.exitCode=1;});
