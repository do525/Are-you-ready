// node build-release.cjs met jszip, sharp en Playwright. Houd beheerbestanden buiten de webmap.
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const vm=require('node:vm');
const JSZip=require('jszip');
const {chromium}=require('playwright');
const filename='Are-You-Ready-webrelease.zip';

async function shareImage(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'});
    await page.route('https://**',r=>r.abort());
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    await page.addStyleTag({content:`body{padding:0!important}#app{width:100%;height:100%;max-width:none;border:0;border-radius:0}
      .ready-actions,.ready-foot{display:none}.ready-title{font-size:122px}.ready-art{width:450px}
      .ready-copy{font-size:26px;margin-top:45px}`});
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:'assets/share.png'});
  }finally{await browser.close()}
}
async function build(){
  execFileSync(process.execPath,['build-icons.cjs']);
  await shareImage();
  const ctx={window:{}};
  vm.runInNewContext(fs.readFileSync('release-config.js','utf8'),ctx);
  const config=ctx.window.releaseConfig;
  let html=fs.readFileSync('index.html','utf8');
  if(config.siteUrl){
    const home=new URL(config.siteUrl);
    if(home.protocol!=='https:' || !home.pathname.endsWith('/') || home.search || home.hash || home.username || home.password)
      throw Error('Vul de HTTPS-map van het spel in met een afsluitende schuine streep.');
    html=html.replace('</head>',[
      '  <link rel="canonical" href="'+home.href+'" />',
      '  <meta property="og:url" content="'+home.href+'" />',
      '  <meta property="og:image" content="'+new URL('assets/share.png',home).href+'" />',
      '  <meta property="og:image:alt" content="Are You Ready? 61 partyspellen" />',
      '  <meta name="twitter:card" content="summary_large_image" />','</head>'].join('\n'));
  }
  const refs=new Set(['index.html',...Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1]).filter(x=>!x.includes(':')&&!x.startsWith('#'))]);
  for(const file of fs.readdirSync('assets',{recursive:true})){
    if(fs.statSync(path.join('assets',file)).isFile())refs.add('assets/'+file.replaceAll('\\','/'));
  }
  const zip=new JSZip();
  const digest=createHash('sha256');
  for(const ref of refs){
    const file=ref.split('?')[0];
    if(file.includes('..') || file.startsWith('/'))throw Error(file);
    const data=file==='index.html'?Buffer.from(html):fs.readFileSync(file);
    digest.update(ref);digest.update(data);
    zip.file(file,data);
  }
  const worker=fs.readFileSync('offline-worker.js','utf8');
  const version=digest.update(worker).digest('hex').slice(0,14);
  const assets=Array.from(refs).filter(ref=>!ref.includes('LICENSE')&&!ref.endsWith('share.png'));
  const sw='const version='+JSON.stringify(version)+';\nconst assets='+JSON.stringify(assets,null,2)+';\n'+worker;
  fs.writeFileSync('sw.js',sw);
  zip.file('sw.js',sw);
  for(const file of ['countries-source.json','countries-LICENSE.txt','LICENSE-three.txt','LICENSE-qrcode.txt']){
    zip.file(file,fs.readFileSync(file));
  }
  const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:9}});
  await JSZip.loadAsync(bytes,{checkCRC32:true});
  fs.writeFileSync(filename,bytes);
  console.log(filename,version,bytes.length,'bytes');
  const missing=Object.entries(config).filter(([,v])=>!v).map(([k])=>k);
  if(missing.length)console.warn('Nog niet ingevuld in release-config.js',missing.join(', '));
}
build().catch(e=>{console.error(e);process.exitCode=1;});
