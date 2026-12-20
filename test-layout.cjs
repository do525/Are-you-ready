// Browsercontrole met Playwright en Chrome. Gebruik SHOTS=spelId,spelId voor voorbeelden.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const out=process.env.SHOT_DIR||require('node:os').tmpdir();
const shots=(process.env.SHOTS||'').split(',');
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**',r=>r.abort());
    await page.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href);
    await page.addStyleTag({content:'*,*::after,*::before{transition:none!important;animation:none!important}'});
    const ids=await page.evaluate(()=>{
      state.soundOn=false;
      window.roomEngine.write=async()=>{};
      window.roomEngine.authenticate=async()=>{};
      window.roomFetch=async()=>({ok:true,json:async()=>null});
      window.layoutGame=id=>{
        stopKartRace();
        window.roomEngine.connected=false;
        window.liveRoom.code='';
        state.players=['Alexandra','Bram','Charlotte','David'].map((name,i)=>({name,avatar:AVATARS[i],score:0,uid:'u'+i}));
        state.turnIndex=0;
        showScreen('hub-screen');
        if(id==='hub')return;
        if(id==='overview'){openAllGamesOverview();return;}
        closeAllGamesOverview();
        openSetup(id);
        if(['kartRace','kahoot'].includes(id)){
          Object.assign(window.roomSession,{isHost:true,hostName:state.players[0].name,hostParticipates:true});
          Object.assign(window.roomEngine,{connected:true,authUid:'u0'});
          window.liveRoom.code='TEST';
        }
        window._baseStartCurrentGame();
      };
      return GAMES.map(g=>g.id);
    });
    let failed=false;
    for(const size of (process.env.SIZES||'320x568,390x844,768x1024,1366x768,1280x640').split(',')){
      const [width,height]=size.split('x').map(Number);
      await page.setViewportSize({width,height});
      const report=await page.evaluate(ids=>{
        const entries=[],scroll=[],over=[],header=[],setup=[],hidden=[];
        const stage=document.querySelector('#game-stage');
        const delta=e=>e.scrollWidth-e.clientWidth;
        const top=document.querySelector('#game-screen .top-bar');
        for(const id of ids){
          try{
            layoutGame(id);
            if(!stage.childElementCount||stage.innerText.includes('SPEL KON NIET STARTEN')){entries.push(id+' startfout '+stage.innerText.slice(0,120));continue;}
            if(delta(document.querySelector('.setup-scroll'))>2)setup.push(id);
            if(delta(top)>2||top.getBoundingClientRect().right>innerWidth)header.push(id);
            if(delta(stage)>2)over.push(id+'+'+delta(stage));
            if(stage.scrollHeight-stage.clientHeight>2)scroll.push(id+'+'+(stage.scrollHeight-stage.clientHeight));
            if(id==='presidential'){
              // Met twee spelers is de beginhand het grootst. Controleer ook de tweede beurt met de pasknop.
              state.players=state.players.slice(0,2);
              initPresidential();
              for(let turn=0;turn<3;turn++){
                if(stage.querySelector('.pres-hand'))entries.push('Presidential: hand al zichtbaar vóór onthullen');
                revealExtraPrivateCards();
                const hand=stage.querySelector('.pres-cards');
                const cards=[...hand.querySelectorAll('button')];
                if(cards.length!==(turn===2?25:26))entries.push('Presidential: onjuist aantal kaarten');
                const choice=turn===0
                  ?extraGameData.hands[extraGameData.currentIdx].findIndex(c=>c.suit==='C'&&c.val===3)
                  :turn===1?4:cards.length-1;
                cards[choice].click();
                const actions=[...stage.querySelectorAll('.pres-actions button')];
                if(actions.length!==(turn?2:1)||actions[0].disabled||cards[choice].getAttribute('aria-pressed')!=='true')
                  entries.push('Presidential: selectie of acties ontbreken');
                const rect=stage.getBoundingClientRect();
                const clipped=[...cards,...actions].some(e=>{
                  const b=e.getBoundingClientRect();
                  return b.width<28||b.height<36||b.top<rect.top-1||b.left<rect.left-1||
                    b.bottom>rect.bottom+1||b.right>rect.right+1||e.scrollHeight>e.clientHeight+1;
                });
                if(clipped||hand.scrollHeight>hand.clientHeight+1||delta(hand)>1)
                  entries.push('Presidential: hand of actie buiten beeld in beurt '+(turn+1));
                if(turn<2)actions[0].click();
                else actions[1].click();
              }
              if(extraGameData.leadCount)entries.push('Presidential: passen werkte niet');
            }
            for(const e of stage.querySelectorAll('div,section,button,h2,p,article')){
              if(e.clientWidth===0||e.clientHeight===0||e.closest('svg,.coin-edge,.up-coin,[hidden]'))continue;
              const s=getComputedStyle(e);
              const x=delta(e),y=e.scrollHeight-e.clientHeight;
              if((x>4&&!['auto','scroll'].includes(s.overflowX))||(y>5&&!['auto','scroll'].includes(s.overflowY))){
                const detail=id+' '+(e.id||e.className||e.tagName)+' '+x+'/'+y;
                if(!hidden.includes(detail))hidden.push(detail);
              }
            }
          }catch(e){entries.push(id+' '+e.message)}
        }
        stopKartRace();window.roomEngine.connected=false;window.liveRoom.code='';showScreen('hub-screen');
        return {entries,header,setup,over,scroll,hidden};
      },ids);
      console.log(size,JSON.stringify(report));
      if(report.entries.length||report.header.length||report.setup.length||report.over.length)failed=true;
      for(const id of shots){
        if(!id||(!ids.includes(id)&&!['hub','overview'].includes(id)))continue;
        await page.evaluate(id=>layoutGame(id),id);
        await page.waitForTimeout(70);
        await page.screenshot({path:path.join(out,'layout-'+size+'-'+id+'.png')});
      }
    }
    if(errors.length){console.log([...new Set(errors)]);failed=true}
    console.log(ids.length+' spellen gecontroleerd.');
    if(failed)process.exitCode=1;
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
