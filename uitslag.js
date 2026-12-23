/* Hetzelfde podium voor een lokale uitslag en de gekoppelde telefoons. */
window.Uitslag=(()=>{
  const refresh='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10a8 8 0 1 0-1.6 7M20 4v6h-6"/></svg>';
  function show({fish,title,player,detail,guest,again,next}){
    const stage=document.getElementById('game-stage');
    const id=fish?'croc-loser-banner':'arcade-result';
    if(stage.querySelector('#'+id))return;
    const dialog=document.createElement('dialog');
    dialog.id=id;
    dialog.className='end-stage '+(fish?'end-reef':'end-arcade');
    dialog.setAttribute('aria-labelledby','end-title end-player');
    dialog.setAttribute('aria-describedby','end-detail');
    dialog.innerHTML=`<div class="end-decor" aria-hidden="true"><div class="end-hero">${Spotlight.art(fish?'krokodil':'fruitNinja')}</div></div>
      <section class="end-body"><h2 id="end-title"></h2>
      <strong id="end-player"></strong><p id="end-detail"></p>
      ${guest?'<small>Wacht op de nieuwe ronde van de spelleider.</small>':
        `<button type="button" class="primary-btn end-retry" data-room-host-only="true" autofocus>${refresh}Opnieuw spelen</button>
        <button type="button" class="end-other" data-room-host-only="true">${next?'Volgende speler →':'Terug naar spellen'}</button>`}
      </section>`;
    dialog.querySelector('h2').textContent=title;
    dialog.querySelector('strong').textContent=[player?.avatar,player?.name||'Speler'].filter(Boolean).join(' ');
    dialog.querySelector('p').textContent=detail;
    if(!guest){
      dialog.querySelector('.end-retry').onclick=()=>{dialog.remove();again();};
      dialog.querySelector('.end-other').onclick=()=>{
        dialog.remove();
        if(next)next();else document.getElementById('game-back-btn').click();
      };
    }
    dialog.oncancel=e=>{
      if(guest||!fish)e.preventDefault();
      if(!guest&&!fish){dialog.remove();document.getElementById('game-back-btn').click();}
    };
    dialog.onclose=()=>dialog.remove();
    stage.append(dialog);
    dialog.showModal();
  }
  function blub(player,guest){
    show({fish:true,title:'Verloren!',player,guest,
      detail:state.mode==='punten'?'Rotte tand! +3 strafpunten':'Rotte tand! Neem 3 slokken.',
      again:()=>initKrokodil()});
  }
  function arcade(title,why,player,score){
    show({title,player,detail:score+' '+(score===1?'punt':'punten')+(why.includes('muizen')?' · '+why:''),
      again:()=>renderFruitNinja(),next:()=>{nextTurn();renderFruitNinja();}});
  }
  return {blub,arcade};
})();
