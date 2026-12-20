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
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'party-fish-test-'));
  const chrome=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const proc=spawn(chrome,['--headless=new','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--no-first-run','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true});
  let p;
  try{
    const port=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Chrome startte niet')),20000);
      proc.on('error',reject);proc.stderr.on('data',b=>{const m=b.toString().match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);if(m){clearTimeout(timer);resolve(+m[1]);}});
    });
    const target=await (await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
    p=await page(target.webSocketDebuggerUrl);
    await p.send('Runtime.enable');await p.send('Page.enable');
    await p.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await p.send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
    let ready=false;
    for(let i=0;i<120;i++){try{ready=await p.evaluate('typeof initKrokodil==="function" && document.readyState==="complete"');if(ready)break;}catch(_){}await wait(150);}
    assert(ready,'App niet geladen');
    assert(await p.evaluate('!document.querySelector("[onclick*=openAddQuestionsModal]")'),'Vragenknop verwijderd');
    const setup=()=>{
      ensureBundledRoomThree();
      const original=THREE.WebGLRenderer;
      window._realFishRenderer=original;
      THREE.WebGLRenderer=function(...args){
        const r=new original(...args),render=r.render.bind(r);
        r.render=(scene,camera)=>{window._fishScene=scene;window._fishCamera=camera;return render(scene,camera);};
        return r;
      };
      state.players=[{name:'Do',avatar:'🐯',score:0},{name:'Alex',avatar:'🐻',score:0}];
      state.turnIndex=0;state.mode='punten';state.soundOn=false;state.currentGameId='krokodil';
      showScreen('game-screen');
      const random=Math.random;Math.random=()=>0.999;
      try{initKrokodil();}finally{Math.random=random;}
    };
    await p.evaluate('('+setup.toString()+')()');await wait(900);
    assert(await p.evaluate('Boolean(window._fishScene && document.querySelector("#croc-canvas:not([style*=none])") && !document.querySelector(".fish-live-teeth"))'),'3D-vis zonder losse tandenknoppen');
    const points=await p.evaluate('('+function(){
      const scene=window._fishScene,camera=window._fishCamera,canvas=document.getElementById('croc-canvas'),rect=canvas.getBoundingClientRect();
      const out=[];scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      scene.traverse(t=>{
        if(!t.isGroup||!Number.isInteger(t.userData.index)||!('targetY' in t.userData)||t.userData.pressed)return;
        const v=new THREE.Vector3(0,.06,0).applyMatrix4(t.matrixWorld).project(camera);
        const cx=rect.left+(v.x+1)*rect.width/2,cy=rect.top+(1-v.y)*rect.height/2;
        const offsets=[];for(let dy=-9;dy<=9;dy+=3)for(let dx=-9;dx<=9;dx+=3)offsets.push([dx,dy]);
        offsets.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
        const ray=new THREE.Raycaster();
        for(const [dx,dy] of offsets){
          const x=cx+dx,y=cy+dy;
          ray.setFromCamera(new THREE.Vector2((x-rect.left)/rect.width*2-1,-((y-rect.top)/rect.height)*2+1),camera);
          if(ray.intersectObject(t.parent,true)[0]?.object.userData.parentTooth===t){out.push({index:t.userData.index,x,y});break;}
        }
      });return out;
    }.toString()+')()');
    console.log('Aanraakbare tanden: '+points.map(p=>p.index).join(', '));
    assert(points.length===10,'Alle tien tanden moeten aanraakbaar zijn');
    const point=points.find(p=>p.index<9);
    assert(point,'Geen zichtbare 3D-tand gevonden');
    if(process.env.FISH_PREVIEW){
      const shot=await p.send('Page.captureScreenshot',{format:'png'});
      const file=path.join(os.tmpdir(),'party-fish-preview-'+process.pid+'.png');
      fs.writeFileSync(file,Buffer.from(shot.data,'base64'));console.log('Preview: '+file);
    }
    await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:1}]});
    await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(450);
    assert(await p.evaluate('('+function(i){
      let t;window._fishScene.traverse(o=>{if(o.isGroup&&o.userData.index===i&&'targetY' in o.userData)t=o;});
      return Boolean(t?.userData.pressed&&t.position.y<.1&&state.turnIndex===1);
    }.toString()+')('+point.index+')'),'3D-tand zakt en beurt wisselt');
    await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:2}]});
    await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(250);
    assert(await p.evaluate('('+function(){
      let n=0;window._fishScene.traverse(o=>{if(o.isGroup&&'targetY' in o.userData&&o.userData.pressed)n++;});
      return n===1&&state.turnIndex===1;
    }.toString()+')()'),'Dezelfde tand telt niet nogmaals');
    const fallback=()=>{
      THREE.WebGLRenderer=function(){throw Error('WebGL uitgeschakeld voor test');};
      const random=Math.random;Math.random=()=>0.999;try{initKrokodil();}finally{Math.random=random;}
    };
    await p.evaluate('('+fallback.toString()+')()');
    assert(await p.evaluate('document.querySelectorAll(".fish-interactive-fallback [data-fish-tooth]").length===10 && !document.querySelector(".fish-live-teeth")'),'Interactieve noodweergave');
    await p.evaluate('document.querySelector(".fish-interactive-fallback [data-fish-tooth=\\"0\\"]").dispatchEvent(new MouseEvent("click",{bubbles:true}))');
    assert(await p.evaluate('document.querySelector(".fish-interactive-fallback [data-fish-tooth=\\"0\\"]").classList.contains("is-pressed")'),'Noodweergave drukt tand in');
    const guest=()=>{
      THREE.WebGLRenderer=window._realFishRenderer;
      roomEngine.connected=true;roomEngine.authUid='guest';liveRoom.code='TEST';
      roomSession.isHost=false;roomSession.myParticipates=true;roomSession.myPlayerName='Alex';
      state.players=[{name:'Do',avatar:'🐯',uid:'host'},{name:'Alex',avatar:'🐻',uid:'guest'}];state.turnIndex=1;
      window._fishSent=[];roomEngine.submitAction=async action=>{window._fishSent.push(action);return true;};
      initKrokodil(true);document.getElementById('game-stage').dataset.turnLocked='false';
      window.applyRoomFishState({pressed:[0],snapped:false});
    };
    await p.evaluate('('+guest.toString()+')()');
    assert(await p.evaluate('document.querySelectorAll(".fish-interactive-fallback").length===0'),'Gast gebruikt 3D-model');
    await wait(350);
    const guestPoint=await p.evaluate('('+function(){
      const scene=window._fishScene,camera=window._fishCamera,canvas=document.getElementById('croc-canvas'),rect=canvas.getBoundingClientRect();
      let tooth;scene.traverse(o=>{if(o.isGroup&&o.userData.index===2&&'targetY' in o.userData)tooth=o;});
      scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      const v=new THREE.Vector3(0,.06,0).applyMatrix4(tooth.matrixWorld).project(camera);
      const x=rect.left+(v.x+1)*rect.width/2,y=rect.top+(1-v.y)*rect.height/2;
      return {x,y,target:document.elementFromPoint(x,y)?.id,locked:document.getElementById('game-stage').dataset.turnLocked};
    }.toString()+')()');
    console.log('Gast raakpunt: '+JSON.stringify(guestPoint));

    await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:guestPoint.x,y:guestPoint.y,id:3}]});
    await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(200);
    assert(await p.evaluate('window._fishSent.length===1 && window._fishSent[0].type==="fish" && window._fishSent[0].index===2'),'Gast verstuurt zet');
    await p.evaluate('document.getElementById("game-stage").dataset.turnLocked="true";window.pressFishTooth(3)');
    assert(await p.evaluate('window._fishSent.length===1'),'Geen zet buiten beurt');
    const host=()=>{
      roomSession.isHost=true;roomSession.hostParticipates=true;roomSession.hostName='Do';roomEngine.authUid='host';
      roomEngine.writeSessionChild=async()=>{};roomEngine.publishTurn=async()=>{};
      state.turnIndex=1;const random=Math.random;Math.random=()=>0.999;
      try{initKrokodil();}finally{Math.random=random;}
      document.getElementById('game-stage').dataset.turnLocked='true';
      window.pressFishTooth(2,true);
      return document.getElementById('croc-turn-pill').textContent.includes('Do')&&state.turnIndex===0;
    };
    assert(await p.evaluate('('+host.toString()+')()'),'Host verwerkt een gastzet en wisselt de beurt');
    console.log('Geslaagd: mobiel 3D aantikken, tandbeweging, noodweergave en kamerbeurt.');
  }finally{
    p?.close();proc.kill();server.close();await wait(600);
    const real=fs.realpathSync(profile),tmp=fs.realpathSync(os.tmpdir());
    if(path.dirname(real)===tmp&&path.basename(real).startsWith('party-fish-test-'))try{fs.rmSync(real,{recursive:true,force:true,maxRetries:3,retryDelay:200});}catch(_){}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
